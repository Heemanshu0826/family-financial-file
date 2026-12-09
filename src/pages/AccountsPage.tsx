import {
  AlertCircle,
  Edit3,
  FileText,
  Landmark,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Badge, EmptyState, Field, inputCls, selectCls } from '../components/FormFields';
import { Modal } from '../components/Modal';
import { useFinance } from '../context/FinanceContext';
import type { AccountAsset, AccountCategory } from '../types/finance';
import {
  formatCompactINR,
  formatDate,
  formatINR,
  maskIdentifier,
} from '../utils/formatters';

const CATEGORIES: ('All' | AccountCategory)[] = [
  'All',
  'Bank',
  'FD',
  'Demat',
  'Mutual Fund / SIP',
  'PPF / EPF / NPS',
];

const EMPTY_FORM: Omit<AccountAsset, 'id'> = {
  category: 'Bank',
  institution: '',
  accountName: '',
  accountNumber: '',
  holder: '',
  jointHolder: '',
  balance: 0,
  monthlyContribution: 0,
  interestRate: undefined,
  maturityDate: '',
  nomineeName: '',
  nomineeRelation: '',
  nomineeShare: 100,
  documentLocation: '',
  notes: '',
};

export const AccountsPage: React.FC = () => {
  const { data, hideSensitive, upsertAccount, deleteAccount } = useFinance();
  const [filterCat, setFilterCat] = useState<'All' | AccountCategory>('All');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<Omit<AccountAsset, 'id'>>(EMPTY_FORM);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.accounts
      .filter((a) => (filterCat === 'All' ? true : a.category === filterCat))
      .filter(
        (a) =>
          !q ||
          a.institution.toLowerCase().includes(q) ||
          a.accountName.toLowerCase().includes(q) ||
          a.accountNumber.toLowerCase().includes(q) ||
          a.holder.toLowerCase().includes(q) ||
          a.nomineeName.toLowerCase().includes(q)
      )
      .sort((a, b) => b.balance - a.balance);
  }, [data.accounts, filterCat, query]);

  const totalFilteredBalance = useMemo(
    () => filtered.reduce((s, a) => s + a.balance, 0),
    [filtered]
  );

  const totalMonthlySip = useMemo(
    () => data.accounts.reduce((s, a) => s + (a.monthlyContribution || 0), 0),
    [data.accounts]
  );

  const openAdd = () => {
    setEditingId(undefined);
    setForm({
      ...EMPTY_FORM,
      category: filterCat === 'All' ? 'Bank' : filterCat,
      holder: data.profile.ownerName || '',
    });
    setModalOpen(true);
  };

  const openEdit = (account: AccountAsset) => {
    setEditingId(account.id);
    const { id: _id, ...rest } = account;
    setForm(rest);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    upsertAccount({ ...form, id: editingId });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Bank, Investments &amp; Retirement Accounts
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Bank accounts, FDs, Demat, Mutual Funds / SIPs, PPF, EPF &amp; NPS with account/folio numbers &amp; nominees.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-sm font-semibold shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Account / Asset
        </button>
      </div>

      {/* Category Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {CATEGORIES.map((cat) => {
          const matching =
            cat === 'All' ? data.accounts : data.accounts.filter((a) => a.category === cat);
          const sum = matching.reduce((s, a) => s + a.balance, 0);
          const active = filterCat === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`text-left rounded-2xl p-3.5 border transition-all ${
                active
                  ? 'bg-[#102520] text-white border-[#102520] shadow-sm'
                  : 'bg-white border-slate-200/90 hover:border-emerald-300'
              }`}
            >
              <p
                className={`text-[11px] font-semibold truncate ${
                  active ? 'text-emerald-200' : 'text-slate-500'
                }`}
              >
                {cat} ({matching.length})
              </p>
              <p
                className={`text-base font-bold mt-1 tabular-nums ${
                  active ? 'text-white' : 'text-slate-900'
                }`}
              >
                {formatCompactINR(sum, hideSensitive)}
              </p>
            </button>
          );
        })}
      </div>

      {/* Search & Stats Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600 flex flex-wrap items-center gap-4">
          <span>
            Showing <strong>{filtered.length}</strong> accounts • Total:{' '}
            <strong className="text-slate-900 tabular-nums">
              {formatINR(totalFilteredBalance, hideSensitive)}
            </strong>
          </span>
          <span>
            Monthly SIP / Contributions:{' '}
            <strong className="text-emerald-700 tabular-nums">
              {formatINR(totalMonthlySip, hideSensitive)}/mo
            </strong>
          </span>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bank, folio, holder, nominee..."
            className={`${inputCls} pl-9`}
          />
        </div>
      </div>

      {/* Account Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Landmark className="w-6 h-6" />}
          title="No accounts in this view"
          description="Record your bank accounts, FDs, Demat, Mutual Funds, PPF, EPF, or NPS so your family can locate and claim them smoothly."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 text-white px-4 py-2 text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Add Account
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((acc) => {
            const missingNominee = !acc.nomineeName.trim();
            const incompleteShare = !missingNominee && acc.nomineeShare !== 100;

            return (
              <div
                key={acc.id}
                className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          tone={
                            acc.category === 'Bank'
                              ? 'sky'
                              : acc.category === 'FD'
                                ? 'amber'
                                : acc.category === 'Demat'
                                  ? 'indigo'
                                  : acc.category === 'Mutual Fund / SIP'
                                    ? 'emerald'
                                    : 'slate'
                          }
                        >
                          {acc.category}
                        </Badge>
                        {missingNominee && (
                          <Badge tone="rose">
                            <AlertCircle className="w-3 h-3" /> Missing Nominee
                          </Badge>
                        )}
                        {incompleteShare && (
                          <Badge tone="amber">Nominee Share: {acc.nomineeShare}%</Badge>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-2 truncate">
                        {acc.accountName}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {acc.institution} • Holder: <span className="font-medium text-slate-700">{acc.holder}</span>
                        {acc.jointHolder ? ` + ${acc.jointHolder}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(acc)}
                        className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                        title="Edit account"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete "${acc.accountName}"?`)) deleteAccount(acc.id);
                        }}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete account"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Account Key Fields */}
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Account / Folio / ID
                      </p>
                      <p className="text-xs font-semibold text-slate-900 font-mono-code mt-0.5 break-all">
                        {maskIdentifier(acc.accountNumber, hideSensitive, 4)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Current Balance
                      </p>
                      <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {formatINR(acc.balance, hideSensitive)}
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
                          : `${acc.nomineeName} (${acc.nomineeShare}%)`}
                      </p>
                    </div>

                    {Boolean(acc.monthlyContribution) && (
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                          Monthly SIP / Contrib
                        </p>
                        <p className="text-xs font-semibold text-emerald-700 tabular-nums mt-0.5">
                          {formatINR(acc.monthlyContribution || 0, hideSensitive)}/mo
                        </p>
                      </div>
                    )}

                    {acc.interestRate !== undefined && acc.interestRate > 0 && (
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                          Interest Rate
                        </p>
                        <p className="text-xs font-semibold text-slate-900 mt-0.5">
                          {acc.interestRate}% p.a.
                        </p>
                      </div>
                    )}

                    {acc.maturityDate && (
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                          Maturity Date
                        </p>
                        <p className="text-xs font-semibold text-slate-900 mt-0.5">
                          {formatDate(acc.maturityDate)}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        <strong>Access / Docs:</strong> {acc.documentLocation || 'Not specified'}
                      </span>
                    </p>
                    {acc.notes && <p className="text-slate-500 pl-5 italic">{acc.notes}</p>}
                  </div>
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
        title={editingId ? 'Edit Account / Investment' : 'Add Account / Investment'}
        subtitle="Track Bank, FD, Demat, Mutual Fund/SIP, or PPF/EPF/NPS details."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Account Category" required>
              <select
                className={selectCls}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as AccountCategory })}
              >
                <option value="Bank">Bank</option>
                <option value="FD">FD</option>
                <option value="Demat">Demat</option>
                <option value="Mutual Fund / SIP">Mutual Fund / SIP</option>
                <option value="PPF / EPF / NPS">PPF / EPF / NPS</option>
              </select>
            </Field>

            <Field label="Institution / Bank / AMC" required>
              <input
                required
                className={inputCls}
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                placeholder="e.g., HDFC Bank, Zerodha, SBI, EPFO"
              />
            </Field>

            <Field label="Account / Portfolio Name" required className="sm:col-span-2">
              <input
                required
                className={inputCls}
                value={form.accountName}
                onChange={(e) => setForm({ ...form, accountName: e.target.value })}
                placeholder="e.g., Primary Joint Savings, Emergency FD, Equity Demat"
              />
            </Field>

            <Field label="Account / Folio / UAN / PRAN No." required>
              <input
                required
                className={inputCls}
                value={form.accountNumber}
                onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
              />
            </Field>

            <Field label="Current Balance / Value (₹)" required>
              <input
                type="number"
                min={0}
                required
                className={inputCls}
                value={form.balance}
                onChange={(e) => setForm({ ...form, balance: Number(e.target.value) })}
              />
            </Field>

            <Field label="Primary Holder" required>
              <input
                required
                className={inputCls}
                value={form.holder}
                onChange={(e) => setForm({ ...form, holder: e.target.value })}
              />
            </Field>

            <Field label="Joint Holder (if any)">
              <input
                className={inputCls}
                value={form.jointHolder || ''}
                onChange={(e) => setForm({ ...form, jointHolder: e.target.value })}
                placeholder="e.g., Ananya Sharma (Either or Survivor)"
              />
            </Field>

            <Field label="Monthly SIP / Contribution (₹)">
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.monthlyContribution || 0}
                onChange={(e) =>
                  setForm({ ...form, monthlyContribution: Number(e.target.value) })
                }
              />
            </Field>

            <Field label="Interest Rate (% p.a.)">
              <input
                type="number"
                step="0.01"
                min={0}
                className={inputCls}
                value={form.interestRate ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    interestRate: e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
              />
            </Field>

            <Field label="Maturity Date (for FD / PPF)">
              <input
                type="date"
                className={inputCls}
                value={form.maturityDate || ''}
                onChange={(e) => setForm({ ...form, maturityDate: e.target.value })}
              />
            </Field>

            <Field label="Nominee Name">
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
                placeholder="e.g., Spouse, Son"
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

            <Field label="Access / Document Location" className="sm:col-span-2">
              <input
                className={inputCls}
                value={form.documentLocation}
                onChange={(e) => setForm({ ...form, documentLocation: e.target.value })}
                placeholder="e.g., Passbook in Locker, MFCentral, NetBanking"
              />
            </Field>

            <Field label="Emergency / Operating Notes" className="sm:col-span-2">
              <textarea
                rows={2}
                className={inputCls}
                value={form.notes || ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
              {editingId ? 'Save Changes' : 'Save Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
