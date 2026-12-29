import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { openSchoolDatabase } from "../db/school-runtime-node.ts";

test("Node adapter applies migrations, enforces constraints, persists and batches atomically", async () => {
  const temp = mkdtempSync(join(tmpdir(), "norquest-node-test-"));
  try {
    const filename = join(temp,"school.sqlite");
    const db = openSchoolDatabase(filename,resolve("drizzle"));
    await db.prepare("INSERT INTO schools(id,name) VALUES(?,?)").bind("s1","Test school").run();
    await assert.rejects(db.batch([
      db.prepare("INSERT INTO schools(id,name) VALUES(?,?)").bind("s2","Test 2"),
      db.prepare("INSERT INTO schools(id,name) VALUES(?,?)").bind("s1","Duplicate"),
    ]), /UNIQUE/);
    assert.deepEqual((await db.prepare("SELECT id FROM schools ORDER BY id").all()).results.map(r=>r.id),["s1"]);
    const reopened = openSchoolDatabase(filename,resolve("drizzle"));
    assert.equal((await reopened.prepare("SELECT name FROM schools WHERE id=?").bind("s1").first()).name,"Test school");
    assert.equal(statSync(filename).mode & 0o777, 0o600);
    await assert.rejects(reopened.prepare("INSERT INTO school_classes VALUES ('c1','missing','2026-2027',4,'A')").run(),/FOREIGN KEY/);
  } finally { rmSync(temp,{recursive:true,force:true}); }
});
