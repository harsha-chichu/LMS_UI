"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BuzzLoader, LostBee } from "@/components/brand/Bee";
import { PillLink } from "@/components/common/PillButton";
import { SaveButton } from "@/components/common/SaveButton";
import { ListeningView } from "@/components/session/ListeningView";
import { ScoringWait } from "@/components/session/ScoringWait";
import { TextComposer } from "@/components/session/TextComposer";
import {
  AnswerBubble,
  FollowUpBlock,
  KeyboardButton,
  MicButton,
  QuestionMeta,
  QuestionText,
  SessionHeader,
} from "@/components/session/parts";
import { useRecorder } from "@/hooks/useRecorder";
import { useSessionMachine } from "@/hooks/useSessionMachine";
import { keytermsFor } from "@/hooks/deepgram";
import { useSpeechRecognition, useSpeechSupported } from "@/hooks/useSpeechRecognition";
import { BRAND_NAME } from "@/lib/brand";
import { markFreshReport } from "@/lib/celebrate";
import { domainShort } from "@/lib/constants";
import {
  abandonSession,
  completeSession,
  sendAnswer,
  sendSkip,
  useSessionRow,
  useWaitQuotes,
} from "@/lib/data";
import { announceWhileHidden, holdTitle } from "@/lib/tab-title";
import type { AnswerMode, SessionRow } from "@/types";

export function SessionScreen() {
  const { id } = useParams<{ id: string }>();
  const { data: row, error } = useSessionRow(id);
  const router = useRouter();

  const done = row?.status === "completed";
  useEffect(() => {
    if (done) router.replace(`/report/${id}`);
  }, [done, id, router]);

  if (error || row === null || row?.status === "abandoned") {
    return (
      <Centered>
        {row?.status !== "abandoned" && <LostBee />}
        <p className="text-[17px]">{row?.status === "abandoned" ? "this session was ended." : "we couldn't find that session."}</p>
        <PillLink href="/setup" arrow>
          start a new one
        </PillLink>
      </Centered>
    );
  }
  if (!row || done) return <Centered>{null}</Centered>;

  return <SessionRunner key={row.id} row={row} defaultInput={row.config.mode} />;
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col items-center justify-center gap-6 px-5 text-center">
      {children}
    </main>
  );
}

function SessionRunner({ row, defaultInput }: { row: SessionRow; defaultInput: AnswerMode }) {
  const router = useRouter();
  const [state, dispatch] = useSessionMachine(row, defaultInput);
  const speech = useSpeechRecognition();
  const recorder = useRecorder();
  const speechSupported = useSpeechSupported();
  const [notice, setNotice] = useState<string | null>(null);
  // A spoken answer waiting for the user to review its transcript before it's sent.
  const [recording, setRecording] = useState<{
    audio: Blob | null;
    durationSec: number;
    heard: boolean;
    index: number;
    target: "main" | "followup";
  } | null>(null);
  const [finishError, setFinishError] = useState<string | null>(null);

  const { config, questions } = row;
  const total = questions.length;
  const finishing = state.phase === "finishing";
  const result = state.results[Math.min(state.index, total - 1)];
  const followUps = result.followUps;
  const waiting = state.target === "followup" ? followUps.at(-1) : undefined;
  const prompt = waiting ? waiting.question : result.question.text;
  const input = speechSupported ? state.input : "text";
  const submitting = state.phase === "submitting";
  // A recording only applies to the question (or follow-up) it was made for.
  const review = recording?.index === state.index && recording.target === state.target ? recording : null;

  // ---- actions ----

  const submit = useCallback(
    async (text: string, mode: AnswerMode, durationSec: number, audio: Blob | null) => {
      dispatch({ type: "submitting", text: text || null });
      try {
        const updated = await sendAnswer(row.id, {
          index: state.index,
          target: state.target,
          text,
          mode,
          durationSec,
          audio,
        });
        dispatch({ type: "synced", result: updated });
      } catch (err) {
        dispatch({ type: "failed", error: errorText(err), draft: text || undefined });
      }
    },
    [dispatch, row.id, state.index, state.target],
  );

  const skip = async () => {
    // Don't throw away a half-typed (or recorded) answer by accident.
    if (input === "text" && state.draft.trim() && !window.confirm("discard your answer and skip?")) return;
    setRecording(null);
    dispatch({ type: "submitting", text: null });
    try {
      dispatch({ type: "synced", result: await sendSkip(row.id, state.index, state.target) });
    } catch (err) {
      dispatch({ type: "failed", error: errorText(err) });
    }
  };

  // A voice answer is likely: get the speech token now so tapping the mic starts faster.
  // The token is cached, so this fetches at most once while one is fresh.
  const { warmUp } = speech;
  const voiceReady = state.phase === "answering" && input === "voice" && !review;
  useEffect(() => {
    if (voiceReady) warmUp();
  }, [voiceReady, warmUp, state.index, state.target]);

  // Question words the speech model should expect (useEffect, OAuth, Kubernetes…).
  const keyterms = useMemo(() => [...(config.topics ?? []), ...keytermsFor(prompt)].slice(0, 40), [config.topics, prompt]);

  const startListening = useCallback(async () => {
    setNotice(null);
    setRecording(null);
    // Show the listening view right away; words stream in once the connection opens.
    dispatch({ type: "listen", at: Date.now() });
    const [started] = await Promise.all([speech.start({ keyterms }), recorder.start()]);
    if (!started) {
      recorder.cancel();
      dispatch({ type: "cancelListening" });
      dispatch({ type: "setInput", input: "text" });
    }
  }, [dispatch, keyterms, recorder, speech]);

  const cancelListening = useCallback(() => {
    speech.cancel();
    recorder.cancel();
    dispatch({ type: "cancelListening" });
  }, [dispatch, recorder, speech]);

  const submitVoice = useCallback(async () => {
    const [text, audio] = await Promise.all([speech.stop(), recorder.stop()]);
    if (!text && !audio) {
      setNotice("didn't catch anything — try again, or tap ✕ and type instead.");
      void speech.start({ keyterms });
      void recorder.start();
      return;
    }
    const durationSec = state.listenStartedAt ? Math.max(1, Math.round((Date.now() - state.listenStartedAt) / 1000)) : 0;
    // Don't send yet: put the transcript in the box so the user can fix it first.
    // The recording goes along when they send, for the delivery scores.
    setRecording({ audio, durationSec, heard: Boolean(text.trim()), index: state.index, target: state.target });
    dispatch({ type: "setInput", input: "text", draft: text });
  }, [dispatch, keyterms, recorder, speech, state.index, state.listenStartedAt, state.target]);

  const typeInstead = useCallback(async () => {
    const heard = await speech.stop();
    recorder.cancel();
    speech.clearError();
    dispatch({ type: "setInput", input: "text", draft: heard || state.draft });
  }, [dispatch, recorder, speech, state.draft]);

  const submitDraft = () => {
    const text = state.draft.trim();
    if (!text) return;
    if (review) void submit(text, "voice", review.durationSec, review.audio);
    else void submit(text, "text", 0, null);
  };

  const close = async () => {
    if (!window.confirm("end this session? it won't be scored.")) return;
    speech.cancel();
    recorder.cancel();
    await abandonSession(row.id).catch(() => {});
    router.push("/setup");
  };

  // ---- finish: score everything and build the report ----

  // Loaded while they practise, so they're ready the moment scoring starts.
  const quotes = useWaitQuotes();
  const started = useRef(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!finishing || started.current) return;
    started.current = true;
    completeSession(row.id)
      .then(() => {
        // The report celebrates a personal best or a new milestone once, on this first open.
        markFreshReport(row.id);
        // Scoring takes a while: if they went to another tab, its title says the report is ready.
        announceWhileHidden(`your report is ready 🍯 · ${BRAND_NAME}`, `session report · ${BRAND_NAME}`);
        router.replace(`/report/${row.id}`);
      })
      .catch((err) => {
        started.current = false;
        setFinishError(errorText(err));
      });
  }, [finishing, router, row.id, attempt]);

  // While scoring, the tab title says so, so it can be watched from another tab.
  const scoring = finishing && !finishError;
  useEffect(() => {
    if (scoring) return holdTitle(`scoring… 🐝 · ${BRAND_NAME}`);
  }, [scoring]);

  if (finishing) {
    return (
      <Centered>
        {finishError ? (
          <>
            <LostBee />
            <p className="text-[17px]">couldn&apos;t build your report.</p>
            <p className="text-[14px] text-subtle">{finishError}</p>
            <button
              type="button"
              className="text-[15px] text-brand underline-offset-4 hover:underline"
              onClick={() => {
                setFinishError(null);
                setAttempt((a) => a + 1);
              }}
            >
              try again
            </button>
          </>
        ) : (
          <ScoringWait quotes={quotes} />
        )}
      </Centered>
    );
  }

  // ---- layout ----

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col px-5 pb-6 md:px-0">
      <SessionHeader total={total} current={state.index} onClose={close} />

      <section className="mt-4 flex-1 md:mt-6" aria-live="polite">
        <div className="flex items-start justify-between gap-3">
          <QuestionMeta>
            question {state.index + 1} · {domainShort(config.domain)} · {config.difficulty}
          </QuestionMeta>
          <SaveButton
            sessionId={row.id}
            index={state.index}
            text={result.question.text}
            config={config}
            className="-mt-2 -mr-2"
          />
        </div>
        <QuestionText className="mt-2.5">{result.question.text}</QuestionText>

        {result.answer && <AnswerBubble className="mt-6">{result.answer.text || "🎙️ spoken answer"}</AnswerBubble>}
        {result.answer &&
          followUps.map((f, i) => (
            <div key={i}>
              <FollowUpBlock className="mt-6">{f.question}</FollowUpBlock>
              {f.answer && <AnswerBubble className="mt-6">{f.answer.text || "🎙️ spoken answer"}</AnswerBubble>}
            </div>
          ))}
        {submitting && state.pending && <AnswerBubble className="mt-6 opacity-70">{state.pending}</AnswerBubble>}

        {submitting && (
          <p className="mt-6 flex items-center gap-2 text-[14px] text-subtle">
            <BuzzLoader />
            {state.pending === null ? "moving on…" : "listening back to your answer…"}
          </p>
        )}
      </section>

      <div className="sticky bottom-0 bg-background pt-6">
        {state.error && (
          <p role="alert" className="mb-3 text-center text-[14px] text-brand">
            {state.error}
          </p>
        )}

        {input === "voice" ? (
          <div className="flex flex-col items-center">
            <div className="grid grid-cols-[44px_auto_44px] items-center gap-5">
              <span aria-hidden />
              <MicButton size={80} onClick={startListening} disabled={submitting} className="md:size-[84px]" />
              <KeyboardButton onClick={() => dispatch({ type: "setInput", input: "text" })} disabled={submitting} />
            </div>
            <p className="mt-3 text-[14px] text-subtle">tap to answer · or type instead</p>
          </div>
        ) : (
          <>
            {review && !submitting && (
              <p className="mb-3 text-center text-[13px] text-subtle">
                {review.heard
                  ? "check your answer and fix anything misheard, then send."
                  : "we couldn't transcribe that — type your answer, or"}{" "}
                <button type="button" onClick={startListening} className="text-brand hover:brightness-110">
                  re-record
                </button>
              </p>
            )}
            <TextComposer
              value={state.draft}
              onChange={(draft) => {
                // Clearing the box entirely drops the recording: it's a typed answer now.
                if (!draft.trim()) setRecording(null);
                dispatch({ type: "setDraft", draft });
              }}
              onSend={submitDraft}
              onVoice={startListening}
              voiceAvailable={speechSupported}
              disabled={submitting}
              placeholder={state.target === "followup" ? "answer the follow-up…" : "type your answer…"}
            />
          </>
        )}

        <div className="mt-5 flex justify-center text-[14px] md:text-[15px]">
          <button
            type="button"
            disabled={submitting}
            onClick={skip}
            className="text-subtle hover:text-foreground disabled:opacity-40"
          >
            {state.target === "followup" ? "skip follow-up" : "skip question"}
          </button>
        </div>
      </div>

      {state.phase === "listening" && state.listenStartedAt !== null && (
        <ListeningView
          prompt={prompt}
          transcript={speech.transcript}
          startedAt={state.listenStartedAt}
          error={speech.error}
          notice={notice}
          onCancel={cancelListening}
          onSubmit={submitVoice}
          onTypeInstead={typeInstead}
          subscribeLevel={recorder.subscribeLevel}
        />
      )}
    </main>
  );
}

function errorText(err: unknown) {
  return err instanceof Error ? err.message : "something went wrong — try again.";
}
