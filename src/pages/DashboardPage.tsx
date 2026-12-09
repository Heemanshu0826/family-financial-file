import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileHeart,
  Landmark,
  Phone,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Wallet,
} from 'lucide-react';
import React, { useMemo } from 'react';
import { Badge } from '../components/FormFields';
import { useFinance } from '../context/FinanceContext';
import type { AccountCategory, PageId } from '../types/finance';
import {
  annualizePremium,
  auditNominations,
  buildCalendarEvents,
  daysUntil,
  formatCompactINR,
  formatDate,
  formatINR,
  getDueStatusMeta,
} from '../utils/formatters';

interface DashboardPageProps {
  onNavigate: (page: PageId) => void;
}

const CATEGORY_COLORS: Record<AccountCategory, { bar: string; dot: string }> = {
  Bank: { bar: 'bg-sky-500', dot: 'bg-sky-500' },
  FD: { bar: 'bg-amber-500', dot: 'bg-amber-500' },
  Demat: { bar: 'bg-indigo-500', dot: 'bg-indigo-500' },
  'Mutual Fund / SIP': { bar: 'bg-emerald-500', dot: 'bg-emerald-500' },
  'PPF / EPF / NPS': { bar: 'bg-teal-700', dot: 'bg-teal-700' },
};

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { data, hideSensitive } = useFinance();

  const metrics = useMemo(() => {
    const lifeCover = data.policies
      .filter((p) => p.category === 'Term' || p.category === 'LIC')
      .reduce((s, p) => s + p.sumAssured, 0);
    const healthCover = data.policies
      .filter((p) => p.category === 'Health')
      .reduce((s, p) => s + p.sumAssured, 0);
    const annualPremiums = data.policies.reduce(
      (s, p) => s + annualizePremium(p.premiumAmount, p.premiumFrequency),
      0
    );

    const totalAssets = data.accounts.reduce((s, a) => s + a.balance, 0);
    const totalLoans = data.loans.reduce((s, l) => s + l.outstandingAmount, 0);
    const monthlyEmi = data.loans.reduce((s, l) => s + l.monthlyEmi, 0);
    const netWorth = totalAssets - totalLoans;

    const categoryTotals = (
      ['Bank', 'FD', 'Demat', 'Mutual Fund / SIP', 'PPF / EPF / NPS'] as AccountCategory[]
    ).map((cat) => {
      const sum = data.accounts
        .filter((a) => a.category === cat)
        .reduce((s, a) => s + a.balance, 0);
      return {
        category: cat,
        amount: sum,
        percent: totalAssets > 0 ? Math.round((sum / totalAssets) * 100) : 0,
      };
    });

    return {
      lifeCover,
      healthCover,
      annualPremiums,
      totalAssets,
      totalLoans,
      monthlyEmi,
      netWorth,
      categoryTotals,
    };
  }, [data]);

  const nomAudit = useMemo(
    () => auditNominations(data.policies, data.accounts),
    [data.policies, data.accounts]
  );

  const upcomingEvents = useMemo(() => {
    const all = buildCalendarEvents(data);
    return all
      .filter((ev) => {
        if (ev.completed) return false;
        const d = daysUntil(ev.date);
        return d !== null && d >= -30 && d <= 45;
      })
      .slice(0, 6);
  }, [data]);

  const primaryContacts = useMemo(
    () => data.contacts.filter((c) => c.priority === 'Primary').slice(0, 4),
    [data.contacts]
  );

  const checklistDone = data.checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-6">
      {/* Header & Emergency Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
            Household Financial Overview
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            {data.profile.ownerName ? `${data.profile.ownerName}’s` : 'Family'} Financial File
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Unified dossier of policies, investments, liabilities, nominees, and emergency instructions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('emergency')}
          className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#102520] hover:bg-emerald-950 text-white px-5 py-3 text-sm font-semibold shadow-sm transition-all shrink-0"
        >
          <FileHeart className="w-4 h-4 text-amber-300" />
          Open Emergency “What To Do” Guide
          <ArrowRight className="w-4 h-4 text-emerald-300" />
        </button>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Insurance Cover */}
        <button
          type="button"
          onClick={() => onNavigate('insurance')}
          className="text-left rounded-2xl bg-white p-5 border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Insurance Cover
            </span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {formatCompactINR(metrics.lifeCover, hideSensitive)}
            </span>
            <span className="text-xs text-slate-500">Life / Term</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
            <span>
              Health: <strong>{formatCompactINR(metrics.healthCover, hideSensitive)}</strong>
            </span>
            <span className="font-medium text-emerald-700 group-hover:underline">
              {data.policies.length} policies →
            </span>
          </div>
        </button>

        {/* Total Accounts & Assets */}
        <button
          type="button"
          onClick={() => onNavigate('accounts')}
          className="text-left rounded-2xl bg-white p-5 border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Accounts &amp; Wealth
            </span>
            <span className="p-2 rounded-xl bg-sky-50 text-sky-700">
              <Landmark className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {formatCompactINR(metrics.totalAssets, hideSensitive)}
            </span>
            <span className="text-xs text-slate-500">Gross Assets</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
            <span>
              Net Worth: <strong>{formatCompactINR(metrics.netWorth, hideSensitive)}</strong>
            </span>
            <span className="font-medium text-emerald-700 group-hover:underline">
              {data.accounts.length} accounts →
            </span>
          </div>
        </button>

        {/* Loans & EMIs */}
        <button
          type="button"
          onClick={() => onNavigate('loans-budget')}
          className="text-left rounded-2xl bg-white p-5 border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Loans &amp; Liabilities
            </span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {formatCompactINR(metrics.totalLoans, hideSensitive)}
            </span>
            <span className="text-xs text-slate-500">Outstanding</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
            <span>
              Monthly EMI: <strong>{formatINR(metrics.monthlyEmi, hideSensitive)}</strong>
            </span>
            <span className="font-medium text-emerald-700 group-hover:underline">
              {data.loans.length} loans →
            </span>
          </div>
        </button>

        {/* Nomination Status */}
        <button
          type="button"
          onClick={() => onNavigate('nomination')}
          className="text-left rounded-2xl bg-white p-5 border border-slate-200/90 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Nomination Status
            </span>
            <span
              className={`p-2 rounded-xl ${
                nomAudit.missingCount > 0
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              <UserCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {nomAudit.scorePercent}%
            </span>
            <span className="text-xs text-slate-500">
              ({nomAudit.verifiedCount}/{nomAudit.items.length} verified)
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            {nomAudit.missingCount + nomAudit.needsReviewCount > 0 ? (
              <span className="font-semibold text-rose-600">
                {nomAudit.missingCount} missing • {nomAudit.needsReviewCount} review
              </span>
            ) : (
              <span className="font-semibold text-emerald-700">All nominees verified</span>
            )}
            <span className="font-medium text-emerald-700 group-hover:underline">Check →</span>
          </div>
        </button>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Asset Allocation + Upcoming Renewals */}
        <div className="lg:col-span-2 space-y-6">
          {/* Asset Mix Card */}
          <div className="rounded-2xl bg-white p-6 border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-700" />
                  Asset Distribution Across Accounts
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Liquidity &amp; long-term wealth split ({formatINR(metrics.totalAssets, hideSensitive)})
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('accounts')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Manage Accounts →
              </button>
            </div>

            {/* Stacked Progress Bar */}
            <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
              {metrics.categoryTotals.map((cat) =>
                cat.percent > 0 ? (
                  <div
                    key={cat.category}
                    style={{ width: `${cat.percent}%` }}
                    className={`${CATEGORY_COLORS[cat.category].bar} transition-all`}
                    title={`${cat.category}: ${cat.percent}%`}
                  />
                ) : null
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {metrics.categoryTotals.map((cat) => (
                <div
                  key={cat.category}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${CATEGORY_COLORS[cat.category].dot}`} />
                    <span className="text-xs font-semibold text-slate-700">{cat.category}</span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatCompactINR(cat.amount, hideSensitive)}
                    </span>
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {cat.percent}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Renewals & Cashflow */}
          <div className="rounded-2xl bg-white p-6 border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-amber-600" />
                  Upcoming Renewals, Maturities &amp; EMIs (Next 45 Days)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Annualized insurance outflow: {formatINR(metrics.annualPremiums, hideSensitive)}/yr
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 shrink-0"
              >
                Full Calendar →
              </button>
            </div>

            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No renewals or reminders due in the next 45 days.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingEvents.map((ev) => {
                  const days = daysUntil(ev.date);
                  const meta = getDueStatusMeta(days);
                  const tone =
                    meta.tone === 'danger'
                      ? 'rose'
                      : meta.tone === 'warning'
                        ? 'amber'
                        : 'emerald';
                  return (
                    <div
                      key={ev.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {ev.title}
                          </span>
                          <Badge tone="slate">{ev.type}</Badge>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">{ev.subtitle}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {ev.amount !== undefined && (
                          <span className="text-sm font-bold text-slate-800 tabular-nums">
                            {formatINR(ev.amount, hideSensitive)}
                          </span>
                        )}
                        <div className="text-right">
                          <Badge tone={tone}>{meta.label}</Badge>
                          <p className="text-[11px] text-slate-400 mt-0.5">{formatDate(ev.date)}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Nomination Alerts, Emergency Readiness, Primary Contacts */}
        <div className="space-y-6">
          {/* Nomination Checker Callout */}
          <div
            className={`rounded-2xl p-5 border shadow-xs ${
              nomAudit.missingCount + nomAudit.needsReviewCount > 0
                ? 'bg-rose-50/70 border-rose-200'
                : 'bg-emerald-50/70 border-emerald-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  {nomAudit.missingCount + nomAudit.needsReviewCount > 0 ? (
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  )}
                  Nomination Audit
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {nomAudit.missingCount > 0
                    ? `${nomAudit.missingCount} asset(s) have no nominee registered. Unnominated assets delay family claims.`
                    : nomAudit.needsReviewCount > 0
                      ? `${nomAudit.needsReviewCount} asset(s) need nominee share/relation review.`
                      : 'All policies and accounts have verified 100% nominations.'}
                </p>
              </div>
            </div>

            {nomAudit.items.filter((i) => i.status !== 'verified').length > 0 && (
              <div className="mt-3 space-y-2">
                {nomAudit.items
                  .filter((i) => i.status !== 'verified')
                  .slice(0, 3)
                  .map((item) => (
                    <div
                      key={`${item.sourceType}-${item.id}`}
                      className="rounded-xl bg-white/90 border border-rose-200/80 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{item.title}</p>
                        <p className="text-[11px] text-rose-700 truncate">
                          {item.issues[0]}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-slate-700 tabular-nums shrink-0">
                        {formatCompactINR(item.valueAmount, hideSensitive)}
                      </span>
                    </div>
                  ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('nomination')}
              className="mt-3.5 w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white py-2 px-3 text-xs font-semibold transition-colors"
            >
              Fix &amp; Verify Nominations →
            </button>
          </div>

          {/* Emergency Guide & Vault Summary */}
          <div className="rounded-2xl bg-white p-5 border border-slate-200/90 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Emergency Readiness</h2>
              <Badge tone="emerald">
                {checklistDone}/{data.checklist.length} steps
              </Badge>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs text-slate-700 space-y-1.5">
              <p className="font-semibold text-slate-900">Physical Vault Location</p>
              <p className="leading-relaxed">
                {data.profile.physicalVaultLocation || 'Not specified — update in Emergency Guide.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('emergency')}
              className="w-full rounded-xl border border-emerald-700 text-emerald-800 hover:bg-emerald-50 py-2 px-3 text-xs font-semibold transition-colors"
            >
              View &amp; Print 1-Page Guide
            </button>
          </div>

          {/* Key Contacts Quick Card */}
          <div className="rounded-2xl bg-white p-5 border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900">First-Call Contacts</h2>
              <button
                type="button"
                onClick={() => onNavigate('contacts')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                All ({data.contacts.length}) →
              </button>
            </div>
            <div className="space-y-2.5">
              {primaryContacts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50/80 border border-slate-100 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{c.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{c.role}</p>
                  </div>
                  <a
                    href={`tel:${c.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-2.5 py-1 text-[11px] font-semibold shrink-0"
                  >
                    <Phone className="w-3 h-3" />
                    Call
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
