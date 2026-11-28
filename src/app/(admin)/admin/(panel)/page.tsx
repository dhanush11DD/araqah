import Link from "next/link";
import { Badge, Bars, PageTop } from "@/components/admin/ui";
import { listActivity } from "@/lib/activity";
import { requireAdmin } from "@/lib/auth";
import { fmtDateTime } from "@/lib/format";
import { optionNames } from "@/lib/options";
import { STAGE_NAMES } from "@/lib/requests";
import { countBy, listRequests, requestStats } from "@/lib/store";

export const metadata = { title: "Dashboard" };

export default async function Overview({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireAdmin();
  const sp = await searchParams;
  const [stats, names, byStage, byService, byProfession, byNationality, recent, activity] = await Promise.all([
    requestStats(), optionNames(), countBy("current_stage"), countBy("service_type"), countBy("profession"), countBy("nationality"),
    listRequests({}, 1, 6), listActivity({ page: 1, pageSize: 8 }),
  ]);
  const top = (counts: Map<string, number>, kind: "service" | "profession" | "nationality") =>
    [...counts].map(([code, count]) => ({ name: names[kind][code]?.en ?? code, count })).sort((a, b) => b.count - a.count).slice(0, 6);
  const maxTrend = Math.max(1, ...stats.trend.map((t) => t.count));

  return (
    <>
      <PageTop title="Dashboard" intro={`Welcome back, ${user.name}.`}>
        <Link className="btn" href="/admin/requests">All requests</Link>
      </PageTop>
      {sp.denied && <p className="flash err">That page is for administrators only.</p>}
      <div className="grid g3">
        <div className="stat dark"><div className="l">Total requests</div><div className="n">{stats.total}</div></div>
        <div className="stat"><div className="l">New today</div><div className="n">{stats.today}</div></div>
        <div className="stat"><div className="l">Last 7 days</div><div className="n">{stats.week}</div></div>
      </div>

      <div className="split" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="card-head"><h2>Requests, last 14 days</h2><span className="muted small">Riyadh time</span></div>
          <div className="trend" role="img" aria-label="Requests per day over the last 14 days">
            {stats.trend.map((t) => (
              <div key={t.day} title={`${t.day}: ${t.count}`}>
                <i style={{ height: `${(t.count / maxTrend) * 100}%` }} />
                <span><b>{t.count}</b><br />{t.day.slice(8)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h2>By tracking stage</h2></div>
          <Bars rows={STAGE_NAMES.en.map((name, i) => ({ name: `${i + 1}. ${name}`, count: byStage.get(String(i + 1)) ?? 0 }))} />
        </div>
      </div>

      <div className="grid g3" style={{ marginTop: 16 }}>
        <div className="card"><div className="card-head"><h2>Service type</h2></div><Bars rows={top(byService, "service")} /></div>
        <div className="card"><div className="card-head"><h2>Profession</h2></div><Bars rows={top(byProfession, "profession")} /></div>
        <div className="card"><div className="card-head"><h2>Nationality</h2></div><Bars rows={top(byNationality, "nationality")} /></div>
      </div>

      <div className="split" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="card-head"><h2>Newest requests</h2><Link href="/admin/requests">View all →</Link></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Request</th><th>Customer</th><th>Profession</th><th>Stage</th></tr></thead>
              <tbody>
                {recent.rows.map((r) => (
                  <tr key={r.id}>
                    <td><Link className="mono" href={`/admin/requests/${r.id}`}>{r.trackingCode}</Link><div className="muted small">{fmtDateTime(r.createdAt)}</div></td>
                    <td>{r.fullName}<div className="muted small">{r.phone}</div></td>
                    <td>{names.profession[r.profession]?.en ?? r.profession}<div className="muted small">{names.nationality[r.nationality]?.en ?? r.nationality}</div></td>
                    <td><Badge tone={r.currentStage === 8 ? "ok" : r.currentStage === 1 ? "warn" : ""}>{r.currentStage}/8</Badge></td>
                  </tr>
                ))}
                {!recent.rows.length && <tr><td colSpan={4} className="empty">No requests yet. They appear here as soon as a customer submits the form.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h2>Recent activity</h2><Link href="/admin/logs">All logs →</Link></div>
          <ul className="steps" style={{ gap: 12 }}>
            {activity.rows.map((a) => (
              <li key={a.id} style={{ alignItems: "flex-start" }}>
                <Badge>{a.kind}</Badge>
                <span style={{ minWidth: 0 }}>{a.message}<div className="muted small">{a.actor} · {fmtDateTime(new Date(`${a.at.replace(" ", "T")}Z`))}</div></span>
              </li>
            ))}
            {!activity.rows.length && <li className="muted">Nothing yet.</li>}
          </ul>
        </div>
      </div>
    </>
  );
}
