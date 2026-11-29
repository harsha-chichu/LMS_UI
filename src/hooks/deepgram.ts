"use client";

/**
 * Live transcription over Deepgram's streaming API. Mic audio is converted to
 * 16 kHz 16-bit PCM in an AudioWorklet and streamed over a WebSocket; words
 * come back while the user is still speaking, interim ones refined into final ones.
 */

export interface LiveCallbacks {
  /** Everything confirmed so far, plus the words still being refined. */
  onText(finalText: string, interim: string): void;
  onError(message: string): void;
  onEnd(): void;
}

export interface LiveEngine {
  /** Flush the last words, close, and resolve with everything heard. */
  stop(): Promise<string>;
  /** Close immediately, discarding anything in flight. */
  abort(): void;
}

export type StartResult = { engine: LiveEngine } | { unavailable: true } | { error: string };

const TARGET_RATE = 16_000;
const OPEN_TIMEOUT_MS = 5000;
const CLOSE_TIMEOUT_MS = 2500;

// Averages input samples down to the target rate and posts ~100 ms Int16 chunks.
const WORKLET = `
class PcmTap extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.ratio = sampleRate / options.processorOptions.rate;
    this.pos = 0; this.acc = 0; this.cnt = 0;
    this.size = Math.round(options.processorOptions.rate / 10);
    this.out = new Int16Array(this.size); this.n = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      this.acc += ch[i]; this.cnt++; this.pos += 1;
      if (this.pos >= this.ratio) {
        this.pos -= this.ratio;
        const s = Math.max(-1, Math.min(1, this.acc / this.cnt));
        this.out[this.n++] = s < 0 ? s * 0x8000 : s * 0x7fff;
        this.acc = 0; this.cnt = 0;
        if (this.n === this.size) {
          this.port.postMessage(this.out.buffer, [this.out.buffer]);
          this.out = new Int16Array(this.size); this.n = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor("pcm-tap", PcmTap);
`;

/** True when this browser can capture raw mic audio for streaming. */
export function liveCaptureSupported() {
  return (
    typeof window !== "undefined" &&
    typeof AudioWorkletNode !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

async function fetchToken(): Promise<string | null> {
  try {
    const res = await fetch("/api/speech/token", { method: "POST", cache: "no-store" });
    if (!res.ok) return null;
    return ((await res.json()) as { token?: string }).token ?? null;
  } catch {
    return null;
  }
}

/** Tokens live 60 s and only need to be valid when the socket opens; leave a margin. */
const TOKEN_MAX_AGE_MS = 45_000;
let cachedToken: { token: string; at: number } | null = null;
let tokenInFlight: Promise<string | null> | null = null;

const freshToken = () => (cachedToken && Date.now() - cachedToken.at < TOKEN_MAX_AGE_MS ? cachedToken.token : null);

/**
 * Fetches a token ahead of time, so tapping the mic doesn't wait on the server.
 * Keeps one; does nothing while a fresh one is cached or a fetch is running.
 */
export function prefetchSpeechToken(): Promise<string | null> {
  const fresh = freshToken();
  if (fresh) return Promise.resolve(fresh);
  if (tokenInFlight) return tokenInFlight;
  const at = Date.now();
  tokenInFlight = fetchToken().then((token) => {
    tokenInFlight = null;
    cachedToken = token ? { token, at } : null;
    return token;
  });
  return tokenInFlight;
}

/** A token to open a socket with: the prefetched one while it's fresh, else a new one. Each is used once. */
export async function takeSpeechToken(): Promise<{ token: string | null; cached: boolean }> {
  const fresh = freshToken();
  cachedToken = null;
  if (fresh) return { token: fresh, cached: true };
  // Joins a prefetch that's already running rather than starting another.
  const token = await prefetchSpeechToken();
  cachedToken = null;
  return { token, cached: false };
}

/** About 15 s of 100 ms chunks: what's said while the socket opens, capped so memory stays bounded. */
const MAX_QUEUED_CHUNKS = 150;

/**
 * Holds audio captured before the socket is open, then sends it in order once
 * it is, so the words said right after tapping the mic aren't lost. After
 * `open()` chunks go straight through. Past `max`, the oldest are dropped.
 */
export function createChunkQueue(send: (chunk: ArrayBuffer) => void, max = MAX_QUEUED_CHUNKS) {
  let queue: ArrayBuffer[] = [];
  let live = false;
  return {
    push(chunk: ArrayBuffer) {
      if (live) return send(chunk);
      queue.push(chunk);
      if (queue.length > max) queue.shift();
    },
    open() {
      if (live) return;
      live = true;
      const pending = queue;
      queue = [];
      for (const chunk of pending) send(chunk);
    },
    clear() {
      queue = [];
    },
    get size() {
      return queue.length;
    },
  };
}

function micError(err: unknown) {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "microphone access was blocked — allow it in your browser, or type instead.";
  if (name === "NotFoundError") return "no microphone found — type your answer instead.";
  return "couldn't open the microphone — type your answer instead.";
}

function openSocket(url: string, token: string) {
  return new Promise<WebSocket>((resolve, reject) => {
    const ws = new WebSocket(url, ["bearer", token]);
    ws.binaryType = "arraybuffer";
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error("timeout"));
    }, OPEN_TIMEOUT_MS);
    ws.onopen = () => {
      clearTimeout(timer);
      resolve(ws);
    };
    ws.onerror = () => {
      clearTimeout(timer);
      reject(new Error("socket error"));
    };
  });
}

/**
 * Must be called straight from a click/tap so the AudioContext may start.
 * `unavailable` means Deepgram isn't set up or reachable: use another engine.
 */
export async function startDeepgram(cb: LiveCallbacks, keyterms: string[] = []): Promise<StartResult> {
  if (!liveCaptureSupported()) return { unavailable: true };

  const t0 = performance.now();
  const timing: Record<string, string> = {};
  const mark = (name: string, note = "") => (timing[name] = `${Math.round(performance.now() - t0)}ms${note}`);

  // Created before any await so it counts as user-initiated (Safari).
  const ctx = new AudioContext();
  const rate = Math.min(TARGET_RATE, ctx.sampleRate);
  let stream: MediaStream | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let node: AudioWorkletNode | null = null;
  let ws: WebSocket | null = null;

  // Audio is captured from the moment the mic opens and queued until the socket is ready.
  const queue = createChunkQueue((chunk) => {
    if (ws?.readyState === WebSocket.OPEN) ws.send(chunk);
  });
  const releaseAudio = () => {
    if (node) node.port.onmessage = null;
    source?.disconnect();
    node?.disconnect();
    stream?.getTracks().forEach((t) => t.stop());
    if (ctx.state !== "closed") void ctx.close();
    queue.clear();
  };
  const fail = (r: StartResult): StartResult => {
    releaseAudio();
    return r;
  };

  // Mic, then audio capture; in parallel with token, then socket.
  const audioReady = navigator.mediaDevices
    .getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } })
    .then(
      async (s) => {
        stream = s;
        mark("mic");
        const workletUrl = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
        try {
          await ctx.audioWorklet.addModule(workletUrl);
          await ctx.resume();
          source = ctx.createMediaStreamSource(s);
          node = new AudioWorkletNode(ctx, "pcm-tap", { processorOptions: { rate } });
        } finally {
          URL.revokeObjectURL(workletUrl);
        }
        node.port.onmessage = (e: MessageEvent<ArrayBuffer>) => queue.push(e.data);
        source.connect(node);
        // Outputs silence; connected so the browser keeps pulling audio through it.
        node.connect(ctx.destination);
        mark("capture");
        return { ok: true as const };
      },
      (err: unknown) => ({ error: micError(err) }),
    );

  const params = new URLSearchParams({
    model: "nova-3",
    language: "en",
    interim_results: "true",
    smart_format: "true",
    punctuate: "true",
    endpointing: "300",
    encoding: "linear16",
    sample_rate: String(rate),
    channels: "1",
  });
  for (const term of keyterms) params.append("keyterm", term);

  const socketReady = takeSpeechToken().then(async ({ token, cached }) => {
    mark("token", cached ? " (cached)" : "");
    if (!token) return null;
    const socket = await openSocket(`wss://api.deepgram.com/v1/listen?${params}`, token);
    mark("socket");
    return socket;
  });

  const [audio, socket] = await Promise.allSettled([audioReady, socketReady]);
  const opened = socket.status === "fulfilled" ? socket.value : null;
  // No token or no connection: Deepgram isn't usable, let the caller fall back.
  if (!opened) return fail({ unavailable: true });
  if (audio.status === "rejected" || "error" in audio.value) {
    opened.close();
    return fail(audio.status === "fulfilled" && "error" in audio.value ? { error: audio.value.error } : { unavailable: true });
  }
  ws = opened;
  const conn = opened;

  let finalText = "";
  let interim = "";
  let stopping = false;
  let ended = false;
  let onClosed: (() => void) | null = null;
  const heard = () => `${finalText} ${interim}`.replace(/\s+/g, " ").trim();

  let logged = false;
  const logTiming = (firstWords: boolean) => {
    if (logged) return;
    logged = true;
    if (firstWords) mark("first words");
    const parts = ["token", "mic", "capture", "socket", "first words"].filter((k) => timing[k]).map((k) => `${k} ${timing[k]}`);
    console.info(`[voice] ${parts.join(" · ")}${firstWords ? "" : " · no words"}`);
  };
  const end = () => {
    if (ended) return;
    ended = true;
    releaseAudio();
    cb.onEnd();
  };

  conn.onmessage = (e) => {
    if (typeof e.data !== "string") return;
    let msg: {
      type?: string;
      is_final?: boolean;
      channel?: { alternatives?: { transcript?: string }[] };
    };
    try {
      msg = JSON.parse(e.data);
    } catch {
      return;
    }
    if (msg.type !== "Results") return;
    const text = msg.channel?.alternatives?.[0]?.transcript?.trim() ?? "";
    if (text) logTiming(true);
    if (msg.is_final) {
      if (text) finalText += `${text} `;
      interim = "";
    } else {
      interim = text;
    }
    if (!ended) cb.onText(finalText, interim);
  };
  conn.onerror = () => {};
  conn.onclose = () => {
    if (!stopping && !ended) cb.onError("live transcription disconnected — fix the text below, or try again.");
    logTiming(false);
    end();
    onClosed?.();
  };
  // Send what was said while connecting, then stream live.
  queue.open();

  return {
    engine: {
      stop() {
        if (ended) return Promise.resolve(heard());
        stopping = true;
        releaseAudio();
        return new Promise<string>((resolve) => {
          const done = () => {
            clearTimeout(timer);
            end();
            resolve(heard());
          };
          const timer = setTimeout(() => {
            conn.close();
            done();
          }, CLOSE_TIMEOUT_MS);
          onClosed = done;
          // Deepgram flushes the remaining results, then closes the socket.
          if (conn.readyState === WebSocket.OPEN) conn.send(JSON.stringify({ type: "CloseStream" }));
          else done();
        });
      },
      abort() {
        stopping = true;
        ended = true;
        releaseAudio();
        conn.close();
        cb.onEnd();
      },
    },
  };
}

const KEYTERM_STOP = new Set(
  "what how why when where which who whom whose explain describe tell walk give can could would should is are do does did the a an in on of for to and or with your you i if it this that between".split(
    " ",
  ),
);

/**
 * Words from the question likely to trip a speech model: proper nouns,
 * camelCase, acronyms and names with digits or symbols (useEffect, OAuth, C++, S3).
 */
export function keytermsFor(text: string) {
  const terms = new Set<string>();
  for (const raw of text.split(/[\s,;:!?()"'`[\]{}]+/)) {
    const word = raw.replace(/^[.\-]+|[.\-]+$/g, "");
    if (word.length < 2 || word.length > 40 || !/[a-z]/i.test(word) || KEYTERM_STOP.has(word.toLowerCase())) continue;
    if (/[A-Z]/.test(word.slice(1)) || /\d|[+#./_]/.test(word) || /^[A-Z][a-z]/.test(word)) terms.add(word);
  }
  return [...terms].slice(0, 40);
}
