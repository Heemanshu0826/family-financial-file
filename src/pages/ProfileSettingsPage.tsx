import {
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import { Badge, Field, inputCls, selectCls } from '../components/FormFields';
import { Modal } from '../components/Modal';
import { useFinance } from '../context/FinanceContext';
import type { AuthorizedMember, FamilyProfile, MemberAccessRole } from '../types/finance';
import { formatDateTime } from '../utils/formatters';

const EMPTY_MEMBER: Omit<AuthorizedMember, 'id'> = {
  name: '',
  phone: '',
  relation: '',
  role: 'Family Editor',
  verified: false,
};

export const ProfileSettingsPage: React.FC = () => {
  const {
    data,
    auth,
    updateProfile,
    upsertAuthorizedMember,
    deleteAuthorizedMember,
    setAutoLockMinutes,
    logout,
    requestOtp,
    exportJson,
    importJson,
    resetToSample,
    clearAllData,
    showToast,
  } = useFinance();

  const [form, setForm] = useState<FamilyProfile>(() => data.profile);
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [newPhone, setNewPhone] = useState(data.profile.phone);
  const [otpSent, setOtpSent] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [phoneError, setPhoneError] = useState('');

  // Authorized Member Modal
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | undefined>(undefined);
  const [memberForm, setMemberForm] = useState<Omit<AuthorizedMember, 'id'>>(EMPTY_MEMBER);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(form);
  };

  const handleSendPhoneOtp = () => {
    setPhoneError('');
    const res = requestOtp(newPhone);
    if (!res.ok) {
      setPhoneError(res.error || 'Enter a valid mobile number');
      return;
    }
    setOtpSent(res.demoOtp || '');
    setOtpCode('');
  };

  const handleConfirmPhoneChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSent || otpCode.trim() !== otpSent) {
      setPhoneError('Incorrect verification code. Please check and retry.');
      return;
    }
    setForm((prev) => ({ ...prev, phone: newPhone.trim() }));
    updateProfile({ phone: newPhone.trim() });
    setPhoneModalOpen(false);
    setOtpSent('');
    setOtpCode('');
    showToast('Verified mobile number updated');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importJson(String(reader.result || ''));
      if (!res.ok) {
        showToast(res.error || 'Import failed', 'error');
      } else {
        setForm(JSON.parse(String(reader.result || '')).profile || data.profile);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Profile, Mobile Verification &amp; Settings
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Review or correct personal details, manage authorized family phone numbers, and configure vault security.
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-4 py-2.5 text-sm font-semibold shrink-0"
        >
          <LogOut className="w-4 h-4 text-rose-600" />
          Lock Vault / Sign Out
        </button>
      </div>

      {/* Verified Session Banner */}
      <div className="rounded-2xl bg-[#102520] text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-bold">{auth.memberName}</p>
              <Badge tone="emerald" className="bg-emerald-500/20 text-emerald-200 border-emerald-400/30">
                <CheckCircle2 className="w-3 h-3" /> Mobile Verified
              </Badge>
              <Badge tone="slate" className="bg-white/10 text-slate-200 border-white/15">
                {auth.role}
              </Badge>
            </div>
            <p className="text-xs text-emerald-100/75 mt-1 font-mono-code">
              {auth.phone} • Verified {auth.verifiedAt ? formatDateTime(auth.verifiedAt) : 'Just now'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setNewPhone(form.phone || auth.phone);
            setOtpSent('');
            setOtpCode('');
            setPhoneError('');
            setPhoneModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 hover:bg-white/20 px-3.5 py-2 text-xs font-semibold text-white shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5 text-emerald-300" />
          Change / Re-verify Mobile No.
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left 2 Columns: Personal & Emergency Profile Editor */}
        <form
          onSubmit={handleSaveProfile}
          className="xl:col-span-2 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-xs space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Owner &amp; Household Details
              </h2>
              <p className="text-xs text-slate-500">
                Fix any outdated name, phone, email, address, or vault instructions here.
              </p>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-semibold"
            >
              <Save className="w-3.5 h-3.5" />
              Save Details
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Primary Account Owner Name" required>
              <input
                required
                className={inputCls}
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              />
            </Field>

            <Field label="Verified Mobile Number">
              <div className="flex gap-2">
                <input
                  readOnly
                  className={`${inputCls} bg-slate-50 font-mono-code`}
                  value={form.phone}
                />
                <button
                  type="button"
                  onClick={() => {
                    setNewPhone(form.phone);
                    setOtpSent('');
                    setPhoneError('');
                    setPhoneModalOpen(true);
                  }}
                  className="rounded-xl border border-slate-200 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 shrink-0"
                >
                  Update
                </button>
              </div>
            </Field>

            <Field label="Primary Email">
              <input
                type="email"
                className={inputCls}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>

            <Field label="Date of Birth">
              <input
                type="date"
                className={inputCls}
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
              />
            </Field>

            <Field label="Primary Beneficiary / Spouse">
              <input
                className={inputCls}
                value={form.primaryBeneficiary}
                onChange={(e) => setForm({ ...form, primaryBeneficiary: e.target.value })}
              />
            </Field>

            <Field label="Blood Group & Masked PAN">
              <div className="grid grid-cols-2 gap-2">
                <input
                  className={inputCls}
                  value={form.bloodGroup}
                  onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                  placeholder="O+ Positive"
                />
                <input
                  className={`${inputCls} font-mono-code`}
                  value={form.panMasked}
                  onChange={(e) => setForm({ ...form, panMasked: e.target.value })}
                  placeholder="ABCPX•••4K"
                />
              </div>
            </Field>

            <Field label="Residential Address" className="sm:col-span-2">
              <input
                className={inputCls}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </Field>

            <Field label="Physical Locker / Original Documents Location" className="sm:col-span-2">
              <input
                className={inputCls}
                value={form.physicalVaultLocation}
                onChange={(e) => setForm({ ...form, physicalVaultLocation: e.target.value })}
              />
            </Field>

            <Field label="Digital Password Vault / DigiLocker Hint" className="sm:col-span-2">
              <input
                className={inputCls}
                value={form.digitalVaultHint}
                onChange={(e) => setForm({ ...form, digitalVaultHint: e.target.value })}
              />
            </Field>

            <Field label="Personal Note / Emergency Letter to Family" className="sm:col-span-2">
              <textarea
                rows={4}
                className={inputCls}
                value={form.emergencyLetter}
                onChange={(e) => setForm({ ...form, emergencyLetter: e.target.value })}
              />
            </Field>
          </div>
        </form>

        {/* Right Column: Authorized Numbers, Security, Backup */}
        <div className="space-y-6">
          {/* Authorized Family Access */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-700" />
                  Authorized Family Logins
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Numbers allowed to unlock &amp; update this file via OTP.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingMemberId(undefined);
                  setMemberForm(EMPTY_MEMBER);
                  setMemberModalOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 py-1.5 text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            <div className="space-y-2.5">
              {data.authorizedMembers.map((mem) => (
                <div
                  key={mem.id}
                  className="rounded-xl bg-slate-50 border border-slate-100 p-3 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-slate-900">{mem.name}</span>
                      <Badge tone={mem.role === 'Owner' ? 'emerald' : 'slate'}>{mem.role}</Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{mem.relation}</p>
                    <p className="text-xs font-mono-code text-slate-800 mt-1">{mem.phone}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMemberId(mem.id);
                        const { id: _id, ...rest } = mem;
                        setMemberForm(rest);
                        setMemberModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {mem.role !== 'Owner' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Remove access for ${mem.name}?`)) {
                            deleteAuthorizedMember(mem.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Security & Auto-Lock */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-700" />
              Vault Security &amp; Auto-Lock
            </h2>
            <Field label="Auto-lock after inactivity">
              <select
                className={selectCls}
                value={auth.autoLockMinutes}
                onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
              >
                <option value={0}>Disabled (stay unlocked)</option>
                <option value={5}>5 minutes</option>
                <option value={15}>15 minutes (Recommended)</option>
                <option value={30}>30 minutes</option>
              </select>
            </Field>
          </div>

          {/* Data Backup & Reset */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Backup &amp; Portability
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={exportJson}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2 px-3 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 py-2 px-3 text-xs font-semibold"
              >
                <Upload className="w-3.5 h-3.5" /> Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  resetToSample();
                }}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 py-2 text-[11px] font-semibold text-slate-700"
              >
                <RotateCcw className="w-3 h-3" /> Demo Data
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Clear all policies, accounts, and records to start blank?')) {
                    clearAllData();
                  }
                }}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 py-2 text-[11px] font-semibold text-rose-700"
              >
                <Trash2 className="w-3 h-3" /> Start Blank
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Activity / Audit Log */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
          <Clock className="w-4 h-4 text-slate-500" />
          Recent Verification &amp; Edit Activity Log
        </h2>
        {data.auditLog.length === 0 ? (
          <p className="text-xs text-slate-500">No activity recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto text-xs">
            {data.auditLog.slice(0, 15).map((entry) => (
              <div
                key={entry.id}
                className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
              >
                <div>
                  <span className="font-semibold text-slate-900">{entry.action}</span>{' '}
                  <span className="text-slate-500">— {entry.actor}</span>
                </div>
                <span className="text-[11px] text-slate-400 font-mono-code shrink-0">
                  {formatDateTime(entry.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Change & Re-Verify Mobile Number Modal */}
      <Modal
        open={phoneModalOpen}
        onClose={() => setPhoneModalOpen(false)}
        title="Update & Verify Mobile Number"
        subtitle="Verify your updated mobile number via a 6-digit OTP."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleConfirmPhoneChange} className="space-y-4">
          {phoneError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {phoneError}
            </div>
          )}

          <Field label="New Mobile Number" required>
            <div className="flex gap-2">
              <input
                required
                className={`${inputCls} font-mono-code`}
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98200 54321"
              />
              <button
                type="button"
                onClick={handleSendPhoneOtp}
                className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 text-xs font-semibold shrink-0"
              >
                {otpSent ? 'Resend' : 'Send OTP'}
              </button>
            </div>
          </Field>

          {otpSent && (
            <>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-between gap-2 text-xs text-amber-950">
                <span>
                  Local verification code: <strong className="font-mono-code">{otpSent}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setOtpCode(otpSent)}
                  className="rounded-lg bg-amber-200/80 px-2 py-1 text-[11px] font-bold"
                >
                  Auto-fill
                </button>
              </div>
              <Field label="Enter 6-Digit OTP" required>
                <input
                  required
                  maxLength={6}
                  className={`${inputCls} font-mono-code text-center tracking-widest font-bold`}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                />
              </Field>
            </>
          )}

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setPhoneModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!otpSent}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 disabled:bg-slate-300 text-white px-5 py-2 text-sm font-semibold"
            >
              <KeyRound className="w-4 h-4" />
              Verify &amp; Save
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Authorized Member Modal */}
      <Modal
        open={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        title={editingMemberId ? 'Edit Authorized Family Member' : 'Add Authorized Family Member'}
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            upsertAuthorizedMember({ ...memberForm, id: editingMemberId });
            setMemberModalOpen(false);
          }}
          className="space-y-4"
        >
          <Field label="Full Name" required>
            <input
              required
              className={inputCls}
              value={memberForm.name}
              onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
            />
          </Field>
          <Field label="Mobile Number" required>
            <input
              required
              className={`${inputCls} font-mono-code`}
              value={memberForm.phone}
              onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
              placeholder="+91 98..."
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Relationship" required>
              <input
                required
                className={inputCls}
                value={memberForm.relation}
                onChange={(e) => setMemberForm({ ...memberForm, relation: e.target.value })}
                placeholder="Spouse / Brother"
              />
            </Field>
            <Field label="Access Role" required>
              <select
                className={selectCls}
                value={memberForm.role}
                onChange={(e) =>
                  setMemberForm({ ...memberForm, role: e.target.value as MemberAccessRole })
                }
              >
                <option value="Owner">Owner</option>
                <option value="Family Editor">Family Editor</option>
                <option value="Emergency Viewer">Emergency Viewer</option>
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setMemberModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 text-white px-5 py-2 text-sm font-semibold"
            >
              Save Member
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
