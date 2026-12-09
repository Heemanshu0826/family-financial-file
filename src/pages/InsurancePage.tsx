import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  FileText,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Badge, EmptyState, Field, inputCls, selectCls } from '../components/FormFields';
import { Modal } from '../components/Modal';
import { useFinance } from '../context/FinanceContext';
import type { InsuranceCategory, InsurancePolicy, PremiumFrequency } from '../types/finance';
import {
  annualizePremium,
  daysUntil,
  formatCompactINR,
  formatDate,
  formatINR,
  getDueStatusMeta,
  maskIdentifier,
  toISODate,
} from '../utils/formatters';

const CATEGORIES: ('All' | InsuranceCategory)[] = ['All', 'Term', 'Health', 'LIC', 'Motor / Other'];
const FREQUENCIES: PremiumFrequency[] = ['Annual', 'Half-Yearly', 'Quarterly', 'Monthly'];

const EMPTY_FORM: Omit<InsurancePolicy, 'id'> = {
  name: '',
  category: 'Term',
  policyNumber: '',
  insurer: '',
  policyholder: '',
  sumAssured: 0,
  premiumAmount: 0,
  premiumFrequency: 'Annual',
  nextDueDate: toISODate(new Date()),
  maturityDate: '',
  nomineeName: '',
  nomineeRelation: '',
  nomineeShare: 100,
  documentLocation: '',
  agentContact: '',
  notes: '',
};

export const InsurancePage: React.FC = () => {
  const { data, hideSensitive, upsertPolicy, deletePolicy, markPolicyPaid } = useFinance();
  const [filterCat, setFilterCat] = useState<'All' | InsuranceCategory>('All');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<Omit<InsurancePolicy, 'id'>>(EMPTY_FORM);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.policies
      .filter((p) => (filterCat === 'All' ? true : p.category === filterCat))
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.insurer.toLowerCase().includes(q) ||
          p.policyNumber.toLowerCase().includes(q) ||
          p.nomineeName.toLowerCase().includes(q)
      )
      .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
  }, [data.policies, filterCat, query]);

  const stats = useMemo(() => {
    const lifeTerm = data.policies
      .filter((p) => p.category === 'Term' || p.category === 'LIC')
      .reduce((s, p) => s + p.sumAssured, 0);
    const health = data.policies
      .filter((p) => p.category === 'Health')
      .reduce((s, p) => s + p.sumAssured, 0);
    const annualOutflow = data.policies.reduce(
      (s, p) => s + annualizePremium(p.premiumAmount, p.premiumFrequency),
      0
    );
    const unnominated = data.policies.filter((p) => !p.nomineeName.trim()).length;
    return { lifeTerm, health, annualOutflow, unnominated };
  }, [data.policies]);

  const openAdd = () => {
    setEditingId(undefined);
    setForm({ ...EMPTY_FORM, policyholder: data.profile.ownerName || '' });
    setModalOpen(true);
  };

  const openEdit = (policy: InsurancePolicy) => {
    setEditingId(policy.id);
    const { id: _id, ...rest } = policy;
    setForm(rest);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    upsertPolicy({ ...form, id: editingId });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Insurance Policies</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            LIC, Health, Term, and Motor coverage with policy numbers, due dates, maturity &amp; nominees.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-sm font-semibold shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Insurance Policy
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-4 border border-slate-200/90">
          <p className="text-xs font-medium text-slate-500">Life &amp; LIC Sum Assured</p>
          <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatCompactINR(stats.lifeTerm, hideSensitive)}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200/90">
          <p className="text-xs font-medium text-slate-500">Health Coverage</p>
          <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatCompactINR(stats.health, hideSensitive)}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200/90">
          <p className="text-xs font-medium text-slate-500">Annualized Premiums</p>
          <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatINR(stats.annualOutflow, hideSensitive)}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200/90">
          <p className="text-xs font-medium text-slate-500">Nomination Gaps</p>
          <p
            className={`text-xl font-bold mt-1 tabular-nums ${
              stats.unnominated > 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {stats.unnominated === 0 ? 'All Covered' : `${stats.unnominated} Missing`}
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const count =
              cat === 'All'
                ? data.policies.length
                : data.policies.filter((p) => p.category === cat).length;
            const active = filterCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search policy, insurer, number..."
            className={`${inputCls} pl-9`}
          />
        </div>
      </div>

      {/* Policies List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-6 h-6" />}
          title="No matching insurance policies"
          description="Add your LIC, Health, Term, or Motor policies so your family knows exact policy numbers and claim contacts."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 text-white px-4 py-2 text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Add Policy
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtered.map((pol) => {
            const days = daysUntil(pol.nextDueDate);
            const dueMeta = getDueStatusMeta(days);
            const dueTone =
              dueMeta.tone === 'danger'
                ? 'rose'
                : dueMeta.tone === 'warning'
                  ? 'amber'
                  : 'emerald';
            const missingNominee = !pol.nomineeName.trim();

            return (
              <div
                key={pol.id}
                className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          tone={
                            pol.category === 'Term'
                              ? 'indigo'
                              : pol.category === 'Health'
                                ? 'emerald'
                                : pol.category === 'LIC'
                                  ? 'amber'
                                  : 'slate'
                          }
                        >
                          {pol.category}
                        </Badge>
                        <Badge tone={dueTone}>Due {dueMeta.label}</Badge>
                        {missingNominee && (
                          <Badge tone="rose">
                            <AlertCircle className="w-3 h-3" /> Missing Nominee
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-2">{pol.name}</h3>
                      <p className="text-xs text-slate-500">
                        {pol.insurer} • Holder: <span className="text-slate-700 font-medium">{pol.policyholder}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(pol)}
                        className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                        title="Edit policy"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete "${pol.name}"?`)) deletePolicy(pol.id);
                        }}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete policy"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Key Data Grid */}
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Policy No.
                      </p>
                      <p className="text-xs font-semibold text-slate-900 font-mono-code mt-0.5">
                        {maskIdentifier(pol.policyNumber, hideSensitive, 4)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Sum Assured
                      </p>
                      <p className="text-xs font-bold text-slate-900 tabular-nums mt-0.5">
                        {formatINR(pol.sumAssured, hideSensitive)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Premium ({pol.premiumFrequency})
                      </p>
                      <p className="text-xs font-semibold text-slate-900 tabular-nums mt-0.5">
                        {formatINR(pol.premiumAmount, hideSensitive)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Next Due Date
                      </p>
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">
                        {formatDate(pol.nextDueDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Maturity Date
                      </p>
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">
                        {formatDate(pol.maturityDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Nominee
                      </p>
                      <p
                        className={`text-xs font-semibold mt-0.5 ${
                          missingNominee ? 'text-rose-600' : 'text-emerald-800'
                        }`}
                      >
                        {missingNominee
                          ? 'Not Registered'
                          : `${pol.nomineeName} (${pol.nomineeRelation || '—'}, ${pol.nomineeShare}%)`}
                      </p>
                    </div>
                  </div>

                  {/* Metadata Footer */}
                  <div className="mt-3 space-y-1 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        <strong>Docs:</strong> {pol.documentLocation || 'Not specified'}
                      </span>
                    </p>
                    {pol.agentContact && (
                      <p className="text-slate-500 pl-5">
                        <strong>Agent/Desk:</strong> {pol.agentContact}
                      </p>
                    )}
                    {pol.notes && (
                      <p className="text-slate-500 pl-5 italic">{pol.notes}</p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">
                    Annualized: {formatINR(annualizePremium(pol.premiumAmount, pol.premiumFrequency), hideSensitive)}/yr
                  </span>
                  <button
                    type="button"
                    onClick={() => markPolicyPaid(pol.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Paid &amp; Advance Due Date
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Insurance Policy' : 'Add Insurance Policy'}
        subtitle="Record complete policy & nominee details for your family."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Policy Name / Plan" required className="sm:col-span-2">
              <input
                required
                className={inputCls}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., HDFC Life Click 2 Protect / LIC Jeevan Anand"
              />
            </Field>

            <Field label="Policy Type" required>
              <select
                className={selectCls}
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as InsuranceCategory })
                }
              >
                <option value="Term">Term</option>
                <option value="Health">Health</option>
                <option value="LIC">LIC</option>
                <option value="Motor / Other">Motor / Other</option>
              </select>
            </Field>

            <Field label="Policy Number" required>
              <input
                required
                className={inputCls}
                value={form.policyNumber}
                onChange={(e) => setForm({ ...form, policyNumber: e.target.value })}
                placeholder="e.g., 198472615"
              />
            </Field>

            <Field label="Insurer Company" required>
              <input
                required
                className={inputCls}
                value={form.insurer}
                onChange={(e) => setForm({ ...form, insurer: e.target.value })}
                placeholder="e.g., LIC of India, Niva Bupa"
              />
            </Field>

            <Field label="Policyholder Name" required>
              <input
                required
                className={inputCls}
                value={form.policyholder}
                onChange={(e) => setForm({ ...form, policyholder: e.target.value })}
              />
            </Field>

            <Field label="Sum Assured (₹)" required>
              <input
                type="number"
                min={0}
                required
                className={inputCls}
                value={form.sumAssured}
                onChange={(e) => setForm({ ...form, sumAssured: Number(e.target.value) })}
              />
            </Field>

            <Field label="Premium Amount (₹)" required>
              <input
                type="number"
                min={0}
                required
                className={inputCls}
                value={form.premiumAmount}
                onChange={(e) => setForm({ ...form, premiumAmount: Number(e.target.value) })}
              />
            </Field>

            <Field label="Premium Frequency" required>
              <select
                className={selectCls}
                value={form.premiumFrequency}
                onChange={(e) =>
                  setForm({ ...form, premiumFrequency: e.target.value as PremiumFrequency })
                }
              >
                {FREQUENCIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Next Due Date" required>
              <input
                type="date"
                required
                className={inputCls}
                value={form.nextDueDate}
                onChange={(e) => setForm({ ...form, nextDueDate: e.target.value })}
              />
            </Field>

            <Field label="Maturity / Expiry Date">
              <input
                type="date"
                className={inputCls}
                value={form.maturityDate || ''}
                onChange={(e) => setForm({ ...form, maturityDate: e.target.value })}
              />
            </Field>

            <Field label="Nominee Name" hint="Leave blank if not yet added — Nomination Checker will flag it.">
              <input
                className={inputCls}
                value={form.nomineeName}
                onChange={(e) => setForm({ ...form, nomineeName: e.target.value })}
                placeholder="Full legal name"
              />
            </Field>

            <Field label="Nominee Relationship">
              <input
                className={inputCls}
                value={form.nomineeRelation}
                onChange={(e) => setForm({ ...form, nomineeRelation: e.target.value })}
                placeholder="e.g., Spouse, Mother, Son"
              />
            </Field>

            <Field label="Nominee Share (%)">
              <input
                type="number"
                min={0}
                max={100}
                className={inputCls}
                value={form.nomineeShare}
                onChange={(e) => setForm({ ...form, nomineeShare: Number(e.target.value) })}
              />
            </Field>

            <Field label="Physical / Digital Doc Location">
              <input
                className={inputCls}
                value={form.documentLocation}
                onChange={(e) => setForm({ ...form, documentLocation: e.target.value })}
                placeholder="e.g., Steel Locker + DigiLocker"
              />
            </Field>

            <Field label="Agent / Claim Desk Contact" className="sm:col-span-2">
              <input
                className={inputCls}
                value={form.agentContact}
                onChange={(e) => setForm({ ...form, agentContact: e.target.value })}
                placeholder="Name, phone number, or branch code"
              />
            </Field>

            <Field label="Claim / Policy Notes" className="sm:col-span-2">
              <textarea
                rows={2}
                className={inputCls}
                value={form.notes || ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="MWP endorsement, riders, portal instructions..."
              />
            </Field>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 hover:bg-emerald-800 px-5 py-2 text-sm font-semibold text-white"
            >
              {editingId ? 'Save Changes' : 'Save Policy'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
