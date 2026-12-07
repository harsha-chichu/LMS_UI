"use client";

import { useCallback, useEffect, useRef } from "react";
import { meterStream } from "@/lib/audio-level";

const MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

export function pickMimeType() {
  if (typeof MediaRecorder === "undefined") return null;
  return MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}

export type LevelListener = (level: number, now: number) => void;

/**
 * Records the microphone alongside live speech recognition, so the eval agent
 * can judge delivery (pronunciation, fluency, pauses) from the real audio.
 * Failures are silent: the answer still goes through with its transcript.
 *
 * While recording it also meters the input: `subscribeLevel` gets a 0–1 level
 * every frame (the listening screen's bee reacts to it). Nothing arrives when
 * recording or metering isn't available.
 */
export function useRecorder() {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const stopMeterRef = useRef<(() => void) | null>(null);
  const listenersRef = useRef(new Set<LevelListener>());

  const release = useCallback(() => {
    stopMeterRef.current?.();
    stopMeterRef.current = null;
    const rec = recorderRef.current;
    recorderRef.current = null;
    rec?.stream.getTracks().forEach((t) => t.stop());
  }, []);

  const start = useCallback(async () => {
    const mimeType = pickMimeType();
    if (mimeType === null || !navigator.mediaDevices?.getUserMedia) return false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      rec.start(1000);
      recorderRef.current = rec;
      try {
        stopMeterRef.current = meterStream(stream, ({ level, now }) => {
          for (const listener of listenersRef.current) listener(level, now);
        });
      } catch {
        // No Web Audio: the recording still works, the level just never arrives.
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  /** Stops and returns the recording, or null if nothing was captured. */
  const stop = useCallback(
    () =>
      new Promise<Blob | null>((resolve) => {
        const rec = recorderRef.current;
        if (!rec || rec.state === "inactive") {
          release();
          return resolve(null);
        }
        rec.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
          chunksRef.current = [];
          release();
          resolve(blob.size > 0 ? blob : null);
        };
        rec.stop();
      }),
    [release],
  );

  const cancel = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.onstop = null;
      rec.stop();
    }
    chunksRef.current = [];
    release();
  }, [release]);

  useEffect(() => cancel, [cancel]);

  const subscribeLevel = useCallback((listener: LevelListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  return { start, stop, cancel, subscribeLevel };
}
