import {
  CheckCircle2,
  Edit3,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Badge, EmptyState, Field, inputCls, selectCls } from '../components/FormFields';
import { Modal } from '../components/Modal';
import { useFinance } from '../context/FinanceContext';
import type { BudgetCategory, BudgetItem, LoanLiability, LoanType } from '../types/finance';
import { formatCompactINR, formatDate, formatINR, maskIdentifier } from '../utils/formatters';

const LOAN_TYPES: LoanType[] = [
  'Home Loan',
  'Car Loan',
  'Personal Loan',
  'Education Loan',
  'Credit Card',
  'Other',
];

const BUDGET_CATEGORIES: BudgetCategory[] = [
  'Income',
  'Needs & Living',
  'EMI / Debt',
  'Investments / SIP',
  'Insurance',
  'Lifestyle',
];

const EMPTY_LOAN: Omit<LoanLiability, 'id'> = {
  lender: '',
  loanType: 'Home Loan',
  accountNumber: '',
  borrower: '',
  outstandingAmount: 0,
  interestRate: 8.5,
  monthlyEmi: 0,
  emiDueDay: 5,
  endDate: '',
  linkedAccount: '',
  hasLoanProtection: false,
  notes: '',
};

const EMPTY_BUDGET: Omit<BudgetItem, 'id'> = {
  title: '',
  category: 'Needs & Living',
  monthlyAmount: 0,
  autoDebit: false,
  notes: '',
};

export const LoansBudgetPage: React.FC = () => {
  const {
    data,
    hideSensitive,
    upsertLoan,
    deleteLoan,
    upsertBudgetItem,
    deleteBudgetItem,
  } = useFinance();

  const [tab, setTab] = useState<'loans' | 'budget'>('loans');

  // Loan Modal State
  const [loanModalOpen, setLoanModalOpen] = useState(false);
  const [editingLoanId, setEditingLoanId] = useState<string | undefined>(undefined);
  const [loanForm, setLoanForm] = useState<Omit<LoanLiability, 'id'>>(EMPTY_LOAN);

  // Budget Modal State
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState<string | undefined>(undefined);
  const [budgetForm, setBudgetForm] = useState<Omit<BudgetItem, 'id'>>(EMPTY_BUDGET);

  const summary = useMemo(() => {
    const totalOutstanding = data.loans.reduce((s, l) => s + l.outstandingAmount, 0);
    const totalEmi = data.loans.reduce((s, l) => s + l.monthlyEmi, 0);
    const protectedCount = data.loans.filter((l) => l.hasLoanProtection).length;

    const monthlyIncome = data.budget
      .filter((b) => b.category === 'Income')
      .reduce((s, b) => s + b.monthlyAmount, 0);
    const monthlyOutflow = data.budget
      .filter((b) => b.category !== 'Income')
      .reduce((s, b) => s + b.monthlyAmount, 0);
    const monthlyInvestments = data.budget
      .filter((b) => b.category === 'Investments / SIP')
      .reduce((s, b) => s + b.monthlyAmount, 0);
    const netSurplus = monthlyIncome - monthlyOutflow;
    const savingsRate =
      monthlyIncome > 0
        ? Math.round(((monthlyInvestments + Math.max(0, netSurplus)) / monthlyIncome) * 100)
        : 0;

    const outflowByCat = BUDGET_CATEGORIES.filter((c) => c !== 'Income').map((cat) => {
      const amount = data.budget
        .filter((b) => b.category === cat)
        .reduce((s, b) => s + b.monthlyAmount, 0);
      return {
        category: cat,
        amount,
        pctOfIncome: monthlyIncome > 0 ? Math.round((amount / monthlyIncome) * 100) : 0,
      };
    });

    return {
      totalOutstanding,
      totalEmi,
      protectedCount,
      monthlyIncome,
      monthlyOutflow,
      netSurplus,
      savingsRate,
      outflowByCat,
    };
  }, [data.loans, data.budget]);

  const openAddLoan = () => {
    setEditingLoanId(undefined);
    setLoanForm({ ...EMPTY_LOAN, borrower: data.profile.ownerName || '' });
    setLoanModalOpen(true);
  };

  const openEditLoan = (loan: LoanLiability) => {
    setEditingLoanId(loan.id);
    const { id: _id, ...rest } = loan;
    setLoanForm(rest);
    setLoanModalOpen(true);
  };

  const openAddBudget = () => {
    setEditingBudgetId(undefined);
    setBudgetForm(EMPTY_BUDGET);
    setBudgetModalOpen(true);
  };

  const openEditBudget = (item: BudgetItem) => {
    setEditingBudgetId(item.id);
    const { id: _id, ...rest } = item;
    setBudgetForm(rest);
    setBudgetModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Loans, EMIs, Liabilities &amp; Budget
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track active loans, auto-debit EMIs, loan protection cover, and monthly household cashflow.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openAddLoan}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Loan
          </button>
          <button
            type="button"
            onClick={openAddBudget}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Budget Line
          </button>
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-4 border border-slate-200/90">
          <p className="text-xs font-medium text-slate-500">Total Liabilities</p>
          <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatCompactINR(summary.totalOutstanding, hideSensitive)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {summary.protectedCount}/{data.loans.length} loans insured
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-slate-200/90">
          <p className="text-xs font-medium text-slate-500">Monthly EMI Burden</p>
          <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatINR(summary.totalEmi, hideSensitive)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {summary.monthlyIncome > 0
              ? `${Math.round((summary.totalEmi / summary.monthlyIncome) * 100)}% of monthly income`
              : 'Add income in budget'}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-slate-200/90">
          <p className="text-xs font-medium text-slate-500">Monthly Income</p>
          <p className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
            {formatINR(summary.monthlyIncome, hideSensitive)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Outflow: {formatINR(summary.monthlyOutflow, hideSensitive)}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-slate-200/90">
          <p className="text-xs font-medium text-slate-500">Monthly Surplus / Savings</p>
          <p
            className={`text-xl font-bold mt-1 tabular-nums ${
              summary.netSurplus >= 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            {formatINR(summary.netSurplus, hideSensitive)}
          </p>
          <p className="text-[11px] text-emerald-700 font-semibold mt-1">
            Total Wealth Rate: {summary.savingsRate}%
          </p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="inline-flex rounded-2xl bg-white p-1.5 border border-slate-200">
        <button
          type="button"
          onClick={() => setTab('loans')}
          className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            tab === 'loans' ? 'bg-[#102520] text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Loans &amp; Liabilities ({data.loans.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('budget')}
          className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            tab === 'budget' ? 'bg-[#102520] text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Monthly Household Budget ({data.budget.length})
        </button>
      </div>

      {/* LOANS TAB */}
      {tab === 'loans' && (
        <>
          {data.loans.length === 0 ? (
            <EmptyState
              icon={<Wallet className="w-6 h-6" />}
              title="No active loans or liabilities"
              description="Being debt-free is wonderful — or add any Home, Car, Personal loan or Credit Card so your family knows EMI auto-debit dates."
              action={
                <button
                  type="button"
                  onClick={openAddLoan}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-4 py-2 text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" /> Add Loan
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {data.loans.map((loan) => (
                <div
                  key={loan.id}
                  className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge tone="amber">{loan.loanType}</Badge>
                        {loan.hasLoanProtection ? (
                          <Badge tone="emerald">
                            <ShieldCheck className="w-3 h-3" /> Loan Protection Covered
                          </Badge>
                        ) : (
                          <Badge tone="rose">
                            <ShieldAlert className="w-3 h-3" /> Uninsured Liability
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-2">{loan.lender}</h3>
                      <p className="text-xs text-slate-500">
                        Borrower: <span className="font-medium text-slate-700">{loan.borrower}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditLoan(loan)}
                        className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                        title="Edit loan"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete "${loan.lender} (${loan.loanType})"?`)) {
                            deleteLoan(loan.id);
                          }
                        }}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete loan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Loan Account No.
                      </p>
                      <p className="text-xs font-semibold text-slate-900 font-mono-code mt-0.5">
                        {maskIdentifier(loan.accountNumber, hideSensitive, 4)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Outstanding
                      </p>
                      <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {formatINR(loan.outstandingAmount, hideSensitive)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Monthly EMI
                      </p>
                      <p className="text-sm font-bold text-amber-700 tabular-nums mt-0.5">
                        {formatINR(loan.monthlyEmi, hideSensitive)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        EMI Due Day
                      </p>
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">
                        {loan.emiDueDay}th of month
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Interest Rate
                      </p>
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">
                        {loan.interestRate}% p.a.
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Closure Date
                      </p>
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">
                        {formatDate(loan.endDate)}
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1">
                    <p>
                      <strong>Auto-Debit Account:</strong> {loan.linkedAccount || 'Not specified'}
                    </p>
                    {loan.notes && <p className="text-slate-500 italic">{loan.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* BUDGET TAB */}
      {tab === 'budget' && (
        <div className="space-y-6">
          {/* Category Allocation Summary */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-emerald-700" />
              Monthly Cashflow Allocation (% of Monthly Income)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {summary.outflowByCat.map((c) => (
                <div key={c.category} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                  <p className="text-xs font-semibold text-slate-700">{c.category}</p>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatINR(c.amount, hideSensitive)}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 tabular-nums">
                      {c.pctOfIncome}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        c.category === 'Investments / SIP'
                          ? 'bg-emerald-600'
                          : c.category === 'EMI / Debt'
                            ? 'bg-amber-500'
                            : 'bg-slate-700'
                      }`}
                      style={{ width: `${Math.min(100, c.pctOfIncome)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Budget Table */}
          {data.budget.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="w-6 h-6" />}
              title="No budget items yet"
              description="Add your monthly income sources, essential household expenses, EMIs, and SIPs so your family knows the monthly cashflow."
              action={
                <button
                  type="button"
                  onClick={openAddBudget}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 text-white px-4 py-2 text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" /> Add Budget Item
                </button>
              }
            />
          ) : (
            <div className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Item</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Auto-Debit</th>
                      <th className="py-3 px-4 text-right">Monthly Amount</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {data.budget.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{item.title}</p>
                          {item.notes && (
                            <p className="text-xs text-slate-500 mt-0.5">{item.notes}</p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            tone={
                              item.category === 'Income'
                                ? 'emerald'
                                : item.category === 'EMI / Debt'
                                  ? 'amber'
                                  : item.category === 'Investments / SIP'
                                    ? 'indigo'
                                    : 'slate'
                            }
                          >
                            {item.category}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {item.autoDebit ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Auto-Debit
                            </span>
                          ) : (
                            <span className="text-slate-400">Manual</span>
                          )}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-bold tabular-nums ${
                            item.category === 'Income' ? 'text-emerald-700' : 'text-slate-900'
                          }`}
                        >
                          {item.category === 'Income' ? '+' : ''}
                          {formatINR(item.monthlyAmount, hideSensitive)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditBudget(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete "${item.title}"?`)) {
                                  deleteBudgetItem(item.id);
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Loan Modal */}
      <Modal
        open={loanModalOpen}
        onClose={() => setLoanModalOpen(false)}
        title={editingLoanId ? 'Edit Loan / Liability' : 'Add Loan / Liability'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            upsertLoan({ ...loanForm, id: editingLoanId });
            setLoanModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Lender / Bank" required>
              <input
                required
                className={inputCls}
                value={loanForm.lender}
                onChange={(e) => setLoanForm({ ...loanForm, lender: e.target.value })}
              />
            </Field>
            <Field label="Loan Type" required>
              <select
                className={selectCls}
                value={loanForm.loanType}
                onChange={(e) => setLoanForm({ ...loanForm, loanType: e.target.value as LoanType })}
              >
                {LOAN_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Loan Account Number" required>
              <input
                required
                className={inputCls}
                value={loanForm.accountNumber}
                onChange={(e) => setLoanForm({ ...loanForm, accountNumber: e.target.value })}
              />
            </Field>
            <Field label="Borrower(s)" required>
              <input
                required
                className={inputCls}
                value={loanForm.borrower}
                onChange={(e) => setLoanForm({ ...loanForm, borrower: e.target.value })}
              />
            </Field>
            <Field label="Outstanding Balance (₹)" required>
              <input
                type="number"
                min={0}
                required
                className={inputCls}
                value={loanForm.outstandingAmount}
                onChange={(e) =>
                  setLoanForm({ ...loanForm, outstandingAmount: Number(e.target.value) })
                }
              />
            </Field>
            <Field label="Monthly EMI (₹)" required>
              <input
                type="number"
                min={0}
                required
                className={inputCls}
                value={loanForm.monthlyEmi}
                onChange={(e) => setLoanForm({ ...loanForm, monthlyEmi: Number(e.target.value) })}
              />
            </Field>
            <Field label="Interest Rate (% p.a.)" required>
              <input
                type="number"
                step="0.01"
                min={0}
                required
                className={inputCls}
                value={loanForm.interestRate}
                onChange={(e) => setLoanForm({ ...loanForm, interestRate: Number(e.target.value) })}
              />
            </Field>
            <Field label="EMI Due Day of Month (1-31)" required>
              <input
                type="number"
                min={1}
                max={31}
                required
                className={inputCls}
                value={loanForm.emiDueDay}
                onChange={(e) => setLoanForm({ ...loanForm, emiDueDay: Number(e.target.value) })}
              />
            </Field>
            <Field label="Expected End Date">
              <input
                type="date"
                className={inputCls}
                value={loanForm.endDate}
                onChange={(e) => setLoanForm({ ...loanForm, endDate: e.target.value })}
              />
            </Field>
            <Field label="Linked Auto-Debit Account">
              <input
                className={inputCls}
                value={loanForm.linkedAccount}
                onChange={(e) => setLoanForm({ ...loanForm, linkedAccount: e.target.value })}
                placeholder="e.g., ICICI (...3920)"
              />
            </Field>
            <div className="sm:col-span-2 flex items-center gap-2.5 pt-1">
              <input
                id="loan-prot"
                type="checkbox"
                checked={loanForm.hasLoanProtection}
                onChange={(e) =>
                  setLoanForm({ ...loanForm, hasLoanProtection: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <label htmlFor="loan-prot" className="text-sm text-slate-700 font-medium">
                Covered by Loan Protection Insurance (e.g., SBI RiNn Raksha / Home Loan Cover)
              </label>
            </div>
            <Field label="Notes / Collateral Location" className="sm:col-span-2">
              <textarea
                rows={2}
                className={inputCls}
                value={loanForm.notes || ''}
                onChange={(e) => setLoanForm({ ...loanForm, notes: e.target.value })}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setLoanModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 text-white px-5 py-2 text-sm font-semibold"
            >
              {editingLoanId ? 'Save Loan' : 'Add Loan'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Budget Modal */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title={editingBudgetId ? 'Edit Budget Item' : 'Add Budget Item'}
        maxWidthClass="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            upsertBudgetItem({ ...budgetForm, id: editingBudgetId });
            setBudgetModalOpen(false);
          }}
          className="space-y-4"
        >
          <Field label="Title" required>
            <input
              required
              className={inputCls}
              value={budgetForm.title}
              onChange={(e) => setBudgetForm({ ...budgetForm, title: e.target.value })}
              placeholder="e.g., Monthly Salary, School Fees, SIPs"
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Category" required>
              <select
                className={selectCls}
                value={budgetForm.category}
                onChange={(e) =>
                  setBudgetForm({ ...budgetForm, category: e.target.value as BudgetCategory })
                }
              >
                {BUDGET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Monthly Amount (₹)" required>
              <input
                type="number"
                min={0}
                required
                className={inputCls}
                value={budgetForm.monthlyAmount}
                onChange={(e) =>
                  setBudgetForm({ ...budgetForm, monthlyAmount: Number(e.target.value) })
                }
              />
            </Field>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              id="budget-autodebit"
              type="checkbox"
              checked={budgetForm.autoDebit}
              onChange={(e) => setBudgetForm({ ...budgetForm, autoDebit: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-emerald-700"
            />
            <label htmlFor="budget-autodebit" className="text-sm text-slate-700 font-medium">
              Auto-Debited / Standing Instruction active
            </label>
          </div>
          <Field label="Notes">
            <input
              className={inputCls}
              value={budgetForm.notes || ''}
              onChange={(e) => setBudgetForm({ ...budgetForm, notes: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setBudgetModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 text-white px-5 py-2 text-sm font-semibold"
            >
              {editingBudgetId ? 'Save Item' : 'Add Item'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
