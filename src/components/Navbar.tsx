import React, { useState, useEffect } from 'react';
import { ActiveTab } from '../types';
import { useWorkshop } from '../context/WorkshopContext';
import { useAuth, ROLE_LABELS } from '../context/AuthContext';
import { Wrench, Wallet, ShoppingBag, BarChart3, Settings, RotateCcw, Car, ShieldCheck, Bell, Download, Users, UserCheck, LogIn, Lock, Archive, HardDrive, WifiOff, CheckCircle2 } from 'lucide-react';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
  onNewRepairClick: () => void;
  onOpenNotifications: () => void;
  onOpenEmployees: () => void;
  onOpenMonthlyArchive: () => void;
  onOpenLogin: () => void;
  notificationCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenSettings,
  onNewRepairClick,
  onOpenNotifications,
  onOpenEmployees,
  onOpenMonthlyArchive,
  onOpenLogin,
  notificationCount
}) => {
  const { settings, repairOrders, exportDatabaseBackup } = useWorkshop();
  const { currentUser, logout, hasPermission } = useAuth();

  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const activeCarsCount = repairOrders.filter(o => o.status !== 'delivered').length;

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode; badge?: number; perm?: string }[] = [
    {
      id: 'repairs',
      label: 'إصلاح الجيرات والفواتير',
      icon: <Car className="w-5 h-5" />,
      badge: activeCarsCount
    },
    {
      id: 'expenses',
      label: 'المصروفات ورواتب العمال',
      icon: <Wallet className="w-5 h-5" />,
      perm: 'manageExpenses'
    },
    {
      id: 'sales',
      label: 'مبيعات قطع الغيار والزيوت',
      icon: <ShoppingBag className="w-5 h-5" />,
      perm: 'manageInventory'
    },
    {
      id: 'reports',
      label: 'التقارير المالية والأرباح',
      icon: <BarChart3 className="w-5 h-5" />,
      perm: 'viewFinancials'
    }
  ];

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-xl print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Right Brand Info */}
          <div className="flex items-center gap-3">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.workshopName}
                className="w-12 h-12 rounded-xl border border-amber-500/40 object-cover shadow-lg shadow-amber-500/20 bg-slate-950"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 p-2.5 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20">
                <Wrench className="w-7 h-7 text-slate-950" />
              </div>
            )}
            <div>
              <h1 className="text-xl font-black text-white tracking-tight leading-tight flex items-center gap-2">
                {settings.workshopName}
                <span className="text-[11px] bg-amber-500/20 text-amber-400 font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
                  صيانة الجيرات الأوتوماتيكية
                </span>
                {isOnline ? (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] bg-emerald-500/20 text-emerald-400 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30" title="النظام يعمل محلياً ويحفظ كل البيانات في جهازك حتى بدون إنترنت">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>جاهز أوفلاين (Offline Ready)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] bg-amber-500/30 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-500/50 animate-pulse" title="أنت الآن أوفلاين - جميع البيانات تحفظ مباشرة على جهازك">
                    <WifiOff className="w-3 h-3 text-amber-400" />
                    <span>وضع أوفلاين (بدون إنترنت)</span>
                  </span>
                )}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                <span>هاتف: {settings.phone}</span>
                <span>•</span>
                <span>الرقم الضريبي: {settings.taxNumber}</span>
              </p>
            </div>
          </div>

          {/* Quick Actions (Left) */}
          <div className="flex items-center gap-2 sm:gap-3">
            {currentUser && (
              <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700/80 px-3 py-1.5 rounded-2xl text-xs">
                <button
                  onClick={onOpenLogin}
                  className="flex items-center gap-2 hover:opacity-80 transition cursor-pointer text-right"
                  title="تغيير الموظف / تسجيل الدخول"
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs text-slate-950 ${
                    currentUser.role === 'owner' ? 'bg-amber-400' :
                    currentUser.role === 'accountant' ? 'bg-emerald-400' :
                    currentUser.role === 'receptionist' ? 'bg-purple-400' : 'bg-blue-400'
                  }`}>
                    {currentUser.displayName.substring(0, 1)}
                  </div>
                  <div className="hidden lg:block">
                    <span className="font-bold text-white block text-[12px] leading-tight">{currentUser.displayName}</span>
                    <span className="text-[10px] text-amber-400 block font-semibold">{ROLE_LABELS[currentUser.role]}</span>
                  </div>
                </button>
              </div>
            )}

            {hasPermission('manageEmployees') && (
              <button
                onClick={onOpenEmployees}
                className="flex items-center gap-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/40 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
                title="إدارة الموظفين والصلاحيات"
                id="btn-employees-nav"
              >
                <Users className="w-4 h-4 text-amber-400" />
                <span className="hidden md:inline">الموظفون والصلاحيات</span>
              </button>
            )}

            <button
              onClick={onNewRepairClick}
              className="hidden sm:flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black px-4 py-2.5 rounded-xl text-sm transition shadow-lg shadow-amber-500/20 hover:scale-[1.02] active:scale-95 cursor-pointer"
              id="btn-quick-new-repair"
            >
              <Car className="w-4 h-4" />
              <span>إدخال سيارة جديدة</span>
            </button>

            <button
              onClick={onOpenMonthlyArchive}
              className="flex items-center gap-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/40 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
              title="الأرشيف الشهري والنسخ الاحتياطي الآلي"
              id="btn-monthly-archive-nav"
            >
              <Archive className="w-4 h-4 text-amber-400" />
              <span className="hidden lg:inline">الأرشيف والنسخ الآلي</span>
            </button>

            <button
              onClick={exportDatabaseBackup}
              className="hidden xl:flex items-center gap-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/40 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
              title="تنزيل نسخة احتياطية محلية (JSON)"
              id="btn-quick-json-backup"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>نسخة احتياطية</span>
            </button>

            <button
              onClick={onOpenNotifications}
              className="relative p-2.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
              title="تنبيهات النظام ومواعيد الاستلام"
              id="btn-notifications-nav"
            >
              <Bell className="w-5 h-5" />
              {notificationCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-slate-900 shadow-md animate-pulse">
                  {notificationCount > 9 ? '+9' : notificationCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenSettings}
              className="p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
              title="إعدادات الورشة"
              id="btn-settings-nav"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>

        </div>

        {/* 4 Main Interface Navigation Tabs */}
        <nav className="flex items-center space-x-2 space-x-reverse overflow-x-auto pb-3 pt-1 no-scrollbar border-t border-slate-800/80 mt-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const isRestricted = item.perm && !hasPermission(item.perm as any);

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-5 py-3 rounded-xl font-bold text-sm whitespace-nowrap transition cursor-pointer relative ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : isRestricted
                    ? 'text-slate-500 hover:text-slate-400 hover:bg-slate-800/40 opacity-80'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
                id={`tab-nav-${item.id}`}
              >
                {item.icon}
                <span>{item.label}</span>
                {isRestricted && (
                  <Lock className="w-3.5 h-3.5 text-slate-500" title="يتطلب صلاحيات وصول" />
                )}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-black ${
                    isActive ? 'bg-slate-950 text-amber-400' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

      </div>
    </header>
  );
};

