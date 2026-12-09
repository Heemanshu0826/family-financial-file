import {
  CheckSquare,
  Edit3,
  FileHeart,
  KeyRound,
  Phone,
  Plus,
  Printer,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Field, inputCls, selectCls } from '../components/FormFields';
import { Modal } from '../components/Modal';
import { useFinance } from '../context/FinanceContext';
import type { EmergencyChecklistItem, FamilyProfile } from '../types/finance';
import { formatDate, formatINR, maskIdentifier } from '../utils/formatters';

const PHASES: EmergencyChecklistItem['phase'][] = [
  'Immediate (24–48 hrs)',
  'Week 1–2',
  'Month 1–3',
];

export const EmergencyPage: React.FC = () => {
  const {
    data,
    hideSensitive,
    updateProfile,
    toggleChecklistItem,
    addChecklistItem,
    updateChecklistItem,
    deleteChecklistItem,
  } = useFinance();

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState<FamilyProfile>(data.profile);

  const [stepModalOpen, setStepModalOpen] = useState(false);
  const [editingStepId, setEditingStepId] = useState<string | undefined>(undefined);
  const [stepForm, setStepForm] = useState<Omit<EmergencyChecklistItem, 'id' | 'done'>>({
    phase: 'Immediate (24–48 hrs)',
    title: '',
    description: '',
  });

  const liquidAccounts = useMemo(
    () => data.accounts.filter((a) => a.category === 'Bank' || a.category === 'FD'),
    [data.accounts]
  );

  const keyPolicies = useMemo(
    () =>
      data.policies.filter(
        (p) => p.category === 'Term' || p.category === 'Health' || p.category === 'LIC'
      ),
    [data.policies]
  );

  const priorityContacts = useMemo(
    () =>
      [...data.contacts].sort((a, b) =>
        a.priority === b.priority ? 0 : a.priority === 'Primary' ? -1 : 1
      ),
    [data.contacts]
  );

  const openProfileEdit = () => {
    setProfileForm(data.profile);
    setProfileModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Screen-only Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Emergency “What To Do” Guide
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Printable one-page family reference synced live with your policies, accounts, EMIs, and contacts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openProfileEdit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700"
          >
            <Edit3 className="w-4 h-4" />
            Edit Vault &amp; Letter
          </button>
          <button
            type="button"
            onClick={() => setStepModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700"
          >
            <Plus className="w-4 h-4" />
            Add Step
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#102520] hover:bg-emerald-950 text-white px-4 py-2 text-xs sm:text-sm font-semibold shadow-sm"
          >
            <Printer className="w-4 h-4 text-emerald-300" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Printable Emergency Dossier Sheet */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 sm:p-7 print-container space-y-5">
        {/* Top Dossier Header */}
        <div className="border-b-2 border-slate-900 pb-3.5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs uppercase tracking-widest">
              <FileHeart className="w-4 h-4" />
              Family Financial File • Emergency Action Sheet
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              {data.profile.ownerName || 'Household'} — In Case of Emergency
            </h2>
          </div>
          <div className="text-xs text-slate-600 sm:text-right space-y-0.5">
            <p>
              <strong>Primary Beneficiary:</strong> {data.profile.primaryBeneficiary || '—'}
            </p>
            <p>
              <strong>Blood Group:</strong> {data.profile.bloodGroup || '—'} •{' '}
              <strong>PAN:</strong> <span className="font-mono-code">{data.profile.panMasked || '—'}</span>
            </p>
            <p>
              <strong>Last Updated:</strong> {formatDate(data.profile.lastUpdated)}
            </p>
          </div>
        </div>

        {/* Letter & Vault Locations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 print-compact-grid">
          <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 print-card">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" /> Where Keys, Originals &amp; Passwords Are Kept
            </h3>
            <p className="text-xs text-slate-800 mt-1.5 leading-relaxed">
              <strong>Physical Locker / Docs:</strong>{' '}
              {data.profile.physicalVaultLocation || 'Not specified yet.'}
            </p>
            <p className="text-xs text-slate-800 mt-1 leading-relaxed">
              <strong>Digital Vault / OTPs:</strong>{' '}
              {data.profile.digitalVaultHint || 'Not specified yet.'}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 print-card">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Note to My Family
            </h3>
            <p className="text-xs text-slate-700 mt-1.5 leading-relaxed italic">
              “{data.profile.emergencyLetter || 'Stay calm and follow the steps below with our CA and Advisor.'}”
            </p>
          </div>
        </div>

        {/* Step-by-Step Checklist */}
        <div className="rounded-xl border border-slate-200 p-4 print-card">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
            Step-by-Step Action Checklist
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print-compact-grid">
            {PHASES.map((phase) => {
              const items = data.checklist.filter((c) => c.phase === phase);
              return (
                <div key={phase} className="space-y-2">
                  <p className="text-xs font-bold text-emerald-800 border-b border-emerald-200 pb-1">
                    {phase}
                  </p>
                  <div className="space-y-2">
                    {items.map((item) => (
                      <div key={item.id} className="flex items-start gap-2 group">
                        <button
                          type="button"
                          onClick={() => toggleChecklistItem(item.id)}
                          className="mt-0.5 text-slate-500 hover:text-emerald-700 shrink-0"
                          aria-label={`Toggle ${item.title}`}
                        >
                          {item.done ? (
                            <CheckSquare className="w-4 h-4 text-emerald-700" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-xs font-semibold leading-snug ${
                              item.done ? 'line-through text-slate-400' : 'text-slate-900'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                            {item.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 no-print">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStepId(item.id);
                              setStepForm({
                                phase: item.phase,
                                title: item.title,
                                description: item.description,
                              });
                              setStepModalOpen(true);
                            }}
                            className="p-1 text-slate-300 hover:text-slate-700"
                            title="Edit step"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteChecklistItem(item.id)}
                            className="p-1 text-slate-300 hover:text-rose-600"
                            title="Remove step"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Critical Contacts + Liquid Cash & Insurance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print-compact-grid">
          {/* Contacts Table */}
          <div className="rounded-xl border border-slate-200 p-3.5 print-card">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-700" /> Who To Call First
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              {priorityContacts.slice(0, 6).map((c) => (
                <div key={c.id} className="py-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-900">{c.name}</span>{' '}
                    <span className="text-slate-500">({c.role})</span>
                  </div>
                  <span className="font-mono-code font-semibold text-slate-800 shrink-0">
                    {c.phone}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Immediate Liquid Cash & Active EMIs */}
          <div className="rounded-xl border border-slate-200 p-3.5 print-card space-y-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-1.5">
                Immediate Liquid Cash (Banks &amp; Emergency FDs)
              </h3>
              <div className="divide-y divide-slate-100 text-xs">
                {liquidAccounts.map((acc) => (
                  <div key={acc.id} className="py-1 flex items-center justify-between gap-2">
                    <div className="min-w-0 truncate">
                      <span className="font-semibold text-slate-900">{acc.institution}</span>{' '}
                      <span className="text-slate-500 font-mono-code">
                        ({maskIdentifier(acc.accountNumber, hideSensitive, 4)})
                      </span>
                    </div>
                    <span className="font-bold text-slate-900 tabular-nums shrink-0">
                      {formatINR(acc.balance, hideSensitive)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {data.loans.length > 0 && (
              <div className="pt-2 border-t border-slate-200">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800 mb-1.5">
                  Active EMIs / Auto-Debits Watchlist
                </h3>
                <div className="divide-y divide-slate-100 text-xs">
                  {data.loans.map((l) => (
                    <div key={l.id} className="py-1 flex items-center justify-between gap-2">
                      <span className="truncate">
                        <strong>{l.lender}</strong> ({l.loanType} • {l.emiDueDay}th)
                        {l.hasLoanProtection ? ' — Insured' : ''}
                      </span>
                      <span className="font-semibold text-slate-800 tabular-nums shrink-0">
                        {formatINR(l.monthlyEmi, hideSensitive)}/mo
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Key Insurance Claims Reference */}
        <div className="rounded-xl border border-slate-200 p-3.5 print-card">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" /> Key Insurance Policies to Claim / Maintain
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] uppercase text-slate-500">
                  <th className="py-1.5 pr-3">Policy &amp; Insurer</th>
                  <th className="py-1.5 pr-3">Policy No.</th>
                  <th className="py-1.5 pr-3">Cover</th>
                  <th className="py-1.5 pr-3">Nominee</th>
                  <th className="py-1.5">Doc Location &amp; Agent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {keyPolicies.map((p) => (
                  <tr key={p.id}>
                    <td className="py-1.5 pr-3">
                      <span className="font-semibold text-slate-900">{p.name}</span>{' '}
                      <span className="text-slate-500">({p.category})</span>
                    </td>
                    <td className="py-1.5 pr-3 font-mono-code">
                      {maskIdentifier(p.policyNumber, hideSensitive, 4)}
                    </td>
                    <td className="py-1.5 pr-3 font-bold tabular-nums">
                      {formatINR(p.sumAssured, hideSensitive)}
                    </td>
                    <td className="py-1.5 pr-3">
                      {p.nomineeName ? `${p.nomineeName} (${p.nomineeRelation})` : 'MISSING'}
                    </td>
                    <td className="py-1.5 text-slate-600">
                      {p.documentLocation} {p.agentContact ? `• ${p.agentContact}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Edit Profile & Letter Modal */}
      <Modal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Edit Emergency Profile & Vault Locations"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateProfile(profileForm);
            setProfileModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Primary Owner Name" required>
              <input
                required
                className={inputCls}
                value={profileForm.ownerName}
                onChange={(e) => setProfileForm({ ...profileForm, ownerName: e.target.value })}
              />
            </Field>
            <Field label="Primary Beneficiary / Spouse">
              <input
                className={inputCls}
                value={profileForm.primaryBeneficiary}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, primaryBeneficiary: e.target.value })
                }
              />
            </Field>
            <Field label="Blood Group">
              <input
                className={inputCls}
                value={profileForm.bloodGroup}
                onChange={(e) => setProfileForm({ ...profileForm, bloodGroup: e.target.value })}
              />
            </Field>
            <Field label="Masked PAN / ID Reference">
              <input
                className={inputCls}
                value={profileForm.panMasked}
                onChange={(e) => setProfileForm({ ...profileForm, panMasked: e.target.value })}
              />
            </Field>
            <Field label="Physical Document & Locker Location" className="sm:col-span-2">
              <input
                className={inputCls}
                value={profileForm.physicalVaultLocation}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, physicalVaultLocation: e.target.value })
                }
              />
            </Field>
            <Field label="Digital Password Vault / DigiLocker Hint" className="sm:col-span-2">
              <input
                className={inputCls}
                value={profileForm.digitalVaultHint}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, digitalVaultHint: e.target.value })
                }
              />
            </Field>
            <Field label="Personal Note / Letter to Family" className="sm:col-span-2">
              <textarea
                rows={4}
                className={inputCls}
                value={profileForm.emergencyLetter}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, emergencyLetter: e.target.value })
                }
              />
            </Field>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 text-white px-5 py-2 text-sm font-semibold"
            >
              Save Emergency Guide
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Checklist Step Modal */}
      <Modal
        open={stepModalOpen}
        onClose={() => {
          setStepModalOpen(false);
          setEditingStepId(undefined);
        }}
        title={editingStepId ? 'Edit Emergency Action Step' : 'Add Emergency Action Step'}
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (editingStepId) {
              updateChecklistItem(editingStepId, stepForm);
            } else {
              addChecklistItem(stepForm);
            }
            setEditingStepId(undefined);
            setStepForm({ phase: 'Immediate (24–48 hrs)', title: '', description: '' });
            setStepModalOpen(false);
          }}
          className="space-y-4"
        >
          <Field label="Phase" required>
            <select
              className={selectCls}
              value={stepForm.phase}
              onChange={(e) =>
                setStepForm({
                  ...stepForm,
                  phase: e.target.value as EmergencyChecklistItem['phase'],
                })
              }
            >
              {PHASES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Action Title" required>
            <input
              required
              className={inputCls}
              value={stepForm.title}
              onChange={(e) => setStepForm({ ...stepForm, title: e.target.value })}
              placeholder="e.g., Inform Society Office / Tenant"
            />
          </Field>
          <Field label="Instructions" required>
            <textarea
              rows={3}
              required
              className={inputCls}
              value={stepForm.description}
              onChange={(e) => setStepForm({ ...stepForm, description: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStepModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 text-white px-5 py-2 text-sm font-semibold"
            >
              Add Step
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
