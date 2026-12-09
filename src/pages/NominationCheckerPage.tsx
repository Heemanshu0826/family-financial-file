import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Badge, EmptyState, Field, inputCls } from '../components/FormFields';
import { Modal } from '../components/Modal';
import { useFinance } from '../context/FinanceContext';
import type { NominationAuditItem } from '../types/finance';
import {
  auditNominations,
  formatCompactINR,
  formatINR,
  maskIdentifier,
} from '../utils/formatters';

type StatusFilter = 'action-needed' | 'missing' | 'needs-review' | 'verified' | 'all';

export const NominationCheckerPage: React.FC = () => {
  const { data, hideSensitive, upsertPolicy, upsertAccount } = useFinance();
  const [filter, setFilter] = useState<StatusFilter>('action-needed');

  // Inline quick-assign modal state
  const [editingItem, setEditingItem] = useState<NominationAuditItem | null>(null);
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeRelation, setNomineeRelation] = useState('');
  const [nomineeShare, setNomineeShare] = useState(100);

  const audit = useMemo(
    () => auditNominations(data.policies, data.accounts),
    [data.policies, data.accounts]
  );

  const filteredItems = useMemo(() => {
    switch (filter) {
      case 'action-needed':
        return audit.items.filter((i) => i.status !== 'verified');
      case 'missing':
        return audit.items.filter((i) => i.status === 'missing');
      case 'needs-review':
        return audit.items.filter((i) => i.status === 'needs-review');
      case 'verified':
        return audit.items.filter((i) => i.status === 'verified');
      case 'all':
      default:
        return audit.items;
    }
  }, [audit.items, filter]);

  const openAssignModal = (item: NominationAuditItem) => {
    setEditingItem(item);
    setNomineeName(item.nomineeName || data.profile.primaryBeneficiary.split('(')[0].trim() || '');
    setNomineeRelation(item.nomineeRelation || 'Spouse');
    setNomineeShare(item.nomineeShare > 0 ? item.nomineeShare : 100);
  };

  const handleSaveNominee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    if (editingItem.sourceType === 'policy') {
      const pol = data.policies.find((p) => p.id === editingItem.id);
      if (pol) {
        upsertPolicy({
          ...pol,
          nomineeName: nomineeName.trim(),
          nomineeRelation: nomineeRelation.trim(),
          nomineeShare: Number(nomineeShare),
        });
      }
    } else {
      const acc = data.accounts.find((a) => a.id === editingItem.id);
      if (acc) {
        upsertAccount({
          ...acc,
          nomineeName: nomineeName.trim(),
          nomineeRelation: nomineeRelation.trim(),
          nomineeShare: Number(nomineeShare),
        });
      }
    }
    setEditingItem(null);
  };

  const uncoveredValue = audit.totalValue - audit.coveredValue;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Nomination Checker &amp; Readiness Audit
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Automatically flags policies and financial accounts missing a registered nominee or 100% share allocation.
        </p>
      </div>

      {/* Readiness Score Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-2 rounded-2xl bg-[#102520] text-white p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
                Family Nomination Readiness
              </p>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-4xl font-bold tabular-nums">{audit.scorePercent}%</span>
                <span className="text-sm text-emerald-100/80">
                  {audit.verifiedCount} of {audit.items.length} assets verified
                </span>
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white/10">
              <UserCheck className="w-6 h-6 text-emerald-300" />
            </div>
          </div>

          <div className="mt-5">
            <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                style={{ width: `${audit.scorePercent}%` }}
              />
            </div>
            <p className="text-xs text-emerald-100/75 mt-2">
              {uncoveredValue > 0
                ? `${formatCompactINR(uncoveredValue, hideSensitive)} in coverage/assets currently needs nomination attention.`
                : '100% of tracked asset & policy value has verified nominations.'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-rose-200 bg-rose-50/30 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-700">
              Missing Nominee
            </span>
            <ShieldAlert className="w-5 h-5 text-rose-600" />
          </div>
          <p className="text-3xl font-bold text-rose-700 mt-3 tabular-nums">
            {audit.missingCount}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            Critical gap — legal heirship certificates may be needed if left blank.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-amber-200 bg-amber-50/30 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-800">
              Needs Review
            </span>
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
          <p className="text-3xl font-bold text-amber-800 mt-3 tabular-nums">
            {audit.needsReviewCount}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            Share % does not equal 100% or relationship is unspecified.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'action-needed', label: `Action Needed (${audit.missingCount + audit.needsReviewCount})` },
            { id: 'missing', label: `Missing (${audit.missingCount})` },
            { id: 'needs-review', label: `Needs Review (${audit.needsReviewCount})` },
            { id: 'verified', label: `Verified (${audit.verifiedCount})` },
            { id: 'all', label: `All Assets (${audit.items.length})` },
          ] as { id: StatusFilter; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
              filter === t.id
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Audit List */}
      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="w-6 h-6 text-emerald-600" />}
          title={
            filter === 'action-needed'
              ? 'Zero nomination gaps found!'
              : 'No assets in this filter'
          }
          description={
            filter === 'action-needed'
              ? 'Every tracked insurance policy and financial account has a complete nominee and 100% share allocation.'
              : 'Switch tabs to inspect other policies and accounts.'
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <div
              key={`${item.sourceType}-${item.id}`}
              className={`rounded-2xl bg-white border p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                item.status === 'missing'
                  ? 'border-rose-200'
                  : item.status === 'needs-review'
                    ? 'border-amber-200'
                    : 'border-slate-200/90'
              }`}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {item.status === 'missing' ? (
                    <Badge tone="rose">
                      <ShieldAlert className="w-3 h-3" /> Missing Nominee
                    </Badge>
                  ) : item.status === 'needs-review' ? (
                    <Badge tone="amber">
                      <AlertTriangle className="w-3 h-3" /> Needs Review
                    </Badge>
                  ) : (
                    <Badge tone="emerald">
                      <CheckCircle2 className="w-3 h-3" /> Verified 100%
                    </Badge>
                  )}
                  <Badge tone="slate">{item.categoryLabel}</Badge>
                  <span className="text-xs text-slate-400 font-mono-code">
                    #{maskIdentifier(item.identifier, hideSensitive, 4)}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-500">
                  {item.subtitle} • Value / Cover:{' '}
                  <strong className="text-slate-800 tabular-nums">
                    {formatINR(item.valueAmount, hideSensitive)}
                  </strong>
                </p>

                {item.issues.length > 0 ? (
                  <ul className="text-xs text-rose-700 font-medium space-y-0.5 pt-1">
                    {item.issues.map((iss, idx) => (
                      <li key={idx}>• {iss}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-emerald-800 font-medium pt-0.5">
                    Nominee: {item.nomineeName} ({item.nomineeRelation}, {item.nomineeShare}%)
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => openAssignModal(item)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                    item.status === 'verified'
                      ? 'border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                      : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  {item.status === 'missing' ? 'Assign Nominee' : 'Update Nominee'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Practical Legal Note */}
      <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
        <div className="text-xs text-sky-950 leading-relaxed space-y-1">
          <p className="font-semibold">Quick Family Best Practice: Nominee vs. Legal Heir</p>
          <p>
            For bank accounts, FDs, Mutual Funds, and Demat, a nominee acts as a custodian to receive
            funds smoothly without court succession delays, while a registered Will governs final
            ownership. For Life Insurance under Section 39 (beneficial nominee: spouse/children/parents)
            or MWP Act policies, the nominee receives beneficial ownership directly.
          </p>
        </div>
      </div>

      {/* Assign Nominee Modal */}
      <Modal
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title="Assign / Update Nominee"
        subtitle={editingItem ? `${editingItem.title} (${editingItem.subtitle})` : undefined}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveNominee} className="space-y-4">
          <Field label="Nominee Full Name" required>
            <input
              required
              className={inputCls}
              value={nomineeName}
              onChange={(e) => setNomineeName(e.target.value)}
              placeholder="Legal name matching Aadhaar/PAN"
            />
          </Field>
          <Field label="Relationship" required>
            <input
              required
              className={inputCls}
              value={nomineeRelation}
              onChange={(e) => setNomineeRelation(e.target.value)}
              placeholder="e.g., Spouse, Mother, Son"
            />
          </Field>
          <Field label="Share Percentage (%)" required>
            <input
              type="number"
              min={1}
              max={100}
              required
              className={inputCls}
              value={nomineeShare}
              onChange={(e) => setNomineeShare(Number(e.target.value))}
            />
          </Field>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2 text-sm font-semibold"
            >
              Save Nominee
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
