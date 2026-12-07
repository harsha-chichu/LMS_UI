import { Keyboard, Mic, X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Where the session is, as a row of comb cells: answered ones full of honey
 * (it rises in as each is answered, .comb-step-fill in globals.css), the
 * current one outlined, the rest empty. The outline's hole takes `--step-hole`
 * (the background by default), so set it when the row sits on a card.
 */
export function ProgressBars({ total, current, className }: { total: number; current: number; className?: string }) {
  return (
    <div
      className={cn("flex items-center gap-1 md:gap-1.5", className)}
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={current + 1}
      aria-label={`question ${current + 1} of ${total}`}
    >
      {Array.from({ length: total }, (_, i) => {
        const state = i < current ? "done" : i === current ? "now" : "next";
        return (
          <span
            key={i}
            data-state={state}
            className={cn(
              "hex relative block overflow-hidden",
              total > 6 ? "h-2.5 w-3 md:h-3 md:w-3.5" : "h-3 w-3.5 md:h-3.5 md:w-4",
              state === "now" ? "bg-brand" : "bg-foreground/15",
            )}
          >
            {state === "now" && <span className="hex absolute inset-[1.5px] bg-[var(--step-hole,var(--background))]" />}
            <span className="comb-step-fill absolute inset-0 bg-brand" />
          </span>
        );
      })}
    </div>
  );
}

export function SessionHeader({ total, current, onClose }: { total: number; current: number; onClose: () => void }) {
  return (
    <header className="grid h-14 grid-cols-[40px_1fr_40px] items-center">
      <button
        type="button"
        onClick={onClose}
        aria-label="End session"
        className="-ml-2 rounded-full p-2 text-foreground/80 hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand"
      >
        <X className="size-5" />
      </button>
      <ProgressBars total={total} current={current} className="justify-self-center" />
      <span className="justify-self-end text-[14px] tabular-nums text-foreground/80">
        {current + 1}/{total}
      </span>
    </header>
  );
}

export function QuestionMeta({ children }: { children: ReactNode }) {
  return <p className="text-[13px] text-subtle md:text-[14px]">{children}</p>;
}

export function QuestionText({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={cn("text-[19px] leading-snug font-medium md:text-[22px]", className)}>{children}</h2>
  );
}

export function AnswerBubble({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "ml-auto w-fit max-w-[88%] rounded-[18px] bg-bubble px-5 py-4 text-[14px] leading-relaxed text-foreground/95 md:text-[15px]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function FollowUpBlock({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("border-l-2 border-brand pl-4 md:pl-5", className)}>
      <p className="text-[13px] text-brand md:text-[14px]">follow-up</p>
      <p className="mt-1.5 text-[17px] leading-snug font-medium md:text-[20px]">{children}</p>
    </div>
  );
}

export function MicButton({
  size = 72,
  className,
  ...props
}: { size?: number } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label="Answer by voice"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-brand text-primary-foreground transition-[filter,transform] hover:brightness-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand disabled:opacity-40",
        className,
      )}
      style={{ width: size, height: size }}
      {...props}
    >
      <Mic style={{ width: size * 0.36, height: size * 0.36 }} strokeWidth={1.75} />
    </button>
  );
}

export function RoundIconButton({
  className,
  children,
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-foreground/85 transition-colors hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-40",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function KeyboardButton(props: ComponentProps<"button">) {
  return (
    <RoundIconButton aria-label="Type instead" {...props}>
      <Keyboard className="size-5" strokeWidth={1.75} />
    </RoundIconButton>
  );
}
