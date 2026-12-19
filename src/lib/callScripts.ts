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
