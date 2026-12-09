import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { SAMPLE_DATA } from '../data/sampleData';
import type {
  AccountAsset,
  AuditLogEntry,
  AuthSession,
  AuthorizedMember,
  BudgetItem,
  CustomReminder,
  EmergencyChecklistItem,
  EmergencyContact,
  FamilyProfile,
  FinancialStoreData,
  InsurancePolicy,
  LoanLiability,
  MemberAccessRole,
} from '../types/finance';
import {
  advanceDueDate,
  createId,
  isValidPhone,
  normalizePhone,
  toISODate,
} from '../utils/formatters';

const STORAGE_KEY = 'family_financial_file_v1';
const AUTH_STORAGE_KEY = 'family_financial_file_auth_v1';

const EMPTY_DATA: FinancialStoreData = {
  profile: {
    ownerName: 'My Family',
    phone: '',
    email: '',
    dob: '',
    address: '',
    primaryBeneficiary: '',
    bloodGroup: '',
    panMasked: '',
    physicalVaultLocation: '',
    digitalVaultHint: '',
    emergencyLetter: '',
    lastUpdated: toISODate(new Date()),
  },
  authorizedMembers: [],
  auditLog: [],
  policies: [],
  accounts: [],
  loans: [],
  budget: [],
  contacts: [],
  reminders: [],
  checklist: SAMPLE_DATA.checklist.map((item) => ({ ...item, done: false })),
};

const DEFAULT_AUTH: AuthSession = {
  isAuthenticated: false,
  phone: '',
  memberName: '',
  role: 'Owner',
  verifiedAt: '',
  autoLockMinutes: 15,
};

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface PendingOtp {
  normalizedPhone: string;
  code: string;
  expiresAt: number;
}

interface FinanceContextValue {
  data: FinancialStoreData;
  auth: AuthSession;
  hideSensitive: boolean;
  toast: ToastMessage | null;
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;
  toggleHideSensitive: () => void;

  // Authentication by Phone Number + OTP
  requestOtp: (phone: string) => {
    ok: boolean;
    demoOtp?: string;
    recognizedMember?: AuthorizedMember;
    error?: string;
  };
  verifyOtp: (
    phone: string,
    code: string,
    newMemberDetails?: { name: string; relation: string; role?: MemberAccessRole }
  ) => { ok: boolean; error?: string };
  logout: () => void;
  setAutoLockMinutes: (minutes: number) => void;

  // Profile & Authorized Family Members
  updateProfile: (patch: Partial<FamilyProfile>) => void;
  upsertAuthorizedMember: (member: Omit<AuthorizedMember, 'id'> & { id?: string }) => void;
  deleteAuthorizedMember: (id: string) => void;

  // Policies
  upsertPolicy: (policy: Omit<InsurancePolicy, 'id'> & { id?: string }) => void;
  deletePolicy: (id: string) => void;
  markPolicyPaid: (id: string) => void;

  // Accounts
  upsertAccount: (account: Omit<AccountAsset, 'id'> & { id?: string }) => void;
  deleteAccount: (id: string) => void;

  // Loans
  upsertLoan: (loan: Omit<LoanLiability, 'id'> & { id?: string }) => void;
  deleteLoan: (id: string) => void;

  // Budget
  upsertBudgetItem: (item: Omit<BudgetItem, 'id'> & { id?: string }) => void;
  deleteBudgetItem: (id: string) => void;

  // Contacts
  upsertContact: (contact: Omit<EmergencyContact, 'id'> & { id?: string }) => void;
  deleteContact: (id: string) => void;

  // Reminders
  upsertReminder: (reminder: Omit<CustomReminder, 'id'> & { id?: string }) => void;
  toggleReminderCompleted: (id: string) => void;
  deleteReminder: (id: string) => void;

  // Checklist
  toggleChecklistItem: (id: string) => void;
  addChecklistItem: (item: Omit<EmergencyChecklistItem, 'id' | 'done'>) => void;
  updateChecklistItem: (id: string, patch: Partial<Omit<EmergencyChecklistItem, 'id'>>) => void;
  deleteChecklistItem: (id: string) => void;

  // Data Management
  exportJson: () => void;
  importJson: (raw: string) => { ok: boolean; error?: string };
  resetToSample: () => void;
  clearAllData: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function loadInitialData(): FinancialStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SAMPLE_DATA;
    const parsed = JSON.parse(raw) as Partial<FinancialStoreData>;
    return {
      profile: { ...SAMPLE_DATA.profile, ...(parsed.profile || {}) },
      authorizedMembers: Array.isArray(parsed.authorizedMembers)
        ? parsed.authorizedMembers
        : SAMPLE_DATA.authorizedMembers,
      auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : SAMPLE_DATA.auditLog,
      policies: Array.isArray(parsed.policies) ? parsed.policies : SAMPLE_DATA.policies,
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : SAMPLE_DATA.accounts,
      loans: Array.isArray(parsed.loans) ? parsed.loans : SAMPLE_DATA.loans,
      budget: Array.isArray(parsed.budget) ? parsed.budget : SAMPLE_DATA.budget,
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : SAMPLE_DATA.contacts,
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : SAMPLE_DATA.reminders,
      checklist: Array.isArray(parsed.checklist) ? parsed.checklist : SAMPLE_DATA.checklist,
    };
  } catch {
    return SAMPLE_DATA;
  }
}

function loadInitialAuth(): AuthSession {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return DEFAULT_AUTH;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    return { ...DEFAULT_AUTH, ...parsed };
  } catch {
    return DEFAULT_AUTH;
  }
}

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<FinancialStoreData>(loadInitialData);
  const [auth, setAuth] = useState<AuthSession>(loadInitialAuth);
  const [hideSensitive, setHideSensitive] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const pendingOtpRef = useRef<PendingOtp | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [data]);

  useEffect(() => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [auth]);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'success') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: createId('toast'), message, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3600);
    },
    []
  );

  const makeAuditEntry = useCallback(
    (action: string, actorOverride?: string): AuditLogEntry => ({
      id: createId('log'),
      timestamp: new Date().toISOString(),
      actor:
        actorOverride ||
        (auth.isAuthenticated ? `${auth.memberName} (${auth.phone})` : 'Local User'),
      action,
    }),
    [auth.isAuthenticated, auth.memberName, auth.phone]
  );

  const logout = useCallback(() => {
    setAuth((prev) => {
      if (prev.isAuthenticated) {
        setData((d) => ({
          ...d,
          auditLog: [
            {
              id: createId('log'),
              timestamp: new Date().toISOString(),
              actor: `${prev.memberName} (${prev.phone})`,
              action: 'Locked vault & signed out',
            },
            ...d.auditLog,
          ].slice(0, 40),
        }));
      }
      return { ...prev, isAuthenticated: false };
    });
    showToast('Vault locked. Verify mobile number to unlock.', 'info');
  }, [showToast]);

  // Auto-lock on inactivity
  useEffect(() => {
    if (!auth.isAuthenticated || !auth.autoLockMinutes || auth.autoLockMinutes <= 0) {
      return;
    }
    let timerId = window.setTimeout(logout, auth.autoLockMinutes * 60 * 1000);
    const resetTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(logout, auth.autoLockMinutes * 60 * 1000);
    };
    const events = ['mousemove', 'keydown', 'click', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timerId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [auth.isAuthenticated, auth.autoLockMinutes, logout]);

  const touchUpdated = (prev: FinancialStoreData): FamilyProfile => ({
    ...prev.profile,
    lastUpdated: toISODate(new Date()),
  });

  const toggleHideSensitive = () => setHideSensitive((v) => !v);

  // OTP Authentication
  const requestOtp = (phone: string) => {
    if (!isValidPhone(phone)) {
      return { ok: false, error: 'Please enter a valid 10-digit mobile number.' };
    }
    const norm = normalizePhone(phone);
    const code = String(Math.floor(100000 + Math.random() * 900000));
    pendingOtpRef.current = {
      normalizedPhone: norm,
      code,
      expiresAt: Date.now() + 5 * 60 * 1000,
    };
    const recognizedMember = data.authorizedMembers.find(
      (m) => normalizePhone(m.phone) === norm
    );
    return { ok: true, demoOtp: code, recognizedMember };
  };

  const verifyOtp = (
    phone: string,
    code: string,
    newMemberDetails?: { name: string; relation: string; role?: MemberAccessRole }
  ) => {
    const pending = pendingOtpRef.current;
    const norm = normalizePhone(phone);
    if (!pending || pending.normalizedPhone !== norm) {
      return { ok: false, error: 'Please request a new OTP for this mobile number.' };
    }
    if (Date.now() > pending.expiresAt) {
      return { ok: false, error: 'OTP expired. Please click Resend OTP.' };
    }
    if (code.trim() !== pending.code) {
      return { ok: false, error: 'Incorrect 6-digit verification code. Please check and try again.' };
    }

    pendingOtpRef.current = null;
    const existingMember = data.authorizedMembers.find((m) => normalizePhone(m.phone) === norm);

    let finalName = existingMember?.name || newMemberDetails?.name?.trim() || 'Family Member';
    let finalRole: MemberAccessRole =
      existingMember?.role || newMemberDetails?.role || (data.authorizedMembers.length === 0 ? 'Owner' : 'Family Editor');

    setData((prev) => {
      let nextMembers = [...prev.authorizedMembers];
      let nextProfile = { ...prev.profile };

      if (existingMember) {
        nextMembers = nextMembers.map((m) =>
          m.id === existingMember.id ? { ...m, verified: true } : m
        );
      } else {
        const added: AuthorizedMember = {
          id: createId('mem'),
          name: finalName,
          phone: phone.trim(),
          relation: newMemberDetails?.relation?.trim() || 'Verified Member',
          role: finalRole,
          verified: true,
        };
        nextMembers = [...nextMembers, added];
        if (!nextProfile.phone) {
          nextProfile.phone = phone.trim();
          if (nextProfile.ownerName === 'My Family' && finalName) {
            nextProfile.ownerName = finalName;
          }
        }
      }

      const logItem = makeAuditEntry(
        `Verified mobile sign-in via OTP`,
        `${finalName} (${phone.trim()})`
      );

      return {
        ...prev,
        profile: nextProfile,
        authorizedMembers: nextMembers,
        auditLog: [logItem, ...prev.auditLog].slice(0, 40),
      };
    });

    setAuth((prev) => ({
      ...prev,
      isAuthenticated: true,
      phone: phone.trim(),
      memberName: finalName,
      role: finalRole,
      verifiedAt: new Date().toISOString(),
    }));

    showToast(`Verified & signed in as ${finalName}`);
    return { ok: true };
  };

  const setAutoLockMinutes = (minutes: number) => {
    setAuth((prev) => ({ ...prev, autoLockMinutes: minutes }));
    showToast(
      minutes === 0
        ? 'Auto-lock disabled'
        : `Auto-lock set to ${minutes} minutes of inactivity`,
      'info'
    );
  };

  const updateProfile = (patch: Partial<FamilyProfile>) => {
    setData((prev) => {
      const nextProfile = {
        ...prev.profile,
        ...patch,
        lastUpdated: toISODate(new Date()),
      };
      // Sync primary owner authorized member if phone or ownerName changed
      const prevOwnerNorm = normalizePhone(prev.profile.phone);
      const nextMembers = prev.authorizedMembers.map((m) => {
        if (m.role === 'Owner' || (prevOwnerNorm && normalizePhone(m.phone) === prevOwnerNorm)) {
          return {
            ...m,
            name: patch.ownerName ?? m.name,
            phone: patch.phone ?? m.phone,
          };
        }
        return m;
      });

      return {
        ...prev,
        profile: nextProfile,
        authorizedMembers: nextMembers,
        auditLog: [makeAuditEntry('Updated personal & emergency profile details'), ...prev.auditLog].slice(0, 40),
      };
    });

    if (patch.ownerName || patch.phone) {
      setAuth((prev) => ({
        ...prev,
        memberName: prev.role === 'Owner' && patch.ownerName ? patch.ownerName : prev.memberName,
        phone: prev.role === 'Owner' && patch.phone ? patch.phone : prev.phone,
      }));
    }
    showToast('Profile details updated');
  };

  const upsertAuthorizedMember = (member: Omit<AuthorizedMember, 'id'> & { id?: string }) => {
    setData((prev) => {
      const exists = member.id && prev.authorizedMembers.some((m) => m.id === member.id);
      const nextMembers = exists
        ? prev.authorizedMembers.map((m) =>
            m.id === member.id ? ({ ...member, id: m.id } as AuthorizedMember) : m
          )
        : [{ ...member, id: createId('mem') } as AuthorizedMember, ...prev.authorizedMembers];
      return {
        ...prev,
        authorizedMembers: nextMembers,
        auditLog: [
          makeAuditEntry(`${exists ? 'Updated' : 'Added'} authorized member: ${member.name}`),
          ...prev.auditLog,
        ].slice(0, 40),
      };
    });
    showToast(`Saved access for ${member.name}`);
  };

  const deleteAuthorizedMember = (id: string) => {
    setData((prev) => {
      const target = prev.authorizedMembers.find((m) => m.id === id);
      return {
        ...prev,
        authorizedMembers: prev.authorizedMembers.filter((m) => m.id !== id),
        auditLog: [
          makeAuditEntry(`Removed authorized member: ${target?.name || id}`),
          ...prev.auditLog,
        ].slice(0, 40),
      };
    });
    showToast('Removed authorized member', 'info');
  };

  const upsertPolicy = (policy: Omit<InsurancePolicy, 'id'> & { id?: string }) => {
    setData((prev) => {
      const exists = policy.id && prev.policies.some((p) => p.id === policy.id);
      const nextPolicies = exists
        ? prev.policies.map((p) =>
            p.id === policy.id ? ({ ...policy, id: p.id } as InsurancePolicy) : p
          )
        : [{ ...policy, id: createId('pol') } as InsurancePolicy, ...prev.policies];
      return {
        ...prev,
        policies: nextPolicies,
        profile: touchUpdated(prev),
        auditLog: [
          makeAuditEntry(`${exists ? 'Updated' : 'Added'} policy: ${policy.name}`),
          ...prev.auditLog,
        ].slice(0, 40),
      };
    });
    showToast(`Saved policy "${policy.name}"`);
  };

  const deletePolicy = (id: string) => {
    setData((prev) => {
      const target = prev.policies.find((p) => p.id === id);
      return {
        ...prev,
        policies: prev.policies.filter((p) => p.id !== id),
        profile: touchUpdated(prev),
        auditLog: [
          makeAuditEntry(`Deleted policy: ${target?.name || id}`),
          ...prev.auditLog,
        ].slice(0, 40),
      };
    });
    showToast('Policy deleted', 'info');
  };

  const markPolicyPaid = (id: string) => {
    setData((prev) => {
      const target = prev.policies.find((p) => p.id === id);
      return {
        ...prev,
        policies: prev.policies.map((p) =>
          p.id === id
            ? { ...p, nextDueDate: advanceDueDate(p.nextDueDate, p.premiumFrequency) }
            : p
        ),
        profile: touchUpdated(prev),
        auditLog: [
          makeAuditEntry(`Marked premium paid: ${target?.name || id}`),
          ...prev.auditLog,
        ].slice(0, 40),
      };
    });
    showToast('Premium marked paid & due date advanced');
  };

  const upsertAccount = (account: Omit<AccountAsset, 'id'> & { id?: string }) => {
    setData((prev) => {
      const exists = account.id && prev.accounts.some((a) => a.id === account.id);
      const nextAccounts = exists
        ? prev.accounts.map((a) =>
            a.id === account.id ? ({ ...account, id: a.id } as AccountAsset) : a
          )
        : [{ ...account, id: createId('acc') } as AccountAsset, ...prev.accounts];
      return {
        ...prev,
        accounts: nextAccounts,
        profile: touchUpdated(prev),
        auditLog: [
          makeAuditEntry(`${exists ? 'Updated' : 'Added'} account: ${account.accountName}`),
          ...prev.auditLog,
        ].slice(0, 40),
      };
    });
    showToast(`Saved account "${account.accountName}"`);
  };

  const deleteAccount = (id: string) => {
    setData((prev) => {
      const target = prev.accounts.find((a) => a.id === id);
      return {
        ...prev,
        accounts: prev.accounts.filter((a) => a.id !== id),
        profile: touchUpdated(prev),
        auditLog: [
          makeAuditEntry(`Deleted account: ${target?.accountName || id}`),
          ...prev.auditLog,
        ].slice(0, 40),
      };
    });
    showToast('Account deleted', 'info');
  };

  const upsertLoan = (loan: Omit<LoanLiability, 'id'> & { id?: string }) => {
    setData((prev) => {
      const exists = loan.id && prev.loans.some((l) => l.id === loan.id);
      const nextLoans = exists
        ? prev.loans.map((l) =>
            l.id === loan.id ? ({ ...loan, id: l.id } as LoanLiability) : l
          )
        : [{ ...loan, id: createId('loan') } as LoanLiability, ...prev.loans];
      return {
        ...prev,
        loans: nextLoans,
        profile: touchUpdated(prev),
        auditLog: [
          makeAuditEntry(`${exists ? 'Updated' : 'Added'} loan: ${loan.lender}`),
          ...prev.auditLog,
        ].slice(0, 40),
      };
    });
    showToast(`Saved loan "${loan.lender}"`);
  };

  const deleteLoan = (id: string) => {
    setData((prev) => ({
      ...prev,
      loans: prev.loans.filter((l) => l.id !== id),
      profile: touchUpdated(prev),
    }));
    showToast('Loan deleted', 'info');
  };

  const upsertBudgetItem = (item: Omit<BudgetItem, 'id'> & { id?: string }) => {
    setData((prev) => {
      const exists = item.id && prev.budget.some((b) => b.id === item.id);
      const nextBudget = exists
        ? prev.budget.map((b) =>
            b.id === item.id ? ({ ...item, id: b.id } as BudgetItem) : b
          )
        : [{ ...item, id: createId('bud') } as BudgetItem, ...prev.budget];
      return { ...prev, budget: nextBudget, profile: touchUpdated(prev) };
    });
    showToast(`Saved budget item "${item.title}"`);
  };

  const deleteBudgetItem = (id: string) => {
    setData((prev) => ({
      ...prev,
      budget: prev.budget.filter((b) => b.id !== id),
      profile: touchUpdated(prev),
    }));
    showToast('Budget item removed', 'info');
  };

  const upsertContact = (contact: Omit<EmergencyContact, 'id'> & { id?: string }) => {
    setData((prev) => {
      const exists = contact.id && prev.contacts.some((c) => c.id === contact.id);
      const nextContacts = exists
        ? prev.contacts.map((c) =>
            c.id === contact.id ? ({ ...contact, id: c.id } as EmergencyContact) : c
          )
        : [{ ...contact, id: createId('con') } as EmergencyContact, ...prev.contacts];
      return { ...prev, contacts: nextContacts, profile: touchUpdated(prev) };
    });
    showToast(`Saved contact "${contact.name}"`);
  };

  const deleteContact = (id: string) => {
    setData((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((c) => c.id !== id),
      profile: touchUpdated(prev),
    }));
    showToast('Contact removed', 'info');
  };

  const upsertReminder = (reminder: Omit<CustomReminder, 'id'> & { id?: string }) => {
    setData((prev) => {
      const exists = reminder.id && prev.reminders.some((r) => r.id === reminder.id);
      const nextReminders = exists
        ? prev.reminders.map((r) =>
            r.id === reminder.id ? ({ ...reminder, id: r.id } as CustomReminder) : r
          )
        : [{ ...reminder, id: createId('rem') } as CustomReminder, ...prev.reminders];
      return { ...prev, reminders: nextReminders, profile: touchUpdated(prev) };
    });
    showToast(`Saved reminder "${reminder.title}"`);
  };

  const toggleReminderCompleted = (id: string) => {
    setData((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, completed: !r.completed } : r
      ),
    }));
  };

  const deleteReminder = (id: string) => {
    setData((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
    showToast('Reminder deleted', 'info');
  };

  const toggleChecklistItem = (id: string) => {
    setData((prev) => ({
      ...prev,
      checklist: prev.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)),
    }));
  };

  const addChecklistItem = (item: Omit<EmergencyChecklistItem, 'id' | 'done'>) => {
    setData((prev) => ({
      ...prev,
      checklist: [...prev.checklist, { ...item, id: createId('chk'), done: false }],
    }));
    showToast('Added emergency action step');
  };

  const updateChecklistItem = (
    id: string,
    patch: Partial<Omit<EmergencyChecklistItem, 'id'>>
  ) => {
    setData((prev) => ({
      ...prev,
      checklist: prev.checklist.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    showToast('Updated emergency action step');
  };

  const deleteChecklistItem = (id: string) => {
    setData((prev) => ({
      ...prev,
      checklist: prev.checklist.filter((c) => c.id !== id),
    }));
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `family-financial-file-${toISODate(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON backup downloaded');
  };

  const importJson = (raw: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(raw) as Partial<FinancialStoreData>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !Array.isArray(parsed.policies) ||
        !Array.isArray(parsed.accounts)
      ) {
        return { ok: false, error: 'Invalid Family Financial File JSON structure.' };
      }
      setData({
        profile: { ...EMPTY_DATA.profile, ...(parsed.profile || {}) },
        authorizedMembers: Array.isArray(parsed.authorizedMembers)
          ? parsed.authorizedMembers
          : SAMPLE_DATA.authorizedMembers,
        auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
        policies: parsed.policies,
        accounts: parsed.accounts,
        loans: Array.isArray(parsed.loans) ? parsed.loans : [],
        budget: Array.isArray(parsed.budget) ? parsed.budget : [],
        contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
        checklist: Array.isArray(parsed.checklist) ? parsed.checklist : EMPTY_DATA.checklist,
      });
      showToast('Backup restored successfully');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON file.' };
    }
  };

  const resetToSample = () => {
    setData(SAMPLE_DATA);
    showToast('Sample family dataset loaded');
  };

  const clearAllData = () => {
    setData(EMPTY_DATA);
    showToast('Cleared to blank file', 'info');
  };

  return (
    <FinanceContext.Provider
      value={{
        data,
        auth,
        hideSensitive,
        toast,
        showToast,
        dismissToast,
        toggleHideSensitive,
        requestOtp,
        verifyOtp,
        logout,
        setAutoLockMinutes,
        updateProfile,
        upsertAuthorizedMember,
        deleteAuthorizedMember,
        upsertPolicy,
        deletePolicy,
        markPolicyPaid,
        upsertAccount,
        deleteAccount,
        upsertLoan,
        deleteLoan,
        upsertBudgetItem,
        deleteBudgetItem,
        upsertContact,
        deleteContact,
        upsertReminder,
        toggleReminderCompleted,
        deleteReminder,
        toggleChecklistItem,
        addChecklistItem,
        updateChecklistItem,
        deleteChecklistItem,
        exportJson,
        importJson,
        resetToSample,
        clearAllData,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}
