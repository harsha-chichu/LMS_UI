import { DEFAULT_TRIAL_SESSIONS } from "@/lib/trial/rules";

/** The landing page's FAQ. The accordion shows it; the page's structured data repeats it for search engines. */
export const QUESTIONS = [
  {
    q: "is it free?",
    a: `yes, completely. there are no paid plans and you never need a card. your first ${DEFAULT_TRIAL_SESSIONS} sessions need no account; after that, a free account lets you keep practising and saves your reports.`,
  },
  {
    q: "is this only for people who already know the material?",
    a: "no. if you're just starting, the key points and suggested answers show you what to say. if you already know it, the feedback shows how it came across.",
  },
  {
    q: "do i need a microphone?",
    a: "no. voice is the default and there's a mic check before you start, but you can switch to typing at any point, even mid-session.",
  },
  {
    q: "how is the score worked out?",
    a: "each answer is scored out of 10 for correctness, depth, structure and concrete examples. the session score is out of 100: 70% from your answers and 30% from communication — clarity, pace, confidence and filler words. a skipped question counts as zero.",
  },
  {
    q: "when do i get a follow-up?",
    a: "on medium, when an answer is thin or vague. on hard, after every answer. easy sticks to fundamentals with no follow-ups.",
  },
  {
    q: "what happens when i retry a session?",
    a: "you get the same questions again, and the report shows before → after for the whole session and for each question.",
  },
  {
    q: "who can see my answers?",
    a: "only you. friends see your scores and progress on the leaderboard, never what you said.",
  },
  {
    q: "what can i practise?",
    a: "ai/ml, data science, backend, frontend, system design, behavioral, and finance & accounting. pick up to five topics in a domain, or type your own.",
  },
];
