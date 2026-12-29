import { bindings } from "../../../db/school-runtime";
import type { SchoolStatement } from "@/db/school-database";
import { digest, hashPassword, normalizeUsername, randomToken, safeEqual, temporaryPassword, validSchoolYear, validUsername, verifyPassword } from "../../school-auth";
import type { Account, Assignment, School, SchoolClass, Enrollment } from "../../school-types";

const cookieName = "nor_quest_session";
const sessionDuration = 8 * 60 * 60 * 1000;
const accountFields = "id, school_id AS schoolId, role, display_name AS displayName, username, active, must_change_password AS mustChangePassword";
const classFields = "id, school_id AS schoolId, school_year AS schoolYear, grade, section";
const assignmentFields = "id, school_id AS schoolId, class_id AS classId, teacher_id AS teacherId, kind, subject";
const enrollmentFields = "student_id AS studentId, school_id AS schoolId, class_id AS classId, school_year AS schoolYear";
type StoredAccount = Account & { passwordHash: string };
class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
function fail(status: number, message: string): never { throw new HttpError(status, message); }
function db() { if (!bindings.cloudflare && !bindings.publicOrigin) fail(503, "Adresa publică a aplicației nu este configurată."); if (!bindings.DB) fail(503, "Baza de date nu este configurată."); return bindings.DB; }
function json(data: unknown, status = 200, cookie?: string) {
  const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  if (cookie) headers.set("Set-Cookie", cookie);
  return Response.json(data, { status, headers });
}
function sessionCookie(request: Request, token: string, maxAge = sessionDuration / 1000) {
  const secure = new URL(bindings.publicOrigin ?? request.url).protocol === "https:";
  return `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}
function getToken(request: Request) {
  return request.headers.get("cookie")?.split(";").map(value => value.trim()).find(value => value.startsWith(cookieName + "="))?.slice(cookieName.length + 1) ?? "";
}
async function currentAccount(request: Request) {
  const token = getToken(request);
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  return db().prepare(`SELECT ${accountFields.split(", ").map(field => "a." + field).join(", ")} FROM accounts a JOIN account_sessions s ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_at>? AND a.active=1`).bind(await digest(token), Date.now()).first<Account>();
}
async function newSession(request: Request, accountId: string) {
  const token = randomToken();
  await db().batch([
    db().prepare("DELETE FROM account_sessions WHERE expires_at<=?").bind(Date.now()),
    db().prepare("INSERT INTO account_sessions(token_hash,account_id,expires_at) VALUES(?,?,?)").bind(await digest(token), accountId, Date.now() + sessionDuration),
  ]);
  return sessionCookie(request, token);
}
async function rows<T>(statement: SchoolStatement) { return (await statement.all<T>()).results; }
async function directory(account: Account) {
  const database = db();
  if (account.role === "admin") {
    const [schools, classes, accounts, assignments, enrollments] = await Promise.all([
      rows<School>(database.prepare("SELECT id,name,city FROM schools ORDER BY name")),
      rows<SchoolClass>(database.prepare(`SELECT ${classFields} FROM school_classes ORDER BY school_year DESC,grade,section`)),
      rows<Account>(database.prepare(`SELECT ${accountFields} FROM accounts WHERE role!='admin' ORDER BY display_name`)),
      rows<Assignment>(database.prepare(`SELECT ${assignmentFields} FROM teacher_assignments`)),
      rows<Enrollment>(database.prepare(`SELECT ${enrollmentFields} FROM student_enrollments`)),
    ]);
    return { schools, classes, accounts, assignments, enrollments };
  }
  if (account.role === "teacher") {
    const [schools, classes, assignments, enrollments, roster] = await Promise.all([
      rows<School>(database.prepare("SELECT id,name,city FROM schools WHERE id=?").bind(account.schoolId)),
      rows<SchoolClass>(database.prepare(`SELECT ${classFields} FROM school_classes WHERE id IN (SELECT class_id FROM teacher_assignments WHERE teacher_id=?) ORDER BY school_year DESC,grade,section`).bind(account.id)),
      rows<Assignment>(database.prepare(`SELECT ${assignmentFields} FROM teacher_assignments WHERE teacher_id=?`).bind(account.id)),
      rows<Enrollment>(database.prepare(`SELECT ${enrollmentFields} FROM student_enrollments WHERE class_id IN (SELECT class_id FROM teacher_assignments WHERE teacher_id=?)`).bind(account.id)),
      rows<Account>(database.prepare("SELECT id,school_id AS schoolId,role,display_name AS displayName,active FROM accounts WHERE id IN (SELECT student_id FROM student_enrollments WHERE class_id IN (SELECT class_id FROM teacher_assignments WHERE teacher_id=?)) ORDER BY display_name").bind(account.id)),
    ]);
    return { schools, classes, accounts: roster, assignments, enrollments };
  }
  const [schools, classes, enrollments] = await Promise.all([
    rows<School>(database.prepare("SELECT id,name,city FROM schools WHERE id=?").bind(account.schoolId)),
    rows<SchoolClass>(database.prepare(`SELECT ${classFields} FROM school_classes WHERE id IN (SELECT class_id FROM student_enrollments WHERE student_id=?) ORDER BY school_year DESC`).bind(account.id)),
    rows<Enrollment>(database.prepare(`SELECT ${enrollmentFields} FROM student_enrollments WHERE student_id=?`).bind(account.id)),
  ]);
  return { schools, classes, accounts: [], assignments: [], enrollments };
}
async function hasAdmin() { return !!await db().prepare("SELECT id FROM accounts WHERE role='admin' LIMIT 1").first(); }
function handleError(error: unknown) {
  if (error instanceof HttpError) return json({ error: error.message }, error.status);
  const message = String(error);
  if (message.includes("UNIQUE constraint failed")) return json({ error: "Există deja o înregistrare cu aceste date." }, 409);
  if (message.includes("no such table")) return json({ error: "Baza de date trebuie inițializată înainte de utilizare." }, 503);
  console.error("School administration:", message);
  return json({ error: "Operațiunea nu a reușit. Încearcă din nou." }, 500);
}
export async function GET(request: Request) {
  try {
    const account = await currentAccount(request);
    if (!account) return json({ account: null, setupAvailable: !(await hasAdmin()) && (bindings.NOR_QUEST_SETUP_TOKEN?.length ?? 0) >= 32 });
    return json({ account, data: account.mustChangePassword ? null : await directory(account) });
  } catch (error) { return handleError(error); }
}
function field(body: Record<string, unknown>, key: string, max = 120, optional = false) {
  const raw = body[key];
  if (typeof raw !== "string") { if (optional && raw === undefined) return ""; fail(400, "Completează câmpurile obligatorii."); }
  const value = raw.trim();
  if ((!value && !optional) || value.length > max) fail(400, "Verifică lungimea câmpurilor.");
  return value;
}
function usernameField(body: Record<string, unknown>) {
  const username = normalizeUsername(field(body, "username", 40));
  if (!validUsername(username)) fail(400, "Utilizatorul trebuie să aibă 3–40 de caractere: litere mici, cifre, punct, cratimă sau underscore.");
  return username;
}
function passwordField(body: Record<string, unknown>, key = "password", min = 12) {
  const password = body[key];
  if (typeof password !== "string" || password.length < min || password.length > 128) fail(400, `Parola trebuie să aibă ${min}–128 de caractere.`);
  return password;
}
async function getClass(id: string) {
  const value = await db().prepare(`SELECT ${classFields} FROM school_classes WHERE id=?`).bind(id).first<SchoolClass>();
  if (!value) fail(404, "Clasa nu există."); return value;
}
async function getAccount(id: string, role?: Account["role"]) {
  const value = await db().prepare(`SELECT ${accountFields} FROM accounts WHERE id=? AND role!='admin'`).bind(id).first<Account>();
  if (!value || (role && value.role !== role)) fail(404, "Contul nu există."); return value;
}
async function requireSchool(id: string) {
  if (!await db().prepare("SELECT id FROM schools WHERE id=?").bind(id).first()) fail(404, "Școala nu există.");
}
function ensureSameSchool(account: Account, schoolClass: SchoolClass) {
  if (account.schoolId !== schoolClass.schoolId) fail(400, "Contul și clasa trebuie să aparțină aceleiași școli.");
}
async function takeLimit(key: string, limit: number) {
  const now = Date.now(), expires = now + 15 * 60 * 1000;
  const result = await db().prepare("INSERT INTO login_limits(key,attempts,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE attempts+1 END, expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts").bind(key,expires,now,now).first<{attempts:number}>();
  if ((result?.attempts ?? 0) > limit) fail(429, "Prea multe încercări. Revino peste 15 minute.");
}
export async function POST(request: Request) {
  try {
    if (request.headers.get("origin") !== (bindings.publicOrigin ?? new URL(request.url).origin) || !request.headers.get("content-type")?.startsWith("application/json")) fail(403, "Cerere nepermisă.");
    const body = await request.json() as Record<string, unknown>;
    if (!body || typeof body !== "object" || Array.isArray(body)) fail(400, "Date invalide.");
    const action = field(body, "action", 40);
    const database = db();
    if (action === "setup") {
      const expected = bindings.NOR_QUEST_SETUP_TOKEN;
      if (!expected || expected.length < 32 || await hasAdmin()) fail(403, "Configurarea inițială nu este disponibilă.");
      const token = field(body, "setupToken", 256);
      if (!safeEqual(await digest(token), await digest(expected))) fail(403, "Codul de configurare nu este corect.");
      const username = usernameField(body), password = passwordField(body, "password", 14), displayName = field(body, "displayName");
      const passwordHash = await hashPassword(password);
      await database.prepare("INSERT INTO accounts(id,role,display_name,username,password_hash,must_change_password) VALUES('platform-admin','admin',?,?,?,0)").bind(displayName,username,passwordHash).run();
      return json({ ok: true }, 201, await newSession(request, "platform-admin"));
    }
    if (action === "login") {
      const username = usernameField(body), password = passwordField(body, "password", 1);
      const key = await digest("login:" + username);
      await takeLimit(key, 8);
      const ip = bindings.cloudflare ? request.headers.get("cf-connecting-ip") : null; // trusted only behind the hosting proxy
      if (ip) await takeLimit(await digest("ip:" + ip), 50);
      const account = await database.prepare(`SELECT ${accountFields},password_hash AS passwordHash FROM accounts WHERE username=?`).bind(username).first<StoredAccount>();
      // Unknown accounts still perform a KDF to reduce timing differences.
      const hash = account?.passwordHash ?? "pbkdf2-sha256:100000:00000000000000000000000000000000:" + "0".repeat(64);
      const valid = await verifyPassword(password, hash);
      if (!valid || !account?.active) fail(401, "Utilizator sau parolă incorectă.");
      await database.batch([
        database.prepare("DELETE FROM login_limits WHERE key=?").bind(key),
        database.prepare("DELETE FROM login_limits WHERE expires_at<=?").bind(Date.now()),
      ]);
      return json({ ok: true }, 200, await newSession(request, account.id));
    }
    const account = await currentAccount(request);
    if (action === "logout") {
      const token = getToken(request);
      if (token) await database.prepare("DELETE FROM account_sessions WHERE token_hash=?").bind(await digest(token)).run();
      return json({ ok: true }, 200, sessionCookie(request, "", 0));
    }
    if (!account) fail(401, "Autentifică-te mai întâi.");
    if (action === "changePassword") {
      const oldPassword = passwordField(body, "oldPassword", 1), password = passwordField(body);
      if (oldPassword === password) fail(400, "Alege o parolă diferită.");
      await takeLimit(await digest("password:" + account.id), 8);
      const stored = await database.prepare("SELECT password_hash AS passwordHash FROM accounts WHERE id=?").bind(account.id).first<{passwordHash:string}>();
      if (!stored || !await verifyPassword(oldPassword,stored.passwordHash)) fail(400, "Parola actuală nu este corectă.");
      await database.batch([
        database.prepare("UPDATE accounts SET password_hash=?,must_change_password=0 WHERE id=?").bind(await hashPassword(password),account.id),
        database.prepare("DELETE FROM account_sessions WHERE account_id=?").bind(account.id),
      ]);
      return json({ ok:true }, 200, await newSession(request,account.id));
    }
    if (account.mustChangePassword) fail(403, "Schimbă parola temporară înainte de a continua.");
    if (account.role !== "admin") fail(403, "Doar administratorul poate modifica directorul școlilor.");
    switch (action) {
      case "saveSchool": {
        const name = field(body,"name"), city = field(body,"city",80,true), id = field(body,"id",80,true);
        if (id) {
          await requireSchool(id);
          await database.prepare("UPDATE schools SET name=?,city=? WHERE id=?").bind(name,city,id).run();
        } else await database.prepare("INSERT INTO schools(id,name,city) VALUES(?,?,?)").bind(randomToken(16),name,city).run();
        break;
      }
      case "createClass": {
        const schoolId = field(body,"schoolId",80), schoolYear = field(body,"schoolYear",9), section = field(body,"section",12).toUpperCase();
        const grade = Number(body.grade);
        if (!validSchoolYear(schoolYear) || !Number.isInteger(grade) || grade<0 || grade>12) fail(400,"Verifică anul școlar și nivelul clasei.");
        await requireSchool(schoolId);
        await database.prepare("INSERT INTO school_classes(id,school_id,school_year,grade,section) VALUES(?,?,?,?,?)").bind(randomToken(16),schoolId,schoolYear,grade,section).run();
        break;
      }
      case "createAccount": {
        const role = field(body,"role",10);
        if (role !== "teacher" && role !== "student") fail(400,"Rol invalid.");
        const schoolId = field(body,"schoolId",80), displayName = field(body,"displayName"), username = usernameField(body);
        await requireSchool(schoolId);
        const id = randomToken(16), password = temporaryPassword();
        const statements = [database.prepare("INSERT INTO accounts(id,school_id,role,display_name,username,password_hash) VALUES(?,?,?,?,?,?)").bind(id,schoolId,role,displayName,username,await hashPassword(password))];
        if (role === "student") {
          const schoolClass = await getClass(field(body,"classId",80));
          if (schoolClass.schoolId !== schoolId) fail(400,"Clasa nu aparține școlii.");
          statements.push(database.prepare("INSERT INTO student_enrollments(student_id,school_id,class_id,school_year) VALUES(?,?,?,?)").bind(id,schoolId,schoolClass.id,schoolClass.schoolYear));
        }
        await database.batch(statements);
        return json({ ok: true, credential: { username, password } }, 201);
      }
      case "assignTeacher": {
        const teacher = await getAccount(field(body,"teacherId",80),"teacher"), schoolClass = await getClass(field(body,"classId",80));
        ensureSameSchool(teacher,schoolClass);
        if (!teacher.active) fail(400,"Contul profesorului este inactiv.");
        const kind = field(body,"kind",10);
        if (kind !== "owner" && kind !== "subject") fail(400,"Tip de alocare invalid.");
        const subject = kind === "subject" ? field(body,"subject",80) : "";
        await database.prepare("INSERT INTO teacher_assignments(id,school_id,class_id,teacher_id,kind,subject) VALUES(?,?,?,?,?,?)").bind(randomToken(16),schoolClass.schoolId,schoolClass.id,teacher.id,kind,subject).run();
        break;
      }
      case "removeAssignment": {
        await database.prepare("DELETE FROM teacher_assignments WHERE id=?").bind(field(body,"id",80)).run();
        break;
      }
      case "enrollStudent": {
        const student = await getAccount(field(body,"studentId",80),"student"), schoolClass = await getClass(field(body,"classId",80));
        ensureSameSchool(student,schoolClass);
        await database.prepare("INSERT INTO student_enrollments(student_id,school_id,class_id,school_year) VALUES(?,?,?,?) ON CONFLICT(student_id,school_year) DO UPDATE SET class_id=excluded.class_id,school_id=excluded.school_id").bind(student.id,schoolClass.schoolId,schoolClass.id,schoolClass.schoolYear).run();
        break;
      }
      case "setAccountActive": {
        const target = await getAccount(field(body,"id",80));
        if (typeof body.active !== "boolean") fail(400,"Status invalid.");
        await database.batch([
          database.prepare("UPDATE accounts SET active=? WHERE id=?").bind(body.active ? 1:0,target.id),
          database.prepare("DELETE FROM account_sessions WHERE account_id=?").bind(target.id),
        ]);
        break;
      }
      case "renameAccount": {
        const target = await getAccount(field(body,"id",80));
        await database.prepare("UPDATE accounts SET display_name=? WHERE id=?").bind(field(body,"displayName"),target.id).run();
        break;
      }
      case "resetPassword": {
        const target = await getAccount(field(body,"id",80)), password = temporaryPassword();
        await database.batch([
          database.prepare("UPDATE accounts SET password_hash=?,must_change_password=1 WHERE id=?").bind(await hashPassword(password),target.id),
          database.prepare("DELETE FROM account_sessions WHERE account_id=?").bind(target.id),
        ]);
        return json({ ok:true, credential: { username: target.username, password } });
      }
      default: fail(400,"Acțiune necunoscută.");
    }
    return json({ ok:true });
  } catch (error) { return handleError(error); }
}
