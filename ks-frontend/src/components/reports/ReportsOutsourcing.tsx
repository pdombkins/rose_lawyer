/**
 * Reports → Leverage & outsourcing (28 Dec 2026).
 *
 * The Week 7 tool. For one matter it shows:
 *  - the hours pyramid by level, and where each workstream's hours sit;
 *  - what the work costs the firm against what the client pays;
 *  - a what-if: tick tasks to send to a legal process outsourcing (LPO)
 *    provider, set the provider's price and the supervision the firm keeps,
 *    and see the saving and who keeps it.
 *
 * It deliberately does not say which tasks should go. Deciding that is the
 * exercise; the report supplies the numbers.
 */

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Copy, Layers, Scale, Truck } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { LEVELS, LEVEL_COLOURS, type Level, aud, hrs, levelOf, safeStorageGet, safeStorageSet } from "@/utils/ksReporting";

type Matter = { id: string; title: string; fee_type: string | null; fixed_fee: number | null };
type Profile = { id: string; full_name: string | null; role: string | null; hourly_rate: number | null; cost_rate: number | null };
type TaskRow = {
  id: string;
  title: string;
  workstream: string | null;
  phase: string | null;
  status: string | null;
  task_assignments: { user_id: string | null; estimated_hours: number | null }[];
};
type Entry = { task_id: string | null; user_id: string | null; hours: number; hourly_rate: number | null; billable: boolean | null };

type Basis = "plan" | "recorded" | "remaining";

type Line = { userId: string; name: string; level: Level; hours: number; charge: number; cost: number };
type TaskCalc = {
  id: string;
  title: string;
  workstream: string;
  status: string;
  lines: Line[];
  hours: number;
  charge: number;
  cost: number;
};

const BASIS_LABEL: Record<Basis, string> = {
  plan: "Plan — estimated hours",
  recorded: "Recorded — time in the ledger",
  remaining: "Remaining — plan less recorded (work still to do)",
};

export function ReportsOutsourcing() {
  const [matters, setMatters] = useState<Matter[]>([]);
  const [matterId, setMatterId] = useState<string>("");
  const [profiles, setProfiles] = useState<Map<string, Profile>>(new Map());
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [basis, setBasis] = useState<Basis>("plan");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [lpoRate, setLpoRate] = useState("110");
  const [supervisionPct, setSupervisionPct] = useState("15");
  const [setupCost, setSetupCost] = useState("2000");
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      const [m, p, counts] = await Promise.all([
        supabase.from("matters").select("id, title, fee_type, fixed_fee").order("title"),
        supabase.from("profiles").select("id, full_name, role, hourly_rate, cost_rate"),
        supabase.from("tasks").select("matter_id"),
      ]);
      const list = (m.data || []) as Matter[];
      setMatters(list);
      setProfiles(new Map(((p.data || []) as Profile[]).map((x) => [x.id, x])));
      const n = new Map<string, number>();
      ((counts.data || []) as { matter_id: string }[]).forEach((t) => n.set(t.matter_id, (n.get(t.matter_id) || 0) + 1));
      const remembered = safeStorageGet("ks-outsourcing-matter");
      const pick =
        (remembered && list.find((x) => x.id === remembered)?.id) ||
        [...list].sort((a, b) => (n.get(b.id) || 0) - (n.get(a.id) || 0))[0]?.id ||
        "";
      setMatterId(pick);
      if (!pick) setLoading(false);
    })().catch((e) => {
      setError(e instanceof Error ? e.message : "Could not load matters.");
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!matterId) return;
    let cancelled = false;
    setLoading(true);
    safeStorageSet("ks-outsourcing-matter", matterId);
    (async () => {
      const [t, te] = await Promise.all([
        supabase
          .from("tasks")
          .select("id, title, workstream, phase, status, task_assignments(user_id, estimated_hours)")
          .eq("matter_id", matterId)
          .order("order_position"),
        supabase.from("time_entries").select("task_id, user_id, hours, hourly_rate, billable").eq("matter_id", matterId),
      ]);
      if (cancelled) return;
      if (t.error) throw t.error;
      setTasks((t.data || []) as unknown as TaskRow[]);
      setEntries(((te.data || []) as Entry[]).map((e) => ({ ...e, hours: Number(e.hours) || 0 })));
      try {
        setSelected(new Set(JSON.parse(safeStorageGet(`ks-outsourcing-sel-${matterId}`) || "[]")));
      } catch {
        setSelected(new Set());
      }
      setLoading(false);
    })().catch((e) => {
      if (!cancelled) {
        setError(e instanceof Error ? e.message : "Could not load the matter.");
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [matterId]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      safeStorageSet(`ks-outsourcing-sel-${matterId}`, JSON.stringify([...next]));
      return next;
    });
  };

  const matter = matters.find((m) => m.id === matterId) || null;
  const isFixed = (matter?.fee_type || "").toLowerCase().includes("fixed");
  const fee = Number(matter?.fixed_fee) || 0;

  const calc: TaskCalc[] = useMemo(() => {
    const recorded = new Map<string, Map<string, number>>();
    entries.forEach((e) => {
      if (!e.task_id || !e.user_id || e.billable === false) return;
      if (!recorded.has(e.task_id)) recorded.set(e.task_id, new Map());
      const r = recorded.get(e.task_id)!;
      r.set(e.user_id, (r.get(e.user_id) || 0) + e.hours);
    });
    return tasks.map((t) => {
      const plan = new Map<string, number>();
      (t.task_assignments || []).forEach((a) => {
        if (a.user_id) plan.set(a.user_id, (plan.get(a.user_id) || 0) + (Number(a.estimated_hours) || 0));
      });
      const rec = recorded.get(t.id) || new Map<string, number>();
      const ids = new Set([...plan.keys(), ...rec.keys()]);
      const lines: Line[] = [];
      ids.forEach((uid) => {
        const p = profiles.get(uid);
        const planned = plan.get(uid) || 0;
        const done = rec.get(uid) || 0;
        const h = basis === "plan" ? planned : basis === "recorded" ? done : Math.max(0, planned - done);
        if (h <= 0) return;
        lines.push({
          userId: uid,
          name: p?.full_name || "Unknown",
          level: levelOf(p?.role),
          hours: h,
          charge: h * (Number(p?.hourly_rate) || 0),
          cost: h * (Number(p?.cost_rate) || 0),
        });
      });
      lines.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
      return {
        id: t.id,
        title: t.title,
        workstream: t.workstream || t.phase || "Unassigned",
        status: t.status || "",
        lines,
        hours: lines.reduce((s, l) => s + l.hours, 0),
        charge: lines.reduce((s, l) => s + l.charge, 0),
        cost: lines.reduce((s, l) => s + l.cost, 0),
      };
    });
  }, [tasks, entries, profiles, basis]);

  const totals = useMemo(() => {
    const byLevel = new Map<Level, number>();
    let hours = 0,
      charge = 0,
      cost = 0;
    calc.forEach((t) =>
      t.lines.forEach((l) => {
        byLevel.set(l.level, (byLevel.get(l.level) || 0) + l.hours);
        hours += l.hours;
        charge += l.charge;
        cost += l.cost;
      }),
    );
    return { byLevel, hours, charge, cost };
  }, [calc]);

  const pyramid = LEVELS.map((l) => ({ level: l, hours: Math.round((totals.byLevel.get(l) || 0) * 10) / 10 }));

  const byWorkstream = useMemo(() => {
    const m = new Map<string, Record<string, number | string>>();
    calc.forEach((t) => {
      if (!m.has(t.workstream)) m.set(t.workstream, { workstream: t.workstream, ...Object.fromEntries(LEVELS.map((l) => [l, 0])) });
      const row = m.get(t.workstream)!;
      t.lines.forEach((l) => {
        if (LEVELS.includes(l.level)) row[l.level] = Math.round(((row[l.level] as number) + l.hours) * 10) / 10;
      });
    });
    return [...m.values()];
  }, [calc]);

  // What-if
  const rate = Math.max(0, Number(lpoRate) || 0);
  const supPct = Math.min(100, Math.max(0, Number(supervisionPct) || 0)) / 100;
  const setup = Math.max(0, Number(setupCost) || 0);
  const seniorCost = useMemo(() => {
    const sa = [...profiles.values()].filter((p) => levelOf(p.role) === "Senior associate").map((p) => Number(p.cost_rate) || 0);
    return sa.length ? sa.reduce((a, b) => a + b, 0) / sa.length : 0;
  }, [profiles]);
  const moved = calc.filter((t) => selected.has(t.id) && t.hours > 0);
  const movedHours = moved.reduce((s, t) => s + t.hours, 0);
  const movedCost = moved.reduce((s, t) => s + t.cost, 0);
  const movedCharge = moved.reduce((s, t) => s + t.charge, 0);
  const lpoCost = movedHours * rate;
  const supervisionHours = movedHours * supPct;
  const supervisionCost = supervisionHours * seniorCost;
  const newCost = moved.length ? lpoCost + supervisionCost + setup : 0;
  const saving = movedCost - newCost;
  const baseRevenue = isFixed ? fee : totals.charge;
  const marginBefore = baseRevenue - totals.cost;
  const marginAfter = isFixed ? fee - (totals.cost - movedCost + newCost) : totals.charge - movedCharge + lpoCost - (totals.cost - movedCost + newCost);

  const partnerHours = totals.byLevel.get("Partner") || 0;
  const leverage = partnerHours > 0 ? (totals.hours - partnerHours) / partnerHours : 0;

  const summary = () => {
    const lines = [
      `${matter?.title || "Matter"} — outsourcing what-if (${BASIS_LABEL[basis].split(" — ")[0].toLowerCase()} hours)`,
      ``,
      `Tasks to outsource (${moved.length}):`,
      ...moved.map((t) => `- ${t.title}: ${t.hours.toFixed(1)} h, now costs the firm ${aud(t.cost)} (${t.lines.map((l) => `${l.name} ${l.hours.toFixed(1)} h`).join(", ")})`),
      ``,
      `Assumptions: LPO at ${aud(rate)}/h; ${Math.round(supPct * 100)}% of the hours kept in-house as supervision at senior-associate cost (${aud(seniorCost)}/h); set-up ${aud(setup)}.`,
      `Cost to the firm of this work: ${aud(movedCost)} now, ${aud(newCost)} outsourced. Saving: ${aud(saving)}.`,
      isFixed
        ? `Fee: fixed at ${aud(fee)}. The client pays the same either way, so the saving goes to the firm's margin (${aud(marginBefore)} → ${aud(marginAfter)}) unless we agree to share it.`
        : `Fee: hourly. If the LPO's charge is passed on at cost, the client's bill for this work falls from ${aud(movedCharge)} to ${aud(lpoCost)}.`,
      ``,
      `Before we proceed: check the engagement letter for whether we need the client's consent to use a third party, and how confidential and personal information will be protected.`,
    ];
    return lines.join("\n");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this summary:", summary());
    }
  };

  const shown = calc.filter((t) => t.hours > 0 && (!search || `${t.title} ${t.workstream}`.toLowerCase().includes(search.toLowerCase())));
  shown.sort((a, b) => b.cost - a.cost);

  if (error) return <div className="py-12 text-center text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-end gap-6 pt-6">
          <div className="space-y-1">
            <Label>Matter</Label>
            <Select value={matterId} onValueChange={setMatterId}>
              <SelectTrigger className="w-96">
                <SelectValue placeholder="Choose a matter" />
              </SelectTrigger>
              <SelectContent>
                {matters.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Hours</Label>
            <Select value={basis} onValueChange={(v: Basis) => setBasis(v)}>
              <SelectTrigger className="w-96">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(BASIS_LABEL) as Basis[]).map((b) => (
                  <SelectItem key={b} value={b}>
                    {BASIS_LABEL[b]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {basis !== "remaining" && (
            <p className="max-w-sm text-xs text-muted-foreground">
              Outsourcing work that is already done saves nothing. Use <strong>Remaining</strong> to size the real saving from here.
            </p>
          )}
        </CardContent>
      </Card>

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">Loading matter…</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Kpi label="Hours" value={hrs(totals.hours)} />
            <Kpi label="Value at charge rates" value={aud(totals.charge)} />
            <Kpi label="Cost to the firm" value={aud(totals.cost)} hint="Hours × cost rates" />
            <Kpi
              label={isFixed ? "Fixed fee" : "Fee (hourly)"}
              value={isFixed ? aud(fee) : aud(totals.charge)}
              hint={isFixed ? `Margin at cost: ${aud(marginBefore)}` : `Margin at cost: ${aud(marginBefore)}`}
              tone={marginBefore < 0 ? "bad" : undefined}
            />
            <Kpi
              label="Leverage"
              value={partnerHours > 0 ? `${leverage.toFixed(1)} : 1` : "—"}
              hint="Hours below partner for every partner hour"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-base">
                  <Layers className="mr-2 h-5 w-5" />
                  The pyramid — hours by level
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={pyramid} layout="vertical" margin={{ left: 24, right: 48 }}>
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="level" width={120} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v: number) => [`${v} h`, "Hours"]} />
                    <Bar dataKey="hours" radius={[0, 4, 4, 0]}>
                      {pyramid.map((p) => (
                        <Cell key={p.level} fill={LEVEL_COLOURS[p.level]} />
                      ))}
                      <LabelList dataKey="hours" position="right" formatter={(v: number) => `${v} h`} style={{ fontSize: 12 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-base">
                  <Scale className="mr-2 h-5 w-5" />
                  Where each workstream's hours sit
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={byWorkstream} margin={{ right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="workstream" tick={{ fontSize: 11 }} interval={0} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v: number, n: string) => [`${v} h`, n]} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {LEVELS.map((l) => (
                      <Bar key={l} dataKey={l} stackId="w" fill={LEVEL_COLOURS[l]} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Truck className="mr-2 h-5 w-5" />
                Outsourcing what-if
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Tick the tasks you would send to a legal process outsourcing (LPO) provider. The report does not decide for you: judgement,
                confidentiality and supervision are your call.
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap items-end gap-4">
                <div className="space-y-1">
                  <Label>LPO price per hour (A$)</Label>
                  <Input className="w-32" type="number" min={0} value={lpoRate} onChange={(e) => setLpoRate(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Supervision kept in-house (% of hours)</Label>
                  <Input className="w-32" type="number" min={0} max={100} value={supervisionPct} onChange={(e) => setSupervisionPct(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>One-off set-up (A$)</Label>
                  <Input className="w-32" type="number" min={0} value={setupCost} onChange={(e) => setSetupCost(e.target.value)} />
                </div>
                <p className="max-w-sm text-xs text-muted-foreground">
                  Supervision is costed at the average senior-associate cost rate ({aud(seniorCost)}/h). Someone still has to brief,
                  check and sign off the work.
                </p>
              </div>

              <div className="grid gap-4 rounded-lg border bg-muted/30 p-4 md:grid-cols-4">
                <Result label="Hours outsourced" value={hrs(movedHours)} sub={`${moved.length} task${moved.length === 1 ? "" : "s"}`} />
                <Result label="Cost to the firm now" value={aud(movedCost)} />
                <Result
                  label="Cost if outsourced"
                  value={aud(newCost)}
                  sub={moved.length ? `LPO ${aud(lpoCost)} · supervision ${aud(supervisionCost)} · set-up ${aud(setup)}` : undefined}
                />
                <Result label="Saving" value={aud(saving)} tone={saving < 0 ? "bad" : saving > 0 ? "good" : undefined} />
              </div>

              {moved.length > 0 && (
                <div className="rounded-lg border p-4 text-sm">
                  <p className="font-medium">Who keeps the saving?</p>
                  {isFixed ? (
                    <p className="mt-1 text-muted-foreground">
                      This is a <strong>fixed-fee</strong> matter. The client pays {aud(fee)} whatever the work costs, so the saving goes to the
                      firm: margin moves from <strong>{aud(marginBefore)}</strong> to <strong>{aud(marginAfter)}</strong>. Nothing is passed
                      through unless the firm chooses to share it. Whether you may use a third party at all — and on what terms — depends on the
                      engagement letter.
                    </p>
                  ) : (
                    <p className="mt-1 text-muted-foreground">
                      This matter is billed <strong>hourly</strong>. If the provider's charge is passed on at cost, the client's bill for this work
                      falls from {aud(movedCharge)} to {aud(lpoCost)}, and the firm's margin moves from {aud(marginBefore)} to {aud(marginAfter)}.
                    </p>
                  )}
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => void copy()}>
                    <Copy className="mr-2 h-4 w-4" />
                    {copied ? "Copied" : "Copy summary for an email"}
                  </Button>
                </div>
              )}

              <div>
                <Input placeholder="Filter tasks…" value={search} onChange={(e) => setSearch(e.target.value)} className="mb-3 max-w-xs" />
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="w-8 py-2" />
                        <th>Task</th>
                        <th>Workstream</th>
                        <th>Who does it</th>
                        <th className="text-right">Hours</th>
                        <th className="text-right">Cost to firm</th>
                        <th className="text-right">At {aud(rate)}/h</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((t) => {
                        const on = selected.has(t.id);
                        return (
                          <tr key={t.id} className={`border-b last:border-0 ${on ? "bg-amber-50" : ""}`}>
                            <td className="py-2">
                              <Checkbox checked={on} onCheckedChange={() => toggle(t.id)} aria-label={`Outsource ${t.title}`} />
                            </td>
                            <td className="pr-3 font-medium">{t.title}</td>
                            <td className="pr-3 text-muted-foreground">{t.workstream}</td>
                            <td className="pr-3">
                              <div className="flex flex-wrap gap-1">
                                {t.lines.map((l) => (
                                  <span
                                    key={l.userId}
                                    className="rounded px-1.5 py-0.5 text-[11px]"
                                    style={{ background: LEVEL_COLOURS[l.level], color: l.level === "Paralegal" || l.level === "Associate" ? "#222" : "#fff" }}
                                    title={`${l.level}: ${l.hours.toFixed(1)} h`}
                                  >
                                    {l.name.split(" ")[0]} {l.hours.toFixed(1)}h
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="text-right">{t.hours.toFixed(1)}</td>
                            <td className="text-right">{aud(t.cost)}</td>
                            <td className="text-right text-muted-foreground">{aud(t.hours * rate)}</td>
                          </tr>
                        );
                      })}
                      {shown.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-muted-foreground">
                            No tasks with {basis === "recorded" ? "recorded time" : basis === "remaining" ? "work remaining" : "estimated hours"}.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function Kpi({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "bad" }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`mt-1 text-xl font-semibold ${tone === "bad" ? "text-red-600" : ""}`}>{value}</p>
        {hint && <p className={`mt-1 text-xs ${tone === "bad" ? "text-red-600" : "text-muted-foreground"}`}>{hint}</p>}
      </CardContent>
    </Card>
  );
}

function Result({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "good" | "bad" }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-lg font-semibold ${tone === "good" ? "text-green-700" : tone === "bad" ? "text-red-600" : ""}`}>{value}</p>
      {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  );
}
