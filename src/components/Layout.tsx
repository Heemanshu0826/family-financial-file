import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileHeart,
  Landmark,
  LayoutDashboard,
  Lock,
  Menu,
  PhoneCall,
  Printer,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import type { PageId } from '../types/finance';
import { auditNominations, buildCalendarEvents, daysUntil } from '../utils/formatters';
import { Modal } from './Modal';

interface LayoutProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: React.ReactNode;
}

interface NavItem {
  id: PageId;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  section: 'core' | 'safety' | 'account';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, section: 'core' },
  { id: 'insurance', label: 'Insurance Policies', shortLabel: 'Insurance', icon: ShieldCheck, section: 'core' },
  { id: 'accounts', label: 'Bank & Investments', shortLabel: 'Accounts', icon: Landmark, section: 'core' },
  { id: 'loans-budget', label: 'Loans, EMIs & Budget', shortLabel: 'Loans', icon: Wallet, section: 'core' },
  { id: 'contacts', label: 'Key Contacts', shortLabel: 'Contacts', icon: PhoneCall, section: 'core' },
  { id: 'nomination', label: 'Nomination Checker', shortLabel: 'Nominees', icon: UserCheck, section: 'safety' },
  { id: 'calendar', label: 'Renewal Calendar', shortLabel: 'Calendar', icon: CalendarClock, section: 'safety' },
  { id: 'emergency', label: 'Emergency Guide', shortLabel: 'SOS Guide', icon: FileHeart, section: 'safety' },
  { id: 'settings', label: 'Profile & Verification', shortLabel: 'Profile', icon: Settings, section: 'account' },
];

export const Layout: React.FC<LayoutProps> = ({ activePage, onNavigate, children }) => {
  const {
    data,
    auth,
    hideSensitive,
    toast,
    dismissToast,
    toggleHideSensitive,
    logout,
    exportJson,
    importJson,
    resetToSample,
    clearAllData,
  } = useFinance();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const nomAudit = useMemo(
    () => auditNominations(data.policies, data.accounts),
    [data.policies, data.accounts]
  );
  const pendingNomCount = nomAudit.missingCount + nomAudit.needsReviewCount;

  const urgentEventsCount = useMemo(() => {
    const events = buildCalendarEvents(data);
    return events.filter((ev) => {
      if (ev.completed) return false;
      const d = daysUntil(ev.date);
      return d !== null && d <= 14 && d >= -30;
    }).length;
  }, [data]);

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { id: string; title: string; subtitle: string; tag: string; page: PageId }[] = [];

    for (const p of data.policies) {
      if (
        p.name.toLowerCase().includes(q) ||
        p.insurer.toLowerCase().includes(q) ||
        p.policyNumber.toLowerCase().includes(q) ||
        p.nomineeName.toLowerCase().includes(q)
      ) {
        results.push({
          id: p.id,
          title: p.name,
          subtitle: `${p.insurer} • #${p.policyNumber}`,
          tag: 'Policy',
          page: 'insurance',
        });
      }
    }

    for (const a of data.accounts) {
      if (
        a.accountName.toLowerCase().includes(q) ||
        a.institution.toLowerCase().includes(q) ||
        a.accountNumber.toLowerCase().includes(q) ||
        a.nomineeName.toLowerCase().includes(q)
      ) {
        results.push({
          id: a.id,
          title: a.accountName,
          subtitle: `${a.institution} (${a.category})`,
          tag: 'Account',
          page: 'accounts',
        });
      }
    }

    for (const l of data.loans) {
      if (l.lender.toLowerCase().includes(q) || l.loanType.toLowerCase().includes(q)) {
        results.push({
          id: l.id,
          title: `${l.lender} (${l.loanType})`,
          subtitle: `Account #${l.accountNumber}`,
          tag: 'Loan',
          page: 'loans-budget',
        });
      }
    }

    for (const c of data.contacts) {
      if (
        c.name.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      ) {
        results.push({
          id: c.id,
          title: c.name,
          subtitle: `${c.role} • ${c.phone}`,
          tag: 'Contact',
          page: 'contacts',
        });
      }
    }

    return results.slice(0, 12);
  }, [globalQuery, data]);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importJson(String(reader.result || ''));
      setImportStatus(
        res.ok
          ? { ok: true, msg: 'Backup restored successfully!' }
          : { ok: false, msg: res.error || 'Import failed' }
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderBadge = (id: PageId) => {
    if (id === 'nomination' && pendingNomCount > 0) {
      return (
        <span className="ml-auto rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
          {pendingNomCount}
        </span>
      );
    }
    if (id === 'calendar' && urgentEventsCount > 0) {
      return (
        <span className="ml-auto rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
          {urgentEventsCount}
        </span>
      );
    }
    return null;
  };

  const handleSelectPage = (id: PageId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F7F4] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#102520] text-slate-100 border-r border-emerald-950/50 no-print">
        <div className="px-6 pt-6 pb-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
              <FileHeart className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-tight text-white leading-tight truncate">
                Family Financial File
              </h1>
              <p className="text-[11px] text-emerald-200/75 mt-0.5 truncate">
                {data.profile.ownerName || 'Household Vault'}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
          <div>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-emerald-200/50">
              Portfolio &amp; Records
            </p>
            <div className="space-y-1">
              {NAV_ITEMS.filter((i) => i.section === 'core').map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPage(item.id)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? 'bg-emerald-500 text-slate-950 shadow-sm font-semibold'
                        : 'text-slate-200/85 hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-emerald-200/50">
              Emergency &amp; Readiness
            </p>
            <div className="space-y-1">
              {NAV_ITEMS.filter((i) => i.section === 'safety').map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                const badgeCount =
                  item.id === 'nomination'
                    ? pendingNomCount
                    : item.id === 'calendar'
                      ? urgentEventsCount
                      : 0;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPage(item.id)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? 'bg-emerald-500 text-slate-950 shadow-sm font-semibold'
                        : item.id === 'emergency'
                          ? 'bg-amber-400/15 text-amber-200 border border-amber-400/25 hover:bg-amber-400/25'
                          : 'text-slate-200/85 hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {badgeCount > 0 && (
                      <span
                        className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          active
                            ? 'bg-slate-950/20 text-slate-950'
                            : item.id === 'nomination'
                              ? 'bg-rose-500 text-white'
                              : 'bg-amber-400 text-slate-950'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-emerald-200/50">
              Account &amp; Security
            </p>
            <div className="space-y-1">
              {NAV_ITEMS.filter((i) => i.section === 'account').map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPage(item.id)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? 'bg-emerald-500 text-slate-950 shadow-sm font-semibold'
                        : 'text-slate-200/85 hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Sidebar Footer Utilities */}
        <div className="p-4 border-t border-white/10 space-y-2 bg-black/15">
          <button
            type="button"
            onClick={toggleHideSensitive}
            className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium bg-white/8 hover:bg-white/15 text-slate-200 transition-colors"
          >
            <span className="flex items-center gap-2">
              {hideSensitive ? (
                <EyeOff className="w-4 h-4 text-amber-300" />
              ) : (
                <Eye className="w-4 h-4 text-emerald-300" />
              )}
              {hideSensitive ? 'Privacy Mask: ON' : 'Privacy Mask: OFF'}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">
              {hideSensitive ? 'Show' : 'Mask'}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setImportStatus(null);
                setBackupModalOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium bg-white/8 hover:bg-white/15 text-slate-200 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-emerald-300" />
              Backup
            </button>
            <button
              type="button"
              onClick={logout}
              className="flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium bg-white/8 hover:bg-rose-500/20 text-slate-200 hover:text-rose-200 transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-amber-300" />
              Lock
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#102520] text-white px-4 py-3 flex items-center justify-between shadow-sm no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-1.5 -ml-1.5 rounded-lg hover:bg-white/10"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="truncate">
            <span className="font-bold text-sm tracking-tight">Family Financial File</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setGlobalQuery('');
              setSearchModalOpen(true);
            }}
            className="p-2 rounded-lg bg-white/10 text-slate-100"
            aria-label="Quick search"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleHideSensitive}
            className="p-2 rounded-lg bg-white/10 text-slate-100"
            aria-label="Toggle privacy mask"
          >
            {hideSensitive ? (
              <EyeOff className="w-4 h-4 text-amber-300" />
            ) : (
              <Eye className="w-4 h-4 text-emerald-300" />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleSelectPage('emergency')}
            className="flex items-center gap-1 rounded-lg bg-amber-400 text-slate-950 px-2.5 py-1.5 text-xs font-bold"
          >
            <Printer className="w-3.5 h-3.5" />
            SOS
          </button>
        </div>
      </header>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#102520] text-white flex flex-col h-full shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <FileHeart className="w-5 h-5 text-emerald-300" />
                <div>
                  <span className="font-bold text-sm block">Family Financial File</span>
                  <span className="text-[11px] text-emerald-200/80 font-mono-code">
                    {auth.phone}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPage(item.id)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                    {renderBadge(item.id)}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setImportStatus(null);
                  setBackupModalOpen(true);
                }}
                className="w-full flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium bg-white/10 text-white"
              >
                <Download className="w-4 h-4 text-emerald-300" />
                Backup &amp; Restore Data
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium bg-rose-500/20 text-rose-200"
              >
                <Lock className="w-4 h-4" />
                Lock Vault / Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-72 pb-20 lg:pb-10">
        {/* Desktop Top Context Strip */}
        <div className="hidden lg:flex items-center justify-between gap-4 px-8 py-3 bg-white/80 backdrop-blur border-b border-slate-200/80 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-2.5 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => handleSelectPage('settings')}
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-full px-3 py-1 transition-colors"
              title="Click to edit profile & verified mobile number"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
              <span>{auth.memberName}</span>
              <span className="text-emerald-700/80 font-mono-code">• {auth.phone}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setGlobalQuery('');
                setSearchModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1 text-xs text-slate-500 transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Quick Find...</span>
              <kbd className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-mono-code text-slate-400">
                Ctrl+K
              </kbd>
            </button>

            {hideSensitive && (
              <span className="text-amber-700 font-medium bg-amber-50 border border-amber-200 rounded-full px-2.5 py-0.5">
                Values masked
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {pendingNomCount > 0 && activePage !== 'nomination' && (
              <button
                type="button"
                onClick={() => handleSelectPage('nomination')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                {pendingNomCount} Nomination {pendingNomCount === 1 ? 'Issue' : 'Issues'}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSelectPage('emergency')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#102520] hover:bg-emerald-950 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-300" />
              1-Page Emergency Guide
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 print-container">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around no-print">
        {[
          NAV_ITEMS[0], // Dashboard
          NAV_ITEMS[1], // Insurance
          NAV_ITEMS[2], // Accounts
          NAV_ITEMS[5], // Nominees
          NAV_ITEMS[8], // Profile
        ].map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPage(item.id)}
              className={`relative flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-medium ${
                active ? 'text-emerald-700 font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.shortLabel}</span>
              {item.id === 'nomination' && pendingNomCount > 0 && (
                <span className="absolute top-0.5 right-1.5 h-2 w-2 rounded-full bg-rose-500" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 no-print">
          <div
            className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold shadow-xl border ${
              toast.tone === 'error'
                ? 'bg-rose-900 text-white border-rose-700'
                : toast.tone === 'info'
                  ? 'bg-slate-900 text-white border-slate-700'
                  : 'bg-[#102520] text-white border-emerald-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={dismissToast}
              className="ml-1 text-white/60 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Global Quick Search Modal */}
      <Modal
        open={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        title="Quick Find Across Family Vault"
        subtitle="Search policies, bank/FD/MF accounts, loans, or trusted contacts."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              type="text"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Type HDFC, LIC, Zerodha, CA, Ananya..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          {globalQuery.trim() === '' ? (
            <p className="text-xs text-slate-400 text-center py-6">
              Start typing any insurer, bank, policy number, nominee, or contact name.
            </p>
          ) : searchResults.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              No matches found for “{globalQuery}”.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {searchResults.map((res) => (
                <button
                  key={`${res.tag}-${res.id}`}
                  type="button"
                  onClick={() => {
                    setSearchModalOpen(false);
                    handleSelectPage(res.page);
                  }}
                  className="w-full py-2.5 px-2 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded-xl transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{res.title}</p>
                    <p className="text-xs text-slate-500 truncate">{res.subtitle}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 shrink-0">
                    {res.tag}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Backup & Restore Modal */}
      <Modal
        open={backupModalOpen}
        onClose={() => setBackupModalOpen(false)}
        title="Backup, Restore & Vault Data"
        subtitle="Your financial records stay 100% in your browser. Download regular JSON backups for your family."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          {importStatus && (
            <div
              className={`rounded-xl border p-3 text-sm flex items-center gap-2 ${
                importStatus.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {importStatus.msg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={exportJson}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-3 text-sm font-semibold transition-colors"
            >
              <Download className="w-4 h-4" />
              Export JSON Backup
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-4 py-3 text-sm font-semibold transition-colors"
            >
              <Upload className="w-4 h-4" />
              Import JSON Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Dataset Presets
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  resetToSample();
                  setImportStatus({ ok: true, msg: 'Sample family financial dataset restored.' });
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Load Sample Demo Data
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      'Start with a completely blank Family Financial File? Consider exporting a backup first.'
                    )
                  ) {
                    clearAllData();
                    setImportStatus({
                      ok: true,
                      msg: 'Cleared to blank slate. Ready for your family data.',
                    });
                  }
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Start Blank File
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
