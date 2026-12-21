/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/ToastContainer';
import { HomeView } from './components/HomeView';
import { GuestFormView } from './components/GuestFormView';
import { KioskView } from './components/KioskView';
import { LoginView } from './components/LoginView';
import { AdminLayout } from './components/admin/AdminLayout';
import { DashboardTab } from './components/admin/DashboardTab';
import { VisitsTab } from './components/admin/VisitsTab';
import { VisitorsTab } from './components/admin/VisitorsTab';
import { ReportsTab } from './components/admin/ReportsTab';
import { QrCodeTab } from './components/admin/QrCodeTab';
import { UsersTab } from './components/admin/UsersTab';
import { SettingsTab } from './components/admin/SettingsTab';
import { LogsTab } from './components/admin/LogsTab';
import { ProfileTab } from './components/admin/ProfileTab';
import { VisitDetailModal } from './components/admin/VisitDetailModal';
import { AdminTab, AppView, VisitRecord } from './types/guestbook';

function resolveInitialView(): AppView {
  const params = new URLSearchParams(window.location.search);
  const v = params.get('view');
  if (v === 'form' || v === 'kiosk' || v === 'login' || v === 'admin') {
    return v;
  }
  return 'home';
}

function GuestbookApp() {
  const { authReady, isStaff } = useApp();
  const [view, setView] = useState<AppView>(resolveInitialView);
  const [cameFromKiosk, setCameFromKiosk] = useState(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedVisit, setSelectedVisit] = useState<VisitRecord | null>(null);

  const navigate = (next: AppView) => {
    setView(next);
    const url = new URL(window.location.href);
    if (next === 'home') {
      url.searchParams.delete('view');
    } else {
      url.searchParams.set('view', next);
    }
    window.history.replaceState({}, '', url.toString());
  };

  // Redirect unauthenticated users away from admin view once auth is ready
  useEffect(() => {
    if (authReady && view === 'admin' && !isStaff) {
      navigate('login');
    }
  }, [authReady, view, isStaff]);

  const renderView = () => {
    if (view === 'kiosk') {
      return (
        <KioskView
          onStartForm={() => {
            setCameFromKiosk(true);
            navigate('form');
          }}
          onExit={() => navigate('home')}
        />
      );
    }

    if (view === 'form') {
      return (
        <GuestFormView
          kioskMode={cameFromKiosk}
          onBack={() => {
            if (cameFromKiosk) {
              setCameFromKiosk(false);
              navigate('kiosk');
            } else {
              navigate('home');
            }
          }}
        />
      );
    }

    if (view === 'login') {
      return (
        <LoginView
          onSuccess={() => navigate('admin')}
          onBack={() => navigate('home')}
        />
      );
    }

    if (view === 'admin') {
      if (!authReady) {
        return (
          <div className="min-h-screen bg-[#F6F8FC] flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-[#1D63FF] border-t-transparent rounded-full animate-spin" />
          </div>
        );
      }
      if (!isStaff) {
        return (
          <LoginView
            onSuccess={() => navigate('admin')}
            onBack={() => navigate('home')}
          />
        );
      }

      return (
        <>
          <AdminLayout
            activeTab={adminTab}
            onChangeTab={setAdminTab}
            globalSearch={globalSearch}
            onGlobalSearchChange={setGlobalSearch}
            onOpenGuestForm={() => navigate('home')}
          >
            {adminTab === 'dashboard' && (
              <DashboardTab
                onNavigateTab={setAdminTab}
                onSelectVisit={setSelectedVisit}
              />
            )}
            {adminTab === 'visits' && (
              <VisitsTab
                globalSearch={globalSearch}
                onGlobalSearchChange={setGlobalSearch}
                onSelectVisit={setSelectedVisit}
              />
            )}
            {adminTab === 'visitors' && (
              <VisitorsTab onSelectVisit={setSelectedVisit} />
            )}
            {adminTab === 'reports' && <ReportsTab />}
            {adminTab === 'qrcode' && (
              <QrCodeTab
                onOpenKiosk={() => navigate('kiosk')}
                onOpenForm={() => navigate('form')}
              />
            )}
            {adminTab === 'users' && <UsersTab />}
            {adminTab === 'settings' && <SettingsTab />}
            {adminTab === 'logs' && <LogsTab />}
            {adminTab === 'profile' && <ProfileTab />}
          </AdminLayout>

          <VisitDetailModal
            visit={selectedVisit}
            onClose={() => setSelectedVisit(null)}
          />
        </>
      );
    }

    return (
      <HomeView
        onOpenForm={() => {
          setCameFromKiosk(false);
          navigate('form');
        }}
        onOpenKiosk={() => navigate('kiosk')}
        onOpenLogin={() => navigate('login')}
        onOpenAdmin={() => navigate('admin')}
      />
    );
  };

  return (
    <>
      {renderView()}
      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <GuestbookApp />
      </AppProvider>
    </ErrorBoundary>
  );
}
