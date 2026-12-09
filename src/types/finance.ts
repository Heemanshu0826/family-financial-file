export type PageId =
  | 'dashboard'
  | 'insurance'
  | 'accounts'
  | 'loans-budget'
  | 'contacts'
  | 'nomination'
  | 'emergency'
  | 'calendar'
  | 'settings';

export type InsuranceCategory = 'LIC' | 'Health' | 'Term' | 'Motor / Other';
export type PremiumFrequency = 'Annual' | 'Half-Yearly' | 'Quarterly' | 'Monthly';

export interface InsurancePolicy {
  id: string;
  name: string;
  category: InsuranceCategory;
  policyNumber: string;
  insurer: string;
  policyholder: string;
  sumAssured: number;
  premiumAmount: number;
  premiumFrequency: PremiumFrequency;
  nextDueDate: string; // YYYY-MM-DD
  maturityDate?: string; // YYYY-MM-DD
  nomineeName: string;
  nomineeRelation: string;
  nomineeShare: number; // 0-100
  documentLocation: string;
  agentContact: string;
  notes?: string;
}

export type AccountCategory =
  | 'Bank'
  | 'FD'
  | 'Demat'
  | 'Mutual Fund / SIP'
  | 'PPF / EPF / NPS';

export interface AccountAsset {
  id: string;
  category: AccountCategory;
  institution: string;
  accountName: string;
  accountNumber: string; // Account / Folio / DP ID / UAN / PRAN
  holder: string;
  jointHolder?: string;
  balance: number;
  monthlyContribution?: number; // SIP or monthly deposit
  interestRate?: number;
  maturityDate?: string; // YYYY-MM-DD for FD/PPF
  nomineeName: string;
  nomineeRelation: string;
  nomineeShare: number; // 0-100
  documentLocation: string;
  notes?: string;
}

export type LoanType =
  | 'Home Loan'
  | 'Car Loan'
  | 'Personal Loan'
  | 'Education Loan'
  | 'Credit Card'
  | 'Other';

export interface LoanLiability {
  id: string;
  lender: string;
  loanType: LoanType;
  accountNumber: string;
  borrower: string;
  outstandingAmount: number;
  interestRate: number;
  monthlyEmi: number;
  emiDueDay: number; // 1-31
  endDate: string; // YYYY-MM-DD
  linkedAccount: string;
  hasLoanProtection: boolean;
  notes?: string;
}

export type BudgetCategory =
  | 'Income'
  | 'Needs & Living'
  | 'EMI / Debt'
  | 'Investments / SIP'
  | 'Insurance'
  | 'Lifestyle';

export interface BudgetItem {
  id: string;
  title: string;
  category: BudgetCategory;
  monthlyAmount: number;
  autoDebit: boolean;
  notes?: string;
}

export type ContactRole =
  | 'Family Member'
  | 'Chartered Accountant (CA)'
  | 'Financial Advisor'
  | 'Lawyer'
  | 'Insurance Agent'
  | 'Bank RM'
  | 'Employer HR';

export interface EmergencyContact {
  id: string;
  name: string;
  role: ContactRole;
  organizationOrRelation: string;
  phone: string;
  email: string;
  city: string;
  priority: 'Primary' | 'Secondary';
  notes?: string;
}

export type ReminderCategory =
  | 'Renewal'
  | 'Tax / Compliance'
  | 'Maturity'
  | 'Medical'
  | 'Custom';

export interface CustomReminder {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: ReminderCategory;
  recurring: 'None' | 'Monthly' | 'Annual';
  completed: boolean;
  notes?: string;
}

export interface EmergencyChecklistItem {
  id: string;
  phase: 'Immediate (24–48 hrs)' | 'Week 1–2' | 'Month 1–3';
  title: string;
  description: string;
  done: boolean;
}

export interface FamilyProfile {
  ownerName: string;
  phone: string;
  email: string;
  dob: string;
  address: string;
  primaryBeneficiary: string;
  bloodGroup: string;
  panMasked: string;
  physicalVaultLocation: string;
  digitalVaultHint: string;
  emergencyLetter: string;
  lastUpdated: string; // YYYY-MM-DD
}

export type MemberAccessRole = 'Owner' | 'Family Editor' | 'Emergency Viewer';

export interface AuthorizedMember {
  id: string;
  name: string;
  phone: string;
  relation: string;
  role: MemberAccessRole;
  verified: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string; // ISO timestamp
  actor: string;
  action: string;
}

export interface AuthSession {
  isAuthenticated: boolean;
  phone: string;
  memberName: string;
  role: MemberAccessRole;
  verifiedAt: string;
  autoLockMinutes: number; // 0 = disabled
}

export interface FinancialStoreData {
  profile: FamilyProfile;
  authorizedMembers: AuthorizedMember[];
  auditLog: AuditLogEntry[];
  policies: InsurancePolicy[];
  accounts: AccountAsset[];
  loans: LoanLiability[];
  budget: BudgetItem[];
  contacts: EmergencyContact[];
  reminders: CustomReminder[];
  checklist: EmergencyChecklistItem[];
}

export interface NominationAuditItem {
  id: string;
  sourceType: 'policy' | 'account';
  title: string;
  subtitle: string;
  categoryLabel: string;
  identifier: string;
  valueAmount: number;
  nomineeName: string;
  nomineeRelation: string;
  nomineeShare: number;
  status: 'verified' | 'needs-review' | 'missing';
  issues: string[];
}

export type CalendarEventType =
  | 'Policy Renewal'
  | 'Policy Maturity'
  | 'FD / Account Maturity'
  | 'Loan EMI'
  | 'Custom Reminder';

export interface CalendarEvent {
  id: string;
  sourceId: string;
  title: string;
  subtitle: string;
  date: string; // YYYY-MM-DD
  type: CalendarEventType;
  amount?: number;
  completed?: boolean;
  isRecurringMonthly?: boolean;
}
