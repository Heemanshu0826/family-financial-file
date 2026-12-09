import { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { AccountsPage } from './pages/AccountsPage';
import { CalendarPage } from './pages/CalendarPage';
import { ContactsPage } from './pages/ContactsPage';
import { DashboardPage } from './pages/DashboardPage';
import { EmergencyPage } from './pages/EmergencyPage';
import { InsurancePage } from './pages/InsurancePage';
import { LoansBudgetPage } from './pages/LoansBudgetPage';
import { LoginPage } from './pages/LoginPage';
import { NominationCheckerPage } from './pages/NominationCheckerPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import type { PageId } from './types/finance';

const VALID_PAGES: PageId[] = [
  'dashboard',
  'insurance',
  'accounts',
  'loans-budget',
  'contacts',
  'nomination',
  'emergency',
  'calendar',
  'settings',
];

function getInitialPage(): PageId {
  const hash = window.location.hash.replace('#', '') as PageId;
  return VALID_PAGES.includes(hash) ? hash : 'dashboard';
}

function AppShell() {
  const { auth } = useFinance();
  const [activePage, setActivePage] = useState<PageId>(getInitialPage);

  useEffect(() => {
    const onHashChange = () => {
      const next = window.location.hash.replace('#', '') as PageId;
      if (VALID_PAGES.includes(next)) setActivePage(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (page: PageId) => {
    setActivePage(page);
    if (window.location.hash !== `#${page}`) {
      window.location.hash = page;
    }
  };

  if (!auth.isAuthenticated) {
    return (
      <LoginPage
        onPostLoginRedirect={(goToSettings) => {
          if (goToSettings) {
            navigate('settings');
          }
        }}
      />
    );
  }

  return (
    <Layout activePage={activePage} onNavigate={navigate}>
      {activePage === 'dashboard' && <DashboardPage onNavigate={navigate} />}
      {activePage === 'insurance' && <InsurancePage />}
      {activePage === 'accounts' && <AccountsPage />}
      {activePage === 'loans-budget' && <LoansBudgetPage />}
      {activePage === 'contacts' && <ContactsPage />}
      {activePage === 'nomination' && <NominationCheckerPage />}
      {activePage === 'emergency' && <EmergencyPage />}
      {activePage === 'calendar' && <CalendarPage />}
      {activePage === 'settings' && <ProfileSettingsPage />}
    </Layout>
  );
}

export function App() {
  return (
    <FinanceProvider>
      <AppShell />
    </FinanceProvider>
  );
}

export default App;
