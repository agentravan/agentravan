import { BUS4_STOPS } from "./panelData";
import { DEMO_PARENT_STUDENT_ID } from "./mockSchoolData";
import type { Student } from "./types";

export interface ManifestRow {
  student: Student;
  stop: string;
  stopIndex: number;
}

/** Students on a bus with their drop stop (deterministic). Aarav always drops at Vijay Nagar Crossing. */
export function busManifest(students: Student[], bus: number): ManifestRow[] {
  const on = students.filter((s) => s.bus === bus);
  on.sort((a, b) => (a.id === DEMO_PARENT_STUDENT_ID ? -1 : b.id === DEMO_PARENT_STUDENT_ID ? 1 : a.classLevel - b.classLevel || a.name.localeCompare(b.name)));
  // A school bus seats 45: the rest of the route's students ride the second shift.
  return on.slice(0, 45).map((student, i) => {
    const stopIndex = student.id === DEMO_PARENT_STUDENT_ID ? 2 : 1 + (i % (BUS4_STOPS.length - 1));
    return { student, stop: BUS4_STOPS[stopIndex]!.name, stopIndex };
  });
}
