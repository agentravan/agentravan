/**
 * Date-aware greeting engine for the campus gate.
 *
 * - Festivals / jayantis are matched by exact ISO date. Lunar (tithi-based)
 *   dates change every year, so they are listed per year. Fixed national days
 *   repeat every year by MM-DD.
 * - On a normal day the gate shows a time-of-day greeting plus a daily thought
 *   from the Bhagavad Gita or the Ramayan, rotated by day of the year.
 *
 * Sources for 2026 lunar dates: central government holiday list (Ram Navami,
 * Holi, Dussehra, Diwali) and Drik Panchang (Hanuman Jayanti, Gita Jayanti).
 * Add next year's lunar dates to LUNAR_FESTIVALS before each session.
 */

export type FestivalTheme = "saffron" | "diya" | "tricolour" | "spring" | "peacock";

export interface Festival {
  key: string;
  name: string;
  hindi?: string;
  greeting: string;
  message: string;
  theme: FestivalTheme;
  kind: "festival" | "jayanti" | "national";
}

type FestivalDef = Omit<Festival, "key">;

/** Fixed-date observances, repeat every year (MM-DD). */
const FIXED: Record<string, FestivalDef> = {
  "01-26": {
    name: "Republic Day",
    hindi: "गणतंत्र दिवस",
    greeting: "Happy Republic Day",
    message: "Saluting the Constitution of India. Flag hoisting at 8:00 AM on the main ground.",
    theme: "tricolour",
    kind: "national",
  },
  "08-15": {
    name: "Independence Day",
    hindi: "स्वतंत्रता दिवस",
    greeting: "Happy Independence Day",
    message: "Jai Hind. Flag hoisting at 8:00 AM, followed by the cultural programme.",
    theme: "tricolour",
    kind: "national",
  },
  "09-05": {
    name: "Teachers' Day",
    hindi: "शिक्षक दिवस",
    greeting: "Happy Teachers' Day",
    message: "Guru Brahma, Guru Vishnu. Thank you to every teacher who shapes our children.",
    theme: "saffron",
    kind: "national",
  },
  "10-02": {
    name: "Gandhi Jayanti",
    hindi: "गांधी जयंती",
    greeting: "Gandhi Jayanti greetings",
    message: "Remembering Bapu: truth, non-violence and Swachhata. Campus cleanliness drive today.",
    theme: "spring",
    kind: "jayanti",
  },
  "11-14": {
    name: "Children's Day",
    hindi: "बाल दिवस",
    greeting: "Happy Children's Day",
    message: "Today the school belongs to our students. Teachers' performance at 11:00 AM.",
    theme: "spring",
    kind: "national",
  },
};

/** Lunar-calendar festivals, listed per year (YYYY-MM-DD). */
const LUNAR_FESTIVALS: Record<string, FestivalDef> = {
  "2026-01-14": {
    name: "Makar Sankranti",
    hindi: "मकर संक्रांति",
    greeting: "Happy Makar Sankranti",
    message: "May the sun's northward journey bring warmth and new beginnings. Til-gud ghya, god god bola.",
    theme: "spring",
    kind: "festival",
  },
  "2026-03-04": {
    name: "Holi",
    hindi: "होली",
    greeting: "Happy Holi",
    message: "Wishing every family a safe, colourful Holi. Please choose natural, skin-safe colours.",
    theme: "spring",
    kind: "festival",
  },
  "2026-03-26": {
    name: "Ram Navami",
    hindi: "राम नवमी",
    greeting: "Shubh Ram Navami",
    message: "Celebrating the birth of Shri Ram, maryada purushottam. May we live by dharma and duty.",
    theme: "saffron",
    kind: "jayanti",
  },
  "2026-04-02": {
    name: "Hanuman Jayanti",
    hindi: "हनुमान जयंती",
    greeting: "Hanuman Jayanti ki shubhkamnayein",
    message: "Strength, devotion and fearless service. Jai Bajrangbali.",
    theme: "saffron",
    kind: "jayanti",
  },
  "2026-07-29": {
    name: "Guru Purnima",
    hindi: "गुरु पूर्णिमा",
    greeting: "Guru Purnima pranam",
    message: "Bowing to every guru. Students will honour their teachers in the morning assembly.",
    theme: "saffron",
    kind: "festival",
  },
  "2026-09-04": {
    name: "Janmashtami",
    hindi: "जन्माष्टमी",
    greeting: "Happy Janmashtami",
    message: "Celebrating the birth of Shri Krishna. Primary wing Krishna-Radha dress-up at 10:00 AM.",
    theme: "peacock",
    kind: "jayanti",
  },
  "2026-10-20": {
    name: "Dussehra",
    hindi: "विजयादशमी",
    greeting: "Happy Vijayadashami",
    message: "Victory of good over evil. May every child conquer fear and laziness this year.",
    theme: "saffron",
    kind: "festival",
  },
  "2026-11-08": {
    name: "Diwali",
    hindi: "दीपावली",
    greeting: "Shubh Deepawali",
    message: "May the light of the diyas bring wisdom, health and prosperity to every family.",
    theme: "diya",
    kind: "festival",
  },
  "2026-12-20": {
    name: "Gita Jayanti",
    hindi: "गीता जयंती",
    greeting: "Gita Jayanti greetings",
    message: "The day Shri Krishna gave the Bhagavad Gita to Arjuna. Shloka recitation in assembly.",
    theme: "saffron",
    kind: "jayanti",
  },
};

export function festivalFor(isoDate: string): Festival | null {
  const lunar = LUNAR_FESTIVALS[isoDate];
  if (lunar) return { key: isoDate, ...lunar };
  const fixed = FIXED[isoDate.slice(5)];
  if (fixed) return { key: isoDate, ...fixed };
  return null;
}

/** Every known festival in a year, for the simulator. */
export function festivalsInYear(year: number): { date: string; festival: Festival }[] {
  const out: { date: string; festival: Festival }[] = [];
  for (const [d, f] of Object.entries(LUNAR_FESTIVALS)) if (d.startsWith(String(year))) out.push({ date: d, festival: { key: d, ...f } });
  for (const [md, f] of Object.entries(FIXED)) out.push({ date: `${year}-${md}`, festival: { key: `${year}-${md}`, ...f } });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/* ------------------------------------------------------------------ */
/* Daily thoughts                                                      */
/* ------------------------------------------------------------------ */

export interface Thought {
  source: "Bhagavad Gita" | "Valmiki Ramayan" | "Ramcharitmanas";
  ref: string;
  original: string;
  transliteration: string;
  meaning: string;
  takeaway: string;
}

export const THOUGHTS: Thought[] = [
  {
    source: "Bhagavad Gita",
    ref: "Chapter 2, Verse 47",
    original: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन",
    transliteration: "karmaṇy evādhikāras te mā phaleṣu kadācana",
    meaning: "You have a right to your actions, never to their fruits.",
    takeaway: "Prepare fully for the test. The marks will follow the effort, not the worry.",
  },
  {
    source: "Bhagavad Gita",
    ref: "Chapter 6, Verse 5",
    original: "उद्धरेदात्मनात्मानं नात्मानमवसादयेत्",
    transliteration: "uddhared ātmanātmānaṁ nātmānam avasādayet",
    meaning: "Lift yourself by your own effort; do not let yourself sink.",
    takeaway: "One bad day is not a bad year. Start the next chapter today.",
  },
  {
    source: "Bhagavad Gita",
    ref: "Chapter 4, Verse 38",
    original: "न हि ज्ञानेन सदृशं पवित्रमिह विद्यते",
    transliteration: "na hi jñānena sadṛśaṁ pavitram iha vidyate",
    meaning: "In this world there is nothing as purifying as knowledge.",
    takeaway: "Read ten pages beyond the syllabus this week.",
  },
  {
    source: "Bhagavad Gita",
    ref: "Chapter 3, Verse 21",
    original: "यद्यदाचरति श्रेष्ठस्तत्तदेवेतरो जनः",
    transliteration: "yad yad ācarati śreṣṭhas tat tad evetaro janaḥ",
    meaning: "Whatever a leader does, others follow.",
    takeaway: "Seniors and teachers: children copy what we do, not what we say.",
  },
  {
    source: "Bhagavad Gita",
    ref: "Chapter 6, Verse 17",
    original: "युक्ताहारविहारस्य युक्तचेष्टस्य कर्मसु",
    transliteration: "yuktāhāra-vihārasya yukta-ceṣṭasya karmasu",
    meaning: "Yoga removes sorrow for one who is balanced in food, rest, work and sleep.",
    takeaway: "Sleep on time before exams. Balance beats all-nighters.",
  },
  {
    source: "Bhagavad Gita",
    ref: "Chapter 4, Verse 34",
    original: "तद्विद्धि प्रणिपातेन परिप्रश्नेन सेवया",
    transliteration: "tad viddhi praṇipātena paripraśnena sevayā",
    meaning: "Learn the truth by humility, by sincere questioning and by service.",
    takeaway: "Ask your teacher one good question in class today.",
  },
  {
    source: "Bhagavad Gita",
    ref: "Chapter 2, Verse 48",
    original: "समत्वं योग उच्यते",
    transliteration: "samatvaṁ yoga ucyate",
    meaning: "Evenness of mind in success and failure is called yoga.",
    takeaway: "Celebrate a good result calmly; learn from a poor one calmly.",
  },
  {
    source: "Bhagavad Gita",
    ref: "Chapter 6, Verse 26",
    original: "यतो यतो निश्चरति मनश्चञ्चलमस्थिरम्",
    transliteration: "yato yato niścarati manaś cañcalam asthiram",
    meaning: "Wherever the restless mind wanders, bring it back under control.",
    takeaway: "Phone away during study time. Bring attention back, gently, every time.",
  },
  {
    source: "Valmiki Ramayan",
    ref: "Sundara Kanda",
    original: "अनिर्वेदः श्रियो मूलम्",
    transliteration: "anirvedaḥ śriyo mūlam",
    meaning: "Not losing heart is the root of success. (Hanuman, searching for Sita)",
    takeaway: "Hanuman did not give up after the first search failed. Neither should we.",
  },
  {
    source: "Valmiki Ramayan",
    ref: "Kishkindha Kanda",
    original: "उत्साहो बलवानार्य नास्त्युत्साहात्परं बलम्",
    transliteration: "utsāho balavān ārya nāsty utsāhāt paraṁ balam",
    meaning: "Enthusiasm is strength; there is no strength greater than enthusiasm. (Lakshmana to Rama)",
    takeaway: "Start the day with energy. Effort with enthusiasm makes hard things possible.",
  },
  {
    source: "Ramcharitmanas",
    ref: "Uttar Kand (Tulsidas)",
    original: "परहित सरिस धरम नहिं भाई",
    transliteration: "parahita sarisa dharama nahiṁ bhāī",
    meaning: "There is no dharma equal to doing good for others.",
    takeaway: "Help one classmate today: notes, a lunch share or a kind word.",
  },
  {
    source: "Ramcharitmanas",
    ref: "Aranya Kand (Tulsidas)",
    original: "धीरज धर्म मित्र अरु नारी, आपद काल परिखिअहिं चारी",
    transliteration: "dhīraja dharma mitra aru nārī, āpada kāla parikhiahiṁ cārī",
    meaning: "Patience, duty, friends and family are truly tested in hard times.",
    takeaway: "Stand by a friend who is struggling. That is real friendship.",
  },
];

export function dayOfYear(iso: string): number {
  const d = Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  const start = Date.UTC(+iso.slice(0, 4), 0, 1);
  return Math.floor((d - start) / 86_400_000);
}

export type ThoughtSource = "both" | "gita" | "ramayan";

export function thoughtFor(iso: string, source: ThoughtSource = "both"): Thought {
  const pool = THOUGHTS.filter((t) =>
    source === "both" ? true : source === "gita" ? t.source === "Bhagavad Gita" : t.source !== "Bhagavad Gita",
  );
  return pool[dayOfYear(iso) % pool.length]!;
}

export function timeGreeting(hour: number): { en: string; hi: string } {
  if (hour < 12) return { en: "Good Morning", hi: "सुप्रभात" };
  if (hour < 17) return { en: "Good Afternoon", hi: "नमस्कार" };
  return { en: "Good Evening", hi: "शुभ संध्या" };
}

/** Local (device) date as YYYY-MM-DD. */
export function localISODate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export interface GateContext {
  date: string;
  festival: Festival | null;
  thought: Thought | null;
  greeting: { en: string; hi: string };
}

export function buildGateContext(
  date: string,
  hour: number,
  settings: { festivalThemes: boolean; dailyThoughts: boolean; thoughtSource: ThoughtSource },
): GateContext {
  const festival = settings.festivalThemes ? festivalFor(date) : null;
  return {
    date,
    festival,
    thought: !festival && settings.dailyThoughts ? thoughtFor(date, settings.thoughtSource) : null,
    greeting: timeGreeting(hour),
  };
}
