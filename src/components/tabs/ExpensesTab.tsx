import React, { useState, useEffect } from 'react';
import { useWorkshop, getLinkedSalaryExpenseIds } from '../../context/WorkshopContext';
import { ExpenseItem, ExpenseCategory, Worker, SalaryPayment, PaymentMethod, AttendanceRecord, AttendanceStatus } from '../../types';
import { EditExpenseModal } from '../EditExpenseModal';
import { EditWorkerModal } from '../EditWorkerModal';
import { EditAttendanceModal } from '../EditAttendanceModal';
import { EditSalaryPaymentModal } from '../EditSalaryPaymentModal';
import { RecordHistoryModal } from '../RecordHistoryModal';
import { 
  Wallet, Plus, Search, Filter, Calendar, Users, DollarSign, Wrench, 
  Trash2, UserPlus, FileText, CheckCircle2, TrendingUp, AlertTriangle, Edit, History,
  Clock, Check, X, AlertCircle as AlertIcon, CalendarDays, Award
} from 'lucide-react';

export const ExpensesTab: React.FC = () => {
  const { 
    expenses, addExpense, deleteExpense, 
    workers, addWorker, updateWorker, deleteWorker,
    salaryPayments, payWorkerSalary, updateSalaryPayment, deleteSalaryPayment,
    attendanceRecords, addAttendanceRecord, updateAttendanceRecord, deleteAttendanceRecord, getWorkerMonthlyAttendanceSummary,
    paymentMethods, getPaymentMethodLabel,
    settings 
  } = useWorkshop();

  const [activeSubTab, setActiveSubTab] = useState<'expenses' | 'salaries' | 'attendance' | 'workers'>('expenses');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Attendance Subtab State
  const [attendanceDate, setAttendanceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendanceWorkerFilter, setAttendanceWorkerFilter] = useState<string>('all');
  const [attendanceMonthFilter, setAttendanceMonthFilter] = useState<string>(new Date().toISOString().slice(0, 7));
  const [editingAttendance, setEditingAttendance] = useState<AttendanceRecord | null>(null);
  const [historyAttendance, setHistoryAttendance] = useState<AttendanceRecord | null>(null);
  const [savedSuccessMessage, setSavedSuccessMessage] = useState<string | null>(null);

  // Modals state
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isAddWorkerOpen, setIsAddWorkerOpen] = useState(false);
  const [isPaySalaryOpen, setIsPaySalaryOpen] = useState(false);

  // Edit & History Modals State
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [historyExpense, setHistoryExpense] = useState<ExpenseItem | null>(null);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [historyWorker, setHistoryWorker] = useState<Worker | null>(null);
  const [editingSalary, setEditingSalary] = useState<SalaryPayment | null>(null);
  const [historySalary, setHistorySalary] = useState<SalaryPayment | null>(null);

  // New Expense Form State
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    category: 'tools' as ExpenseCategory,
    amount: '',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: (paymentMethods[0] || 'كاش') as PaymentMethod,
    spentBy: '',
    notes: '',
    referenceNo: ''
  });

  // New Worker Form State
  const [workerForm, setWorkerForm] = useState({
    name: '',
    phone: '',
    jobTitle: 'فني جيرات أوتوماتيك',
    monthlySalary: '',
    hireDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  // Salary Form State
  const [salaryForm, setSalaryForm] = useState({
    workerId: '',
    monthYear: new Date().toISOString().slice(0, 7), // YYYY-MM
    baseSalary: 0,
    bonus: '0',
    deductions: '0',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: (paymentMethods[0] || 'كاش') as PaymentMethod,
    notes: ''
  });

  // Category labels
  const getCategoryLabel = (category: ExpenseCategory) => {
    switch (category) {
      case 'salaries': return 'رواتب وأجور العمال';
      case 'utilities': return 'كهرباء وماء وهاتف';
      case 'rent': return 'إيجار الورشة';
      case 'tools': return 'أدوات وعدة ورشة';
      case 'maintenance': return 'صيانة معدات الورشة';
      case 'hospitality': return 'ضيافة ونثريات';
      case 'supplies': return 'مستلزمات ورشة';
      case 'other': return 'مصروفات أخرى';
    }
  };

  const getCategoryColor = (category: ExpenseCategory) => {
    switch (category) {
      case 'salaries': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'rent': return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'utilities': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'tools': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'maintenance': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'supplies': return 'bg-teal-100 text-teal-800 border-teal-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  // Submit Expense
  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseForm.title || !expenseForm.amount) return;

    addExpense({
      title: expenseForm.title,
      category: expenseForm.category,
      amount: parseFloat(expenseForm.amount) || 0,
      date: expenseForm.date,
      paymentMethod: expenseForm.paymentMethod,
      spentBy: expenseForm.spentBy,
      notes: expenseForm.notes,
      referenceNo: expenseForm.referenceNo
    });

    setIsAddExpenseOpen(false);
    setExpenseForm({
      title: '',
      category: 'tools',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      paymentMethod: (paymentMethods[0] || 'كاش') as PaymentMethod,
      spentBy: '',
      notes: '',
      referenceNo: ''
    });
  };

  // Submit Worker
  const handleAddWorkerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workerForm.name || !workerForm.monthlySalary) return;

    addWorker({
      name: workerForm.name,
      phone: workerForm.phone,
      jobTitle: workerForm.jobTitle,
      monthlySalary: parseFloat(workerForm.monthlySalary) || 0,
      hireDate: workerForm.hireDate,
      active: true,
      notes: workerForm.notes
    });

    setIsAddWorkerOpen(false);
    setWorkerForm({
      name: '',
      phone: '',
      jobTitle: 'فني جيرات أوتوماتيك',
      monthlySalary: '',
      hireDate: new Date().toISOString().split('T')[0],
      notes: ''
    });
  };

  // Submit Salary
  const handlePaySalarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const worker = workers.find(w => w.id === salaryForm.workerId);
    if (!worker) {
      alert('اختر الفني / العامل أولاً');
      return;
    }

    const bonus = parseFloat(salaryForm.bonus) || 0;
    const deductions = parseFloat(salaryForm.deductions) || 0;
    const netPaid = (salaryForm.baseSalary + bonus) - deductions;

    payWorkerSalary({
      workerId: worker.id,
      workerName: worker.name,
      monthYear: salaryForm.monthYear,
      baseSalary: salaryForm.baseSalary,
      bonus,
      deductions,
      netPaid,
      paymentDate: salaryForm.paymentDate,
      paymentMethod: salaryForm.paymentMethod,
      notes: salaryForm.notes
    });

    setIsPaySalaryOpen(false);
  };

  // Filter Expenses
  const filteredExpenses = expenses.filter(exp => {
    const matchesSearch = exp.title.includes(searchTerm) || (exp.spentBy && exp.spentBy.includes(searchTerm));
    const matchesCategory = selectedCategory === 'all' || exp.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const linkedSalaryExpenseIds = getLinkedSalaryExpenseIds(expenses, salaryPayments);
  const totalExpensesSum = expenses
    .filter(e => !linkedSalaryExpenseIds.has(e.id))
    .reduce((sum, e) => sum + e.amount, 0);
  const totalSalariesSum = salaryPayments.reduce((sum, s) => sum + s.netPaid, 0);

  return (
    <div className="space-y-6">
      
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-lg flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium block">إجمالي النفقات والمصروفات المسجلة</span>
            <span className="text-2xl font-black text-rose-400 mt-1 block font-mono">{totalExpensesSum.toLocaleString('ar-SA')} {settings.currency}</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
            <Wallet className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-lg flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium block">إجمالي رواتب الفنيين والعمال المدفوعة</span>
            <span className="text-2xl font-black text-purple-400 mt-1 block font-mono">{totalSalariesSum.toLocaleString('ar-SA')} {settings.currency}</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-lg flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium block">عدد الفنيين والعمال النشطين</span>
            <span className="text-2xl font-black text-amber-400 mt-1 block font-mono">{workers.filter(w => w.active).length} عمال</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Wrench className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Sub-Tabs Switcher */}
      <div className="bg-white rounded-2xl p-2 shadow-sm border border-slate-200 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('expenses')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'expenses' 
                ? 'bg-slate-900 text-amber-400 shadow-sm' 
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span>المصروفات اليومية والتشغيلية ({expenses.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('salaries')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'salaries' 
                ? 'bg-slate-900 text-amber-400 shadow-sm' 
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>سجل رواتب العمال الشهرية ({salaryPayments.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('attendance')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'attendance' 
                ? 'bg-slate-900 text-amber-400 shadow-sm' 
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>الحضور والانصراف (البصمة) ({attendanceRecords.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('workers')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'workers' 
                ? 'bg-slate-900 text-amber-400 shadow-sm' 
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>قائمة العمال والفنيين ({workers.length})</span>
          </button>
        </div>

        {/* Action button based on active subtab */}
        <div>
          {activeSubTab === 'expenses' && (
            <button
              onClick={() => setIsAddExpenseOpen(true)}
              className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل مصروف جديد</span>
            </button>
          )}

          {activeSubTab === 'salaries' && (
            <button
              onClick={() => setIsPaySalaryOpen(true)}
              className="flex items-center gap-2 bg-purple-700 hover:bg-purple-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-md cursor-pointer"
            >
              <DollarSign className="w-4 h-4" />
              <span>صرف راتب شهر جديد لموظف</span>
            </button>
          )}

          {activeSubTab === 'workers' && (
            <button
              onClick={() => setIsAddWorkerOpen(true)}
              className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-md cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>إضافة فني / عامل جديد</span>
            </button>
          )}
        </div>
      </div>

      {/* SUB TAB 1: OPERATIONAL EXPENSES */}
      {activeSubTab === 'expenses' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          
          {/* Filters */}
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-slate-50">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="بحث في المصروفات أو الشخص..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-500" />
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-bold"
              >
                <option value="all">كافة التصنيفات</option>
                <option value="salaries">رواتب وأجور العمال</option>
                <option value="utilities">كهرباء وماء وهاتف</option>
                <option value="rent">إيجار الورشة</option>
                <option value="tools">أدوات وعدة ورشة</option>
                <option value="maintenance">صيانة معدات الورشة</option>
                <option value="supplies">مستلزمات ورشة</option>
                <option value="hospitality">ضيافة ونثريات</option>
                <option value="other">مصروفات أخرى</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-4">عنوان المصروف</th>
                  <th className="p-4">التصنيف</th>
                  <th className="p-4">التاريخ</th>
                  <th className="p-4">طريقة الدفع</th>
                  <th className="p-4">المستلم / المنفق</th>
                  <th className="p-4 text-left">المبلغ</th>
                  <th className="p-4 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/70 transition">
                    <td className="p-4 font-bold text-slate-900">
                      {exp.title}
                      {exp.notes && <p className="text-[11px] font-normal text-slate-500 mt-0.5">{exp.notes}</p>}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${getCategoryColor(exp.category)}`}>
                        {getCategoryLabel(exp.category)}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-slate-600 dir-ltr text-right">{exp.date}</td>
                    <td className="p-4">
                      {getPaymentMethodLabel(exp.paymentMethod)}
                    </td>
                    <td className="p-4 text-slate-700">{exp.spentBy || '-'}</td>
                    <td className="p-4 text-left font-black text-rose-600 font-mono text-sm">
                      -{exp.amount.toLocaleString('ar-SA')} {settings.currency}
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setHistoryExpense(exp)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 rounded-lg transition"
                          title="سجل التعديلات والأرشيف"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setEditingExpense(exp)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg transition"
                          title="تعديل المصروف"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteExpense(exp.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition"
                          title="حذف المصروف"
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

      {/* SUB TAB 2: SALARIES HISTORY */}
      {activeSubTab === 'salaries' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
            <h3 className="font-bold text-slate-900 text-sm">سجل تسليم رواتب الفنيين والعمال حسب الشهور</h3>
            <span className="text-xs text-slate-500">عدد العمليات: {salaryPayments.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-4">اسم الموظف / الفني</th>
                  <th className="p-4">عن شهر/سنة</th>
                  <th className="p-4">الراتب الأساسي</th>
                  <th className="p-4">المكافأة / العلاوة</th>
                  <th className="p-4">الخصومات</th>
                  <th className="p-4 text-left">الصافي المدفوع</th>
                  <th className="p-4">تاريخ الصرف</th>
                  <th className="p-4">طريقة الدفع</th>
                  <th className="p-4 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {salaryPayments.map((sal) => (
                  <tr key={sal.id} className="hover:bg-slate-50 transition">
                    <td className="p-4 font-bold text-slate-900">{sal.workerName}</td>
                    <td className="p-4 font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded w-fit">{sal.monthYear}</td>
                    <td className="p-4 font-mono">{sal.baseSalary} {settings.currency}</td>
                    <td className="p-4 font-mono text-emerald-600">+{sal.bonus} {settings.currency}</td>
                    <td className="p-4 font-mono text-rose-600">-{sal.deductions} {settings.currency}</td>
                    <td className="p-4 text-left font-black text-slate-900 font-mono text-sm">
                      {sal.netPaid.toLocaleString('ar-SA')} {settings.currency}
                    </td>
                    <td className="p-4 font-mono text-slate-500">{sal.paymentDate}</td>
                    <td className="p-4">
                      {getPaymentMethodLabel(sal.paymentMethod)}
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setHistorySalary(sal)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 rounded-lg transition cursor-pointer"
                          title="سجل التعديلات الأرشيفي"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setEditingSalary(sal)}
                          className="p-1.5 text-slate-400 hover:text-purple-600 rounded-lg transition cursor-pointer"
                          title="تعديل سجل الراتب"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`هل أنت تأكد من حذف سجل راتب شهر (${sal.monthYear}) للموظف ${sal.workerName}؟`)) {
                              deleteSalaryPayment(sal.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                          title="حذف سجل الراتب"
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

      {/* SUB TAB 3: WORKERS LIST */}
      {activeSubTab === 'workers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workers.map((worker) => (
            <div key={worker.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{worker.name}</h3>
                  <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded mt-1 inline-block">
                    {worker.jobTitle}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setHistoryWorker(worker)}
                    className="p-1 text-slate-400 hover:text-amber-600 rounded-lg transition"
                    title="سجل التعديلات والأرشيف"
                  >
                    <History className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditingWorker(worker)}
                    className="p-1 text-slate-400 hover:text-blue-600 rounded-lg transition"
                    title="تعديل بيانات الفني"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteWorker(worker.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded-lg transition"
                    title="حذف الفني"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-xs space-y-1 text-slate-600 pt-2 border-t border-slate-100">
                <p>الجوال: <span className="dir-ltr font-mono font-bold">{worker.phone}</span></p>
                <p>الراتب الشهري الأساسي: <strong className="text-slate-900 font-mono text-sm">{worker.monthlySalary.toLocaleString('ar-SA')} {settings.currency}</strong></p>
                <p>تاريخ التعيين: <span className="font-mono">{worker.hireDate}</span></p>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => {
                    setSalaryForm({
                      ...salaryForm,
                      workerId: worker.id,
                      baseSalary: worker.monthlySalary
                    });
                    setIsPaySalaryOpen(true);
                  }}
                  className="w-full bg-purple-50 hover:bg-purple-100 text-purple-900 font-bold py-2 rounded-xl text-xs border border-purple-200 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <DollarSign className="w-4 h-4 text-purple-700" />
                  <span>صرف راتب الشهر الحالي</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUB TAB 3: ATTENDANCE & CHECK-IN */}
      {activeSubTab === 'attendance' && (
        <div className="space-y-6">

          {/* Date Picker Header & Daily Statistics */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  <Clock className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">كشف الحضور والانصراف والبصمة اليومية</h3>
                  <p className="text-xs text-slate-500">تسجيل وتتبع دوام الفنيين وحفظ الخصومات والساعات الإضافية تلقائياً</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-amber-600" />
                  <span>تاريخ التحضير:</span>
                </label>
                <input
                  type="date"
                  value={attendanceDate}
                  onChange={e => setAttendanceDate(e.target.value)}
                  className="p-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs font-bold text-slate-900 focus:border-amber-500"
                />
              </div>
            </div>

            {/* Notification alert on save */}
            {savedSuccessMessage && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-3 rounded-xl text-xs flex items-center justify-between animate-in fade-in">
                <span className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {savedSuccessMessage}
                </span>
                <button onClick={() => setSavedSuccessMessage(null)} className="text-emerald-700 font-bold hover:underline">إغلاق</button>
              </div>
            )}

            {/* Quick Stats for selected date */}
            {(() => {
              const activeWorkers = workers.filter(w => w.active);
              const dateRecords = attendanceRecords.filter(r => r.date === attendanceDate);
              const presentCount = dateRecords.filter(r => r.status === 'present').length;
              const lateCount = dateRecords.filter(r => r.status === 'late').length;
              const absentCount = dateRecords.filter(r => r.status === 'absent').length;
              const leaveCount = dateRecords.filter(r => r.status === 'leave').length;
              const totalOvertime = dateRecords.reduce((sum, r) => sum + (r.overtimeHours || 0), 0);

              return (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                    <span className="text-[11px] text-slate-500 font-medium block">إجمالي الكادر النشط</span>
                    <span className="text-lg font-black text-slate-900 font-mono mt-0.5 block">{activeWorkers.length} عمال</span>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
                    <span className="text-[11px] text-emerald-700 font-medium block">حاضرون اليوم</span>
                    <span className="text-lg font-black text-emerald-800 font-mono mt-0.5 block">{presentCount} ✓</span>
                  </div>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
                    <span className="text-[11px] text-amber-700 font-medium block">متأخرون</span>
                    <span className="text-lg font-black text-amber-800 font-mono mt-0.5 block">{lateCount} ⏱️</span>
                  </div>
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-center">
                    <span className="text-[11px] text-rose-700 font-medium block">غائبون</span>
                    <span className="text-lg font-black text-rose-800 font-mono mt-0.5 block">{absentCount} ❌</span>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-center col-span-2 sm:col-span-1">
                    <span className="text-[11px] text-purple-700 font-medium block">إجمالي الإضافي اليوم</span>
                    <span className="text-lg font-black text-purple-800 font-mono mt-0.5 block">{totalOvertime} ساعة</span>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Quick Attendance Sheet Grid */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-600" />
                تسجيل بصمة التحضير الفوري للفنيين بتاريخ ({attendanceDate})
              </h4>
              <span className="text-xs text-slate-400">حدد الحالة وساعات العمل الإضافي</span>
            </div>

            <div className="space-y-3">
              {workers.filter(w => w.active).map(worker => {
                const existingRecord = attendanceRecords.find(r => r.workerId === worker.id && r.date === attendanceDate);

                return (
                  <WorkerDailyAttendanceRow
                    key={worker.id}
                    worker={worker}
                    existingRecord={existingRecord}
                    attendanceDate={attendanceDate}
                    onSave={(recordData) => {
                      addAttendanceRecord(recordData, 'مسؤول الحضور');
                      setSavedSuccessMessage(`تم تسجيل حضور ${worker.name} بنجاح!`);
                      setTimeout(() => setSavedSuccessMessage(null), 3000);
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Full Attendance History Archive Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                <h4 className="font-bold text-sm">أرشيف وسجلات الحضور والانصراف التفصيلية</h4>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                {/* Worker Filter */}
                <select
                  value={attendanceWorkerFilter}
                  onChange={e => setAttendanceWorkerFilter(e.target.value)}
                  className="bg-slate-800 text-white border border-slate-700 p-2 rounded-xl font-bold"
                >
                  <option value="all">كافة العمال والفنيين</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>

                {/* Month Filter */}
                <input
                  type="month"
                  value={attendanceMonthFilter}
                  onChange={e => setAttendanceMonthFilter(e.target.value)}
                  className="bg-slate-800 text-white border border-slate-700 p-2 rounded-xl font-mono"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">التاريخ</th>
                    <th className="p-3.5">الفني / الموظف</th>
                    <th className="p-3.5">الحالة</th>
                    <th className="p-3.5">وقت الدخول / الخروج</th>
                    <th className="p-3.5">ساعات الإضافي</th>
                    <th className="p-3.5">مبلغ الخصم</th>
                    <th className="p-3.5">ملاحظات</th>
                    <th className="p-3.5 text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {attendanceRecords
                    .filter(r => {
                      const matchesWorker = attendanceWorkerFilter === 'all' || r.workerId === attendanceWorkerFilter;
                      const matchesMonth = !attendanceMonthFilter || r.date.startsWith(attendanceMonthFilter);
                      return matchesWorker && matchesMonth;
                    })
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map(record => {
                      const worker = workers.find(w => w.id === record.workerId);

                      return (
                        <tr key={record.id} className="hover:bg-slate-50 transition">
                          <td className="p-3.5 font-mono text-slate-900 font-bold">{record.date}</td>
                          <td className="p-3.5">
                            <div className="font-bold text-slate-900">{record.workerName}</div>
                            <div className="text-[10px] text-slate-400">{worker?.jobTitle}</div>
                          </td>
                          <td className="p-3.5">
                            {record.status === 'present' && (
                              <span className="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> حاضر
                              </span>
                            )}
                            {record.status === 'late' && (
                              <span className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> متأخر
                              </span>
                            )}
                            {record.status === 'absent' && (
                              <span className="bg-rose-100 text-rose-800 px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1">
                                <X className="w-3 h-3" /> غائب
                              </span>
                            )}
                            {record.status === 'leave' && (
                              <span className="bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1">
                                🌴 إجازة
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 font-mono text-slate-600">
                            {record.checkInTime ? `${record.checkInTime} - ${record.checkOutTime || 'حتى الآن'}` : '-'}
                          </td>
                          <td className="p-3.5 font-mono text-purple-700 font-bold">
                            {record.overtimeHours ? `+${record.overtimeHours} ساعة` : '-'}
                          </td>
                          <td className="p-3.5 font-mono text-rose-700 font-bold">
                            {record.deductionAmount ? `-${record.deductionAmount} ${settings.currency}` : '-'}
                          </td>
                          <td className="p-3.5 text-slate-500 max-w-xs truncate">{record.notes || '-'}</td>
                          <td className="p-3.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => setHistoryAttendance(record)}
                                className="p-1.5 text-slate-400 hover:text-amber-600 rounded-lg transition cursor-pointer"
                                title="سجل التعديلات الأرشيفية"
                              >
                                <History className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setEditingAttendance(record)}
                                className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg transition cursor-pointer"
                                title="تعديل السجل"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => deleteAttendanceRecord(record.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                                title="حذف السجل"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* MODAL: ADD EXPENSE */}
      {isAddExpenseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Wallet className="w-5 h-5 text-amber-400" />
                تسجيل مصروف تشغيلي / يومي جديد
              </h3>
              <button onClick={() => setIsAddExpenseOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddExpenseSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">بيان المصروف *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: فاتورة كهرباء الورشة / شراء بنزين غسيل"
                  value={expenseForm.title}
                  onChange={e => setExpenseForm({ ...expenseForm, title: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">التصنيف *</label>
                  <select
                    value={expenseForm.category}
                    onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value as ExpenseCategory })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="tools">أدوات وعدة ورشة</option>
                    <option value="utilities">كهرباء وماء وهاتف</option>
                    <option value="rent">إيجار الورشة</option>
                    <option value="salaries">رواتب وأجور العمال</option>
                    <option value="maintenance">صيانة معدات الورشة</option>
                    <option value="supplies">مستلزمات ورشة</option>
                    <option value="hospitality">ضيافة ونثريات</option>
                    <option value="other">مصروفات أخرى</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">المبلغ *</label>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      placeholder="0.00"
                      value={expenseForm.amount}
                      onChange={e => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900"
                    />
                    <span className="absolute left-3 top-2.5 text-slate-400">{settings.currency}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">التاريخ *</label>
                  <input
                    type="date"
                    required
                    value={expenseForm.date}
                    onChange={e => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">طريقة الدفع *</label>
                  <select
                    value={expenseForm.paymentMethod}
                    onChange={e => setExpenseForm({ ...expenseForm, paymentMethod: e.target.value as PaymentMethod })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    {paymentMethods.map((pm, idx) => (
                      <option key={`add-exp-pm-${pm}-${idx}`} value={pm}>
                        {getPaymentMethodLabel(pm)}
                      </option>
                    ))}
                    {!paymentMethods.includes(expenseForm.paymentMethod) && expenseForm.paymentMethod && (
                      <option key={`add-exp-pm-custom-${expenseForm.paymentMethod}`} value={expenseForm.paymentMethod}>
                        {getPaymentMethodLabel(expenseForm.paymentMethod)}
                      </option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">الشخص المنفق / المسؤول (اختياري)</label>
                <input
                  type="text"
                  placeholder="أدخل اسم المستلم / الصارف"
                  value={expenseForm.spentBy}
                  onChange={e => setExpenseForm({ ...expenseForm, spentBy: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddExpenseOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-slate-900 text-amber-400 font-bold px-5 py-2 rounded-xl shadow-md"
                >
                  حفظ المصروف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PAY SALARY */}
      {isPaySalaryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
            <div className="bg-purple-900 text-white p-5 flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-purple-300" />
                صرف راتب عامل / فني
              </h3>
              <button onClick={() => setIsPaySalaryOpen(false)} className="text-purple-300 hover:text-white">✕</button>
            </div>

            <form onSubmit={handlePaySalarySubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">اختر الموظف / الفني *</label>
                <select
                  required
                  value={salaryForm.workerId}
                  onChange={e => {
                    const w = workers.find(item => item.id === e.target.value);
                    setSalaryForm({
                      ...salaryForm,
                      workerId: e.target.value,
                      baseSalary: w ? w.monthlySalary : 0
                    });
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="">-- اختر الفني --</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.id}>{w.name} ({w.jobTitle}) - أساسي: {w.monthlySalary}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">عن شهر/سنة *</label>
                  <input
                    type="month"
                    required
                    value={salaryForm.monthYear}
                    onChange={e => setSalaryForm({ ...salaryForm, monthYear: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">تاريخ الصرف *</label>
                  <input
                    type="date"
                    required
                    value={salaryForm.paymentDate}
                    onChange={e => setSalaryForm({ ...salaryForm, paymentDate: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              {/* Automatic Attendance Link Summary */}
              {salaryForm.workerId && (() => {
                const summary = getWorkerMonthlyAttendanceSummary(salaryForm.workerId, salaryForm.monthYear);
                return (
                  <div className="bg-gradient-to-r from-amber-50 to-amber-100/60 border border-amber-300 rounded-2xl p-3.5 text-xs space-y-2.5 shadow-xs">
                    <div className="flex items-center justify-between font-bold text-amber-950">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-700" />
                        ملخص حضور شهر ({salaryForm.monthYear}):
                      </span>
                      <span className="bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md text-[10px] font-mono">
                        ربط تلقائي بالرواتب
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 text-center bg-white p-2 rounded-xl border border-amber-200">
                      <div>
                        <span className="text-[10px] text-slate-500 block">أيام الحضور</span>
                        <span className="text-emerald-700 font-bold font-mono text-xs">{summary.presentDays} يوم</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">أيام الغياب</span>
                        <span className="text-rose-700 font-bold font-mono text-xs">{summary.absentDays} يوم</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">ساعات إضافي</span>
                        <span className="text-purple-700 font-bold font-mono text-xs">{summary.totalOvertimeHours} س</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">خصم مستحق</span>
                        <span className="text-rose-800 font-bold font-mono text-xs">{summary.totalDeductions} {settings.currency}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSalaryForm(prev => ({
                          ...prev,
                          bonus: summary.estimatedOvertimeBonus.toString(),
                          deductions: summary.totalDeductions.toString(),
                          notes: prev.notes || `تم الربط تلقائياً مع الحضور لشهر ${salaryForm.monthYear}: غياب ${summary.absentDays} يوم، إضافي ${summary.totalOvertimeHours} ساعة.`
                        }));
                      }}
                      className="w-full bg-amber-600 hover:bg-amber-700 active:scale-[0.99] text-white font-bold py-2 px-3 rounded-xl text-[11px] transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Award className="w-4 h-4 text-amber-200" />
                      <span>تطبيق الخصم تلقائياً ({summary.totalDeductions}) والإضافي ({summary.estimatedOvertimeBonus} {settings.currency})</span>
                    </button>
                  </div>
                );
              })()}

              <div className="grid grid-cols-3 gap-3 bg-purple-50 p-3 rounded-xl border border-purple-100">
                <div>
                  <label className="block text-purple-900 font-bold mb-1">الأساسي</label>
                  <input
                    type="number"
                    disabled
                    value={salaryForm.baseSalary}
                    className="w-full p-2 bg-white border border-purple-200 rounded-lg font-mono font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-emerald-900 font-bold mb-1">علاوة/مكافأة</label>
                  <input
                    type="number"
                    value={salaryForm.bonus}
                    onChange={e => setSalaryForm({ ...salaryForm, bonus: e.target.value })}
                    className="w-full p-2 bg-white border border-purple-200 rounded-lg font-mono font-bold text-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-rose-900 font-bold mb-1">خصومات</label>
                  <input
                    type="number"
                    value={salaryForm.deductions}
                    onChange={e => setSalaryForm({ ...salaryForm, deductions: e.target.value })}
                    className="w-full p-2 bg-white border border-purple-200 rounded-lg font-mono font-bold text-rose-700"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center font-bold text-sm bg-purple-900 text-white p-3 rounded-xl">
                <span>الصافي المدفوع:</span>
                <span className="font-mono text-amber-400">
                  {((salaryForm.baseSalary + (parseFloat(salaryForm.bonus) || 0)) - (parseFloat(salaryForm.deductions) || 0)).toLocaleString('ar-SA')} {settings.currency}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsPaySalaryOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-purple-800 text-white font-bold px-5 py-2 rounded-xl shadow-md"
                >
                  إتمام صرف الراتب
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD WORKER */}
      {isAddWorkerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-400" />
                إضافة فني / عامل جديد بالورشة
              </h3>
              <button onClick={() => setIsAddWorkerOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddWorkerSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">اسم الفني / العامل كاملاً *</label>
                <input
                  type="text"
                  required
                  placeholder="أدخل اسم الفني / العامل"
                  value={workerForm.name}
                  onChange={e => setWorkerForm({ ...workerForm, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">المسمى الوظيفي والتخصص *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: فني توضيب جيرات أوتوماتيك / فني مكاترونيك"
                  value={workerForm.jobTitle}
                  onChange={e => setWorkerForm({ ...workerForm, jobTitle: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">رقم الجوال *</label>
                  <input
                    type="text"
                    required
                    placeholder="770000000"
                    value={workerForm.phone}
                    onChange={e => setWorkerForm({ ...workerForm, phone: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono dir-ltr text-left"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">الراتب الشهري الأساسي *</label>
                  <input
                    type="number"
                    required
                    placeholder="5000"
                    value={workerForm.monthlySalary}
                    onChange={e => setWorkerForm({ ...workerForm, monthlySalary: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddWorkerOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-slate-900 text-amber-400 font-bold px-5 py-2 rounded-xl shadow-md"
                >
                  إضافة الفني
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT EXPENSE MODAL */}
      <EditExpenseModal
        expense={editingExpense}
        isOpen={!!editingExpense}
        onClose={() => setEditingExpense(null)}
      />

      {/* EDIT WORKER MODAL */}
      <EditWorkerModal
        worker={editingWorker}
        isOpen={!!editingWorker}
        onClose={() => setEditingWorker(null)}
      />

      {/* AUDIT LOG FOR EXPENSE */}
      <RecordHistoryModal
        isOpen={!!historyExpense}
        onClose={() => setHistoryExpense(null)}
        title="مصروف"
        itemNumberOrName={historyExpense?.title || ''}
        history={historyExpense?.history || []}
      />

      {/* AUDIT LOG FOR WORKER */}
      <RecordHistoryModal
        isOpen={!!historyWorker}
        onClose={() => setHistoryWorker(null)}
        title="سجل بيانات الفني / الموظف"
        itemNumberOrName={historyWorker?.name || ''}
        history={historyWorker?.history || []}
      />

      {/* EDIT SALARY PAYMENT MODAL */}
      <EditSalaryPaymentModal
        salaryPayment={editingSalary}
        isOpen={!!editingSalary}
        onClose={() => setEditingSalary(null)}
      />

      {/* AUDIT LOG FOR SALARY PAYMENT */}
      <RecordHistoryModal
        isOpen={!!historySalary}
        onClose={() => setHistorySalary(null)}
        title="سجل تعديلات الراتب"
        itemNumberOrName={`راتب ${historySalary?.workerName} - شهر (${historySalary?.monthYear})`}
        history={historySalary?.history || []}
      />

      {/* EDIT ATTENDANCE MODAL */}
      <EditAttendanceModal
        record={editingAttendance}
        isOpen={!!editingAttendance}
        onClose={() => setEditingAttendance(null)}
      />

      {/* AUDIT LOG FOR ATTENDANCE */}
      <RecordHistoryModal
        isOpen={!!historyAttendance}
        onClose={() => setHistoryAttendance(null)}
        title="سجل حضور وانصراف"
        itemNumberOrName={`${historyAttendance?.workerName} (${historyAttendance?.date})`}
        history={historyAttendance?.history || []}
      />

    </div>
  );
};

// Quick Daily Attendance Row Component
interface WorkerDailyAttendanceRowProps {
  worker: Worker;
  existingRecord?: AttendanceRecord;
  attendanceDate: string;
  onSave: (recordData: Omit<AttendanceRecord, 'id'>) => void;
}

const WorkerDailyAttendanceRow: React.FC<WorkerDailyAttendanceRowProps> = ({
  worker,
  existingRecord,
  attendanceDate,
  onSave
}) => {
  const [status, setStatus] = useState<AttendanceStatus>(existingRecord?.status || 'present');
  const [checkInTime, setCheckInTime] = useState(existingRecord?.checkInTime || '08:00');
  const [checkOutTime, setCheckOutTime] = useState(existingRecord?.checkOutTime || '17:00');
  const [overtimeHours, setOvertimeHours] = useState(existingRecord?.overtimeHours ? existingRecord.overtimeHours.toString() : '0');
  const [deductionAmount, setDeductionAmount] = useState(existingRecord?.deductionAmount ? existingRecord.deductionAmount.toString() : '0');
  const [notes, setNotes] = useState(existingRecord?.notes || '');

  useEffect(() => {
    if (existingRecord) {
      setStatus(existingRecord.status);
      setCheckInTime(existingRecord.checkInTime || '08:00');
      setCheckOutTime(existingRecord.checkOutTime || '17:00');
      setOvertimeHours(existingRecord.overtimeHours ? existingRecord.overtimeHours.toString() : '0');
      setDeductionAmount(existingRecord.deductionAmount ? existingRecord.deductionAmount.toString() : '0');
      setNotes(existingRecord.notes || '');
    } else {
      setStatus('present');
      setCheckInTime('08:00');
      setCheckOutTime('17:00');
      setOvertimeHours('0');
      setDeductionAmount('0');
      setNotes('');
    }
  }, [existingRecord, attendanceDate]);

  const handleSave = () => {
    onSave({
      workerId: worker.id,
      workerName: worker.name,
      date: attendanceDate,
      status,
      checkInTime,
      checkOutTime,
      overtimeHours: parseFloat(overtimeHours) || 0,
      deductionAmount: parseFloat(deductionAmount) || 0,
      notes
    });
  };

  return (
    <div className={`p-4 rounded-xl border transition ${existingRecord ? 'bg-slate-50/80 border-slate-200' : 'bg-white border-slate-200 hover:border-amber-300 shadow-2xs'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        
        {/* Worker Info */}
        <div className="flex items-center gap-3 min-w-[190px]">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-amber-400 font-bold flex items-center justify-center text-xs shadow-xs">
            {worker.name.charAt(0)}
          </div>
          <div>
            <h5 className="font-bold text-slate-900 text-xs">{worker.name}</h5>
            <p className="text-[10px] text-slate-500">{worker.jobTitle}</p>
          </div>
        </div>

        {/* Status Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatus('present')}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition border cursor-pointer ${
              status === 'present' ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs' : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          >
            ✓ حاضر
          </button>
          <button
            type="button"
            onClick={() => setStatus('late')}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition border cursor-pointer ${
              status === 'late' ? 'bg-amber-500 text-white border-amber-500 shadow-xs' : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          >
            ⏱️ متأخر
          </button>
          <button
            type="button"
            onClick={() => setStatus('absent')}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition border cursor-pointer ${
              status === 'absent' ? 'bg-rose-600 text-white border-rose-600 shadow-xs' : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          >
            ❌ غائب
          </button>
          <button
            type="button"
            onClick={() => setStatus('leave')}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition border cursor-pointer ${
              status === 'leave' ? 'bg-blue-600 text-white border-blue-600 shadow-xs' : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          >
            🌴 إجازة
          </button>
        </div>

        {/* Times & Extra */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div>
            <span className="text-[10px] text-slate-400 block mb-0.5">حضور / انصراف</span>
            <div className="flex items-center gap-1">
              <input
                type="time"
                value={checkInTime}
                onChange={e => setCheckInTime(e.target.value)}
                className="w-20 p-1.5 bg-white border border-slate-200 rounded-lg text-center font-mono font-bold"
              />
              <span className="text-slate-400">-</span>
              <input
                type="time"
                value={checkOutTime}
                onChange={e => setCheckOutTime(e.target.value)}
                className="w-20 p-1.5 bg-white border border-slate-200 rounded-lg text-center font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <span className="text-[10px] text-purple-700 font-bold block mb-0.5">إضافي (س)</span>
            <input
              type="number"
              step="0.5"
              min="0"
              value={overtimeHours}
              onChange={e => setOvertimeHours(e.target.value)}
              className="w-16 p-1.5 bg-purple-50 border border-purple-200 rounded-lg text-center font-mono font-bold text-purple-800"
            />
          </div>

          <div>
            <span className="text-[10px] text-rose-700 font-bold block mb-0.5">خصم (ريال)</span>
            <input
              type="number"
              min="0"
              value={deductionAmount}
              onChange={e => setDeductionAmount(e.target.value)}
              className="w-20 p-1.5 bg-rose-50 border border-rose-200 rounded-lg text-center font-mono font-bold text-rose-800"
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold px-3 py-2 rounded-xl transition text-xs shadow-xs cursor-pointer flex items-center gap-1 mt-3 sm:mt-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>حفظ البصمة</span>
          </button>
        </div>

      </div>
    </div>
  );
};
