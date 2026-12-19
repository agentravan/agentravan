/** AI calling: purposes, languages and editable script templates (no secrets, shared by UI and server). */

export const CALL_PURPOSES = [
  { key: "fee_late", label: "Fee late (reminder)" },
  { key: "fee_due_soon", label: "Fee due soon (advance reminder)" },
  { key: "absent", label: "Child absent today" },
  { key: "ptm", label: "Parent-teacher meeting" },
  { key: "admission_followup", label: "Admission enquiry follow-up" },
  { key: "event", label: "School event / holiday notice" },
  { key: "exam", label: "Exam schedule reminder" },
] as const;
export type CallPurpose = (typeof CALL_PURPOSES)[number]["key"];

export const CALL_LANGS = [
  { key: "hinglish", label: "Hinglish" },
  { key: "hindi", label: "Hindi" },
  { key: "english", label: "English" },
] as const;
export type CallLang = (typeof CALL_LANGS)[number]["key"];

export interface CallVars {
  school: string;
  parent: string;
  student: string;
  cls: string;
  amount: string;
  dueDate: string;
  date: string;
}

type Tpl = (v: CallVars) => string;
const T: Record<CallPurpose, Record<CallLang, Tpl>> = {
  fee_late: {
    hinglish: (v) =>
      `Namaste ${v.parent} ji, main ${v.school} se AI assistant bol rahi hoon. ${v.student} (Class ${v.cls}) ki fee ${v.amount} ${v.dueDate} se pending hai. Kya aap is hafte payment kar payenge? Aap UPI link se turant pay kar sakte hain, jo hum WhatsApp par bhej denge. Agar koi pareshani hai to bataiye, main accounts team se baat karwa doongi. Dhanyavaad.`,
    hindi: (v) =>
      `नमस्ते ${v.parent} जी, मैं ${v.school} से बोल रही हूँ। ${v.student} (कक्षा ${v.cls}) की फ़ीस ${v.amount} ${v.dueDate} से बकाया है। क्या आप इस सप्ताह भुगतान कर पाएँगे? हम आपको व्हाट्सऐप पर UPI लिंक भेज देंगे। कोई समस्या हो तो बताइए, हम लेखा विभाग से बात करवा देंगे। धन्यवाद।`,
    english: (v) =>
      `Hello ${v.parent}, this is the AI assistant calling from ${v.school}. The fee of ${v.amount} for ${v.student} (Class ${v.cls}) has been pending since ${v.dueDate}. Will you be able to pay this week? We can send a UPI payment link on WhatsApp. If there is any difficulty, I can connect you to our accounts team. Thank you.`,
  },
  fee_due_soon: {
    hinglish: (v) =>
      `Namaste ${v.parent} ji, ${v.school} se ek chhota sa reminder. ${v.student} ki agli fee ${v.amount} ${v.dueDate} tak due hai. Time par payment karne se late fee nahi lagegi. UPI link WhatsApp par bhej rahe hain. Dhanyavaad.`,
    hindi: (v) =>
      `नमस्ते ${v.parent} जी, ${v.school} की ओर से याद दिलाना है कि ${v.student} की अगली फ़ीस ${v.amount} ${v.dueDate} तक देय है। समय पर भुगतान करने से विलंब शुल्क नहीं लगेगा। धन्यवाद।`,
    english: (v) =>
      `Hello ${v.parent}, a quick reminder from ${v.school}: the next fee of ${v.amount} for ${v.student} is due by ${v.dueDate}. Paying on time avoids a late fee. We are sending the UPI link on WhatsApp. Thank you.`,
  },
  absent: {
    hinglish: (v) =>
      `Namaste ${v.parent} ji, ${v.school} se call hai. ${v.student} (Class ${v.cls}) aaj ${v.date} ko school nahi aaye. Sab theek hai na? Agar chhutti thi to kripya class teacher ko bata dijiye. Dhanyavaad.`,
    hindi: (v) =>
      `नमस्ते ${v.parent} जी, ${v.school} से फ़ोन है। ${v.student} (कक्षा ${v.cls}) आज ${v.date} को विद्यालय नहीं आए। सब ठीक है? छुट्टी हो तो कृपया कक्षा शिक्षक को सूचित करें। धन्यवाद।`,
    english: (v) =>
      `Hello ${v.parent}, this is ${v.school}. ${v.student} (Class ${v.cls}) was absent today, ${v.date}. We hope all is well. If it was a planned leave, please inform the class teacher. Thank you.`,
  },
  ptm: {
    hinglish: (v) =>
      `Namaste ${v.parent} ji, ${v.school} mein ${v.date} ko parent-teacher meeting hai, subah 9 se 12 baje tak. ${v.student} ki progress par baat hogi. Kya aap aa payenge? Haan ke liye 1 dabaiye, nahi ke liye 2. Dhanyavaad.`,
    hindi: (v) =>
      `नमस्ते ${v.parent} जी, ${v.school} में ${v.date} को अभिभावक-शिक्षक बैठक है, सुबह 9 से 12 बजे तक। ${v.student} की प्रगति पर चर्चा होगी। क्या आप आ पाएँगे? धन्यवाद।`,
    english: (v) =>
      `Hello ${v.parent}, ${v.school} has a parent-teacher meeting on ${v.date}, 9 AM to 12 noon, to discuss ${v.student}'s progress. Will you be able to attend? Press 1 for yes, 2 for no. Thank you.`,
  },
  admission_followup: {
    hinglish: (v) =>
      `Namaste ${v.parent} ji, ${v.school} se bol rahe hain. Aapne admission ke baare mein enquiry ki thi. Kya aap school visit karna chahenge? Hum aapke liye campus tour aur free counselling book kar sakte hain. Kaun sa din theek rahega?`,
    hindi: (v) =>
      `नमस्ते ${v.parent} जी, ${v.school} से बोल रहे हैं। आपने प्रवेश के बारे में पूछताछ की थी। क्या आप विद्यालय देखने आना चाहेंगे? हम कैंपस टूर बुक कर सकते हैं। कौन सा दिन ठीक रहेगा?`,
    english: (v) =>
      `Hello ${v.parent}, this is ${v.school}. You had enquired about admission. Would you like to visit the campus? We can book a campus tour and a free counselling session. Which day suits you?`,
  },
  event: {
    hinglish: (v) =>
      `Namaste ${v.parent} ji, ${v.school} se suchna: ${v.date} ko school mein annual function hai. ${v.student} bhi perform kar rahe hain. Aap sadar aamantrit hain. Dhanyavaad.`,
    hindi: (v) =>
      `नमस्ते ${v.parent} जी, ${v.school} की ओर से सूचना: ${v.date} को विद्यालय में वार्षिकोत्सव है। आप सादर आमंत्रित हैं। धन्यवाद।`,
    english: (v) =>
      `Hello ${v.parent}, an update from ${v.school}: our annual function is on ${v.date}, and ${v.student} is performing. You are warmly invited. Thank you.`,
  },
  exam: {
    hinglish: (v) =>
      `Namaste ${v.parent} ji, ${v.school} se reminder. ${v.student} (Class ${v.cls}) ke exams ${v.date} se shuru ho rahe hain. Date sheet WhatsApp par bhej di gayi hai. Kripya admit card aur stationery taiyaar rakhein. Dhanyavaad.`,
    hindi: (v) =>
      `नमस्ते ${v.parent} जी, ${v.school} की ओर से याद दिलाना है कि ${v.student} (कक्षा ${v.cls}) की परीक्षाएँ ${v.date} से शुरू हो रही हैं। तिथि-पत्र व्हाट्सऐप पर भेज दिया गया है। धन्यवाद।`,
    english: (v) =>
      `Hello ${v.parent}, a reminder from ${v.school}: exams for ${v.student} (Class ${v.cls}) start on ${v.date}. The date sheet has been sent on WhatsApp. Please keep the admit card and stationery ready. Thank you.`,
  },
};

export function callScript(purpose: CallPurpose, lang: CallLang, v: CallVars): string {
  return T[purpose][lang](v);
}

/* ------------------------------------------------------------------ */
/* Browser call preview: the parent's quick replies and the AI's answer */
/* ------------------------------------------------------------------ */

export type ReplyKind = "yes" | "later" | "human";
export interface Reply {
  kind: ReplyKind;
  parent: string;
  ai: string;
  outcome: string;
}

const YES_PARENT: Record<CallPurpose, Record<CallLang, string>> = {
  fee_late: { hinglish: "Haan ji, kal tak pay kar dunga.", hindi: "हाँ जी, कल तक भुगतान कर दूँगा।", english: "Yes, I will pay by tomorrow." },
  fee_due_soon: { hinglish: "Theek hai, time par kar denge.", hindi: "ठीक है, समय पर कर देंगे।", english: "Okay, we will pay on time." },
  absent: { hinglish: "Haan, bachcha bimaar hai, kal aayega.", hindi: "हाँ, बच्चा बीमार है, कल आएगा।", english: "Yes, the child is unwell and will come tomorrow." },
  ptm: { hinglish: "Haan, main aa jaunga.", hindi: "हाँ, मैं आ जाऊँगा।", english: "Yes, I will attend." },
  admission_followup: { hinglish: "Haan, Saturday ko aa sakte hain.", hindi: "हाँ, शनिवार को आ सकते हैं।", english: "Yes, we can come on Saturday." },
  event: { hinglish: "Zaroor aayenge, dhanyavaad.", hindi: "ज़रूर आएँगे, धन्यवाद।", english: "We will definitely come, thank you." },
  exam: { hinglish: "Theek hai, taiyaari kar rahe hain.", hindi: "ठीक है, तैयारी कर रहे हैं।", english: "Okay, we are preparing." },
};
const YES_OUTCOME: Record<CallPurpose, string> = {
  fee_late: "Promise to pay by tomorrow • UPI link sent on WhatsApp",
  fee_due_soon: "Will pay on time • reminder scheduled 2 days before due date",
  absent: "Leave reason: unwell • class teacher informed",
  ptm: "Attending PTM • added to the meeting list",
  admission_followup: "Campus visit booked for Saturday • Front Office notified",
  event: "Attending annual function • count updated",
  exam: "Reminder acknowledged",
};

const AI: Record<ReplyKind, Record<CallLang, string>> = {
  yes: {
    hinglish: "Bahut dhanyavaad! Maine note kar liya hai aur details WhatsApp par bhej di hain. Aapka din shubh ho.",
    hindi: "बहुत धन्यवाद! मैंने नोट कर लिया है और विवरण व्हाट्सऐप पर भेज दिया है। आपका दिन शुभ हो।",
    english: "Thank you so much! I have noted it and sent the details on WhatsApp. Have a good day.",
  },
  later: {
    hinglish: "Koi baat nahi. Main aapko 3 din baad dobara yaad dila doongi. Agar kisht mein dena ho to bataiye, school se baat karwa doongi.",
    hindi: "कोई बात नहीं। मैं तीन दिन बाद फिर याद दिला दूँगी। किश्तों में देना हो तो बताइए, विद्यालय से बात करवा दूँगी।",
    english: "No problem. I will remind you again in 3 days. If you would like to pay in instalments, I can connect you to the school.",
  },
  human: {
    hinglish: "Bilkul. Main abhi aapki call school ke accounts office ko transfer kar rahi hoon. Kripya line par bane rahiye.",
    hindi: "बिल्कुल। मैं अभी आपकी कॉल विद्यालय के कार्यालय को ट्रांसफ़र कर रही हूँ। कृपया लाइन पर बने रहिए।",
    english: "Of course. I am transferring your call to the school office now. Please stay on the line.",
  },
};
const LATER_PARENT: Record<CallLang, string> = {
  hinglish: "Abhi thoda time chahiye, baad mein karta hoon.",
  hindi: "अभी थोड़ा समय चाहिए, बाद में करता हूँ।",
  english: "I need a little time, I will do it later.",
};
const HUMAN_PARENT: Record<CallLang, string> = {
  hinglish: "Kisi insaan se baat karwa dijiye.",
  hindi: "किसी व्यक्ति से बात करवा दीजिए।",
  english: "Please connect me to a person.",
};

export function replies(purpose: CallPurpose, lang: CallLang): Reply[] {
  return [
    { kind: "yes", parent: YES_PARENT[purpose][lang], ai: AI.yes[lang], outcome: YES_OUTCOME[purpose] },
    { kind: "later", parent: LATER_PARENT[lang], ai: AI.later[lang], outcome: "Needs more time • follow-up call scheduled in 3 days" },
    { kind: "human", parent: HUMAN_PARENT[lang], ai: AI.human[lang], outcome: "Asked for a person • transferred to the school office" },
  ];
}

/** Speech voice language for the browser preview. Hinglish reads best with an Indian English voice. */
export const SPEECH_LANG: Record<CallLang, string> = { hinglish: "en-IN", hindi: "hi-IN", english: "en-IN" };

/* ------------------------------------------------------------------ */
/* Live voice demo: what the parent said -> intent -> the AI's answer   */
/* ------------------------------------------------------------------ */

export type Intent = "yes" | "later" | "paid" | "human" | "busy" | "wrong" | "bye" | "other";

const KEYWORDS: [Intent, RegExp][] = [
  ["wrong", /(wrong number|galat number|गलत नंबर|kaun|कौन)/i],
  ["paid", /(already paid|pay kar diya|de diya|jama kar|bhar diya|kar diya hai|दे दिया|जमा कर|भर दिया|कर दिया)/i],
  ["human", /(insaan|human|person|office|principal|teacher se|baat karwa|manager|इंसान|व्यक्ति|ऑफिस|बात करवा)/i],
  ["busy", /(busy|meeting|drive|driving|baad mein call|later call|call back|व्यस्त|बाद में कॉल)/i],
  ["later", /(baad|time chahiye|abhi nahi|paise nahi|next week|agle|kisht|installment|instalment|later|बाद|समय|अभी नहीं|पैसे नहीं|किश्त)/i],
  ["bye", /(bye|bas itna|that's all|thats all|nothing else|aur kuch nahi|बस|और कुछ नहीं|अलविदा)/i],
  ["yes", /(haan|haa|ha ji|ok|okay|theek|thik|zaroor|jarur|kar dunga|kar denge|kar dungi|aa jaunga|aayenge|yes|sure|done|sahi|हाँ|हां|ठीक|ज़रूर|जरूर|कर दूँगा|कर देंगे|आ जाऊँगा|आएंगे)/i],
];

export function detectIntent(text: string): Intent {
  for (const [intent, re] of KEYWORDS) if (re.test(text)) return intent;
  return "other";
}

const LIVE_AI: Record<Intent, Record<CallLang, string>> = {
  yes: AI.yes,
  later: AI.later,
  human: AI.human,
  paid: {
    hinglish: "Oh, dhanyavaad! Kripya payment ki receipt ya UPI screenshot WhatsApp par bhej dijiye, office check karke record update kar dega. Aur kuch madad chahiye?",
    hindi: "धन्यवाद! कृपया भुगतान की रसीद व्हाट्सऐप पर भेज दीजिए, कार्यालय जाँच कर रिकॉर्ड ठीक कर देगा। और कुछ सहायता चाहिए?",
    english: "Thank you! Please share the payment receipt on WhatsApp and the office will update the record. Anything else I can help with?",
  },
  busy: {
    hinglish: "Koi baat nahi ji. Aapko kis time call karun, shaam 6 baje theek rahega?",
    hindi: "कोई बात नहीं जी। आपको किस समय कॉल करूँ, शाम 6 बजे ठीक रहेगा?",
    english: "No problem. What time should I call back, would 6 PM work?",
  },
  wrong: {
    hinglish: "Maaf kijiye, shayad galat number lag gaya. Aapka din shubh ho.",
    hindi: "क्षमा कीजिए, शायद गलत नंबर लग गया। आपका दिन शुभ हो।",
    english: "Sorry, this seems to be the wrong number. Have a good day.",
  },
  bye: {
    hinglish: "Bahut dhanyavaad ji, aapka samay dene ke liye. Namaste!",
    hindi: "आपका समय देने के लिए बहुत धन्यवाद। नमस्ते!",
    english: "Thank you so much for your time. Goodbye!",
  },
  other: {
    hinglish: "Ji, maine note kar liya. Iska detail school office aaj aapko call karke bata dega. Kya aap is hafte payment ya visit kar payenge?",
    hindi: "जी, मैंने नोट कर लिया। इसका विवरण विद्यालय कार्यालय आज आपको फ़ोन करके बता देगा। क्या आप इस सप्ताह कर पाएँगे?",
    english: "Noted. The school office will call you today with the details. Will you be able to do it this week?",
  },
};

const LIVE_OUTCOME: Record<Exclude<Intent, "yes">, string> = {
  later: "Needs more time • follow-up call scheduled in 3 days",
  paid: "Says already paid • asked for receipt on WhatsApp, accounts to verify",
  human: "Asked for a person • office callback requested",
  busy: "Busy • callback requested for 6 PM",
  wrong: "Wrong number • marked for correction",
  bye: "Call closed politely",
  other: "Question noted • office to call back today",
};

/** The AI's reply to one thing the parent said, whether the call should end, and the logged outcome. */
export function liveReply(purpose: CallPurpose, lang: CallLang, intent: Intent): { ai: string; end: boolean; outcome: string } {
  const end = intent === "yes" || intent === "wrong" || intent === "bye" || intent === "human" || intent === "later";
  return { ai: LIVE_AI[intent][lang], end, outcome: intent === "yes" ? YES_OUTCOME[purpose] : LIVE_OUTCOME[intent] };
}

/* ------------------------------------------------------------------ */
/* Human-style call flow: greet and confirm, then the reason, then ask  */
/* ------------------------------------------------------------------ */

export interface CallFlow {
  greet: string;
  intro: string[];
  ask: string;
  confirmReplies: { yes: string; wrong: string };
  wrongReply: string;
}

type FlowTpl = (v: CallVars) => { intro: string[]; ask: string };
const FLOW: Record<CallPurpose, Record<CallLang, FlowTpl>> = {
  fee_late: {
    hinglish: (v) => ({ intro: [`Achha ji, dhanyavaad.`, `Main ${v.student} ki fees ke baare mein call kar rahi thi.`, `Unki ${v.amount} ki fees ${v.dueDate} se pending hai.`], ask: `Kya aap is hafte payment kar payenge?` }),
    hindi: (v) => ({ intro: [`जी, धन्यवाद।`, `मैं ${v.student} की फ़ीस के बारे में फ़ोन कर रही थी।`, `उनकी ${v.amount} की फ़ीस ${v.dueDate} से बाकी है।`], ask: `क्या आप इस सप्ताह भुगतान कर पाएँगे?` }),
    english: (v) => ({ intro: [`Thank you.`, `I'm calling about ${v.student}'s school fee.`, `${v.amount} has been pending since ${v.dueDate}.`], ask: `Would you be able to pay this week?` }),
  },
  fee_due_soon: {
    hinglish: (v) => ({ intro: [`Achha ji, dhanyavaad.`, `Bas ek chhota sa reminder tha.`, `${v.student} ki agli fees ${v.amount}, ${v.dueDate} tak deni hai.`], ask: `Kya main aapko UPI link WhatsApp par bhej doon?` }),
    hindi: (v) => ({ intro: [`जी, धन्यवाद।`, `बस एक छोटा सा अनुस्मारक था।`, `${v.student} की अगली फ़ीस ${v.amount}, ${v.dueDate} तक देनी है।`], ask: `क्या मैं आपको भुगतान लिंक व्हाट्सऐप पर भेज दूँ?` }),
    english: (v) => ({ intro: [`Thank you.`, `Just a quick reminder.`, `${v.student}'s next fee of ${v.amount} is due by ${v.dueDate}.`], ask: `Shall I send the UPI link on WhatsApp?` }),
  },
  absent: {
    hinglish: (v) => ({ intro: [`Achha ji, dhanyavaad.`, `${v.student} aaj school nahi aaye.`], ask: `Sab theek hai na? Kya woh kal aa jayenge?` }),
    hindi: (v) => ({ intro: [`जी, धन्यवाद।`, `${v.student} आज विद्यालय नहीं आए।`], ask: `सब ठीक है न? क्या वे कल आएँगे?` }),
    english: (v) => ({ intro: [`Thank you.`, `${v.student} was absent from school today.`], ask: `Is everything alright? Will they come tomorrow?` }),
  },
  ptm: {
    hinglish: (v) => ({ intro: [`Achha ji, dhanyavaad.`, `${v.date} ko school mein parent-teacher meeting hai.`, `Subah 9 se 12 baje tak, ${v.student} ki progress par baat hogi.`], ask: `Kya aap aa payenge?` }),
    hindi: (v) => ({ intro: [`जी, धन्यवाद।`, `${v.date} को विद्यालय में अभिभावक-शिक्षक बैठक है।`, `सुबह 9 से 12 बजे तक।`], ask: `क्या आप आ पाएँगे?` }),
    english: (v) => ({ intro: [`Thank you.`, `There's a parent-teacher meeting on ${v.date}.`, `It's from 9 to 12, about ${v.student}'s progress.`], ask: `Will you be able to come?` }),
  },
  admission_followup: {
    hinglish: () => ({ intro: [`Achha ji, dhanyavaad.`, `Aapne admission ke liye enquiry ki thi.`], ask: `Kya aap ek baar campus dekhne aana chahenge?` }),
    hindi: () => ({ intro: [`जी, धन्यवाद।`, `आपने प्रवेश के लिए पूछताछ की थी।`], ask: `क्या आप एक बार विद्यालय देखने आना चाहेंगे?` }),
    english: () => ({ intro: [`Thank you.`, `You had enquired about admission.`], ask: `Would you like to visit the campus once?` }),
  },
  event: {
    hinglish: (v) => ({ intro: [`Achha ji, dhanyavaad.`, `${v.date} ko school ka annual function hai.`, `${v.student} bhi perform kar rahe hain.`], ask: `Kya aap aayenge?` }),
    hindi: (v) => ({ intro: [`जी, धन्यवाद।`, `${v.date} को विद्यालय का वार्षिकोत्सव है।`], ask: `क्या आप आएँगे?` }),
    english: (v) => ({ intro: [`Thank you.`, `Our annual function is on ${v.date}.`, `${v.student} is performing.`], ask: `Will you be able to come?` }),
  },
  exam: {
    hinglish: (v) => ({ intro: [`Achha ji, dhanyavaad.`, `${v.student} ke exams ${v.date} se shuru ho rahe hain.`, `Date sheet WhatsApp par bhej di hai.`], ask: `Kya aapko date sheet mil gayi?` }),
    hindi: (v) => ({ intro: [`जी, धन्यवाद।`, `${v.student} की परीक्षाएँ ${v.date} से शुरू हो रही हैं।`], ask: `क्या आपको तिथि-पत्र मिल गया?` }),
    english: (v) => ({ intro: [`Thank you.`, `${v.student}'s exams start on ${v.date}.`, `The date sheet is on WhatsApp.`], ask: `Have you received it?` }),
  },
};

const GREET: Record<CallLang, (v: CallVars) => string> = {
  hinglish: (v) => `Namaste ji! Main Neha bol rahi hoon, ${v.school} se. Kya meri baat ${v.parent} ji se ho rahi hai?`,
  hindi: (v) => `नमस्ते जी! मैं नेहा बोल रही हूँ, ${v.school} से। क्या मेरी बात ${v.parent} जी से हो रही है?`,
  english: (v) => `Hello! This is Neha from ${v.school}. Am I speaking with ${v.parent}?`,
};
const CONFIRM_REPLIES: Record<CallLang, { yes: string; wrong: string }> = {
  hinglish: { yes: "Haan ji, bol raha hoon.", wrong: "Nahi, galat number hai." },
  hindi: { yes: "हाँ जी, बोल रहा हूँ।", wrong: "नहीं, गलत नंबर है।" },
  english: { yes: "Yes, speaking.", wrong: "No, wrong number." },
};

/** Splits an edited script into short spoken pieces. */
export function toSentences(text: string): string[] {
  return text
    .split(/(?<=[.?!।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function callFlow(purpose: CallPurpose, lang: CallLang, v: CallVars, customScript?: string): CallFlow {
  const f = FLOW[purpose][lang](v);
  return {
    greet: GREET[lang](v),
    intro: customScript ? toSentences(customScript) : f.intro,
    ask: f.ask,
    confirmReplies: CONFIRM_REPLIES[lang],
    wrongReply: LIVE_AI.wrong[lang],
  };
}
