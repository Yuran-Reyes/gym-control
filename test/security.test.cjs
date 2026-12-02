const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { PGlite } = require("@electric-sql/pglite");

test("PostgreSQL RLS isolates both users and denies anonymous reads and writes", async () => {
  const db = new PGlite();
  const alice = "00000000-0000-4000-8000-000000000001";
  const bob = "00000000-0000-4000-8000-000000000002";
  try {
    await db.exec(`create role anon; create role authenticated;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth to authenticated;
      insert into auth.users values ('${alice}'),('${bob}');`);
    const schema = readFileSync("supabase/schema.sql", "utf8");
    await db.exec(schema);
    await db.exec(schema);
    await db.exec(
      `set role authenticated; select set_config('request.jwt.claim.sub','${alice}',false);`,
    );
    await db.exec(
      "insert into gym_duo_profiles(profile,payload) values ('Ali','{}');",
    );
    await assert.rejects(
      db.exec("update gym_duo_profiles set profile='Yuran';"),
      /permission denied/,
    );
    await db.exec(`select set_config('request.jwt.claim.sub','${bob}',false);`);
    assert.equal(
      (await db.query("select * from gym_duo_profiles")).rows.length,
      0,
    );
    await assert.rejects(
      db.exec(
        `insert into gym_duo_profiles(owner_id,profile,payload) values ('${alice}','Yuran','{}');`,
      ),
      /row-level security/,
    );
    assert.equal(
      (await db.query("update gym_duo_profiles set version=2 returning *")).rows
        .length,
      0,
    );
    await db.exec(
      "insert into gym_duo_profiles(profile,payload) values ('Yuran','{}');",
    );
    assert.equal(
      (
        await db.query(
          "update gym_duo_profiles set version=2 where version=1 returning *",
        )
      ).rows.length,
      1,
    );
    assert.equal(
      (
        await db.query(
          "update gym_duo_profiles set version=2 where version=1 returning *",
        )
      ).rows.length,
      0,
    );
    await db.exec("reset role; set role anon;");
    await assert.rejects(
      db.query("select * from gym_duo_profiles"),
      /permission denied/,
    );
    await assert.rejects(
      db.exec(
        "insert into gym_duo_profiles(profile,payload) values ('Ali','{}');",
      ),
      /permission denied/,
    );
  } finally {
    await db.close();
  }
});
