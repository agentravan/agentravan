import type {
  AttendanceSheet,
  Bus,
  Circular,
  Concession,
  ConsentRecord,
  Department,
  Expense,
  FeeHead,
  GatePass,
  Homework,
  InstalmentRequest,
  MessageLog,
  Payment,
  PaymentMode,
  Quarter,
  ReminderStep,
  SafetyEvent,
  Student,
} from "./types";

/* ------------------------------------------------------------------ */
/* School profile                                                      */
/* ------------------------------------------------------------------ */

/** Fixed demo clock so every status and ageing label is reproducible. */
export const DEMO_TODAY = "2026-12-15";
export const SESSION = "2026-27";

export const SCHOOL = {
  name: "Shri Vidya Niketan Public School",
  short: "SVN",
  trust: "Shri Vidya Niketan Educational Trust",
  city: "Indore, Madhya Pradesh",
  board: "CBSE",
  affiliationNo: "1031468",
  schoolCode: "50417",
  address: "Plot 14, Scheme No. 78, Vijay Nagar, Indore 452010",
  upiVpa: "svnps.fees@icici",
  bankLedger: "ICICI Bank – Fee Collection A/c",
  cashLedger: "Cash",
  principal: "Dr. Meenakshi Raghuvanshi",
  trustee: "Shri Anil Khandelwal",
  accountant: "Pradeep Joshi",
  phone: "+91 731 404 2210",
} as const;

export const QUARTERS: { q: Quarter; label: string; due: string; share: number }[] = [
  { q: "Q1", label: "Apr–Jun", due: "2026-04-10", share: 0.25 },
  { q: "Q2", label: "Jul–Sep", due: "2026-07-10", share: 0.25 },
  { q: "Q3", label: "Oct–Dec", due: "2026-12-05", share: 0.25 },
  { q: "Q4", label: "Jan–Mar", due: "2027-03-05", share: 0.25 },
];

export const CLASS_ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export function classLabel(level: number, section?: string) {
  return section ? `${CLASS_ROMAN[level]}-${section}` : CLASS_ROMAN[level]!;
}

/** Annual gross fee by class band (₹). */
export function grossAnnualFee(level: number): number {
  if (level <= 2) return 38_000;
  if (level <= 5) return 44_000;
  if (level <= 8) return 50_000;
  if (level <= 10) return 58_000;
  return 68_000;
}

const CONCESSION_FACTOR: Record<Concession, number> = {
  None: 1,
  "Sibling 10%": 0.9,
  "Staff Ward 50%": 0.5,
  "Merit 15%": 0.85,
  "RTE 25% Quota": 0,
};

/** Fee head split used on receipts and in Tally vouchers. */
export const FEE_HEADS: { head: string; ledger: string; share: number }[] = [
  { head: "Tuition Fee", ledger: "Tuition Fee Income", share: 0.784 },
  { head: "Development Fee", ledger: "Development Fee Income", share: 0.096 },
  { head: "Computer & Lab Fee", ledger: "Lab Fee Income", share: 0.056 },
  { head: "Activity Fee", ledger: "Activity Fee Income", share: 0.064 },
];

export function splitFeeHeads(amount: number): FeeHead[] {
  const heads = FEE_HEADS.map((h) => ({ head: h.head, ledger: h.ledger, amount: Math.round(amount * h.share) }));
  const diff = amount - heads.reduce((s, h) => s + h.amount, 0);
  heads[0]!.amount += diff; // rounding residue goes to tuition
  return heads;
}

export function quarterAmount(student: Student, q: Quarter): number {
  const share = QUARTERS.find((x) => x.q === q)!.share;
  return Math.round(student.annualFee * share);
}

/* ------------------------------------------------------------------ */
/* Deterministic generator                                             */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BOYS = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan", "Krishna", "Ishaan",
  "Shaurya", "Atharv", "Advik", "Pranav", "Kabir", "Rudra", "Dhruv", "Yash", "Harsh", "Parth",
  "Devansh", "Lakshya", "Kartik", "Anirudh", "Tanmay", "Utkarsh", "Ritvik", "Om", "Naitik", "Jai",
];
const GIRLS = [
  "Ananya", "Diya", "Saanvi", "Aadhya", "Kiara", "Myra", "Anika", "Pari", "Ira", "Navya",
  "Riya", "Sara", "Avni", "Kavya", "Prisha", "Ishita", "Tanvi", "Shreya", "Mahi", "Nidhi",
  "Khushi", "Aditi", "Vanshika", "Radhika", "Siya", "Palak", "Muskan", "Janvi", "Gauri", "Trisha",
];
const SURNAMES = [
  "Sharma", "Verma", "Agrawal", "Jain", "Patel", "Chouhan", "Rathore", "Tiwari", "Mishra", "Dubey",
  "Pandey", "Yadav", "Malviya", "Khandelwal", "Gupta", "Soni", "Joshi", "Singh", "Parmar", "Solanki",
  "Bansal", "Maheshwari", "Choudhary", "Raghuvanshi", "Shukla", "Saxena", "Thakur", "Vyas", "Kushwaha", "Mehta",
];
const FATHERS = [
  "Rajesh", "Sunil", "Manoj", "Sanjay", "Vikas", "Amit", "Rakesh", "Deepak", "Ashok", "Pankaj",
  "Mahesh", "Rohit", "Naveen", "Alok", "Vinod", "Sachin", "Nitin", "Anand", "Prakash", "Gaurav",
];
const PHONE_PREFIX = ["98", "97", "94", "93", "89", "88", "79", "70", "63", "62"];

const BUS_ROUTES: Omit<Bus, "students" | "morning" | "eta">[] = [
  { number: 1, route: "Palasia – Geeta Bhawan – School", driver: "Mohan Lal", attendant: "Kamla Bai" },
  { number: 2, route: "Rau – Bhawarkuan – School", driver: "Suresh Patidar", attendant: "Rekha Verma" },
  { number: 3, route: "Sudama Nagar – Rajendra Nagar – School", driver: "Kailash Meena", attendant: "Sunita Gehlot" },
  { number: 4, route: "Vijay Nagar – Bombay Hospital – School", driver: "Ramesh Yadav", attendant: "Sunita Bai" },
  { number: 5, route: "Nipania – Mahalaxmi Nagar – School", driver: "Dinesh Chouhan", attendant: "Asha Parmar" },
  { number: 6, route: "Khajrana – Bengali Square – School", driver: "Imran Khan", attendant: "Farida Bee" },
  { number: 7, route: "Super Corridor – Aurobindo – School", driver: "Gopal Singh", attendant: "Meena Rajput" },
  { number: 8, route: "Annapurna – Usha Nagar – School", driver: "Shankar Bhil", attendant: "Lata Solanki" },
];

const AARAV_ID = "SVN/2019/0412";
export const DEMO_PARENT_STUDENT_ID = AARAV_ID;
export const DEMO_TEACHER = { name: "Mrs. Kavita Malviya", classKey: "8-B", subject: "Mathematics" };

function phoneFrom(rand: () => number) {
  const p = PHONE_PREFIX[Math.floor(rand() * PHONE_PREFIX.length)]!;
  let rest = "";
  for (let i = 0; i < 8; i++) rest += Math.floor(rand() * 10);
  return p + rest;
}

function pick<T>(rand: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)]!;
}

export interface SeedData {
  students: Student[];
  payments: Payment[];
}

let cachedSeed: SeedData | null = null;

/**
 * Generates ~1,250 students (I–XII, three sections each) plus their
 * Q1–Q3 payment history. Pure and deterministic: same output every run,
 * so only user actions need to be persisted.
 */
export function getSeed(): SeedData {
  if (cachedSeed) return cachedSeed;
  const rand = mulberry32(20261215);
  const students: Student[] = [];
  let admissionCounter = 100;

  for (let level = 1; level <= 12; level++) {
    for (const section of ["A", "B", "C"] as const) {
      const isDemoClass = level === 8 && section === "B";
      const size = isDemoClass ? 38 : 30 + Math.floor(rand() * 9);
      const names = new Set<string>();
      const rows: Omit<Student, "roll">[] = [];
      while (rows.length < size) {
        const gender: "M" | "F" = rand() < 0.52 ? "M" : "F";
        const first = gender === "M" ? pick(rand, BOYS) : pick(rand, GIRLS);
        const surname = pick(rand, SURNAMES);
        const name = `${first} ${surname}`;
        if (names.has(name) || name === "Aarav Sharma") continue;
        names.add(name);
        const r = rand();
        const concession: Concession =
          r < 0.025 ? "RTE 25% Quota" : r < 0.03 ? "Staff Ward 50%" : r < 0.09 ? "Sibling 10%" : r < 0.11 ? "Merit 15%" : "None";
        const joinYear = 2026 - Math.min(level - 1, Math.floor(rand() * level));
        admissionCounter += 1 + Math.floor(rand() * 3);
        rows.push({
          id: `SVN/${joinYear}/${String(admissionCounter).padStart(4, "0")}`,
          name,
          gender,
          classLevel: level,
          section,
          parentName: `${pick(rand, FATHERS)} ${surname}`,
          parentPhone: phoneFrom(rand),
          concession,
          bus: rand() < 0.46 ? 1 + Math.floor(rand() * 8) : null,
          annualFee: Math.round(grossAnnualFee(level) * CONCESSION_FACTOR[concession]),
        });
      }
      if (isDemoClass) {
        // Pin the demo parent's child.
        rows[0] = {
          id: AARAV_ID,
          name: "Aarav Sharma",
          gender: "M",
          classLevel: 8,
          section: "B",
          parentName: "Rajesh Sharma",
          parentPhone: "9826012345",
          concession: "None",
          bus: 4,
          annualFee: 50_000,
        };
      }
      rows
        .sort((a, b) => a.name.localeCompare(b.name))
        .forEach((row, i) => students.push({ ...row, roll: i + 1 }));
    }
  }

  // Payment history
  const payments: Payment[] = [];
  let receiptNo = 1;
  const modes: PaymentMode[] = ["UPI", "UPI", "UPI", "UPI", "NEFT", "Cash", "Cheque"];
  const payProb: Record<Quarter, number> = { Q1: 0.975, Q2: 0.93, Q3: 0.82, Q4: 0 };

  for (const s of students) {
    if (s.annualFee === 0) continue;
    // Chronic defaulters (~4%) skip everything after Q1.
    const chronic = rand() < 0.04;
    for (const { q, due } of QUARTERS) {
      if (q === "Q4") continue;
      if (s.id === AARAV_ID && q === "Q3") continue; // Aarav's Q3 stays pending for the demo
      if (chronic && q !== "Q1") continue;
      if (rand() > payProb[q]) continue;
      // Pay date: within -20..+12 days of due date; Q3 capped before demo date.
      let offset = Math.floor(rand() * 32) - 20;
      let paid = addDaysSimple(due, offset);
      if (paid >= DEMO_TODAY) {
        offset = -1 - Math.floor(rand() * 10);
        paid = addDaysSimple(DEMO_TODAY, offset);
      }
      const late = paid > due;
      const mode = pick(rand, modes);
      const hh = String(8 + Math.floor(rand() * 11)).padStart(2, "0");
      const mm = String(Math.floor(rand() * 60)).padStart(2, "0");
      payments.push({
        id: receiptId(receiptNo++),
        studentId: s.id,
        quarter: q,
        amount: Math.round(s.annualFee * 0.25),
        mode,
        ref: refFor(mode, rand),
        paidAt: `${paid}T${hh}:${mm}:00`,
        viaAutopilot: late && mode !== "Cash" && rand() < 0.8,
        // Anything from the last 6 days has not been pushed to Tally yet.
        tallySynced: paid < addDaysSimple(DEMO_TODAY, -6),
      });
    }
  }
  payments.sort((a, b) => a.paidAt.localeCompare(b.paidAt));
  // Re-number receipts chronologically so numbering looks like a real ledger.
  payments.forEach((p, i) => (p.id = receiptId(i + 1)));

  cachedSeed = { students, payments };
  return cachedSeed;
}

export function receiptId(n: number) {
  return `SVN/RCP/${SESSION}/${String(n).padStart(5, "0")}`;
}

function refFor(mode: PaymentMode, rand: () => number) {
  const digits = (n: number) => Array.from({ length: n }, () => Math.floor(rand() * 10)).join("");
  if (mode === "UPI") return `UTR ${digits(12)}`;
  if (mode === "NEFT") return `ICIC${digits(12)}`;
  if (mode === "Cheque") return `CHQ ${digits(6)}`;
  return "Counter";
}

export function addDaysSimple(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ */
/* Mutable initial state (persisted)                                   */
/* ------------------------------------------------------------------ */

export const DEFAULT_REMINDER_STEPS: ReminderStep[] = [
  { key: "T-7", offset: -7, label: "7 days before", template: "fee_reminder_t_minus_7", enabled: true },
  { key: "T0", offset: 0, label: "Due date", template: "fee_due_today", enabled: true },
  { key: "T+3", offset: 3, label: "3 days overdue", template: "fee_overdue_t_plus_3", enabled: true },
  {
    key: "T+10",
    offset: 10,
    label: "10 days overdue",
    template: "fee_escalation_t_plus_10",
    enabled: true,
    escalateToPrincipal: true,
  },
];

export const BUDGETS: Record<Department, number> = {
  "Transport & Diesel": 3_40_000,
  "Science Lab": 85_000,
  Events: 1_50_000,
  Maintenance: 1_20_000,
  "Admin & Stationery": 60_000,
};

export const SEED_EXPENSES: Expense[] = [
  { id: "EXP-2612-001", department: "Transport & Diesel", description: "Diesel – 8 buses, week 1", vendor: "HP Petro Point, AB Road", amount: 78_420, date: "2026-12-02", mode: "Bank", approval: "approved", raisedBy: "Transport In-charge" },
  { id: "EXP-2612-002", department: "Transport & Diesel", description: "Diesel – 8 buses, week 2", vendor: "HP Petro Point, AB Road", amount: 81_960, date: "2026-12-09", mode: "Bank", approval: "approved", raisedBy: "Transport In-charge" },
  { id: "EXP-2612-003", department: "Transport & Diesel", description: "Diesel top-up – Bus #7 (no log sheet)", vendor: "Cash purchase", amount: 38_400, date: "2026-12-12", mode: "Petty Cash", approval: "pending", raisedBy: "Transport In-charge" },
  { id: "EXP-2612-004", department: "Transport & Diesel", description: "Tyre replacement – Bus #2", vendor: "Shree Tyres, Rau", amount: 42_000, date: "2026-12-06", mode: "UPI", approval: "approved", raisedBy: "Transport In-charge" },
  { id: "EXP-2612-005", department: "Science Lab", description: "Chemicals & glassware – Class XI practicals", vendor: "Malwa Scientific Traders", amount: 31_850, date: "2026-12-04", mode: "Bank", approval: "approved", raisedBy: "Lab Assistant" },
  { id: "EXP-2612-006", department: "Science Lab", description: "Microscope repair (2 units)", vendor: "Optika Service Centre", amount: 6_400, date: "2026-12-10", mode: "UPI", approval: "approved", raisedBy: "Lab Assistant" },
  { id: "EXP-2612-007", department: "Events", description: "Annual Day – stage & sound advance", vendor: "Rang Manch Events", amount: 65_000, date: "2026-12-08", mode: "Bank", approval: "approved", raisedBy: "Events Committee" },
  { id: "EXP-2612-008", department: "Events", description: "Annual Day – costumes (cash)", vendor: "Local tailor", amount: 27_500, date: "2026-12-13", mode: "Petty Cash", approval: "pending", raisedBy: "Events Committee" },
  { id: "EXP-2612-009", department: "Events", description: "Refreshments – PTM", vendor: "Shree Caterers", amount: 9_800, date: "2026-12-05", mode: "UPI", approval: "approved", raisedBy: "Admin Office" },
  { id: "EXP-2612-010", department: "Maintenance", description: "RO plant AMC – Q3", vendor: "AquaPure Services", amount: 18_000, date: "2026-12-01", mode: "Bank", approval: "approved", raisedBy: "Estate Manager" },
  { id: "EXP-2612-011", department: "Maintenance", description: "Plumbing – Block B washrooms", vendor: "Cash labour", amount: 14_600, date: "2026-12-11", mode: "Petty Cash", approval: "pending", raisedBy: "Estate Manager" },
  { id: "EXP-2612-012", department: "Maintenance", description: "Classroom fans – 12 units", vendor: "Jain Electricals", amount: 26_400, date: "2026-12-07", mode: "UPI", approval: "approved", raisedBy: "Estate Manager" },
  { id: "EXP-2612-013", department: "Admin & Stationery", description: "Report card printing – Term 1", vendor: "Nai Duniya Press", amount: 21_300, date: "2026-12-03", mode: "Bank", approval: "approved", raisedBy: "Admin Office" },
  { id: "EXP-2612-014", department: "Admin & Stationery", description: "Printer toner & A4 reams", vendor: "Office Mart", amount: 8_950, date: "2026-12-10", mode: "Petty Cash", approval: "approved", raisedBy: "Admin Office" },
];

export const SEED_BUSES: Bus[] = BUS_ROUTES.map((b) => ({
  ...b,
  students: 0, // filled from student data at runtime
  morning: b.number === 7 ? "gps-silent" : b.number === 5 ? "on-route" : "completed",
  eta: b.number === 5 ? "8:24 AM (delayed 9 min)" : undefined,
}));

export const SEED_CIRCULARS: Circular[] = [
  {
    id: "CIR-118",
    kind: "PTM",
    title: "Parent-Teacher Meeting – Term 1 results",
    body: "PTM for Classes I–XII on Saturday, 19 Dec 2026, 9:00 AM–1:00 PM. Report cards will be shared in person.",
    audience: "All parents",
    sentAt: "2026-12-12T17:30:00",
    total: 1248,
    delivered: 1219,
    read: 1034,
  },
  {
    id: "CIR-117",
    kind: "Event",
    title: "Annual Day 2026 – rehearsal schedule",
    body: "Annual Day on 9 Jan 2027 at Brilliant Convention Centre. Participants stay till 3:30 PM from 21 Dec.",
    audience: "Participants (Classes III–IX)",
    sentAt: "2026-12-10T16:05:00",
    total: 312,
    delivered: 306,
    read: 271,
  },
  {
    id: "CIR-116",
    kind: "Holiday",
    title: "Winter break: 25 Dec 2026 – 1 Jan 2027",
    body: "School reopens Saturday, 2 Jan 2027. Bus services resume the same day.",
    audience: "All parents",
    sentAt: "2026-12-08T11:00:00",
    total: 1248,
    delivered: 1224,
    read: 1102,
  },
];

export const SEED_HOMEWORK: Homework[] = [
  {
    id: "HW-901",
    classKey: "8-B",
    subject: "Science",
    text: "Chapter 11 (Force & Pressure): Exercise Q1–Q6 in notebook. Bring a balloon on Thursday.",
    postedAt: "2026-12-14T14:20:00",
    status: "published",
  },
];

export function seedGatePasses(students: Student[]): GatePass[] {
  const c8b = students.filter((s) => s.classLevel === 8 && s.section === "B");
  const a = c8b[7]!;
  const b = students.find((s) => s.classLevel === 5 && s.section === "A")!;
  return [
    {
      id: "GP-2215",
      studentId: a.id,
      guardianName: a.parentName.replace(/^\S+/, "Sushila"),
      relation: "Mother",
      reason: "Dental appointment at 12:30 PM",
      requestedAt: `${DEMO_TODAY}T11:42:00`,
      status: "pending",
    },
    {
      id: "GP-2214",
      studentId: b.id,
      guardianName: b.parentName,
      relation: "Father",
      reason: "Family function – Ujjain",
      requestedAt: `${DEMO_TODAY}T10:05:00`,
      status: "approved",
      verifiedAt: `${DEMO_TODAY}T10:31:00`,
      verifiedBy: "Front Desk – Neha",
    },
  ];
}

/** Today's attendance already submitted by other class teachers. */
export function seedAttendance(students: Student[]): AttendanceSheet[] {
  const rand = mulberry32(777);
  const groups = new Map<string, Student[]>();
  for (const s of students) {
    const key = `${s.classLevel}-${s.section}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(s);
  }
  const sheets: AttendanceSheet[] = [];
  groups.forEach((list, key) => {
    if (key === "8-B") return; // the demo teacher submits this one
    if (rand() < 0.12) return; // a few classes not yet submitted
    const absent = list.filter(() => rand() < 0.055).map((s) => s.id);
    const mins = 8 * 60 + 40 + Math.floor(rand() * 35);
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    sheets.push({
      classKey: key,
      absentIds: absent,
      submittedAt: `${DEMO_TODAY}T${hh}:${mm}:00`,
      submittedBy: "Class Teacher",
      synced: true,
    });
  });
  return sheets;
}

export function seedConsent(students: Student[]): Record<string, ConsentRecord> {
  const rand = mulberry32(4242);
  const map: Record<string, ConsentRecord> = {};
  for (const s of students) {
    const r = rand();
    if (s.id === AARAV_ID) {
      map[s.id] = { media: false, verifiedVia: "—", updatedAt: "2026-04-02T10:00:00" };
    } else if (r < 0.62) {
      map[s.id] = { media: true, verifiedVia: "OTP", updatedAt: "2026-04-0" + (1 + Math.floor(rand() * 9)) + "T10:00:00" };
    } else if (r < 0.8) {
      map[s.id] = { media: true, verifiedVia: "Paper form", updatedAt: "2026-03-28T10:00:00" };
    } else {
      map[s.id] = { media: false, verifiedVia: r < 0.9 ? "OTP" : "—", updatedAt: "2026-04-05T10:00:00" };
    }
  }
  return map;
}

export const SEED_SAFETY_EVENTS: SafetyEvent[] = [
  { id: "EV-1", studentId: AARAV_ID, kind: "bus-board", text: "Boarded Bus #4 at Vijay Nagar stop", at: `${DEMO_TODAY}T07:42:00` },
  { id: "EV-2", studentId: AARAV_ID, kind: "gate-in", text: "Reached School Gate (Gate 1, RFID)", at: `${DEMO_TODAY}T08:15:00` },
];

export const SEED_INSTALMENT_REQUESTS: InstalmentRequest[] = [];

export const SEED_MESSAGES: MessageLog[] = [];

/** Monthly WhatsApp volume already sent this month (for cost meter). */
export const MONTH_MESSAGE_BASELINE = { utility: 4_118, service: 236 };
/** Meta utility rate for India, ₹ per delivered message (Oct 2026 onwards). */
export const WA_UTILITY_RATE = 0.145;

export const SCHOOL_TEMPLATES = {
  sampleCsv:
    "admission_no,student_name,class,section,parent_name,parent_phone,annual_fee,concession\n" +
    "SVN/2026/9501,Riddhi Bansal,VI,A,Pawan Bansal,9827011223,50000,None\n" +
    "SVN/2026/9502,Kunal Saxena,IX,C,Alok Saxena,9893344556,58000,Sibling 10%\n" +
    "SVN/2026/9503,Meher Choudhary,II,B,Vinod Choudhary,7000123456,38000,None\n" +
    "SVN/2026/9504,Arnav Thakur,XI,A,Sachin Thakur,98261-2233,68000,None\n" +
    "SVN/2026/9505,Pihu Vyas,IV,B,Anand Vyas,8878123400,44000,Merit 15%\n",
};
