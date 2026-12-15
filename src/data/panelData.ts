/**
 * Synthetic content for the role dashboards (schedule, staff, assignments,
 * events, transport). Demo only: replace with server data before go-live.
 */

export const STAFF = [
  { name: "Mrs. Kavita Malviya", dept: "Science", cls: "VIII-B", status: "Present", time: "08:15 AM" },
  { name: "Mr. Suresh Kumar", dept: "Maths", cls: "IX-A", status: "Present", time: "08:12 AM" },
  { name: "Dr. Priya Sen", dept: "English", cls: "XII-C", status: "Present", time: "08:22 AM" },
  { name: "Mr. Anil Sharma", dept: "History", cls: "VII-B", status: "Late", time: "08:35 AM" },
  { name: "Ms. Ritu Verma", dept: "Computer Sci", cls: "X-B", status: "On Leave", time: "Approved" },
  { name: "Mr. Rajesh Joshi", dept: "Physical Ed", cls: "—", status: "Present", time: "07:55 AM" },
  { name: "Mrs. Sunita Gehlot", dept: "Hindi", cls: "V-A", status: "Present", time: "08:09 AM" },
  { name: "Mr. Imran Qureshi", dept: "Social Studies", cls: "VI-C", status: "Present", time: "08:18 AM" },
] as const;

export const STAFF_TOTALS = { total: 86, present: 82, onLeave: 4 };

export const DEPARTMENTS = [
  { name: "Science Dept", avg: 88.4, staff: 12, color: "from-sky-400 to-blue-500" },
  { name: "Mathematics Dept", avg: 85.2, staff: 10, color: "from-emerald-400 to-teal-500" },
  { name: "Languages Dept", avg: 86.9, staff: 14, color: "from-amber-300 to-orange-500" },
  { name: "Social Studies", avg: 82.1, staff: 8, color: "from-violet-400 to-purple-500" },
];

export const CLASS_PERFORMANCE = [
  { band: "I–II", pct: 95, color: "#3B82F6" },
  { band: "III–V", pct: 93, color: "#10B981" },
  { band: "VI–VIII", pct: 90, color: "#F59E0B" },
  { band: "IX–XII", pct: 89, color: "#8B5CF6" },
];

export const UPCOMING_EVENTS = [
  { day: "16", mon: "Dec", title: "Science Exhibition – judging", meta: "10:00 AM – 1:00 PM | Main Auditorium", tag: "School Event", tone: "violet" },
  { day: "19", mon: "Dec", title: "Parent-Teacher Meeting (Term 1)", meta: "9:00 AM – 1:00 PM | All classrooms", tag: "PTM", tone: "blue" },
  { day: "21", mon: "Dec", title: "Annual Day rehearsals begin", meta: "After school till 3:30 PM", tag: "Activity", tone: "green" },
  { day: "25", mon: "Dec", title: "Winter break starts", meta: "School reopens 2 Jan 2027", tag: "Holiday", tone: "amber" },
] as const;

export const PENDING_APPROVALS = [
  { id: "AP-1", title: "Staff Leave Request", sub: "Ms. Ritu Verma (Medical, 2 days)", kind: "approve-reject" },
  { id: "AP-2", title: "Fee Waiver Request", sub: "Aryan Gupta (Class VI-C, Sports Quota)", kind: "review" },
  { id: "AP-3", title: "Transport Route Update", sub: "Bus #4 diversion via Ring Road", kind: "approve" },
] as const;

/* ---------------- Teacher ---------------- */

export const TEACHER_SCHEDULE = [
  { slot: "08:30 – 09:15 AM", title: "Class VIII-A · Science (Force & Pressure)", start: "08:30", end: "09:15" },
  { slot: "09:15 – 10:00 AM", title: "Class VIII-B · Science (Force & Pressure)", start: "09:15", end: "10:00" },
  { slot: "10:00 – 10:45 AM", title: "Preparation & Grading Hour (Staff Room)", start: "10:00", end: "10:45" },
  { slot: "10:45 – 11:00 AM", title: "Recess Break", start: "10:45", end: "11:00" },
  { slot: "11:30 – 12:15 PM", title: "Class VIII-B · Science Lab (Experiments)", start: "11:30", end: "12:15" },
  { slot: "01:00 – 01:45 PM", title: "Class VII-C · Science (Light)", start: "13:00", end: "13:45" },
];

export const GRADING_QUEUE = [
  { title: "Science Unit Test Papers (Class VIII-A)", sub: "12 pending grading" },
  { title: "Lesson Plan Approval: Week 16", sub: "Submitted to HOD" },
  { title: "Class VIII-B Homework Review: Chapter 11", sub: "28 / 38 submitted" },
];

export const STAFF_NOTICES = [
  "Parent-Teacher Meeting on Saturday, 19 Dec 2026, 9:00 AM",
  "Annual Day 2026 – rehearsal schedule & duty allocations",
  "Term 2 curriculum submission deadline: 22 Dec 2026",
];

export const PARENT_MESSAGES = [
  { from: "Rajesh Sharma (Aarav's parent)", text: "Aarav will stay back for Annual Day rehearsal today.", action: "Reply" },
  { from: "Meera Patel (Ananya's parent)", text: "Medical leave request for tomorrow, doctor's note attached.", action: "Approve" },
  { from: "Sanjay Verma (Kabir's parent)", text: "Could we meet before the PTM about Maths?", action: "Reply" },
];

/* ---------------- Parent ---------------- */

export const ASSIGNMENTS = [
  { subject: "Science (Physics)", title: "Chapter 11 Exercise Q1–Q6", status: "Pending", note: "Submit by 16 Dec", tone: "amber" },
  { subject: "Mathematics", title: "Practice Sheet 4 – Algebra", status: "Graded 9/10", note: "Good job!", tone: "green" },
  { subject: "English Literature", title: "Poem Summary & Comprehension", status: "Due in 2 days", note: "", tone: "blue" },
  { subject: "Upcoming Test", title: "History Chapter 5 – Friday, 18 Dec 2026", status: "Test", note: "", tone: "violet" },
] as const;

export const ACADEMIC = { grade: "A+", pct: 89.4, rank: 3, attendance: 94.2 };

/* ---------------- Driver ---------------- */

export const BUS4_STOPS = [
  { name: "School Gate", at: 0, time: "02:10 PM" },
  { name: "Bombay Hospital Sq.", at: 0.28, time: "02:24 PM" },
  { name: "Vijay Nagar Crossing", at: 0.55, time: "02:36 PM" },
  { name: "Scheme 54 Square", at: 0.78, time: "02:45 PM" },
  { name: "Nipania Main Road", at: 1, time: "02:55 PM" },
];

export const VEHICLE = {
  reg: "MP-09-ZB-4421",
  fuel: 68,
  engineTemp: "Normal",
  tyre: "OK (32 psi)",
  brakes: "100% OK",
  cctv: "4/4 Online",
  speedLimit: 40,
  lastService: "02 Dec 2026",
};

export const DRIVER_NOTIFICATIONS = [
  { from: "Admin", text: "Route 4 diversion near Gandhi Chowk due to road work. Take Ring Road.", priority: true },
  { from: "Parent", text: "Aarav Sharma will board from Vijay Nagar Crossing as usual.", priority: false },
  { from: "School", text: "Heavy traffic near Main Gate after 2 PM. Use Gate 2 for exit.", priority: false },
];
