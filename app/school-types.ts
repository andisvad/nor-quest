export type Role = "admin" | "teacher" | "student";
export type School = { id: string; name: string; city: string };
export type SchoolClass = { id: string; schoolId: string; schoolYear: string; grade: number; section: string };
export type Account = { id: string; schoolId: string | null; role: Role; displayName: string; username?: string; active: number; mustChangePassword?: number };
export type Assignment = { id: string; schoolId: string; classId: string; teacherId: string; kind: "owner" | "subject"; subject: string };
export type Enrollment = { studentId: string; schoolId: string; classId: string; schoolYear: string };
export type Directory = { schools: School[]; classes: SchoolClass[]; accounts: Account[]; assignments: Assignment[]; enrollments: Enrollment[] };
export type Session = { account: Account | null; setupAvailable?: boolean; data?: Directory | null };
export type Credential = { username: string; password: string };
export function classLabel(c: SchoolClass) { return c.grade === 0 ? `Pregătitoare ${c.section}` : `Clasa ${c.grade} ${c.section}`; }
