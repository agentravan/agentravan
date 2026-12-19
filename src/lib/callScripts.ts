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
