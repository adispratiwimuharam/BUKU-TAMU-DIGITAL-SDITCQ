import React, { useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  FileSpreadsheet,
  QrCode,
  UserCog,
  Settings,
  History,
  UserCircle,
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AdminTab } from '../../types/guestbook';
import { ROLE_LABELS } from '../../lib/constants';
import { SchoolLogo } from '../SchoolLogo';

interface AdminLayoutProps {
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  globalSearch: string;
  onGlobalSearchChange: (value: string) => void;
  onOpenGuestForm: () => void;
  children: React.ReactNode;
}

const TAB_TITLES: Record<AdminTab, string> = {
  dashboard: 'Dashboard Ringkasan',
  visits: 'Manajemen Data Buku Tamu',
  visitors: 'Riwayat Pengunjung',
  reports: 'Laporan & Ekspor Data',
  qrcode: 'QR Code & Tampilan Kios',
  users: 'Manajemen Pengguna',
  settings: 'Pengaturan Sekolah & Database',
  logs: 'Log Aktivitas Sistem',
  profile: 'Profil & Ubah Password',
};

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeTab,
  onChangeTab,
  globalSearch,
  onGlobalSearchChange,
  onOpenGuestForm,
  children,
}) => {
  const {
    settings,
    adminProfile,
    isSuperAdmin,
    logout,
    newVisitCount,
    clearNewVisitCount,
  } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    superOnly?: boolean;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'visits', label: 'Data Buku Tamu', icon: ClipboardList },
    { id: 'visitors', label: 'Riwayat Tamu', icon: Users },
    { id: 'reports', label: 'Laporan & Ekspor', icon: FileSpreadsheet },
    { id: 'qrcode', label: 'QR Code & Kios', icon: QrCode },
    { id: 'users', label: 'Pengguna', icon: UserCog, superOnly: true },
    { id: 'settings', label: 'Pengaturan', icon: Settings, superOnly: true },
    { id: 'logs', label: 'Log Aktivitas', icon: History, superOnly: true },
    { id: 'profile', label: 'Profil Saya', icon: UserCircle },
  ];

  const visibleNav = navItems.filter((item) => !item.superOnly || isSuperAdmin);

  const handleSelectTab = (tab: AdminTab) => {
    if (tab === 'visits') clearNewVisitCount();
    onChangeTab(tab);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FC] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#050F24]/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-[#0B1E40] text-white flex flex-col shrink-0 transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <SchoolLogo src={settings.logoUrl} size="sm" />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-white truncate">
                Cahaya Qurani
              </p>
              <p className="text-[11px] text-[#F5C518] truncate">
                Buku Tamu Digital
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white p-1"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1D63FF] text-white'
                    : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'visits' && newVisitCount > 0 && (
                  <span className="font-mono tabular-nums text-[11px] font-bold bg-[#F5C518] text-[#0B1E40] px-1.5 py-0.5 rounded-md">
                    +{newVisitCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Guest Form link + Account Card */}
        <div className="p-3 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={onOpenGuestForm}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#F5C518]" />
            Buka Halaman Tamu
          </button>

          <div className="px-2 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {adminProfile?.displayName || 'Administrator'}
              </p>
              <p className="text-[11px] text-blue-200/80 truncate">
                {adminProfile ? ROLE_LABELS[adminProfile.role] : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Keluar"
              aria-label="Keluar dari akun admin"
              className="p-2 rounded-lg text-blue-200 hover:text-white hover:bg-red-500/20 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-5 sm:px-8 h-16 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#0B1E40] hover:bg-slate-100"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-[#0B1E40] truncate">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Quick Search */}
            <div className="hidden md:flex items-center relative w-60 lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => {
                  onGlobalSearchChange(e.target.value);
                  if (activeTab !== 'visits' && e.target.value.trim()) {
                    onChangeTab('visits');
                  }
                }}
                placeholder="Cari nama pengunjung..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-xs text-[#0B1E40] focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/25 focus:border-[#1D63FF]"
              />
            </div>

            {newVisitCount > 0 && (
              <button
                type="button"
                onClick={() => handleSelectTab('visits')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5C518]/20 text-[#8A6500] text-xs font-semibold hover:bg-[#F5C518]/30 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5" />
                {newVisitCount} Baru
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-7 lg:p-8 max-w-[1400px] w-full mx-auto animate-fade-up">
          {children}
        </main>
      </div>
    </div>
  );
};
