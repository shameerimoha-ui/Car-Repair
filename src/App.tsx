import React, { useState, useMemo } from 'react';
import { WorkshopProvider, useWorkshop } from './context/WorkshopContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ActiveTab, RepairOrder, SalesTransaction } from './types';
import { Navbar } from './components/Navbar';
import { RepairOrdersTab } from './components/tabs/RepairOrdersTab';
import { ExpensesTab } from './components/tabs/ExpensesTab';
import { SalesTab } from './components/tabs/SalesTab';
import { ReportsTab } from './components/tabs/ReportsTab';
import { InvoiceModal } from './components/InvoiceModal';
import { SettingsModal } from './components/SettingsModal';
import { SaleReceiptModal } from './components/SaleReceiptModal';
import { NotificationsModal } from './components/NotificationsModal';
import { EmployeesModal } from './components/EmployeesModal';
import { LoginModal } from './components/LoginModal';
import { MonthlyArchiveModal } from './components/MonthlyArchiveModal';
import { ShieldAlert, LogIn, Lock } from 'lucide-react';

function RestrictedTabNotice({ title, description }: { title: string; description: string }) {
  const { currentUser } = useAuth();
  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-2xl mx-auto my-12 shadow-sm">
      <div className="w-16 h-16 bg-amber-50 rounded-2xl text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-200">
        <Lock className="w-8 h-8" />
      </div>
      <h2 className="text-xl font-black text-slate-900 mb-2">{title}</h2>
      <p className="text-sm text-slate-600 mb-6">{description}</p>
      <div className="inline-flex items-center gap-2 bg-slate-100 px-4 py-2 rounded-xl text-xs font-bold text-slate-700">
        <span>المستخدم الحالي:</span>
        <span className="text-amber-700">{currentUser?.displayName}</span>
        <span>({currentUser?.role})</span>
      </div>
    </div>
  );
}

function WorkshopDashboard() {
  const { repairOrders, salesTransactions } = useWorkshop();
  const { hasPermission } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('repairs');
  
  // Modals (keep IDs + fallback so live context updates like electronic signatures show instantly)
  const [selectedInvoiceOrderId, setSelectedInvoiceOrderId] = useState<string | null>(null);
  const [selectedInvoiceFallback, setSelectedInvoiceFallback] = useState<RepairOrder | null>(null);
  const [latestInvoicePaymentId, setLatestInvoicePaymentId] = useState<string | undefined>(undefined);
  const [showInvoiceSharePrompt, setShowInvoiceSharePrompt] = useState(false);

  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const [selectedSaleFallback, setSelectedSaleFallback] = useState<SalesTransaction | null>(null);
  const [showSaleSharePrompt, setShowSaleSharePrompt] = useState(false);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isEmployeesOpen, setIsEmployeesOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isMonthlyArchiveOpen, setIsMonthlyArchiveOpen] = useState(false);
  const [triggerNewRepairModal, setTriggerNewRepairModal] = useState(false);

  const liveSelectedInvoiceOrder = useMemo(() => {
    if (!selectedInvoiceOrderId) return null;
    return repairOrders.find(o => o.id === selectedInvoiceOrderId) || selectedInvoiceFallback;
  }, [selectedInvoiceOrderId, repairOrders, selectedInvoiceFallback]);

  const liveSelectedSale = useMemo(() => {
    if (!selectedSaleId) return null;
    return salesTransactions.find(s => s.id === selectedSaleId) || selectedSaleFallback;
  }, [selectedSaleId, salesTransactions, selectedSaleFallback]);

  const openInvoice = (order: RepairOrder, latestPaymentId?: string, autoShowSharePrompt = false) => {
    setSelectedInvoiceOrderId(order.id);
    setSelectedInvoiceFallback(order);
    setLatestInvoicePaymentId(latestPaymentId);
    setShowInvoiceSharePrompt(autoShowSharePrompt);
  };

  const closeInvoice = () => {
    setSelectedInvoiceOrderId(null);
    setSelectedInvoiceFallback(null);
    setLatestInvoicePaymentId(undefined);
    setShowInvoiceSharePrompt(false);
  };

  const openSaleReceipt = (sale: SalesTransaction, autoShowSharePrompt = false) => {
    setSelectedSaleId(sale.id);
    setSelectedSaleFallback(sale);
    setShowSaleSharePrompt(autoShowSharePrompt);
  };

  const closeSaleReceipt = () => {
    setSelectedSaleId(null);
    setSelectedSaleFallback(null);
    setShowSaleSharePrompt(false);
  };

  const notificationCount = useMemo(() => {
    let count = 0;
    const today = new Date().toISOString().slice(0, 10);

    repairOrders.forEach(o => {
      const net = o.totalEstimatedCost - (o.discount || 0);
      const paid = o.payments.reduce((s, p) => s + p.amount, 0);
      const remaining = Math.max(0, net - paid);

      if (o.expectedDeliveryDate && o.expectedDeliveryDate <= today && o.status !== 'delivered') count++;
      else if (o.status === 'ready') count++;
      else if (remaining > 0 && (o.status === 'ready' || o.status === 'delivered')) count++;
      else if (o.payments.length === 0 && o.status !== 'delivered') count++;
    });
    return count;
  }, [repairOrders]);

  const handleQuickNewRepair = () => {
    setActiveTab('repairs');
    setTriggerNewRepairModal(true);
  };

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-900 dir-rtl selection:bg-amber-500 selection:text-slate-950 flex flex-col">
      
      {/* Navbar & Navigation Tab Bar */}
      <Navbar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onNewRepairClick={handleQuickNewRepair}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenEmployees={() => setIsEmployeesOpen(true)}
        onOpenMonthlyArchive={() => setIsMonthlyArchiveOpen(true)}
        onOpenLogin={() => setIsLoginOpen(true)}
        notificationCount={notificationCount}
      />

      {/* Main Content View Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'repairs' && (
          <RepairOrdersTab 
            onOpenInvoice={openInvoice} 
            autoOpenNewModal={triggerNewRepairModal}
            onCloseAutoNewModal={() => setTriggerNewRepairModal(false)}
          />
        )}

        {activeTab === 'expenses' && (
          hasPermission('manageExpenses') ? (
            <ExpensesTab />
          ) : (
            <RestrictedTabNotice 
              title="قسم المصروفات ورواتب العمال محمي"
              description="حسابك الحالي لا يمتلك صلاحية الوصول للمصروفات المالية. يرجى مراجعة مدير الورشة لتعديل الصلاحيات."
            />
          )
        )}

        {activeTab === 'sales' && (
          hasPermission('manageInventory') ? (
            <SalesTab 
              onOpenSaleReceipt={openSaleReceipt} 
            />
          ) : (
            <RestrictedTabNotice 
              title="قسم المخزون ومبيعات POS محمي"
              description="حسابك الحالي لا يمتلك صلاحية إدارة المخزون والمبيعات المباشرة."
            />
          )
        )}

        {activeTab === 'reports' && (
          hasPermission('viewFinancials') ? (
            <ReportsTab />
          ) : (
            <RestrictedTabNotice 
              title="التقارير المالية والأرباح محمية"
              description="حسابك الحالي لا يمتلك صلاحية الاطلاع على مجاميع الإيرادات وصافي الأرباح."
            />
          )
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 mt-auto text-xs text-slate-500 text-center print:hidden">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>جميع الحقوق محفوظة 2026- محمد الشميري 775553683</p>
          <div className="flex items-center gap-4 text-slate-600">
            <button onClick={() => setActiveTab('repairs')} className="hover:text-slate-900 font-medium cursor-pointer">صيانة السيارات</button>
            <span>•</span>
            <button onClick={() => setActiveTab('expenses')} className="hover:text-slate-900 font-medium cursor-pointer">المصروفات</button>
            <span>•</span>
            <button onClick={() => setActiveTab('sales')} className="hover:text-slate-900 font-medium cursor-pointer">مبيعات قطع الغيار</button>
            <span>•</span>
            <button onClick={() => setActiveTab('reports')} className="hover:text-slate-900 font-medium cursor-pointer">التقارير المالية</button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <InvoiceModal 
        isOpen={!!liveSelectedInvoiceOrder} 
        onClose={closeInvoice} 
        repairOrder={liveSelectedInvoiceOrder}
        latestPaymentId={latestInvoicePaymentId}
        autoShowSharePrompt={showInvoiceSharePrompt}
      />

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />

      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onSelectOrderInvoice={(order) => openInvoice(order)}
        onSelectOrderTab={() => setActiveTab('repairs')}
      />

      <SaleReceiptModal 
        sale={liveSelectedSale} 
        onClose={closeSaleReceipt}
        autoShowSharePrompt={showSaleSharePrompt}
      />

      <EmployeesModal
        isOpen={isEmployeesOpen}
        onClose={() => setIsEmployeesOpen(false)}
      />

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
      />

      <MonthlyArchiveModal
        isOpen={isMonthlyArchiveOpen}
        onClose={() => setIsMonthlyArchiveOpen(false)}
      />

    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <WorkshopProvider>
        <WorkshopDashboard />
      </WorkshopProvider>
    </AuthProvider>
  );
}

