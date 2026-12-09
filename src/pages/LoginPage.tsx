import {
  ArrowRight,
  CheckCircle2,
  FileHeart,
  KeyRound,
  Lock,
  Phone,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Badge, Field, inputCls, selectCls } from '../components/FormFields';
import { useFinance } from '../context/FinanceContext';
import type { AuthorizedMember, MemberAccessRole } from '../types/finance';

interface LoginPageProps {
  onPostLoginRedirect?: (goToSettings: boolean) => void;
}

const COUNTRY_CODES = [
  { code: '+91', label: 'IN (+91)' },
  { code: '+1', label: 'US/CA (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'SG (+65)' },
];

export const LoginPage: React.FC<LoginPageProps> = ({ onPostLoginRedirect }) => {
  const { data, requestOtp, verifyOtp } = useFinance();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [fullPhone, setFullPhone] = useState('');

  const [otpInput, setOtpInput] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [recognizedMember, setRecognizedMember] = useState<AuthorizedMember | undefined>(undefined);
  const [resendSeconds, setResendSeconds] = useState(0);

  // If new number not yet registered
  const [newName, setNewName] = useState('');
  const [newRelation, setNewRelation] = useState('Self');
  const [newRole, setNewRole] = useState<MemberAccessRole>('Family Editor');
  const [reviewAfterLogin, setReviewAfterLogin] = useState(false);

  const [error, setError] = useState('');

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const t = window.setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendSeconds]);

  const sendCode = (targetPhone: string) => {
    setError('');
    const res = requestOtp(targetPhone);
    if (!res.ok) {
      setError(res.error || 'Invalid mobile number');
      return;
    }
    setFullPhone(targetPhone);
    setDemoOtp(res.demoOtp || '');
    setRecognizedMember(res.recognizedMember);
    setOtpInput('');
    setStep('otp');
    setResendSeconds(30);
  };

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = phoneInput.trim();
    const formatted = cleaned.startsWith('+') ? cleaned : `${countryCode} ${cleaned}`;
    sendCode(formatted);
  };

  const handleQuickMember = (member: AuthorizedMember) => {
    setPhoneInput(member.phone);
    sendCode(member.phone);
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!recognizedMember && !newName.trim()) {
      setError('Please enter your name to complete verification.');
      return;
    }
    const res = verifyOtp(
      fullPhone,
      otpInput,
      recognizedMember
        ? undefined
        : { name: newName.trim(), relation: newRelation.trim() || 'Family Member', role: newRole }
    );
    if (!res.ok) {
      setError(res.error || 'Verification failed');
      return;
    }
    onPostLoginRedirect?.(reviewAfterLogin || !recognizedMember);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F4] flex flex-col lg:flex-row">
      {/* Left Brand / Trust Panel */}
      <div className="lg:w-[46%] bg-[#102520] text-white p-8 sm:p-12 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
              <FileHeart className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Family Financial File</h1>
              <p className="text-xs text-emerald-200/75">Emergency &amp; Household Wealth Vault</p>
            </div>
          </div>

          <div className="mt-12 max-w-md space-y-5">
            <Badge tone="emerald" className="bg-emerald-500/15 text-emerald-200 border-emerald-400/30">
              <Lock className="w-3 h-3" /> Mobile Number Verified Access
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              Your family’s complete financial clarity, verified in seconds.
            </h2>
            <p className="text-sm text-emerald-100/80 leading-relaxed">
              Sign in with your mobile number to verify your identity, access insurance policies,
              bank &amp; investment records, nomination checks, and update any details anytime.
            </p>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
          <div className="rounded-2xl bg-white/8 border border-white/10 p-4">
            <ShieldCheck className="w-5 h-5 text-emerald-300 mb-2" />
            <p className="text-xs font-semibold">100% Local-First Privacy</p>
            <p className="text-[11px] text-emerald-100/70 mt-1">
              Data stays stored in your browser with JSON backup &amp; auto-lock protection.
            </p>
          </div>
          <div className="rounded-2xl bg-white/8 border border-white/10 p-4">
            <UserCheck className="w-5 h-5 text-amber-300 mb-2" />
            <p className="text-xs font-semibold">Editable &amp; Always Current</p>
            <p className="text-[11px] text-emerald-100/70 mt-1">
              Spot an outdated nominee, phone, or policy? Update and verify details in one click.
            </p>
          </div>
        </div>
      </div>

      {/* Right Verification Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200/90 shadow-xl p-6 sm:p-8 space-y-6">
          {step === 'phone' ? (
            <>
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 mb-3">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">Sign in with Mobile Number</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enter your mobile number to receive a 6-digit verification OTP.
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <form onSubmit={handlePhoneSubmit} className="space-y-4">
                <Field label="Mobile Number" required>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className={`${selectCls} w-28 shrink-0`}
                      aria-label="Country code"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      required
                      autoFocus
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="98200 54321"
                      className={`${inputCls} font-mono-code`}
                    />
                  </div>
                </Field>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#102520] hover:bg-emerald-950 text-white py-3 px-4 text-sm font-semibold transition-colors"
                >
                  Send Verification OTP
                  <ArrowRight className="w-4 h-4 text-emerald-300" />
                </button>
              </form>

              {data.authorizedMembers.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Registered Family Numbers (Quick Verify)
                  </p>
                  <div className="space-y-2">
                    {data.authorizedMembers.map((mem) => (
                      <button
                        key={mem.id}
                        type="button"
                        onClick={() => handleQuickMember(mem)}
                        className="w-full flex items-center justify-between rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 px-3.5 py-2.5 text-left transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Phone className="w-4 h-4 text-emerald-700 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {mem.name}{' '}
                              <span className="text-slate-400 font-normal">({mem.relation})</span>
                            </p>
                            <p className="text-[11px] font-mono-code text-slate-500">{mem.phone}</p>
                          </div>
                        </div>
                        <Badge tone={mem.role === 'Owner' ? 'emerald' : 'slate'}>{mem.role}</Badge>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('phone');
                      setError('');
                    }}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Change number
                  </button>
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-3">Verify OTP</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enter the 6-digit code for{' '}
                  <strong className="font-mono-code text-slate-800">{fullPhone}</strong>
                </p>
              </div>

              {recognizedMember ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2.5 text-xs text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    Recognized as <strong>{recognizedMember.name}</strong> ({recognizedMember.role})
                  </span>
                </div>
              ) : (
                <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-sky-900">
                  New mobile number detected — enter your name below to register &amp; verify access.
                </div>
              )}

              {/* Local Demo OTP Notice */}
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-between gap-3">
                <div className="text-xs text-amber-950">
                  <p className="font-semibold">Local Verification Code</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    No SMS gateway connected — use code:{' '}
                    <strong className="font-mono-code text-sm">{demoOtp}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOtpInput(demoOtp)}
                  className="rounded-lg bg-amber-200/80 hover:bg-amber-300/80 px-2.5 py-1.5 text-[11px] font-bold text-amber-950 shrink-0"
                >
                  Auto-fill
                </button>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleOtpSubmit} className="space-y-4">
                <Field label="6-Digit Verification Code" required>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    autoFocus
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className={`${inputCls} font-mono-code text-center text-lg tracking-[0.4em] font-bold`}
                  />
                </Field>

                {!recognizedMember && (
                  <div className="space-y-3 pt-1">
                    <Field label="Your Full Name" required>
                      <input
                        required
                        className={inputCls}
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="e.g., Rohan Sharma"
                      />
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Relation">
                        <input
                          className={inputCls}
                          value={newRelation}
                          onChange={(e) => setNewRelation(e.target.value)}
                          placeholder="Self / Spouse"
                        />
                      </Field>
                      <Field label="Access Role">
                        <select
                          className={selectCls}
                          value={newRole}
                          onChange={(e) => setNewRole(e.target.value as MemberAccessRole)}
                        >
                          <option value="Owner">Owner</option>
                          <option value="Family Editor">Family Editor</option>
                          <option value="Emergency Viewer">Emergency Viewer</option>
                        </select>
                      </Field>
                    </div>
                  </div>
                )}

                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reviewAfterLogin}
                    onChange={(e) => setReviewAfterLogin(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                  />
                  Open Profile &amp; Details Review after login to fix any wrong info
                </label>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-3 px-4 text-sm font-semibold transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Verify &amp; Unlock Family File
                </button>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-400">Didn’t receive code?</span>
                  <button
                    type="button"
                    disabled={resendSeconds > 0}
                    onClick={() => sendCode(fullPhone)}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700 disabled:text-slate-400"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
