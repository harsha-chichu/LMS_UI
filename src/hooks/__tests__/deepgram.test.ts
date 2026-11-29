import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** A fresh copy of the module each time, so the cached token doesn't leak between tests. */
const load = async () => {
  vi.resetModules();
  return import("@/hooks/deepgram");
};

const chunk = (n: number) => new Int16Array([n]).buffer;
const values = (sent: ArrayBuffer[]) => sent.map((b) => new Int16Array(b)[0]);

describe("createChunkQueue", () => {
  it("holds chunks until open, then sends them in order and streams live", async () => {
    const { createChunkQueue } = await load();
    const sent: ArrayBuffer[] = [];
    const q = createChunkQueue((c) => sent.push(c));
    q.push(chunk(1));
    q.push(chunk(2));
    expect(sent).toEqual([]);
    expect(q.size).toBe(2);
    q.open();
    q.push(chunk(3));
    expect(values(sent)).toEqual([1, 2, 3]);
    expect(q.size).toBe(0);
  });

  it("drops the oldest chunks past the cap", async () => {
    const { createChunkQueue } = await load();
    const sent: ArrayBuffer[] = [];
    const q = createChunkQueue((c) => sent.push(c), 2);
    [1, 2, 3].forEach((n) => q.push(chunk(n)));
    q.open();
    expect(values(sent)).toEqual([2, 3]);
  });

  it("clear empties what's waiting, and opening twice sends nothing extra", async () => {
    const { createChunkQueue } = await load();
    const sent: ArrayBuffer[] = [];
    const q = createChunkQueue((c) => sent.push(c));
    q.push(chunk(1));
    q.clear();
    q.open();
    q.open();
    expect(sent).toEqual([]);
  });
});

describe("speech token cache", () => {
  let calls = 0;
  let next: () => Promise<Response>;

  beforeEach(() => {
    calls = 0;
    next = async () => Response.json({ token: `t${calls}` });
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-29T12:00:00Z"));
    vi.stubGlobal("fetch", () => {
      calls += 1;
      return next();
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("uses a prefetched token once, without another request", async () => {
    const { prefetchSpeechToken, takeSpeechToken } = await load();
    await prefetchSpeechToken();
    expect(await takeSpeechToken()).toEqual({ token: "t1", cached: true });
    expect(calls).toBe(1);
    // Used up: the next one is fetched.
    expect(await takeSpeechToken()).toEqual({ token: "t2", cached: false });
    expect(calls).toBe(2);
  });

  it("doesn't fetch again while a fresh token is cached or a fetch is running", async () => {
    const { prefetchSpeechToken } = await load();
    await Promise.all([prefetchSpeechToken(), prefetchSpeechToken()]);
    await prefetchSpeechToken();
    expect(calls).toBe(1);
  });

  it("joins a prefetch that's still running", async () => {
    const { prefetchSpeechToken, takeSpeechToken } = await load();
    void prefetchSpeechToken();
    expect(await takeSpeechToken()).toEqual({ token: "t1", cached: false });
    expect(calls).toBe(1);
  });

  it("fetches a fresh token once the cached one is 45 s old", async () => {
    const { prefetchSpeechToken, takeSpeechToken } = await load();
    await prefetchSpeechToken();
    vi.advanceTimersByTime(45_000);
    expect(await takeSpeechToken()).toEqual({ token: "t2", cached: false });
  });

  it("returns null when the server has no token, and tries again next time", async () => {
    const { prefetchSpeechToken, takeSpeechToken } = await load();
    next = async () => new Response(null, { status: 404 });
    expect(await prefetchSpeechToken()).toBeNull();
    next = async () => Response.json({ token: "ok" });
    expect(await takeSpeechToken()).toEqual({ token: "ok", cached: false });
  });
});
