import React, { useState, useMemo } from 'react';
import { useWorkshop, getLinkedSalaryExpenseIds } from '../../context/WorkshopContext';
import { 
  BarChart3, TrendingUp, TrendingDown, DollarSign, Wallet, 
  ShoppingBag, Car, Calendar, CreditCard, ArrowUpRight, ArrowDownRight,
  PieChart, FileText, Printer, CheckCircle2, Activity, Layers, Filter
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip as RechartsTooltip, Legend, 
  PieChart as RechartsPieChart, Pie, Cell, BarChart, Bar 
} from 'recharts';

export const ReportsTab: React.FC = () => {
  const { repairOrders, expenses, salaryPayments, salesTransactions, settings, getPaymentMethodLabel } = useWorkshop();
  
  const [timeFilter, setTimeFilter] = useState<'today' | 'this_month' | 'this_year' | 'all'>('today');

  // Helper for date filtering
  const isDateInFilter = (dateStr?: string) => {
    if (!dateStr) return false;
    if (timeFilter === 'all') return true;

    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return false;

    const now = new Date();

    if (timeFilter === 'today') {
      return d.getFullYear() === now.getFullYear() &&
             d.getMonth() === now.getMonth() &&
             d.getDate() === now.getDate();
    }
    if (timeFilter === 'this_month') {
      return d.getFullYear() === now.getFullYear() &&
             d.getMonth() === now.getMonth();
    }
    if (timeFilter === 'this_year') {
      return d.getFullYear() === now.getFullYear();
    }
    return true;
  };

  // Deduplicate salary expenses already represented in salaryPayments
  const linkedSalaryExpenseIds = useMemo(
    () => getLinkedSalaryExpenseIds(expenses, salaryPayments),
    [expenses, salaryPayments]
  );

  // Filtered collections
  const filteredSales = salesTransactions.filter(s => isDateInFilter(s.date));
  const filteredExpenses = expenses.filter(e => !linkedSalaryExpenseIds.has(e.id) && isDateInFilter(e.date));
  const filteredSalaries = salaryPayments.filter(s => isDateInFilter(s.paymentDate));

  const [chartType, setChartType] = useState<'area' | 'bar'>('area');

  // Chronological timeline data for recharts
  const timelineChartData = useMemo(() => {
    const map: Record<string, { dateKey: string; label: string; revenue: number; expenses: number; netProfit: number }> = {};

    const addRecord = (dateStr: string | undefined, rev: number, exp: number) => {
      if (!dateStr) return;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return;
      if (!isDateInFilter(dateStr)) return;

      const dateKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('ar-YE', { month: 'numeric', day: 'numeric' });

      if (!map[dateKey]) {
        map[dateKey] = { dateKey, label, revenue: 0, expenses: 0, netProfit: 0 };
      }
      map[dateKey].revenue += rev;
      map[dateKey].expenses += exp;
    };

    repairOrders.forEach(o => {
      o.payments.forEach(p => addRecord(p.date, p.amount, 0));
    });
    salesTransactions.forEach(s => addRecord(s.date, s.totalAmount, 0));
    expenses.forEach(e => {
      if (!linkedSalaryExpenseIds.has(e.id)) {
        addRecord(e.date, 0, e.amount);
      }
    });
    salaryPayments.forEach(sal => addRecord(sal.paymentDate, 0, sal.netPaid));

    const keys = Object.keys(map).sort();
    return keys.map(k => {
      const item = map[k];
      item.netProfit = item.revenue - item.expenses;
      return item;
    });
  }, [repairOrders, salesTransactions, expenses, salaryPayments, linkedSalaryExpenseIds, timeFilter]);

  // Revenue from Repair Orders within selected filter
  let totalRepairRevenue = 0;
  let cashTotal = 0;
  let electronicTotal = 0;

  repairOrders.forEach(order => {
    order.payments.forEach(p => {
      if (isDateInFilter(p.date)) {
        totalRepairRevenue += p.amount;
        if (getPaymentMethodLabel(p.paymentMethod) === 'كاش') {
          cashTotal += p.amount;
        } else {
          electronicTotal += p.amount;
        }
      }
    });
  });

  // Repair expected and pending for orders created within filter
  const filteredOrdersCreated = repairOrders.filter(order => isDateInFilter(order.createdAt));
  const totalRepairExpected = filteredOrdersCreated.reduce((sum, order) => {
    return sum + (order.totalEstimatedCost - (order.discount || 0));
  }, 0);

  const totalRepairPending = filteredOrdersCreated.reduce((sum, order) => {
    const paidSoFar = order.payments.reduce((pSum, p) => pSum + p.amount, 0);
    const expected = order.totalEstimatedCost - (order.discount || 0);
    return sum + Math.max(0, expected - paidSoFar);
  }, 0);

  // Revenue from Sales Transactions
  const totalSalesRevenue = filteredSales.reduce((sum, sale) => {
    if (getPaymentMethodLabel(sale.paymentMethod) === 'كاش') {
      cashTotal += sale.totalAmount;
    } else {
      electronicTotal += sale.totalAmount;
    }
    return sum + sale.totalAmount;
  }, 0);

  // Total Expenses
  const totalDirectExpenses = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const totalSalaries = filteredSalaries.reduce((sum, sal) => sum + sal.netPaid, 0);
  const totalExpensesSum = totalDirectExpenses + totalSalaries;

  // Gross & Net Revenue
  const totalGrossIncome = totalRepairRevenue + totalSalesRevenue;
  const netProfit = totalGrossIncome - totalExpensesSum;

  // Pie Chart Data for Revenue Sources
  const revenuePieData = useMemo(() => [
    { name: 'صيانة الجيرات', value: totalRepairRevenue, color: '#f59e0b' },
    { name: 'قطع غيار وزيوت', value: totalSalesRevenue, color: '#3b82f6' }
  ].filter(d => d.value > 0), [totalRepairRevenue, totalSalesRevenue]);

  // Pie Chart Data for Payment Methods
  const paymentPieData = useMemo(() => [
    { name: 'نقداً (كاش)', value: cashTotal, color: '#10b981' },
    { name: 'إلكترونياً (شبكة/تحويل)', value: electronicTotal, color: '#6366f1' }
  ].filter(d => d.value > 0), [cashTotal, electronicTotal]);

  const handlePrint = () => {
    window.print();
  };

  const getPeriodLabel = () => {
    switch (timeFilter) {
      case 'today': return 'الأداء اليومي (' + new Date().toLocaleDateString('ar-YE') + ')';
      case 'this_month': return 'الأداء الشهري (شهر ' + (new Date().getMonth() + 1) + ' / ' + new Date().getFullYear() + ')';
      case 'this_year': return 'الأداء السنوي (سنة ' + new Date().getFullYear() + ')';
      default: return 'تقرير شامل (جميع الفترات)';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header & Filter */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-amber-500" />
            <span>التقارير المالية والأرباح الشاملة</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            ملخص الإيرادات، مبيعات قطع الغيار، المصروفات التشغيلية، وصافي أرباح الورشة
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setTimeFilter('today')}
              className={`px-3 py-1.5 rounded-lg transition ${timeFilter === 'today' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              اليوم (اليومي)
            </button>
            <button
              onClick={() => setTimeFilter('this_month')}
              className={`px-3 py-1.5 rounded-lg transition ${timeFilter === 'this_month' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              الشهر الحالي (الشهري)
            </button>
            <button
              onClick={() => setTimeFilter('this_year')}
              className={`px-3 py-1.5 rounded-lg transition ${timeFilter === 'this_year' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              السنة الحالية (السنوي)
            </button>
            <button
              onClick={() => setTimeFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition ${timeFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              الكل (شامل)
            </button>
          </div>

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition cursor-pointer shadow-sm hover:shadow"
            id="btn-print-financial-report"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>طباعة التقرير / تصدير PDF</span>
          </button>
        </div>
      </div>

      {/* Main KPI Overview Cards (Screen View) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 no-print">
        
        {/* Total Gross Income */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-md border border-slate-700">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
            <span>إجمالي الإيرادات المقبوضة</span>
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-amber-400">
            {totalGrossIncome.toLocaleString('ar-YE')} {settings.currency}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-700/80 flex justify-between text-[11px] text-slate-300">
            <span>صيانة الجيرات: {totalRepairRevenue.toLocaleString('ar-YE')}</span>
            <span>قطع الغيار: {totalSalesRevenue.toLocaleString('ar-YE')}</span>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-3">
            <span>إجمالي المصروفات والرواتب</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-rose-600">
            {totalExpensesSum.toLocaleString('ar-YE')} {settings.currency}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between text-[11px] text-slate-500">
            <span>مصاريف ورشة: {totalDirectExpenses.toLocaleString('ar-YE')}</span>
            <span>رواتب: {totalSalaries.toLocaleString('ar-YE')}</span>
          </div>
        </div>

        {/* Net Profit */}
        <div className={`rounded-2xl p-6 border shadow-sm ${netProfit >= 0 ? 'bg-emerald-500/10 border-emerald-200 text-emerald-950' : 'bg-rose-50 border-rose-200 text-rose-950'}`}>
          <div className="flex items-center justify-between text-xs font-medium mb-3">
            <span className="font-bold">صافي الأرباح (الصافي)</span>
            <div className={`p-2 rounded-xl ${netProfit >= 0 ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500 text-white'}`}>
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className={`text-2xl font-black font-mono ${netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            {netProfit.toLocaleString('ar-YE')} {settings.currency}
          </div>
          <div className="mt-3 pt-3 border-t border-emerald-200/60 text-[11px] font-medium text-emerald-900">
            معدل الأرباح: {totalGrossIncome > 0 ? ((netProfit / totalGrossIncome) * 100).toFixed(1) : 0}% من الدخل
          </div>
        </div>

        {/* Pending Receivables */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-3">
            <span>المستحقات المتبقية عند العملاء</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Car className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-amber-600">
            {totalRepairPending.toLocaleString('ar-YE')} {settings.currency}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
            متبقية على كروت إلكترونية بالفترة المحددة
          </div>
        </div>

      </div>

      {/* Interactive Charts & Visual Analytics Section (recharts) */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6 no-print">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-amber-500" />
              <span>الرسوم البيانية التفاعلية لاتجهات الإيرادات والمصروفات</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              متابعة الحركة المالية اليومية، مقارنة الدخل مع المصروفات، وتطور الربح الصافي
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">نوع الرسم:</span>
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setChartType('area')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${chartType === 'area' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-600 hover:text-slate-900'}`}
              >
                مساحي (Area)
              </button>
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${chartType === 'bar' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-600 hover:text-slate-900'}`}
              >
                أعمدة (Bar)
              </button>
            </div>
          </div>
        </div>

        {/* Main Timeline Chart */}
        <div className="h-80 w-full pt-2">
          {timelineChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'area' ? (
                <AreaChart data={timelineChartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1}/>
                    </linearGradient>
                    <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.1}/>
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} tickFormatter={(val) => val.toLocaleString('ar-YE')} />
                  <RechartsTooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-slate-900/95 text-white p-3 rounded-xl shadow-xl border border-slate-700 text-xs font-sans dir-rtl space-y-1">
                            <p className="font-bold text-amber-400 border-b border-slate-800 pb-1 mb-1">
                              اليوم: {label}
                            </p>
                            {payload.map((entry: any, index: number) => (
                              <div key={`item-${index}`} className="flex items-center justify-between gap-4 font-mono">
                                <span style={{ color: entry.color }} className="font-bold flex items-center gap-1.5">
                                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: entry.color }} />
                                  {entry.name}:
                                </span>
                                <span className="font-bold text-white">
                                  {Number(entry.value).toLocaleString('ar-YE')} {settings.currency}
                                </span>
                              </div>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend 
                    formatter={(value) => <span className="text-xs font-bold text-slate-700">{value}</span>}
                  />
                  <Area type="monotone" dataKey="revenue" name="إجمالي الإيرادات" stroke="#f59e0b" fillOpacity={1} fill="url(#colorRev)" strokeWidth={2} />
                  <Area type="monotone" dataKey="expenses" name="إجمالي المصروفات" stroke="#f43f5e" fillOpacity={1} fill="url(#colorExp)" strokeWidth={2} />
                  <Area type="monotone" dataKey="netProfit" name="الربح الصافي" stroke="#10b981" fillOpacity={1} fill="url(#colorProfit)" strokeWidth={2} />
                </AreaChart>
              ) : (
                <BarChart data={timelineChartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} tickFormatter={(val) => val.toLocaleString('ar-YE')} />
                  <RechartsTooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-slate-900/95 text-white p-3 rounded-xl shadow-xl border border-slate-700 text-xs font-sans dir-rtl space-y-1">
                            <p className="font-bold text-amber-400 border-b border-slate-800 pb-1 mb-1">
                              اليوم: {label}
                            </p>
                            {payload.map((entry: any, index: number) => (
                              <div key={`item-${index}`} className="flex items-center justify-between gap-4 font-mono">
                                <span style={{ color: entry.color }} className="font-bold flex items-center gap-1.5">
                                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: entry.color }} />
                                  {entry.name}:
                                </span>
                                <span className="font-bold text-white">
                                  {Number(entry.value).toLocaleString('ar-YE')} {settings.currency}
                                </span>
                              </div>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend 
                    formatter={(value) => <span className="text-xs font-bold text-slate-700">{value}</span>}
                  />
                  <Bar dataKey="revenue" name="إجمالي الإيرادات" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="إجمالي المصروفات" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="netProfit" name="الربح الصافي" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400 text-xs font-medium bg-slate-50 rounded-xl border border-dashed border-slate-200">
              لا توجد حركة مالية تسلسلية مسجلة بالفترة المحددة
            </div>
          )}
        </div>

        {/* Secondary Pie Charts Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
          
          {/* Revenue Sources Pie Chart */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mb-2">
              <PieChart className="w-4 h-4 text-amber-500" />
              <span>نسب توزيع مصادر الإيرادات (صيانة مقابل قطع)</span>
            </h4>
            <div className="h-52 w-full">
              {revenuePieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={revenuePieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {revenuePieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(val: any) => `${Number(val).toLocaleString('ar-YE')} ${settings.currency}`}
                    />
                    <Legend 
                      formatter={(value) => <span className="text-xs font-bold text-slate-700">{value}</span>}
                    />
                  </RechartsPieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                  لا توجد إيرادات مسجلة بالفترة
                </div>
              )}
            </div>
          </div>

          {/* Payment Methods Pie Chart */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mb-2">
              <CreditCard className="w-4 h-4 text-emerald-500" />
              <span>نسب التكافؤ بين الدفع كاش والدفع الإلكتروني</span>
            </h4>
            <div className="h-52 w-full">
              {paymentPieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={paymentPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {paymentPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(val: any) => `${Number(val).toLocaleString('ar-YE')} ${settings.currency}`}
                    />
                    <Legend 
                      formatter={(value) => <span className="text-xs font-bold text-slate-700">{value}</span>}
                    />
                  </RechartsPieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                  لا توجد مدفوعات مسجلة بالفترة
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Payment Method Breakdown & Financial Summary Table (Screen View) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 no-print">
        
        {/* Payment Methods (Cash vs Electronic) */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <CreditCard className="w-5 h-5 text-amber-500" />
            <span>توزيع طرق الدفع والاستلام</span>
          </h3>

          <div className="space-y-4 pt-2">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
              <div className="flex justify-between items-center text-xs text-emerald-900 font-bold">
                <span>نقداً (كاش)</span>
                <span className="font-mono text-base">{cashTotal.toLocaleString('ar-YE')} {settings.currency}</span>
              </div>
              <div className="w-full bg-emerald-200 h-2 rounded-full mt-2 overflow-hidden">
                <div 
                  className="bg-emerald-600 h-full rounded-full" 
                  style={{ width: `${totalGrossIncome > 0 ? (cashTotal / totalGrossIncome) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
              <div className="flex justify-between items-center text-xs text-blue-900 font-bold">
                <span>إلكترونياً (حوالة / محفظة / شبكة / تحويل بنكي)</span>
                <span className="font-mono text-base">{electronicTotal.toLocaleString('ar-YE')} {settings.currency}</span>
              </div>
              <div className="w-full bg-blue-200 h-2 rounded-full mt-2 overflow-hidden">
                <div 
                  className="bg-blue-600 h-full rounded-full" 
                  style={{ width: `${totalGrossIncome > 0 ? (electronicTotal / totalGrossIncome) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600">
            <p className="leading-relaxed">
              يدعم النظام تفكيك الدفعات السريعة ومكافأة الفنيين وتتبع المدفوعات كاش وإلكترونياً بدقة عالية.
            </p>
          </div>
        </div>

        {/* Detailed Stream Breakdown */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-500" />
              <span>تفاصيل الدخل التشغيلي حسب الأقسام</span>
            </span>
            <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-full font-bold">
              {getPeriodLabel()}
            </span>
          </h3>

          <div className="divide-y divide-slate-100 text-xs">
            <div className="py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-100 text-amber-900 font-bold">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">قسم صيانة وتوضيب الجيرات</h4>
                  <p className="text-slate-500">إجمالي مقبوضات صيانة وتوضيب الجيرات خلال الفترة</p>
                </div>
              </div>
              <span className="font-mono font-bold text-base text-slate-900">
                +{totalRepairRevenue.toLocaleString('ar-YE')} {settings.currency}
              </span>
            </div>

            <div className="py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-100 text-blue-900 font-bold">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">قسم مبيعات قطع الغيار والزيوت</h4>
                  <p className="text-slate-500">إجمالي مبيعات قطع الغيار المباشرة ({filteredSales.length} عملية)</p>
                </div>
              </div>
              <span className="font-mono font-bold text-base text-slate-900">
                +{totalSalesRevenue.toLocaleString('ar-YE')} {settings.currency}
              </span>
            </div>

            <div className="py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-rose-100 text-rose-900 font-bold">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">المصروفات التشغيلية المباشرة</h4>
                  <p className="text-slate-500">معدات، إيجار، كهرباء، ونثريات الورشة ({filteredExpenses.length} بند)</p>
                </div>
              </div>
              <span className="font-mono font-bold text-base text-rose-600">
                -{totalDirectExpenses.toLocaleString('ar-YE')} {settings.currency}
              </span>
            </div>

            <div className="py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-purple-100 text-purple-900 font-bold">
                  <TrendingDown className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">رواتب وأجور الفنيين والعمال</h4>
                  <p className="text-slate-500">مسحوبات المسيرات المعتمدة بالفترة ({filteredSalaries.length} دفعة)</p>
                </div>
              </div>
              <span className="font-mono font-bold text-base text-rose-600">
                -{totalSalaries.toLocaleString('ar-YE')} {settings.currency}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between bg-slate-900 text-white p-4 rounded-xl">
            <span className="font-bold text-sm">الربح الصافي النهائي المتبقي بصهريج الورشة:</span>
            <span className={`text-xl font-black font-mono ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {netProfit.toLocaleString('ar-YE')} {settings.currency}
            </span>
          </div>
        </div>

      </div>

      {/* Printable PDF / Print View Document (Hidden on screen, Visible on Print) */}
      <div className="hidden print:block text-slate-900 bg-white p-8 space-y-6 dir-rtl" id="printable-financial-report" dir="rtl">
        
        {/* Document Header */}
        <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
          <div className="flex items-center gap-4">
            {settings.logoUrl && (
              <img
                src={settings.logoUrl}
                alt={settings.workshopName}
                className="w-16 h-16 rounded-xl border border-slate-300 object-cover bg-slate-950"
              />
            )}
            <div>
              <h1 className="text-2xl font-black text-slate-900">{settings.workshopName}</h1>
              <p className="text-xs font-bold text-amber-700 mt-0.5">صيانة وتوضيب الجيرات الأوتوماتيكية والهيدروليك</p>
              <p className="text-xs text-slate-600 mt-1">{settings.address} • هاتف: {settings.phone}</p>
            </div>
          </div>
          <div className="text-left font-mono text-xs space-y-1 dir-ltr">
            <div className="bg-slate-900 text-white px-3 py-1 rounded font-bold text-sm">
              FINANCIAL REPORT
            </div>
            <div className="text-slate-600 mt-1">تاريخ الإصدار: {new Date().toLocaleString('ar-YE')}</div>
            <div className="text-slate-600">الفترة المحدد: <strong className="text-slate-900 dir-rtl">{getPeriodLabel()}</strong></div>
          </div>
        </div>

        {/* Report Title */}
        <div className="bg-slate-100 p-4 rounded-xl border border-slate-300 text-center">
          <h2 className="text-lg font-black text-slate-900">تقرير الأداء المالي والربحية الشاملة</h2>
          <p className="text-xs text-slate-600 mt-1 font-bold">{getPeriodLabel()}</p>
        </div>

        {/* Financial Summary KPI Table */}
        <div>
          <h3 className="text-sm font-bold text-slate-900 mb-2">1. الملخص المالي العام</h3>
          <table className="w-full text-xs border-collapse border border-slate-300 text-right">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="border border-slate-800 p-2.5">البند المالي</th>
                <th className="border border-slate-800 p-2.5 text-left font-mono">المبلغ ({settings.currency})</th>
                <th className="border border-slate-800 p-2.5">ملاحظات والتفاصيل</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-300 p-2.5 font-bold">مقبوضات صيانة الجيرات</td>
                <td className="border border-slate-300 p-2.5 text-left font-mono font-bold text-emerald-800">+{totalRepairRevenue.toLocaleString('ar-YE')}</td>
                <td className="border border-slate-300 p-2.5 text-slate-600">عربونات وفواتير مسددة بالكامل</td>
              </tr>
              <tr className="bg-slate-50">
                <td className="border border-slate-300 p-2.5 font-bold">مبيعات قطع الغيار والزيوت</td>
                <td className="border border-slate-300 p-2.5 text-left font-mono font-bold text-emerald-800">+{totalSalesRevenue.toLocaleString('ar-YE')}</td>
                <td className="border border-slate-300 p-2.5 text-slate-600">إجمالي عمليات بيع القطع المباشرة</td>
              </tr>
              <tr className="bg-emerald-100/50 font-black">
                <td className="border border-slate-300 p-2.5 text-slate-900">إجمالي الإيرادات المقبوضة (Gross Income)</td>
                <td className="border border-slate-300 p-2.5 text-left font-mono text-emerald-900">+{totalGrossIncome.toLocaleString('ar-YE')}</td>
                <td className="border border-slate-300 p-2.5 text-slate-700">مجموع المقبوضات الفعلية بالخزينة</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-2.5 font-bold text-rose-900">المصروفات التشغيلية المباشرة</td>
                <td className="border border-slate-300 p-2.5 text-left font-mono font-bold text-rose-700">-{totalDirectExpenses.toLocaleString('ar-YE')}</td>
                <td className="border border-slate-300 p-2.5 text-slate-600">إيجار، كهرباء، زيوت، نثريات وقطع</td>
              </tr>
              <tr className="bg-slate-50">
                <td className="border border-slate-300 p-2.5 font-bold text-rose-900">رواتب وأجور الفنيين والعمال</td>
                <td className="border border-slate-300 p-2.5 text-left font-mono font-bold text-rose-700">-{totalSalaries.toLocaleString('ar-YE')}</td>
                <td className="border border-slate-300 p-2.5 text-slate-600">مسحوبات مسيرات الرواتب المعتمدة</td>
              </tr>
              <tr className="bg-rose-100/50 font-black">
                <td className="border border-slate-300 p-2.5 text-rose-950">إجمالي المصروفات التشغيلية</td>
                <td className="border border-slate-300 p-2.5 text-left font-mono text-rose-800">-{totalExpensesSum.toLocaleString('ar-YE')}</td>
                <td className="border border-slate-300 p-2.5 text-slate-700">إجمالي جميع التكاليف</td>
              </tr>
              <tr className="bg-slate-900 text-white font-black text-sm">
                <td className="border border-slate-900 p-3">الربح الصافي النهائي (Net Profit)</td>
                <td className="border border-slate-900 p-3 text-left font-mono text-amber-400">{netProfit.toLocaleString('ar-YE')} {settings.currency}</td>
                <td className="border border-slate-900 p-3 text-slate-300 text-xs">معدل الأرباح: {totalGrossIncome > 0 ? ((netProfit / totalGrossIncome) * 100).toFixed(1) : 0}%</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Payment Methods Breakdown */}
        <div>
          <h3 className="text-sm font-bold text-slate-900 mb-2">2. تفكيك طرق الدفع (كاش / إلكتروني)</h3>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="border border-slate-300 rounded-xl p-3 bg-slate-50">
              <span className="font-bold block text-slate-700">المقبوضات نقداً (كاش):</span>
              <span className="text-base font-black font-mono text-emerald-800">{cashTotal.toLocaleString('ar-YE')} {settings.currency}</span>
              <span className="text-[10px] text-slate-500 block mt-1">نسبة {totalGrossIncome > 0 ? ((cashTotal / totalGrossIncome) * 100).toFixed(1) : 0}% من إجمالي المقبوضات</span>
            </div>
            <div className="border border-slate-300 rounded-xl p-3 bg-slate-50">
              <span className="font-bold block text-slate-700">المقبوضات إلكترونياً (تحويل / محفظة / شبكة):</span>
              <span className="text-base font-black font-mono text-blue-800">{electronicTotal.toLocaleString('ar-YE')} {settings.currency}</span>
              <span className="text-[10px] text-slate-500 block mt-1">نسبة {totalGrossIncome > 0 ? ((electronicTotal / totalGrossIncome) * 100).toFixed(1) : 0}% من إجمالي المقبوضات</span>
            </div>
          </div>
        </div>

        {/* Signatures Footer */}
        <div className="pt-8 border-t border-slate-300 grid grid-cols-3 gap-6 text-center text-xs">
          <div>
            <span className="text-slate-500 block mb-8 font-bold">المحاسب المسؤول</span>
            <div className="border-b border-dashed border-slate-400 w-32 mx-auto"></div>
          </div>
          <div>
            <span className="text-slate-500 block mb-8 font-bold">توقيع مدير الورشة</span>
            <div className="border-b border-dashed border-slate-400 w-32 mx-auto"></div>
          </div>
          <div>
            <span className="text-slate-500 block mb-8 font-bold">ختم ورشة عالم الجيرات</span>
            <div className="w-16 h-16 rounded-full border-2 border-slate-400 border-dashed mx-auto flex items-center justify-center text-[10px] text-slate-400">
              الختم الرسمية
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

