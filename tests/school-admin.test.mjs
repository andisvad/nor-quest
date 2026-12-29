import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { hashPassword, verifyPassword, temporaryPassword, validSchoolYear, validUsername, normalizeUsername } from "../app/school-auth.ts";

function fixture() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON");
  db.exec(readFileSync(new URL("../drizzle/0000_third_carnage.sql",import.meta.url),"utf8"));
  db.exec(`
    INSERT INTO schools(id,name) VALUES ('s1','School 1'),('s2','School 2');
    INSERT INTO school_classes VALUES ('c1','s1','2026-2027',4,'A'),('c2','s1','2026-2027',4,'B'),('c3','s2','2026-2027',4,'A'),('c4','s1','2027-2028',5,'A');
    INSERT INTO accounts(id,school_id,role,display_name,username,password_hash) VALUES
      ('t1','s1','teacher','Teacher 1','teacher1','not-a-password'),
      ('t2','s1','teacher','Teacher 2','teacher2','not-a-password'),
      ('t3','s2','teacher','Teacher 3','teacher3','not-a-password'),
      ('e1','s1','student','Student 1','student1','not-a-password');
  `);
  return db;
}
test("one class owner, multiple subject teachers and assignments",()=>{
  const db=fixture();
  db.exec("INSERT INTO teacher_assignments VALUES ('a1','s1','c1','t1','owner',''),('a2','s1','c1','t2','subject','Mathematics'),('a3','s1','c2','t1','subject','Science')");
  assert.throws(()=>db.exec("INSERT INTO teacher_assignments VALUES ('a4','s1','c1','t2','owner','')"),/UNIQUE/);
  assert.throws(()=>db.exec("INSERT INTO teacher_assignments VALUES ('a5','s1','c1','t3','subject','English')"),/FOREIGN KEY/);
  assert.throws(()=>db.exec("INSERT INTO teacher_assignments VALUES ('a6','s1','c1','t2','subject','')"),/CHECK/);
  db.close();
});
test("students have one class per academic year, preserving prior years and tenant boundaries",()=>{
  const db=fixture();
  db.exec("INSERT INTO student_enrollments VALUES ('e1','s1','c1','2026-2027'),('e1','s1','c4','2027-2028')");
  assert.throws(()=>db.exec("INSERT INTO student_enrollments VALUES ('e1','s1','c2','2026-2027')"),/UNIQUE/);
  assert.throws(()=>db.exec("UPDATE student_enrollments SET class_id='c3',school_id='s2' WHERE student_id='e1'"),/FOREIGN KEY/);
  db.exec("UPDATE student_enrollments SET class_id='c2' WHERE student_id='e1' AND school_year='2026-2027'");
  assert.equal(db.prepare("SELECT class_id FROM student_enrollments WHERE school_year='2027-2028'").get().class_id,"c4");
  db.close();
});
test("school scoped users and unique usernames",()=>{
  const db=fixture();
  assert.throws(()=>db.exec("INSERT INTO accounts(id,role,display_name,username,password_hash) VALUES('e2','student','Student 2','student2','hash')"),/CHECK/);
  assert.throws(()=>db.exec("INSERT INTO accounts(id,school_id,role,display_name,username,password_hash) VALUES('e2','s1','student','Student 2','student1','hash')"),/UNIQUE/);
  db.close();
});
test("passwords use distinct salted hashes and cannot be verified with a wrong password",async()=>{
  const password=temporaryPassword();
  const a=await hashPassword(password), b=await hashPassword(password);
  assert.notEqual(a,b);assert.ok(!a.includes(password));
  assert.equal(await verifyPassword(password,a),true);
  assert.equal(await verifyPassword("wrong-password",a),false);
  assert.equal(await verifyPassword(password,"invalid"),false);
});
test("school year and usernames have canonical validation",()=>{
  assert.equal(validSchoolYear("2026-2027"),true);
  assert.equal(validSchoolYear("2026-2028"),false);
  assert.equal(normalizeUsername(" Test.Student "),"test.student");
  assert.equal(validUsername("test.student"),true);
  assert.equal(validUsername("a b"),false);
});
