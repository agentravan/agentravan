/**
 * Synthetic demo data for the Front Office, Library, Student, Hostel and HR
 * panels. Every name and number here is invented. Real school data must come
 * from server APIs (CLAUDE.md section 6.4 #1), never from this file.
 */

export const ddmmyyyy = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

/* Front office */
export interface Visitor {
  id: string;
  name: string;
  phone: string; // masked
  purpose: string;
  meeting: string;
  inAt: string; // HH:MM
  outAt?: string;
}
export const SEED_VISITORS: Visitor[] = [
  { id: "V-1041", name: "Sunil Rathore", phone: "98xxxxxx21", purpose: "Fee query", meeting: "Accounts", inAt: "09:12", outAt: "09:40" },
  { id: "V-1042", name: "Pooja Mishra", phone: "97xxxxxx08", purpose: "Admission enquiry", meeting: "Front desk", inAt: "10:05" },
  { id: "V-1043", name: "Dinesh Patidar", phone: "99xxxxxx63", purpose: "Meet class teacher (7-A)", meeting: "Mrs. Joshi", inAt: "10:30" },
  { id: "V-1044", name: "Courier (BlueDart)", phone: "—", purpose: "Delivery", meeting: "Office", inAt: "11:02", outAt: "11:06" },
];

export type EnquiryStage = "New" | "Called" | "Visit booked" | "Admitted" | "Lost";
export interface Enquiry {
  id: string;
  child: string;
  forClass: string;
  parent: string;
  phone: string;
  source: string;
  stage: EnquiryStage;
  date: string; // ISO
}
export const SEED_ENQUIRIES: Enquiry[] = [
  { id: "ENQ-2207", child: "Vihaan Soni", forClass: "Nursery", parent: "Rakesh Soni", phone: "98xxxxxx45", source: "Walk-in", stage: "New", date: "2026-12-18" },
  { id: "ENQ-2206", child: "Kiara Agrawal", forClass: "I", parent: "Megha Agrawal", phone: "96xxxxxx12", source: "Website", stage: "Called", date: "2026-12-17" },
  { id: "ENQ-2205", child: "Arnav Tiwari", forClass: "VI", parent: "Sanjay Tiwari", phone: "93xxxxxx77", source: "Referral", stage: "Visit booked", date: "2026-12-15" },
  { id: "ENQ-2203", child: "Myra Jain", forClass: "LKG", parent: "Ankit Jain", phone: "99xxxxxx30", source: "Facebook ad", stage: "Admitted", date: "2026-12-10" },
  { id: "ENQ-2201", child: "Reyansh Gupta", forClass: "III", parent: "Pankaj Gupta", phone: "97xxxxxx58", source: "Walk-in", stage: "Lost", date: "2026-12-06" },
];

export const SEED_CALLS = [
  { at: "09:20", who: "Parent of Ishaan (5-B)", topic: "Bus late at Vijay Nagar stop", by: "Neha" },
  { at: "10:48", who: "Vendor: Shree Stationers", topic: "Notebook delivery on Monday", by: "Neha" },
  { at: "11:15", who: "Parent of Anaya (2-A)", topic: "Asked about winter uniform", by: "Neha" },
];

/* Library */
export interface Book {
  acc: string; // accession no.
  title: string;
  author: string;
  shelf: string;
  copies: number;
  out: number;
}
export const BOOKS: Book[] = [
  { acc: "LIB-0101", title: "Wings of Fire", author: "A. P. J. Abdul Kalam", shelf: "B-2", copies: 6, out: 4 },
  { acc: "LIB-0102", title: "Panchatantra Tales", author: "Vishnu Sharma (retold)", shelf: "A-1", copies: 10, out: 3 },
  { acc: "LIB-0103", title: "NCERT Science Class 8", author: "NCERT", shelf: "T-4", copies: 25, out: 18 },
  { acc: "LIB-0104", title: "Malgudi Days", author: "R. K. Narayan", shelf: "B-3", copies: 5, out: 5 },
  { acc: "LIB-0105", title: "Godan", author: "Munshi Premchand", shelf: "H-1", copies: 4, out: 1 },
  { acc: "LIB-0106", title: "Ignited Minds", author: "A. P. J. Abdul Kalam", shelf: "B-2", copies: 3, out: 2 },
  { acc: "LIB-0107", title: "R. D. Sharma Mathematics 9", author: "R. D. Sharma", shelf: "T-2", copies: 12, out: 9 },
  { acc: "LIB-0108", title: "The Story of My Experiments with Truth", author: "M. K. Gandhi", shelf: "B-1", copies: 4, out: 0 },
];

export interface Loan {
  id: string;
  acc: string;
  student: string;
  cls: string;
  issued: string; // ISO
  due: string; // ISO
}
export const SEED_LOANS: Loan[] = [
  { id: "L-551", acc: "LIB-0104", student: "Aarav Sharma", cls: "VIII-B", issued: "2026-11-28", due: "2026-12-12" },
  { id: "L-552", acc: "LIB-0101", student: "Diya Verma", cls: "VII-A", issued: "2026-12-02", due: "2026-12-16" },
  { id: "L-553", acc: "LIB-0103", student: "Kabir Khan", cls: "VIII-A", issued: "2026-12-10", due: "2026-12-24" },
  { id: "L-554", acc: "LIB-0107", student: "Sara Ali", cls: "IX-C", issued: "2026-12-12", due: "2026-12-26" },
  { id: "L-555", acc: "LIB-0106", student: "Aarav Sharma", cls: "VIII-B", issued: "2026-12-14", due: "2026-12-28" },
];
export const FINE_PER_DAY = 2; // ₹

/* Student */
export const TIMETABLE = [
  { period: "1", time: "08:00", subject: "Mathematics", teacher: "Mrs. Malviya" },
  { period: "2", time: "08:45", subject: "Science", teacher: "Mr. Dubey" },
  { period: "3", time: "09:30", subject: "Hindi", teacher: "Mrs. Shukla" },
  { period: "—", time: "10:15", subject: "Recess", teacher: "" },
  { period: "4", time: "10:35", subject: "English", teacher: "Ms. D'Souza" },
  { period: "5", time: "11:20", subject: "Social Science", teacher: "Mr. Chauhan" },
  { period: "6", time: "12:05", subject: "Computer", teacher: "Mr. Rao" },
  { period: "7", time: "12:50", subject: "Sanskrit", teacher: "Mrs. Upadhyay" },
];
export const STUDENT_HOMEWORK = [
  { subject: "Mathematics", task: "Exercise 9.2, Q1–Q10 (linear equations)", due: "2026-12-21" },
  { subject: "Science", task: "Draw and label the human eye", due: "2026-12-22" },
  { subject: "Hindi", task: "निबंध: मेरा प्रिय त्योहार (150 शब्द)", due: "2026-12-23" },
];
export const RESULTS = [
  { subject: "Mathematics", max: 80, got: 68 },
  { subject: "Science", max: 80, got: 71 },
  { subject: "English", max: 80, got: 64 },
  { subject: "Hindi", max: 80, got: 70 },
  { subject: "Social Science", max: 80, got: 59 },
  { subject: "Sanskrit", max: 80, got: 66 },
];

/* Hostel */
export interface Room {
  no: string;
  block: "Boys" | "Girls";
  beds: number;
  occupants: string[];
}
export const ROOMS: Room[] = [
  { no: "B-101", block: "Boys", beds: 4, occupants: ["Rohit Meena", "Yash Rawat", "Harsh Dangi", "Om Sahu"] },
  { no: "B-102", block: "Boys", beds: 4, occupants: ["Kunal Bhatt", "Aditya Rai", "Shivam Yadav"] },
  { no: "B-103", block: "Boys", beds: 3, occupants: ["Lakshya Jat", "Pranav Dixit", "Manav Goyal"] },
  { no: "G-201", block: "Girls", beds: 4, occupants: ["Riya Solanki", "Tanvi Pal", "Ishita Rawal", "Navya Kaur"] },
  { no: "G-202", block: "Girls", beds: 4, occupants: ["Sneha Mehta", "Aditi Thakur"] },
  { no: "G-203", block: "Girls", beds: 3, occupants: ["Kavya Nair", "Prisha Arora", "Mahi Saini"] },
];
export interface Outpass {
  id: string;
  student: string;
  room: string;
  reason: string;
  from: string; // ISO
  to: string; // ISO
  status: "Pending" | "Approved" | "Rejected";
}
export const SEED_OUTPASS: Outpass[] = [
  { id: "OP-71", student: "Yash Rawat", room: "B-101", reason: "Cousin's wedding, Ujjain", from: "2026-12-24", to: "2026-12-27", status: "Pending" },
  { id: "OP-70", student: "Sneha Mehta", room: "G-202", reason: "Dental appointment with parent", from: "2026-12-20", to: "2026-12-20", status: "Pending" },
  { id: "OP-69", student: "Kunal Bhatt", room: "B-102", reason: "Winter break, home", from: "2026-12-30", to: "2027-01-05", status: "Approved" },
];
export const MESS_MENU = [
  { day: "Mon", breakfast: "Poha, jalebi", lunch: "Dal, rice, aloo gobhi, roti", dinner: "Rajma, rice, roti, kheer" },
  { day: "Tue", breakfast: "Aloo paratha, curd", lunch: "Kadhi, rice, bhindi, roti", dinner: "Chole, puri, salad" },
  { day: "Wed", breakfast: "Upma, banana", lunch: "Dal makhani, jeera rice, roti", dinner: "Paneer sabzi, roti, halwa" },
  { day: "Thu", breakfast: "Idli, sambar", lunch: "Sambar, rice, cabbage, roti", dinner: "Mix veg, dal, rice, roti" },
  { day: "Fri", breakfast: "Sandwich, milk", lunch: "Chana dal, rice, lauki, roti", dinner: "Veg pulao, raita, gulab jamun" },
  { day: "Sat", breakfast: "Sabudana khichdi", lunch: "Dal baati, churma", dinner: "Khichdi, kadhi, papad" },
];

/* HR & payroll */
export interface Staff {
  id: string;
  name: string;
  role: string;
  dept: string;
  basic: number; // monthly ₹
  joined: string; // ISO
}
export const STAFF: Staff[] = [
  { id: "EMP-001", name: "Dr. Meenakshi Raghuvanshi", role: "Principal", dept: "Administration", basic: 85000, joined: "2014-06-01" },
  { id: "EMP-014", name: "Pradeep Joshi", role: "Accountant", dept: "Accounts", basic: 38000, joined: "2017-04-10" },
  { id: "EMP-022", name: "Kavita Malviya", role: "PGT Mathematics", dept: "Teaching", basic: 46000, joined: "2016-07-01" },
  { id: "EMP-031", name: "Arvind Dubey", role: "TGT Science", dept: "Teaching", basic: 39000, joined: "2019-07-01" },
  { id: "EMP-045", name: "Neha Chouhan", role: "Receptionist", dept: "Front office", basic: 21000, joined: "2021-01-15" },
  { id: "EMP-052", name: "Suresh Pandey", role: "Librarian", dept: "Library", basic: 27000, joined: "2018-08-20" },
  { id: "EMP-060", name: "Mahesh Thakur", role: "Hostel Warden", dept: "Hostel", basic: 26000, joined: "2020-03-01" },
  { id: "EMP-071", name: "Ramesh Yadav", role: "Driver (Bus 4)", dept: "Transport", basic: 18000, joined: "2015-11-01" },
];
/** Simple Indian school payroll rules used for the demo payslip. */
export function payslip(basic: number, lopDays = 0) {
  const perDay = basic / 30;
  const da = Math.round(basic * 0.12);
  const hra = Math.round(basic * 0.1);
  const gross = basic + da + hra - Math.round(perDay * lopDays);
  const pf = Math.round(Math.min(basic, 15000) * 0.12);
  const pt = gross > 18000 ? 208 : 0; // MP professional tax, monthly approx.
  return { basic, da, hra, lop: Math.round(perDay * lopDays), gross, pf, pt, net: gross - pf - pt };
}
export interface LeaveReq {
  id: string;
  staff: string;
  type: "Casual" | "Sick" | "Earned";
  from: string;
  to: string;
  days: number;
  status: "Pending" | "Approved" | "Rejected";
}
export const SEED_LEAVES: LeaveReq[] = [
  { id: "LV-301", staff: "Arvind Dubey", type: "Casual", from: "2026-12-22", to: "2026-12-23", days: 2, status: "Pending" },
  { id: "LV-300", staff: "Neha Chouhan", type: "Sick", from: "2026-12-18", to: "2026-12-18", days: 1, status: "Pending" },
  { id: "LV-298", staff: "Kavita Malviya", type: "Earned", from: "2026-12-28", to: "2027-01-02", days: 6, status: "Approved" },
];
