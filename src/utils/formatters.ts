import type {
  AccountAsset,
  CalendarEvent,
  FinancialStoreData,
  InsurancePolicy,
  NominationAuditItem,
  PremiumFrequency,
} from '../types/finance';

export function formatINR(amount: number, hideSensitive = false): string {
  if (hideSensitive) return '₹ ••••••';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount || 0));
}

export function formatCompactINR(amount: number, hideSensitive = false): string {
  if (hideSensitive) return '₹ ••••';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)} L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1)} K`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

export function maskIdentifier(value: string, hideSensitive = false, visibleTail = 4): string {
  if (!value) return '—';
  if (!hideSensitive) return value;
  const trimmed = value.trim();
  if (trimmed.length <= visibleTail) return '••••';
  return `•••• ${trimmed.slice(-visibleTail)}`;
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function daysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getDueStatusMeta(days: number | null): {
  label: string;
  tone: 'danger' | 'warning' | 'ok' | 'neutral';
} {
  if (days === null) return { label: 'No date', tone: 'neutral' };
  if (days < 0) return { label: `${Math.abs(days)}d overdue`, tone: 'danger' };
  if (days === 0) return { label: 'Due today', tone: 'danger' };
  if (days <= 7) return { label: `In ${days}d`, tone: 'danger' };
  if (days <= 30) return { label: `In ${days}d`, tone: 'warning' };
  return { label: `In ${days}d`, tone: 'ok' };
}

export function annualizePremium(amount: number, frequency: PremiumFrequency): number {
  switch (frequency) {
    case 'Monthly':
      return amount * 12;
    case 'Quarterly':
      return amount * 4;
    case 'Half-Yearly':
      return amount * 2;
    case 'Annual':
    default:
      return amount;
  }
}

export function advanceDueDate(dateStr: string, frequency: PremiumFrequency): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  const monthsToAdd =
    frequency === 'Monthly'
      ? 1
      : frequency === 'Quarterly'
        ? 3
        : frequency === 'Half-Yearly'
          ? 6
          : 12;
  d.setMonth(d.getMonth() + monthsToAdd);
  return toISODate(d);
}

export function auditNominations(
  policies: InsurancePolicy[],
  accounts: AccountAsset[]
): {
  items: NominationAuditItem[];
  verifiedCount: number;
  needsReviewCount: number;
  missingCount: number;
  totalValue: number;
  coveredValue: number;
  scorePercent: number;
} {
  const items: NominationAuditItem[] = [];

  for (const pol of policies) {
    const issues: string[] = [];
    const hasName = pol.nomineeName.trim().length > 0;
    const hasRelation = pol.nomineeRelation.trim().length > 0;
    const share = Number(pol.nomineeShare || 0);

    if (!hasName) {
      issues.push('No nominee registered on policy');
    } else {
      if (!hasRelation) issues.push('Nominee relationship missing');
      if (share !== 100) issues.push(`Nominee share is ${share}% (should total 100%)`);
    }

    const status: NominationAuditItem['status'] = !hasName
      ? 'missing'
      : issues.length > 0
        ? 'needs-review'
        : 'verified';

    items.push({
      id: pol.id,
      sourceType: 'policy',
      title: pol.name,
      subtitle: pol.insurer,
      categoryLabel: `${pol.category} Insurance`,
      identifier: pol.policyNumber,
      valueAmount: pol.sumAssured,
      nomineeName: pol.nomineeName,
      nomineeRelation: pol.nomineeRelation,
      nomineeShare: share,
      status,
      issues,
    });
  }

  for (const acc of accounts) {
    const issues: string[] = [];
    const hasName = acc.nomineeName.trim().length > 0;
    const hasRelation = acc.nomineeRelation.trim().length > 0;
    const share = Number(acc.nomineeShare || 0);

    if (!hasName) {
      issues.push('No nominee registered on account/folio');
    } else {
      if (!hasRelation) issues.push('Nominee relationship missing');
      if (share !== 100) issues.push(`Nominee share is ${share}% (should total 100%)`);
    }

    const status: NominationAuditItem['status'] = !hasName
      ? 'missing'
      : issues.length > 0
        ? 'needs-review'
        : 'verified';

    items.push({
      id: acc.id,
      sourceType: 'account',
      title: acc.accountName,
      subtitle: acc.institution,
      categoryLabel: acc.category,
      identifier: acc.accountNumber,
      valueAmount: acc.balance,
      nomineeName: acc.nomineeName,
      nomineeRelation: acc.nomineeRelation,
      nomineeShare: share,
      status,
      issues,
    });
  }

  // Sort: missing first, then needs-review, then verified
  const rank = { missing: 0, 'needs-review': 1, verified: 2 };
  items.sort((a, b) => rank[a.status] - rank[b.status] || b.valueAmount - a.valueAmount);

  const verifiedCount = items.filter((i) => i.status === 'verified').length;
  const needsReviewCount = items.filter((i) => i.status === 'needs-review').length;
  const missingCount = items.filter((i) => i.status === 'missing').length;
  const totalValue = items.reduce((s, i) => s + i.valueAmount, 0);
  const coveredValue = items
    .filter((i) => i.status === 'verified')
    .reduce((s, i) => s + i.valueAmount, 0);
  const scorePercent = items.length ? Math.round((verifiedCount / items.length) * 100) : 100;

  return {
    items,
    verifiedCount,
    needsReviewCount,
    missingCount,
    totalValue,
    coveredValue,
    scorePercent,
  };
}

export function buildCalendarEvents(data: FinancialStoreData, monthsAhead = 12): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  const now = new Date();
  const baseYear = now.getFullYear();
  const baseMonth = now.getMonth();

  // 1. Insurance renewals & maturities
  for (const pol of data.policies) {
    if (pol.nextDueDate) {
      events.push({
        id: `ev-pol-due-${pol.id}`,
        sourceId: pol.id,
        title: `${pol.name} Premium`,
        subtitle: `${pol.insurer} • ${pol.premiumFrequency}`,
        date: pol.nextDueDate,
        type: 'Policy Renewal',
        amount: pol.premiumAmount,
      });
    }
    if (pol.maturityDate) {
      events.push({
        id: `ev-pol-mat-${pol.id}`,
        sourceId: pol.id,
        title: `${pol.name} Maturity`,
        subtitle: `${pol.insurer} • Policy #${pol.policyNumber}`,
        date: pol.maturityDate,
        type: 'Policy Maturity',
        amount: pol.sumAssured,
      });
    }
  }

  // 2. Account / FD / PPF maturities
  for (const acc of data.accounts) {
    if (acc.maturityDate) {
      events.push({
        id: `ev-acc-mat-${acc.id}`,
        sourceId: acc.id,
        title: `${acc.accountName} Matures`,
        subtitle: `${acc.institution} (${acc.category})`,
        date: acc.maturityDate,
        type: 'FD / Account Maturity',
        amount: acc.balance,
      });
    }
  }

  // 3. Loan EMIs projected for current + next `monthsAhead` months
  for (const loan of data.loans) {
    for (let offset = 0; offset <= Math.min(monthsAhead, 6); offset++) {
      const targetDate = new Date(baseYear, baseMonth + offset, 1);
      const daysInMonth = new Date(
        targetDate.getFullYear(),
        targetDate.getMonth() + 1,
        0
      ).getDate();
      const clampedDay = Math.min(Math.max(1, loan.emiDueDay), daysInMonth);
      const emiDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), clampedDay);
      events.push({
        id: `ev-emi-${loan.id}-${offset}`,
        sourceId: loan.id,
        title: `${loan.lender} EMI`,
        subtitle: `${loan.loanType} • ${loan.linkedAccount}`,
        date: toISODate(emiDate),
        type: 'Loan EMI',
        amount: loan.monthlyEmi,
        isRecurringMonthly: true,
      });
    }
  }

  // 4. Custom Reminders
  for (const rem of data.reminders) {
    events.push({
      id: `ev-rem-${rem.id}`,
      sourceId: rem.id,
      title: rem.title,
      subtitle: `${rem.category}${rem.recurring !== 'None' ? ` • ${rem.recurring}` : ''}`,
      date: rem.date,
      type: 'Custom Reminder',
      completed: rem.completed,
    });
  }

  events.sort((a, b) => a.date.localeCompare(b.date));
  return events;
}

export function generateICS(events: CalendarEvent[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Family Financial File//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const ev of events) {
    const compactDate = ev.date.replace(/-/g, '');
    if (!/^\d{8}$/.test(compactDate)) continue;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.id}@familyfinancialfile`);
    lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
    lines.push(`SUMMARY:${ev.title.replace(/[,;]/g, ' ')}`);
    const desc = `${ev.type} - ${ev.subtitle}${ev.amount ? ` (INR ${ev.amount})` : ''}`;
    lines.push(`DESCRIPTION:${desc.replace(/[,;\n]/g, ' ')}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  // Return last 10 digits for reliable local matching across +91 / 0 / raw 10-digit formats
  if (digits.length > 10) return digits.slice(-10);
  return digits;
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function formatDateTime(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
