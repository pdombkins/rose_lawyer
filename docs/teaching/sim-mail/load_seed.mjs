// Load seed_sim_mail.json into Supabase with the backend's credentials.
//   node docs/teaching/sim-mail/load_seed.mjs        (run from the repo root)
// Same effect as running seed_sim_mail.sql in the SQL editor. Idempotent.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(new URL("../../../backend/package.json", import.meta.url));
const { createClient } = require("@supabase/supabase-js");
const env = Object.fromEntries(
  readFileSync(new URL("../../../backend/.env", import.meta.url), "utf8")
    .split("\n").filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")]; }),
);
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const must = ({ error }) => { if (error) throw new Error(error.message); };
const bundle = JSON.parse(readFileSync(new URL("./seed_sim_mail.json", import.meta.url), "utf8"));
for (const b of bundle) {
  must(await db.from("sim_cases").upsert(b.case));
  must(await db.from("sim_personas").upsert(b.personas, { onConflict: "case_id,slug" }));
  must(await db.from("sim_weeks").upsert(b.weeks.map(({ case_id, week, title }) => ({ case_id, week, title })), { onConflict: "case_id,week", ignoreDuplicates: false }));
  const { data: ps } = await db.from("sim_personas").select("id, slug").eq("case_id", b.case.id);
  const id = Object.fromEntries(ps.map((p) => [p.slug, p.id]));
  const rows = b.scripts.map(({ persona, cc, ...s }) => ({ ...s, persona_id: id[persona], cc_persona_ids: cc.map((x) => id[x]) }));
  must(await db.from("sim_script").upsert(rows, { onConflict: "case_id,key" }));
  const keys = rows.map((r) => r.key);
  const { data: all } = await db.from("sim_script").select("key").eq("case_id", b.case.id);
  const stale = all.map((r) => r.key).filter((k) => !keys.includes(k));
  if (stale.length) must(await db.from("sim_script").delete().eq("case_id", b.case.id).in("key", stale));
  console.log(`${b.case.title}: ${b.personas.length} people, ${b.weeks.length} weeks, ${rows.length} emails${stale.length ? `, removed ${stale.length} old` : ""}`);
}
