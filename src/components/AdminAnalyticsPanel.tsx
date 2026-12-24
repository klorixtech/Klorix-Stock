import { useMemo } from 'react';
import {
  Activity,
  Compass,
  Globe,
  Laptop,
  MapPin,
  Monitor,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import { formatDateTime, type VisitorRecord } from '../types/klorix';

interface AdminAnalyticsPanelProps {
  visits: VisitorRecord[];
  permissionError: boolean;
  onDeleteVisit?: (id: string) => void;
  busyId?: string | null;
}

interface BreakdownRow {
  label: string;
  count: number;
  pct: number;
}

function buildBreakdown(items: string[], limit = 8): BreakdownRow[] {
  const counts = new Map<string, number>();
  for (const raw of items) {
    const label = (raw || 'Unknown').trim() || 'Unknown';
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  const total = items.length || 1;
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, count]) => ({
      label,
      count,
      pct: Math.round((count / total) * 100),
    }));
}

function getDayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function AdminAnalyticsPanel({
  visits,
  permissionError,
  onDeleteVisit,
  busyId,
}: AdminAnalyticsPanelProps) {
  const stats = useMemo(() => {
    const now = Date.now();
    const todayKey = getDayKey(now);
    const sevenDaysAgo = now - 7 * 86400000;

    let todayCount = 0;
    let weekCount = 0;
    const dayCounts = new Map<string, number>();

    for (let i = 6; i >= 0; i--) {
      dayCounts.set(getDayKey(now - i * 86400000), 0);
    }

    for (const v of visits) {
      const k = v.dayKey || getDayKey(v.visitedAt);
      if (k === todayKey) todayCount += 1;
      if (v.visitedAt >= sevenDaysAgo) weekCount += 1;
      if (dayCounts.has(k)) {
        dayCounts.set(k, (dayCounts.get(k) || 0) + 1);
      }
    }

    const dailySeries = Array.from(dayCounts.entries()).map(([key, count]) => {
      const parts = key.split('-');
      const shortLabel = parts.length === 3 ? `${parts[2]}/${parts[1]}` : key;
      return { key, shortLabel, count };
    });

    const maxDaily = Math.max(1, ...dailySeries.map((d) => d.count));

    const sources = buildBreakdown(visits.map((v) => v.referrerSource));
    const locations = buildBreakdown(
      visits.map((v) => (v.city ? `${v.city}, ${v.country}` : v.country || 'Unknown'))
    );
    const countries = buildBreakdown(visits.map((v) => v.country || 'Unknown'));
    const devices = buildBreakdown(visits.map((v) => v.deviceType || 'Desktop'));
    const osList = buildBreakdown(visits.map((v) => v.os || 'Other'));
    const browsers = buildBreakdown(visits.map((v) => v.browser || 'Other'));

    return {
      total: visits.length,
      todayCount,
      weekCount,
      topSource: sources[0]?.label || '—',
      topCountry: countries[0]?.label || '—',
      dailySeries,
      maxDaily,
      sources,
      locations,
      countries,
      devices,
      osList,
      browsers,
    };
  }, [visits]);

  if (permissionError) {
    return (
      <section className="glass-surface rounded-2xl p-6 space-y-3 border border-amber-500/35">
        <div className="flex items-center gap-2.5 text-amber-300 font-bold">
          <Activity className="w-5 h-5" />
          <span>Visitor Analytics চালু করতে Firestore Rules আপডেট করুন</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          নতুন <code className="font-mono text-pink-300">visits</code> কালেকশনের রুলস প্রজেক্টের{' '}
          <code className="font-mono text-pink-300">firestore.rules</code> ফাইলে যোগ করা হয়েছে।
          ভিজিটর ডাটা দেখতে সেটি কপি করে <strong>Firebase Console → Firestore Database → Rules</strong>-এ
          পেস্ট করে <strong>Publish</strong> করুন।
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-surface rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>মোট ভিজিট (সর্বশেষ ৩০০)</span>
            <Activity className="w-4 h-4 text-[#ff4d94]" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-mono text-white tabular-nums">
            {stats.total}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Total Sessions</div>
        </div>

        <div className="glass-surface rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>আজকের ভিজিটর</span>
            <Globe className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-mono text-emerald-400 tabular-nums">
            {stats.todayCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Today</div>
        </div>

        <div className="glass-surface rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>গত ৭ দিন</span>
            <Compass className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-mono text-cyan-300 tabular-nums">
            {stats.weekCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Top: {stats.topSource}</div>
        </div>

        <div className="glass-surface rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>শীর্ষ দেশ</span>
            <MapPin className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-extrabold text-amber-300 truncate">
            {stats.topCountry}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            {stats.countries.length}টি দেশ/অঞ্চল
          </div>
        </div>
      </section>

      {/* 7-day trend bar chart */}
      <section className="glass-surface rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-white">গত ৭ দিনের ভিজিট ট্রেন্ড</h2>
            <p className="text-xs text-slate-400 mt-0.5">প্রতিদিনের ইউনিক ব্রাউজার সেশন</p>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-36 pt-4">
          {stats.dailySeries.map((day) => {
            const heightPct = day.count === 0 ? 4 : Math.max(12, Math.round((day.count / stats.maxDaily) * 100));
            return (
              <div key={day.key} className="flex flex-col items-center justify-end h-full gap-1.5">
                <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                  {day.count}
                </span>
                <div className="w-full max-w-[44px] flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all ${
                      day.count > 0
                        ? 'bg-gradient-to-t from-[#ff1a75] to-[#ff70a6]'
                        : 'bg-white/10'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-400">{day.shortLabel}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Breakdowns: Sources, Locations, Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sources */}
        <section className="glass-surface rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#ff4d94]" />
            <span>কোথা থেকে আসছে (Traffic Source)</span>
          </h3>
          {stats.sources.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">এখনো কোনো ডাটা নেই।</p>
          ) : (
            <div className="space-y-2.5">
              {stats.sources.map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 truncate pr-2">{row.label}</span>
                    <span className="font-mono text-slate-400 shrink-0 tabular-nums">
                      {row.count} ({row.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#ff1a75]"
                      style={{ width: `${Math.max(4, row.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Locations */}
        <section className="glass-surface rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            <span>লোকেশন / দেশ (Location)</span>
          </h3>
          {stats.locations.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">এখনো কোনো ডাটা নেই।</p>
          ) : (
            <div className="space-y-2.5">
              {stats.locations.map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 truncate pr-2">{row.label}</span>
                    <span className="font-mono text-slate-400 shrink-0 tabular-nums">
                      {row.count} ({row.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${Math.max(4, row.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Devices + OS + Browser */}
        <section className="glass-surface rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Monitor className="w-4 h-4 text-cyan-400" />
            <span>ডিভাইস ও ব্রাউজার</span>
          </h3>

          <div className="grid grid-cols-3 gap-2">
            {(['Desktop', 'Mobile', 'Tablet'] as const).map((dt) => {
              const found = stats.devices.find((d) => d.label === dt);
              const Icon = dt === 'Mobile' ? Smartphone : dt === 'Tablet' ? Tablet : Laptop;
              return (
                <div
                  key={dt}
                  className="rounded-xl bg-white/[0.04] border border-white/10 p-2.5 text-center"
                >
                  <Icon className="w-4 h-4 mx-auto text-cyan-300 mb-1" />
                  <div className="text-sm font-mono font-bold text-white tabular-nums">
                    {found?.count || 0}
                  </div>
                  <div className="text-[10px] text-slate-400">{dt}</div>
                </div>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
              OS &amp; Browser
            </div>
            <div className="flex flex-wrap gap-1.5">
              {stats.osList.map((row) => (
                <span
                  key={`os-${row.label}`}
                  className="text-[11px] font-mono text-slate-200 bg-white/[0.06] border border-white/10 px-2 py-1 rounded-md"
                >
                  {row.label}: {row.count}
                </span>
              ))}
              {stats.browsers.map((row) => (
                <span
                  key={`br-${row.label}`}
                  className="text-[11px] font-mono text-cyan-200 bg-cyan-500/10 border border-cyan-400/20 px-2 py-1 rounded-md"
                >
                  {row.label}: {row.count}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Recent Visitors Table */}
      <section className="glass-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white">সাম্প্রতিক ভিজিটর তালিকা</h3>
            <p className="text-xs text-slate-400">
              সর্বশেষ {Math.min(visits.length, 50)}টি সেশন (সময়, লোকেশন, সোর্স এবং ডিভাইস)
            </p>
          </div>
        </div>

        {visits.length === 0 ? (
          <div className="text-center py-10 text-xs text-slate-400">
            এখনো কোনো ভিজিট রেকর্ড জমা হয়নি। কেউ ওয়েবসাইট ভিজিট করলেই এখানে রিয়েল-টাইম দেখাবে।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2.5 pr-3 font-semibold">সময়</th>
                  <th className="py-2.5 pr-3 font-semibold">লোকেশন</th>
                  <th className="py-2.5 pr-3 font-semibold">সোর্স</th>
                  <th className="py-2.5 pr-3 font-semibold">ডিভাইস / OS</th>
                  <th className="py-2.5 pr-3 font-semibold">ব্রাউজার / স্ক্রিন</th>
                  {onDeleteVisit && <th className="py-2.5 pl-2 font-semibold text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {visits.slice(0, 50).map((v) => (
                  <tr key={v.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-2.5 pr-3 font-mono text-slate-300 whitespace-nowrap">
                      {formatDateTime(v.visitedAt)}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-200 whitespace-nowrap">
                      {v.city ? `${v.city}, ${v.country}` : v.country || 'Unknown'}
                    </td>
                    <td className="py-2.5 pr-3 text-[#ff85b3] whitespace-nowrap">
                      {v.referrerSource || 'Direct'}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-300 whitespace-nowrap">
                      {v.deviceType} · {v.os}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-slate-400 whitespace-nowrap">
                      {v.browser}
                      {v.screen ? ` (${v.screen})` : ''}
                    </td>
                    {onDeleteVisit && (
                      <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busyId === `visit-${v.id}`}
                          onClick={() => onDeleteVisit(v.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
                          title="Delete visit log"
                          aria-label="Delete visit log"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
