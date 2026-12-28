/**
 * Reports → Resources (rewritten 28 Dec 2026).
 *
 * Utilisation = billable hours ÷ (business days × billable target), per fee
 * earner per month. "Recorded" uses the time ledger; "Planned" spreads each
 * task assignment's estimated hours across the business days between the
 * task's start and due dates.
 *
 * Fixed from the previous version:
 *  - months were compared as 'MMM yyyy' strings ("Apr 2027" < "Dec 2026"),
 *    which mixed up past and future months;
 *  - the window was ±6 months from today's date, so a matter running in a
 *    different term showed nothing; it now follows the data;
 *  - non-billable time counted towards utilisation;
 *  - there was no way to look at one matter.
 */

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Clock, Users, BarChart3, Info } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { getBillableTarget } from "@/utils/utilizationCalculator";
import {
  LEVELS,
  LEVEL_COLOURS,
  type Level,
  aud,
  businessDaysInMonth,
  isFeeEarner,
  levelOf,
  monthKey,
  monthLabel,
  monthsBetween,
  spreadByMonth,
  utilisationBand,
} from "@/utils/ksReporting";

type Person = { id: string; name: string; level: Level; charge: number; cost: number };
type Matter = { id: string; title: string };
type Entry = { user_id: string | null; matter_id: string; date: string; hours: number; billable: boolean | null };
type Assignment = {
  user_id: string | null;
  estimated_hours: number | null;
  task: { matter_id: string; commencement_date: string | null; due_date: string | null } | null;
};

type Basis = "recorded" | "planned";

export function ReportsResources() {
  const [people, setPeople] = useState<Person[]>([]);
  const [matters, setMatters] = useState<Matter[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [target, setTarget] = useState(6);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [basis, setBasis] = useState<Basis>("recorded");
  const [matterFilter, setMatterFilter] = useState<string>("all");
  const [levelFilter, setLevelFilter] = useState<string>("all");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const [t, prof, mat, te, ta] = await Promise.all([
          getBillableTarget(),
          supabase.from("profiles").select("id, full_name, role, hourly_rate, cost_rate").order("full_name"),
          supabase.from("matters").select("id, title").order("title"),
          supabase.from("time_entries").select("user_id, matter_id, date, hours, billable"),
          supabase
            .from("task_assignments")
            .select("user_id, estimated_hours, task:tasks!inner(matter_id, commencement_date, due_date)"),
        ]);
        if (cancelled) return;
        if (prof.error) throw prof.error;
        setTarget(t);
        setPeople(
          (prof.data || [])
            .filter((p: { role: string | null }) => isFeeEarner(p.role))
            .map((p: { id: string; full_name: string | null; role: string | null; hourly_rate: number | null; cost_rate: number | null }) => ({
              id: p.id,
              name: p.full_name || "Unknown",
              level: levelOf(p.role),
              charge: Number(p.hourly_rate) || 0,
              cost: Number(p.cost_rate) || 0,
            })),
        );
        setMatters((mat.data || []) as Matter[]);
        setEntries(((te.data || []) as Entry[]).map((e) => ({ ...e, hours: Number(e.hours) || 0 })));
        setAssignments((ta.data || []) as unknown as Assignment[]);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load resource data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const visiblePeople = useMemo(
    () => people.filter((p) => levelFilter === "all" || p.level === levelFilter).sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.name.localeCompare(b.name)),
    [people, levelFilter],
  );

  // hours[personId][month]
  const { hours, months } = useMemo(() => {
    const h = new Map<string, Map<string, number>>();
    const add = (pid: string, mk: string, n: number) => {
      if (!h.has(pid)) h.set(pid, new Map());
      const row = h.get(pid)!;
      row.set(mk, (row.get(mk) || 0) + n);
    };
    const keys: string[] = [];
    if (basis === "recorded") {
      entries.forEach((e) => {
        if (!e.user_id || e.billable === false) return;
        if (matterFilter !== "all" && e.matter_id !== matterFilter) return;
        const mk = monthKey(e.date);
        keys.push(mk);
        add(e.user_id, mk, e.hours);
      });
    } else {
      assignments.forEach((a) => {
        if (!a.user_id || !a.task) return;
        if (matterFilter !== "all" && a.task.matter_id !== matterFilter) return;
        const est = Number(a.estimated_hours) || 0;
        const start = a.task.commencement_date ? new Date(a.task.commencement_date) : a.task.due_date ? new Date(a.task.due_date) : null;
        if (!start || est <= 0) return;
        const end = a.task.due_date ? new Date(a.task.due_date) : start;
        spreadByMonth(est, start, end).forEach((n, mk) => {
          keys.push(mk);
          add(a.user_id!, mk, n);
        });
      });
    }
    if (keys.length === 0) return { hours: h, months: [] as string[] };
    keys.sort();
    return { hours: h, months: monthsBetween(keys[0], keys[keys.length - 1], 18) };
  }, [entries, assignments, basis, matterFilter]);

  const nowKey = monthKey(new Date());

  const utilisation = (pid: string, mk: string) => {
    const n = hours.get(pid)?.get(mk) || 0;
    const cap = businessDaysInMonth(mk) * target;
    return { n, pct: cap > 0 ? (n / cap) * 100 : 0 };
  };

  const levelChart = useMemo(
    () =>
      months.map((mk) => {
        const row: Record<string, string | number> = { month: monthLabel(mk) };
        LEVELS.forEach((l) => (row[l] = 0));
        people.forEach((p) => {
          const n = hours.get(p.id)?.get(mk) || 0;
          if (n > 0) row[p.level] = Math.round(((row[p.level] as number) + n) * 10) / 10;
        });
        return row;
      }),
    [months, people, hours],
  );

  if (loading) return <div className="py-12 text-center text-muted-foreground">Loading resource data…</div>;
  if (error) return <div className="py-12 text-center text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-end gap-6 pt-6">
          <div className="space-y-1">
            <Label>Hours</Label>
            <Select value={basis} onValueChange={(v: Basis) => setBasis(v)}>
              <SelectTrigger className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recorded">Recorded (billable time in the ledger)</SelectItem>
                <SelectItem value="planned">Planned (estimates spread over task dates)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Matter</Label>
            <Select value={matterFilter} onValueChange={setMatterFilter}>
              <SelectTrigger className="w-80">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All matters you can see</SelectItem>
                {matters.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Level</Label>
            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All levels</SelectItem>
                {LEVELS.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p className="ml-auto max-w-md text-xs text-muted-foreground">
            <Info className="mr-1 inline h-3.5 w-3.5" />
            Target: <strong>{target} billable hours a day</strong>. Only matters you can see are counted, so firm-wide utilisation is
            understated — read these figures as one matter's share of each person's capacity.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Clock className="mr-2 h-5 w-5" />
            Utilisation by month
          </CardTitle>
        </CardHeader>
        <CardContent>
          {months.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No {basis === "recorded" ? "billable time has been recorded" : "estimated hours are planned"} for this selection.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-1 text-sm">
                <thead>
                  <tr>
                    <th className="sticky left-0 bg-background px-2 text-left font-medium">Fee earner</th>
                    {months.map((mk) => (
                      <th key={mk} className={`min-w-20 px-1 text-center text-xs font-medium ${mk === nowKey ? "text-primary-burgundy" : "text-muted-foreground"}`}>
                        {monthLabel(mk)}
                        {mk === nowKey && <div className="text-[10px]">this month</div>}
                      </th>
                    ))}
                    <th className="px-2 text-right text-xs font-medium text-muted-foreground">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {visiblePeople.map((p) => {
                    const total = months.reduce((s, mk) => s + (hours.get(p.id)?.get(mk) || 0), 0);
                    return (
                      <tr key={p.id}>
                        <td className="sticky left-0 bg-background px-2 py-1">
                          <div className="font-medium">{p.name}</div>
                          <div className="text-xs text-muted-foreground">{p.level}</div>
                        </td>
                        {months.map((mk) => {
                          const { n, pct } = utilisation(p.id, mk);
                          const band = utilisationBand(pct);
                          return (
                            <td
                              key={mk}
                              className="rounded px-1 py-1.5 text-center"
                              style={{ background: band.bg, color: band.fg }}
                              title={`${p.name}, ${monthLabel(mk)}: ${n.toFixed(1)} h of ${(businessDaysInMonth(mk) * target).toFixed(0)} h capacity`}
                            >
                              {n > 0 ? (
                                <>
                                  <div className="font-semibold">{Math.round(pct)}%</div>
                                  <div className="text-[10px] opacity-80">{n.toFixed(1)} h</div>
                                </>
                              ) : (
                                "–"
                              )}
                            </td>
                          );
                        })}
                        <td className="px-2 text-right font-medium">{total.toFixed(1)} h</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                {[30, 65, 95, 120].map((v) => {
                  const b = utilisationBand(v);
                  return (
                    <span key={v} className="flex items-center gap-1.5">
                      <span className="inline-block h-3 w-5 rounded" style={{ background: b.bg, border: "1px solid hsl(0 0% 85%)" }} />
                      {b.label}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {months.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="mr-2 h-5 w-5" />
              Hours by level, by month
            </CardTitle>
            <p className="text-sm text-muted-foreground">Who is doing the work. A healthy pyramid has most hours at the bottom.</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={levelChart} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} label={{ value: "Hours", angle: -90, position: "insideLeft", fontSize: 12 }} />
                <Tooltip formatter={(v: number, name: string) => [`${v} h`, name]} />
                <Legend />
                {LEVELS.map((l) => (
                  <Bar key={l} dataKey={l} stackId="h" fill={LEVEL_COLOURS[l]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="mr-2 h-5 w-5" />
            Team and rates
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Charge rate is what the client is billed per hour. Cost rate is what an hour costs the firm (salary and overheads).
          </p>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-2">Fee earner</th>
                <th>Level</th>
                <th className="text-right">Charge rate</th>
                <th className="text-right">Cost rate</th>
                <th className="text-right">Margin per hour</th>
              </tr>
            </thead>
            <tbody>
              {visiblePeople.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="py-2 font-medium">{p.name}</td>
                  <td>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: LEVEL_COLOURS[p.level] }} />
                      {p.level}
                    </span>
                  </td>
                  <td className="text-right">{aud(p.charge)}</td>
                  <td className="text-right">{aud(p.cost)}</td>
                  <td className="text-right">{aud(p.charge - p.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
