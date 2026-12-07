/**
 * Live input level from a microphone stream: the mic check's meter and the
 * bee on the listening screen both read it.
 */

/** RMS (0–1) of 8-bit time-domain samples, which centre on 128. */
export function rmsOf(data: Uint8Array): number {
  if (data.length === 0) return 0;
  let sum = 0;
  for (const v of data) {
    const x = (v - 128) / 128;
    sum += x * x;
  }
  return Math.sqrt(sum / data.length);
}

/** Speech sits around 0.02–0.2 RMS: scale so normal talking fills most of a 0–1 meter. */
export function levelOf(smoothed: number): number {
  return Math.max(0, Math.min(1, smoothed * 6));
}

export interface LevelFrame {
  /** This frame's RMS, for deciding whether any sound came through. */
  rms: number;
  /** 0–1, falling back slowly after a peak so the meter doesn't flicker. */
  level: number;
  /** The animation frame's timestamp. */
  now: number;
}

/**
 * Calls `onFrame` once per animation frame with the stream's level. Returns a
 * function that stops it and closes the audio context; the stream's tracks are
 * left to their owner. Throws if the browser has no Web Audio.
 */
export function meterStream(stream: MediaStream, onFrame: (frame: LevelFrame) => void): () => void {
  const ctx = new AudioContext();
  ctx.resume().catch(() => {});
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const data = new Uint8Array(analyser.fftSize);
  let smoothed = 0;
  let frame = 0;

  const tick = (now: number) => {
    analyser.getByteTimeDomainData(data);
    const rms = rmsOf(data);
    smoothed = Math.max(rms, smoothed * 0.85);
    onFrame({ rms, level: levelOf(smoothed), now });
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    ctx.close().catch(() => {});
  };
}
