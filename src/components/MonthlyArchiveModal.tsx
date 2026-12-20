import React, { useState, useMemo } from 'react';
import { useWorkshop, getLinkedSalaryExpenseIds } from '../context/WorkshopContext';
import { 
  X, Calendar, Archive, Download, HardDrive, RefreshCw, CheckCircle2, 
  Car, ShoppingBag, DollarSign, Wallet, FileText, ArrowUpRight, ShieldCheck, Database, FileSpreadsheet, AlertCircle
} from 'lucide-react';
import { exportElementToPdf } from '../utils/pdfGenerator';
import { RepairStatus, WorkshopBackupData } from '../types';

const STATUS_LABELS: Record<RepairStatus, string> = {
  inspection: 'قيد الفحص',
  waiting_parts: 'بانتظار قطع',
  in_progress: 'قيد الإصلاح',
  testing: 'قيد التجربة',
  ready: 'جاهز للتسليم',
  delivered: 'مكتمل ومسلّم',
};

interface MonthlyArchiveModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MonthlyArchiveModal: React.FC<MonthlyArchiveModalProps> = ({ isOpen, onClose }) => {
  const { repairOrders, salesTransactions, expenses, workers, salaryPayments, attendanceRecords, inventory, settings } = useWorkshop();

  // Selected Month/Year for archive (e.g., "2026-08")
  const currentMonthStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);
  const [activeTab, setActiveTab] = useState<'archive' | 'backups'>('archive');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Get unique months list from all records
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    set.add(currentMonthStr);

    repairOrders.forEach(o => {
      if (o.createdAt) {
        const d = new Date(o.createdAt);
        if (!isNaN(d.getTime())) set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      }
    });

    salesTransactions.forEach(s => {
      if (s.date) {
        const d = new Date(s.date);
        if (!isNaN(d.getTime())) set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      }
    });

    expenses.forEach(e => {
      if (e.date) {
        const d = new Date(e.date);
        if (!isNaN(d.getTime())) set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      }
    });

    return Array.from(set).sort().reverse();
  }, [repairOrders, salesTransactions, expenses, currentMonthStr]);

  // Saved monthly auto backups from localStorage
  const autoBackupsIndex = useMemo(() => {
    try {
      const raw = localStorage.getItem('monthly_backups_index');
      return raw ? (JSON.parse(raw) as string[]) : [currentMonthStr];
    } catch {
      return [currentMonthStr];
    }
  }, [currentMonthStr]);

  // Statistics for selected month
  const monthStats = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);

    // Filtered records for selected month
    const mOrders = repairOrders.filter(o => {
      const d = new Date(o.createdAt);
      return d.getFullYear() === year && (d.getMonth() + 1) === month;
    });

    const mSales = salesTransactions.filter(s => {
      const d = new Date(s.date);
      return d.getFullYear() === year && (d.getMonth() + 1) === month;
    });

    const linkedSalaryExpenseIds = getLinkedSalaryExpenseIds(expenses, salaryPayments);

    const mExpenses = expenses.filter(e => {
      if (linkedSalaryExpenseIds.has(e.id)) return false;
      const d = new Date(e.date);
      return d.getFullYear() === year && (d.getMonth() + 1) === month;
    });

    const mSalaries = salaryPayments.filter(s => {
      const d = new Date(s.paymentDate);
      return d.getFullYear() === year && (d.getMonth() + 1) === month;
    });

    // Repair revenue collected in this month (across all orders, even ones created earlier)
    let repairRevenue = 0;
    repairOrders.forEach(o => {
      o.payments.forEach(p => {
        const pd = new Date(p.date);
        if (pd.getFullYear() === year && (pd.getMonth() + 1) === month) {
          repairRevenue += p.amount;
        }
      });
    });

    const salesRevenue = mSales.reduce((sum, s) => sum + s.totalAmount, 0);
    const totalRevenue = repairRevenue + salesRevenue;

    const opExpenses = mExpenses.reduce((sum, e) => sum + e.amount, 0);
    const salExpenses = mSalaries.reduce((sum, s) => sum + s.netPaid, 0);
    const totalExpenses = opExpenses + salExpenses;

    const netProfit = totalRevenue - totalExpenses;
    const completedOrders = mOrders.filter(o => o.status === 'delivered' || o.isArchived).length;

    return {
      mOrders,
      mSales,
      mExpenses,
      mSalaries,
      repairRevenue,
      salesRevenue,
      totalRevenue,
      totalExpenses,
      netProfit,
      completedOrders,
      totalOrdersCount: mOrders.length
    };
  }, [selectedMonth, repairOrders, salesTransactions, expenses, salaryPayments]);

  if (!isOpen) return null;

  const handleExportMonthPdf = async () => {
    setIsExportingPdf(true);
    await exportElementToPdf('monthly-archive-report-content', `تقرير_أرشيف_الأعمال_${selectedMonth}.pdf`);
    setIsExportingPdf(false);
  };

  const handleDownloadBackupFile = (monthKey: string) => {
    setBackupNotice(null);
    try {
      const raw = localStorage.getItem(`monthly_backup_${monthKey}`);
      if (!raw) {
        setBackupNotice({ type: 'error', text: `لا توجد نسخة احتياطية محفوظة لشهر (${monthKey}).` });
        return;
      }
      const blob = new Blob([raw], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_workshop_${monthKey}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBackupNotice({ type: 'success', text: `تم تنزيل النسخة الاحتياطية لشهر (${monthKey}) بنجاح.` });
    } catch {
      setBackupNotice({ type: 'error', text: 'حدث خطأ أثناء تنزيل ملف النسخة الاحتياطية.' });
    }
  };

  const handleCreateManualInstantBackup = () => {
    setBackupNotice(null);
    const fullBackup: WorkshopBackupData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      workshopName: settings.workshopName,
      data: {
        settings,
        repairOrders,
        expenses,
        workers,
        salaryPayments,
        attendanceRecords,
        inventory,
        salesTransactions
      }
    };

    const blob = new Blob([JSON.stringify(fullBackup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_full_instant_${selectedMonth}_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setBackupNotice({
      type: 'success',
      text: `تم تصدير النسخة الاحتياطية الكاملة بنجاح (تشمل ${workers.length} عمال، ${attendanceRecords.length} سجل حضور، ${inventory.length} صنف بالمخزون).`
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto dir-rtl">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-4">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between bg-slate-900 text-white px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
              <Archive className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg">الأرشيف الشهري للأعمال والنسخ الاحتياطي الآلي</h2>
              <p className="text-xs text-slate-300">متابعة إنجازات الشهور، أرشفة الفواتير، والنسخ الاحتياطي الشهري</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher & Month Selector */}
        <div className="bg-slate-50 border-b border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('archive')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'archive'
                  ? 'bg-slate-900 text-amber-400 shadow-xs'
                  : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
            >
              <FileText className="w-4 h-4 text-amber-400" />
              <span>سجل الأعمال والأرشيف الشهرية</span>
            </button>

            <button
              onClick={() => setActiveTab('backups')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'backups'
                  ? 'bg-slate-900 text-amber-400 shadow-xs'
                  : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
            >
              <HardDrive className="w-4 h-4 text-emerald-400" />
              <span>النسخ الاحتياطي الآلي الشهري</span>
            </button>
          </div>

          {activeTab === 'archive' && (
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-300 shadow-2xs">
              <Calendar className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-bold text-slate-700">اختر الشهر:</span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-xs font-bold font-mono text-slate-900 focus:outline-none cursor-pointer"
              >
                {availableMonths.map(m => (
                  <option key={m} value={m}>
                    شهر {m}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* TAB 1: MONTHLY WORK ARCHIVE & REPORT */}
        {activeTab === 'archive' && (
          <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
            
            {/* Action Bar */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <span>تقرير أرشفة الأعمال لشهر</span>
                <span className="bg-amber-100 text-amber-950 px-2.5 py-0.5 rounded-lg font-mono font-black border border-amber-300">{selectedMonth}</span>
              </h3>

              <button
                onClick={handleExportMonthPdf}
                disabled={isExportingPdf}
                className="flex items-center gap-1.5 bg-rose-700 hover:bg-rose-800 text-white font-bold px-4 py-2 rounded-xl text-xs transition shadow-xs cursor-pointer border border-rose-600 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{isExportingPdf ? 'جاري التصدير...' : 'تصدير تقرير الشهر بصيغة PDF'}</span>
              </button>
            </div>

            {/* Printable Area for PDF Export */}
            <div id="monthly-archive-report-content" className="space-y-4 bg-white p-2 rounded-xl dir-rtl">
              
              {/* Financial Metrics Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-900 text-white p-3.5 rounded-2xl border border-slate-800 space-y-1">
                  <span className="text-[11px] text-slate-400 block font-bold">إجمالي إيراد المقبوضات</span>
                  <div className="text-lg font-black font-mono text-amber-400">
                    {monthStats.totalRevenue.toLocaleString('ar-YE')} {settings.currency}
                  </div>
                  <span className="text-[10px] text-slate-400 block">صيانة + مبيعات قطع</span>
                </div>

                <div className="bg-emerald-950 text-white p-3.5 rounded-2xl border border-emerald-800 space-y-1">
                  <span className="text-[11px] text-emerald-300 block font-bold">صافي الأرباح الشهرية</span>
                  <div className={`text-lg font-black font-mono ${monthStats.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {monthStats.netProfit.toLocaleString('ar-YE')} {settings.currency}
                  </div>
                  <span className="text-[10px] text-emerald-400/80 block">بعد إخصام المصروفات</span>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-1">
                  <span className="text-[11px] text-slate-600 block font-bold">عدد السيارات المستلمة</span>
                  <div className="text-lg font-black font-mono text-slate-900">
                    {monthStats.totalOrdersCount} سيارة
                  </div>
                  <span className="text-[10px] text-slate-500 block">مكتمل ومسلّم: {monthStats.completedOrders}</span>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-1">
                  <span className="text-[11px] text-slate-600 block font-bold">إجمالي المصروفات التشغيلية</span>
                  <div className="text-lg font-black font-mono text-rose-600">
                    {monthStats.totalExpenses.toLocaleString('ar-YE')} {settings.currency}
                  </div>
                  <span className="text-[10px] text-slate-500 block">مصاريف + رواتب عمال</span>
                </div>
              </div>

              {/* Monthly Repair Orders Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                <div className="bg-slate-900 text-white px-4 py-3 font-bold text-xs flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Car className="w-4 h-4 text-amber-400" />
                    <span>بيانات وأوامر الإصلاح لشهر ({selectedMonth})</span>
                  </span>
                  <span className="bg-slate-800 px-2.5 py-0.5 rounded-full text-[11px] font-mono text-amber-300">
                    {monthStats.mOrders.length} كرت إصلاح
                  </span>
                </div>

                {monthStats.mOrders.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs">
                    لا توجد فواتير صيانة تسجلت في هذا الشهر
                  </div>
                ) : (
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">رقم الفاتورة</th>
                        <th className="p-2.5">العميل</th>
                        <th className="p-2.5">مواصفات السيارة</th>
                        <th className="p-2.5">حالة الإصلاح</th>
                        <th className="p-2.5 text-left">التكلفة الكلية</th>
                        <th className="p-2.5 text-left">المقبوضات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {monthStats.mOrders.map(order => {
                        const paid = order.payments.reduce((s, p) => s + p.amount, 0);
                        const net = order.totalEstimatedCost - (order.discount || 0);
                        return (
                          <tr key={order.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-mono font-bold text-slate-900">{order.orderNumber}</td>
                            <td className="p-2.5">{order.ownerName}</td>
                            <td className="p-2.5">{order.carMake} {order.carModel} ({order.plateNumber})</td>
                            <td className="p-2.5">
                              {order.isArchived ? (
                                <span className="bg-slate-800 text-amber-300 text-[10px] px-2 py-0.5 rounded-full font-bold">مؤرشف</span>
                              ) : (
                                <span className="bg-amber-100 text-amber-900 text-[10px] px-2 py-0.5 rounded-full font-bold">{STATUS_LABELS[order.status] || order.status}</span>
                              )}
                            </td>
                            <td className="p-2.5 text-left font-mono font-bold">{net.toLocaleString('ar-YE')} {settings.currency}</td>
                            <td className="p-2.5 text-left font-mono font-bold text-emerald-700">{paid.toLocaleString('ar-YE')} {settings.currency}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

            </div>

          </div>
        )}

        {/* TAB 2: AUTOMATED MONTHLY BACKUP MANAGEMENT */}
        {activeTab === 'backups' && (
          <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto dir-rtl">
            
            {/* Status Banner */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
              <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-bold text-slate-900 text-sm">ميزة النسخ الاحتياطي الآلي الشهري مفعّلة</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  يقوم النظام بحفظ نسخة احتياطية كاملة لبيانات الورشة آلياً مع بداية كل شهر جديد وتخزينها بأمان. يمكنك تحميل ملفات النسخ الاحتياطي لأي شهر أو إنشاء نسخة فورية في أي وقت.
                </p>
              </div>
            </div>

            {backupNotice && (
              <div className={`p-3.5 rounded-2xl border flex items-center gap-2 text-xs font-bold ${
                backupNotice.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}>
                {backupNotice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{backupNotice.text}</span>
              </div>
            )}

            {/* Quick Actions */}
            <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div>
                <h4 className="font-bold text-slate-900 text-xs">إنشاء نسخة احتياطية فورية الآن</h4>
                <p className="text-[11px] text-slate-500">قم بتنزيل ملف النسخة الاحتياطية الكاملة بصيغة JSON بضغطة زر</p>
              </div>

              <button
                onClick={handleCreateManualInstantBackup}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold px-4 py-2.5 rounded-xl text-xs transition cursor-pointer shadow-xs border border-slate-800"
              >
                <Database className="w-4 h-4 text-amber-400" />
                <span>تصدير نسخة احتياطية فورية</span>
              </button>
            </div>

            {/* History of Monthly Auto Backups */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 text-xs flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-amber-600" />
                <span>سجل النسخ الاحتياطية الشهرية المحفوظة آلياً</span>
              </h4>

              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 bg-white">
                {autoBackupsIndex.map(monthKey => (
                  <div key={monthKey} className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-xs">نسخة شهرية آليـة: {monthKey}</div>
                        <div className="text-[10px] text-slate-500">تشتمل الفواتير والمصروفات والعمال والمبيعات وإعدادات المركز</div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDownloadBackupFile(monthKey)}
                      className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-3 py-1.5 rounded-xl text-xs transition border border-slate-300 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-600" />
                      <span>تنزيل الملف (JSON)</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
