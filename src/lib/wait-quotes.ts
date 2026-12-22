/**
 * Quotes shown while a session is scored (components/session/ScoringWait.tsx).
 * Kept in the app rather than fetched, so they show at once and never fail.
 *
 * Quotes are often credited to the wrong person: check the source before adding
 * one, and note it when it isn't in `from`. Keep them short enough to read in
 * QUOTE_MS. Lines from anime follow a common English translation.
 *
 * Most come from QuoteSlate's open-source list, picked by hand for someone who
 * has just finished an interview. Its author asks public apps not to call the
 * shared API. Those credits are QuoteSlate's; only the known misquotes were dropped.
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

  // ---- from QuoteSlate (THIRD_PARTY_NOTICES.md): people ----
  { text: "Well begun is half done.", who: "Aristotle" },
  { text: "A jug fills drop by drop.", who: "Buddha" },
  { text: "Fortune favors the brave.", who: "Virgil" },
  { text: "Dream big and dare to fail.", who: "Norman Vaughan" },
  { text: "One fails forward toward success.", who: "Charles F. Kettering" },
  { text: "Fall seven times and stand up eight.", who: "Japanese Proverb" },
  { text: "Try and fail, but don’t fail to try.", who: "Stephen Kaggwa" },
  { text: "Life is a progress, and not a station.", who: "Ralph Waldo Emerson" },
  { text: "They can conquer who believe they can.", who: "Virgil" },
  { text: "Begin, be bold, and venture to be wise.", who: "Horace" },
  { text: "Never mistake activity for achievement.", who: "John Wooden" },
  { text: "Without courage, wisdom bears no fruit.", who: "Baltasar Gracián" },
  { text: "Victory belongs to the most persevering.", who: "Napoleon Bonaparte" },
  { text: "Our strength grows out of our weaknesses.", who: "Ralph Waldo Emerson" },
  { text: "Winners never quit and quitters never win.", who: "Vince Lombardi" },
  { text: "You miss 100% of the shots you don’t take.", who: "Wayne Gretzky" },
  { text: "You can’t win unless you learn how to lose.", who: "Kareem Abdul-Jabbar" },
  { text: "Trouble is only opportunity in work clothes.", who: "Henry J. Kaiser" },
  { text: "Error is discipline through which we advance.", who: "William Ellery Channing" },
  { text: "Excellence is not a skill. It is an attitude.", who: "Ralph Marston" },
  { text: "If the wind will not serve, take to the oars.", who: "Latin Proverb" },
  { text: "Yesterdays home runs don’t win today’s games.", who: "Babe Ruth" },
  { text: "Anticipate the difficult by managing the easy.", who: "Lao Tzu" },
  { text: "Every problem has a gift for you in its hands.", who: "Richard Bach" },
  { text: "The secret of success is constancy to purpose.", who: "Benjamin Disraeli" },
  { text: "He who fears being conquered is sure of defeat.", who: "Napoleon Bonaparte" },
  { text: "There are no traffic jams along the extra mile.", who: "Roger Staubach" },
  { text: "There is no failure except in no longer trying.", who: "Elbert Hubbard" },
  { text: "Remember that failure is an event, not a person.", who: "Zig Ziglar" },
  { text: "The fall of dropping water wears away the stone.", who: "Lucretius" },
  { text: "Goals are the fuel in the furnace of achievement.", who: "Brian Tracy" },
  { text: "We gain the strength of the temptation we resist.", who: "Ralph Waldo Emerson" },
  { text: "What you do today can improve all your tomorrows.", who: "Ralph Marston" },
  { text: "Good luck is another name for tenacity of purpose.", who: "Ralph Waldo Emerson" },
  { text: "Life is change. Growth is optional. Choose wisely.", who: "Karen Clark" },
  { text: "Success is where preparation and opportunity meet.", who: "Bobby Unser" },
  { text: "To climb steep hills requires a slow pace at first.", who: "William Shakespeare" },
  { text: "Sometimes the biggest act of courage is a small one.", who: "Lauren Raffo" },
  { text: "The undertaking of a new action brings new strength.", who: "Richard Evans" },
  { text: "You can’t stop the waves, but you can learn to surf.", who: "Jon Kabat-Zinn" },
  { text: "With the new day comes new strength and new thoughts.", who: "Eleanor Roosevelt" },
  { text: "The biggest room in the world is room for improvement.", who: "Helmut Schmidt" },
  { text: "Life shrinks or expands in proportion to one’s courage.", who: "Anaïs Nin" },
  { text: "Mountains cannot be surmounted except by winding paths.", who: "Johann Wolfgang von Goethe" },
  { text: "No day in which you learn something is a complete loss.", who: "David Eddings" },
  { text: "Keep your eyes on the stars and your feet on the ground.", who: "Theodore Roosevelt" },
  { text: "You are the only person on earth who can use your ability.", who: "Zig Ziglar" },
  { text: "The best preparation for tomorrow is doing your best today.", who: "H. Jackson Brown Jr." },
  { text: "Learning is a treasure that will follow its owner everywhere.", who: "Chinese Proverb" },
  { text: "The only real mistake is the one from which we learn nothing.", who: "John Powell" },
  { text: "Impossibilities are merely things which we have not yet learned.", who: "Charles W. Chesnutt" },
  { text: "Small opportunities are often the beginning of great enterprises.", who: "Demosthenes" },
  { text: "To follow, without halt, one aim: There is the secret of success.", who: "Anna Pavlova" },
  { text: "Shoot for the moon. Even if you miss, you’ll land among the stars.", who: "Les Brown" },
  { text: "Accept challenges, so that you may feel the exhilaration of victory.", who: "George S. Patton" },
  { text: "He who conquers others is strong; He who conquers himself is mighty.", who: "Lao Tzu" },
  { text: "The winds and waves are always on the side of the ablest navigators.", who: "Edward Gibbon" },
  { text: "Effort only fully releases its reward after a person refuses to quit.", who: "Napoleon Hill" },
  { text: "We should not give up and we should not allow the problem to defeat us.", who: "A. P. J. Abdul Kalam" },
  { text: "Spectacular achievement is always preceded by unspectacular preparation.", who: "Robert Schuller" },
  { text: "It is on our failures that we base a new and different and better success.", who: "Havelock Ellis" },
  { text: "Setting goals is the first step in turning the invisible into the visible.", who: "Tony Robbins" },
  { text: "Make the best use of what is in your power and take the rest as it happens.", who: "Epictetus" },
  { text: "I violated the Noah rule: Predicting rain doesn’t count; building arks does.", who: "Warren Buffett" },
  { text: "Whatever we expect with confidence becomes our own self-fulfilling prophecy.", who: "Brian Tracy" },
  { text: "The most difficult thing is the decision to act, the rest is merely tenacity.", who: "Amelia Earhart" },
  { text: "A gem cannot be polished without friction, nor a man perfected without trials.", who: "Chinese Proverb" },
  {
    text: "A hero is no braver than an ordinary man, but he is braver five minutes longer.",
    who: "Ralph Waldo Emerson",
  },
  { text: "Failure doesn’t mean you are a failure; it just means you haven’t succeeded yet.", who: "Robert Schuller" },
  { text: "Failure will never overtake me if my determination to succeed is strong enough.", who: "Og Mandino" },
  { text: "The winner ain’t the one with the fastest car; it’s the one who refuses to lose.", who: "Dale Earnhardt" },
  { text: "Strength does not come from physical capacity. It comes from an indomitable will.", who: "Mahatma Gandhi" },
  { text: "The most common way people give up their power is by thinking they don’t have any.", who: "Alice Walker" },
  {
    text: "Good timber does not grow with ease; the stronger the wind, the stronger the trees.",
    who: "J. Willard Marriott",
  },
  {
    text: "Bad times have a scientific value. These are occasions a good learner would not miss.",
    who: "Ralph Waldo Emerson",
  },
  {
    text: "Divide each difficulty into as many parts as is feasible and necessary to resolve it.",
    who: "René Descartes",
  },
  {
    text: "Most people never run far enough on their first wind to find out they’ve got a second.",
    who: "William James",
  },
  {
    text: "In the depth of winter, I finally learned that there was within me an invincible summer.",
    who: "Albert Camus",
  },
  {
    text: "Progress always involves risks. You can’t steal second base and keep your foot on first.",
    who: "Frederick Wilcox",
  },
  {
    text: "The greatest mistake you can make in life is to be continually fearing you will make one.",
    who: "Elbert Hubbard",
  },
  {
    text: "I’d rather attempt to do something great and fail than to attempt to do nothing and succeed.",
    who: "Robert Schuller",
  },
  {
    text: "You were not born a winner, and you were not born a loser. You are what you make yourself be.",
    who: "Lou Holtz",
  },
  {
    text: "Let me tell you the secret that has led me to my goal: my strength lies solely in my tenacity.",
    who: "Louis Pasteur",
  },
  {
    text: "You’re not obligated to win. You’re obligated to keep trying to do the best you can every day.",
    who: "Marian Wright Edelman",
  },
  {
    text: "Through perseverance many people win success out of what seemed destined to be certain failure.",
    who: "Benjamin Disraeli",
  },
  {
    text: "To accomplish great things, we must not only act, but also dream; not only plan, but also believe.",
    who: "Anatole France",
  },
  {
    text: "Most great people have attained their greatest success just one step beyond their greatest failure.",
    who: "Napoleon Hill",
  },
  {
    text: "There are no secrets to success. It is the result of preparation, hard work, and learning from failure.",
    who: "Colin Powell",
  },
  {
    text: "Every adversity, every failure, every heartache carries with it the seed of an equal or greater benefit.",
    who: "Napoleon Hill",
  },
  {
    text: "Many of life’s failures are people who did not realize how close they were to success when they gave up.",
    who: "Thomas Edison",
  },
  {
    text: "One who gains strength by overcoming obstacles possesses the only strength which can overcome adversity.",
    who: "Albert Schweitzer",
  },
  {
    text: "A successful person is one who can lay a firm foundation with the bricks that others throw at him or her.",
    who: "David Brinkley",
  },
  {
    text: "Adversity has the effect of eliciting talents, which in prosperous circumstances would have lain dormant.",
    who: "Horace",
  },
  {
    text: "The pessimist complains about the wind; the optimist expects it to change; the realist adjusts the sails.",
    who: "William Arthur Ward",
  },
  {
    text: "If you’re walking down the right path and you’re willing to keep walking, eventually you’ll make progress.",
    who: "Barack Obama",
  },
  {
    text: "Edison failed 10,000 times before he made the electric light. Do not be discouraged if you fail a few times.",
    who: "Napoleon Hill",
  },
  {
    text: "Our greatest weakness lies in giving up. The most certain way to succeed is always to try just one more time.",
    who: "Thomas Edison",
  },
  {
    text: "When everything seems to be going against you, remember that the airplane takes off against the wind, not with it.",
    who: "Henry Ford",
  },
  {
    text: "If you take each challenge one step at a time, with faith in every footstep, your strength and understanding will increase.",
    who: "James Faust",
  },
  {
    text: "It is common sense to take a method and try it. If it fails, admit it frankly and try another. But above all, try something.",
    who: "Franklin D. Roosevelt",
  },
  {
    text: "We should not judge people by their peak of excellence; but by the distance they have traveled from the point where they started.",
    who: "Henry Ward Beecher",
  },

  // ---- from QuoteSlate: anime ----
  { text: "The ticket to the future is always open.", who: "Vash the Stampede", from: "Trigun" },
  { text: "Being weak means that there is room to grow.", who: "Ittetsu Takeda", from: "Haikyu!!" },
  { text: "If you don’t take risks, you can’t create a future!", who: "Monkey D. Luffy", from: "One Piece" },
  { text: "Reject common sense to make the impossible possible.", who: "Simon", from: "Gurren Lagann" },
  { text: "Hard work is worthless for those that don’t believe in themselves.", who: "Naruto Uzumaki", from: "Naruto" },
  {
    text: "Power comes in response to a need, not a desire. You have to create that need.",
    who: "Goku",
    from: "Dragon Ball Z",
  },
  {
    text: "If you wanna make people dream, you’ve gotta start by believing in that dream yourself!",
    who: "Seiya Kanie",
    from: "Amagi Brilliant Park",
  },
  {
    text: "If you don’t like your destiny, don’t accept it. Instead, have the courage to change it the way you want it to be.",
    who: "Naruto Uzumaki",
    from: "Naruto",
  },
  {
    text: "The last ones standing are the victors. Only the strongest. If you want to be the last one standing, become strong.",
    who: "Tobio Kageyama",
    from: "Haikyu!!",
  },
  {
    text: "You need to accept the fact that you’re not the best and have all the will to strive to be better than anyone you face.",
    who: "Roronoa Zoro",
    from: "One Piece",
  },
  {
    text: "It’s not always possible to do what we want to do, but it’s important to believe in something before you actually do it.",
    who: "Might Guy",
    from: "Naruto",
  },
  {
    text: "Fear is not evil. It tells you what your weakness is. And once you know your weakness, you can become stronger as well as kinder.",
    who: "Gildarts Clive",
    from: "Fairy Tail",
  },
];

/** "Rock Lee · Naruto", or just the name when that says it all. */
export const quoteCredit = ({ who, from }: WaitQuote) => (from && from !== who ? `${who} · ${from}` : who);
