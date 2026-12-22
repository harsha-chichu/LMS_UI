/**
 * Quotes shown while a session is scored (components/session/ScoringWait.tsx).
 * Kept in the app rather than fetched, so they show at once and never fail.
 *
 * Quotes are often credited to the wrong person: check the source before adding
 * one, and note it when it isn't in `from`. Keep them short enough to read in
 * QUOTE_MS. Lines from anime follow a common English translation.
 */
export interface WaitQuote {
  text: string;
  /** The person or character who said it. */
  who: string;
  /** The show or film a character is from. */
  from?: string;
}

/** How long each quote stays up. */
export const QUOTE_MS = 8000;

export const WAIT_QUOTES: readonly WaitQuote[] = [
  // ---- people ----
  // The Citizen of the World (1762); often credited to Confucius.
  { text: "Our greatest glory is not in never falling, but in rising every time we fall.", who: "Oliver Goldsmith" },
  // A Servant to Servants (1914)
  { text: "The best way out is always through.", who: "Robert Frost" },
  // West India Emancipation speech (1857)
  { text: "If there is no struggle, there is no progress.", who: "Frederick Douglass" },
  // You Learn by Living (1960)
  { text: "You must do the thing you think you cannot do.", who: "Eleanor Roosevelt" },
  // Long Walk to Freedom (1994)
  { text: "I learned that courage was not the absence of fear, but the triumph over it.", who: "Nelson Mandela" },
  // The Way to Wealth (1758)
  { text: "Little strokes fell great oaks.", who: "Benjamin Franklin" },
  // Discourses, III.23
  { text: "First say to yourself what you would be; and then do what you have to do.", who: "Epictetus" },
  // Moral Letters to Lucilius, 104
  {
    text: "It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.",
    who: "Seneca",
  },
  // Tao Te Ching, 64
  { text: "A journey of a thousand miles begins with a single step.", who: "Lao Tzu" },
  // Nike's "Failure" ad (1997)
  { text: "I’ve failed over and over and over again in my life. And that is why I succeed.", who: "Michael Jordan" },

  // ---- anime ----
  { text: "When you give up, that’s when the game is over.", who: "Coach Anzai", from: "Slam Dunk" },
  { text: "Talent is something you make bloom. Instinct is something you polish.", who: "Tōru Oikawa", from: "Haikyu!!" },
  { text: "Set your heart ablaze.", who: "Kyojuro Rengoku", from: "Demon Slayer" },
  { text: "Stand up and walk. Keep moving forward.", who: "Edward Elric", from: "Fullmetal Alchemist" },
  { text: "A dropout will beat a genius through hard work.", who: "Rock Lee", from: "Naruto" },
  { text: "Believe in the me that believes in you!", who: "Kamina", from: "Gurren Lagann" },
  { text: "Not giving up is my magic!", who: "Asta", from: "Black Clover" },
  { text: "If you don’t fight, you can’t win.", who: "Eren Yeager", from: "Attack on Titan" },
  { text: "Go beyond! Plus Ultra!", who: "U.A. High", from: "My Hero Academia" },

  // ---- films ----
  {
    text: "It ain’t about how hard you hit. It’s about how hard you can get hit and keep moving forward.",
    who: "Rocky Balboa",
    from: "Rocky Balboa",
  },
  { text: "Do. Or do not. There is no try.", who: "Yoda", from: "The Empire Strikes Back" },
  { text: "Why do we fall? So we can learn to pick ourselves up.", who: "Thomas Wayne", from: "Batman Begins" },
];

/** "Rock Lee · Naruto", or just the name when that says it all. */
export const quoteCredit = ({ who, from }: WaitQuote) => (from && from !== who ? `${who} · ${from}` : who);
