import { sql } from "drizzle-orm";
import { check, foreignKey, index, integer, primaryKey, sqliteTable, text, unique, uniqueIndex } from "drizzle-orm/sqlite-core";

export const schools = sqliteTable("schools", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  city: text("city").notNull().default(""),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const classes = sqliteTable("school_classes", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id),
  schoolYear: text("school_year").notNull(),
  grade: integer("grade").notNull(),
  section: text("section").notNull(),
}, t => [
  unique().on(t.schoolId, t.schoolYear, t.grade, t.section),
  unique().on(t.id, t.schoolId, t.schoolYear),
  unique().on(t.id, t.schoolId),
  check("valid_grade", sql`${t.grade} between 0 and 12`),
]);

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").references(() => schools.id),
  role: text("role", { enum: ["admin", "teacher", "student"] }).notNull(),
  displayName: text("display_name").notNull(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  mustChangePassword: integer("must_change_password", { mode: "boolean" }).notNull().default(true),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, t => [
  unique().on(t.id, t.schoolId),
  check("valid_account_scope", sql`(${t.role} = 'admin' and ${t.schoolId} is null) or (${t.role} in ('teacher','student') and ${t.schoolId} is not null)`),
  index("accounts_school_role_idx").on(t.schoolId, t.role),
]);

export const teacherAssignments = sqliteTable("teacher_assignments", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  classId: text("class_id").notNull(),
  teacherId: text("teacher_id").notNull(),
  kind: text("kind", { enum: ["owner", "subject"] }).notNull(),
  subject: text("subject").notNull().default(""),
}, t => [
  foreignKey({ columns: [t.classId,t.schoolId], foreignColumns: [classes.id,classes.schoolId] }),
  foreignKey({ columns: [t.teacherId,t.schoolId], foreignColumns: [accounts.id,accounts.schoolId] }),
  unique().on(t.classId, t.teacherId, t.kind, t.subject),
  uniqueIndex("one_owner_per_class").on(t.classId).where(sql`${t.kind} = 'owner'`),
  check("valid_assignment", sql`(${t.kind} = 'owner' and ${t.subject} = '') or (${t.kind} = 'subject' and length(${t.subject}) > 0)`),
  index("teacher_assignments_teacher_idx").on(t.teacherId),
]);

export const enrollments = sqliteTable("student_enrollments", {
  studentId: text("student_id").notNull(),
  schoolId: text("school_id").notNull(),
  classId: text("class_id").notNull(),
  schoolYear: text("school_year").notNull(),
}, t => [
  primaryKey({ columns: [t.studentId,t.schoolYear] }),
  foreignKey({ columns: [t.classId,t.schoolId,t.schoolYear], foreignColumns: [classes.id,classes.schoolId,classes.schoolYear] }),
  foreignKey({ columns: [t.studentId,t.schoolId], foreignColumns: [accounts.id,accounts.schoolId] }),
  index("student_enrollments_class_idx").on(t.classId),
]);

export const sessions = sqliteTable("account_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  accountId: text("account_id").notNull().references(() => accounts.id),
  expiresAt: integer("expires_at").notNull(),
}, t => [index("account_sessions_account_idx").on(t.accountId)]);

export const loginLimits = sqliteTable("login_limits", {
  key: text("key").primaryKey(),
  attempts: integer("attempts").notNull(),
  expiresAt: integer("expires_at").notNull(),
});
