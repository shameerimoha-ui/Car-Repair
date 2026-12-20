import React, { useState, useRef, useEffect } from 'react';
import { useWorkshop } from '../context/WorkshopContext';
import { useAuth } from '../context/AuthContext';
import { WorkshopSettings } from '../types';
import { Settings, X, Save, Trash2, CheckCircle2, AlertTriangle, Download, Upload, Database, ShieldCheck, KeyRound } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PendingBackupPreview {
  rawJson: string;
  fileName: string;
  exportDate?: string;
  counts: {
    repairs: number;
    sales: number;
    expenses: number;
    workers: number;
    salaries: number;
    attendance: number;
    inventory: number;
    employees: number;
    hasSettings: boolean;
  };
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    settings,
    updateSettings,
    clearAllRecords,
    exportDatabaseBackup,
    importDatabaseBackup,
    repairOrders,
    salesTransactions,
    expenses,
    workers,
    attendanceRecords,
    inventory
  } = useWorkshop();
  const { currentUser, changePassword } = useAuth();

  const [formData, setFormData] = useState<WorkshopSettings>({ ...settings });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pendingBackup, setPendingBackup] = useState<PendingBackupPreview | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearNotice, setClearNotice] = useState<string | null>(null);

  // Local password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData({ ...settings });
    }
  }, [settings, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formData);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1200);
  };

  const handlePasswordChange = () => {
    setPasswordMessage(null);
    if (!newPassword.trim()) {
      setPasswordMessage({ type: 'error', text: 'يرجى إدخال كلمة المرور الجديدة.' });
      return;
    }
    if (newPassword.trim().length < 4) {
      setPasswordMessage({ type: 'error', text: 'يجب أن تتكون كلمة المرور الجديدة من 4 أحرف/أرقام على الأقل.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'كلمة المرور الجديدة وتأكيدها غير متطابقتين.' });
      return;
    }

    const res = changePassword(currentPassword, newPassword);
    if (res.success) {
      setPasswordMessage({ type: 'success', text: res.message });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setPasswordMessage({ type: 'error', text: res.message });
    }
  };

  const handleClearAll = () => {
    clearAllRecords();
    setShowClearConfirm(false);
    setClearNotice('تم مسح وحذف كافة السجلات بنجاح من ذاكرة الجهاز!');
    setTimeout(() => setClearNotice(null), 5000);
  };

  const handleExportBackup = () => {
    try {
      exportDatabaseBackup();
      setBackupMessage({ type: 'success', text: 'تم إنشاء وتنزيل ملف النسخة الاحتياطية (JSON) بنجاح!' });
      setTimeout(() => setBackupMessage(null), 4000);
    } catch (err: any) {
      setBackupMessage({ type: 'error', text: 'فشل التصدير: ' + (err?.message || 'خطأ غير معروف') });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBackupMessage(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = String(event.target?.result || '');
        const parsed = JSON.parse(content);
        const payload = parsed?.data || parsed;

        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
          setBackupMessage({ type: 'error', text: 'ملف النسخة الاحتياطية غير صالح أو تالف.' });
          return;
        }

        const hasKnownSection =
          payload.settings ||
          Array.isArray(payload.repairOrders) ||
          Array.isArray(payload.expenses) ||
          Array.isArray(payload.workers) ||
          Array.isArray(payload.salaryPayments) ||
          Array.isArray(payload.attendanceRecords) ||
          Array.isArray(payload.inventory) ||
          Array.isArray(payload.salesTransactions);

        if (!hasKnownSection) {
          setBackupMessage({ type: 'error', text: 'الملف المختار لا يحتوي على بيانات ورشة صالحة للاستعادة.' });
          return;
        }

        setPendingBackup({
          rawJson: content,
          fileName: file.name,
          exportDate: typeof parsed?.exportDate === 'string' ? parsed.exportDate : undefined,
          counts: {
            repairs: Array.isArray(payload.repairOrders) ? payload.repairOrders.length : 0,
            sales: Array.isArray(payload.salesTransactions) ? payload.salesTransactions.length : 0,
            expenses: Array.isArray(payload.expenses) ? payload.expenses.length : 0,
            workers: Array.isArray(payload.workers) ? payload.workers.length : 0,
            salaries: Array.isArray(payload.salaryPayments) ? payload.salaryPayments.length : 0,
            attendance: Array.isArray(payload.attendanceRecords) ? payload.attendanceRecords.length : 0,
            inventory: Array.isArray(payload.inventory) ? payload.inventory.length : 0,
            employees: Array.isArray(payload.employees) ? payload.employees.length : 0,
            hasSettings: Boolean(payload.settings && typeof payload.settings === 'object')
          }
        });
      } catch (err: any) {
        setBackupMessage({ type: 'error', text: 'خطأ في قراءة ملف JSON: ' + (err?.message || 'صيغة غير صالحة') });
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleConfirmImport = () => {
    if (!pendingBackup) return;
    const result = importDatabaseBackup(pendingBackup.rawJson);
    const hadEmployees = pendingBackup.counts.employees > 0;
    setPendingBackup(null);

    if (result.success) {
      const extraNote = hadEmployees ? ' (أعد تحميل الصفحة لتفعيل حسابات الموظفين المستعادة)' : '';
      setBackupMessage({ type: 'success', text: `${result.message}${extraNote}` });
    } else {
      setBackupMessage({ type: 'error', text: result.message });
    }
    setTimeout(() => setBackupMessage(null), 7000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold">إعدادات وبيانات الورشة</h2>
              <p className="text-xs text-slate-400 mt-0.5">تعديل بيانات الورشة، كلمة المرور المحلية، والنسخ الاحتياطي</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
          
          {savedSuccess && (
            <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 p-3 rounded-xl flex items-center gap-2 font-bold animate-in fade-in">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>تم حفظ البيانات والإعدادات بنجاح!</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">اسم الورشة / المركز *</label>
              <input
                type="text"
                required
                value={formData.workshopName}
                onChange={e => setFormData({ ...formData, workshopName: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-500 font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">رقم التواصل بالورشة *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:border-amber-500 font-bold"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">العنوان ورابط الموقع *</label>
              <input
                type="text"
                required
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-500 font-bold text-slate-900"
              />
            </div>

            <div className="sm:col-span-2 bg-amber-500/5 p-4 rounded-2xl border border-amber-500/20 space-y-2">
              <label className="block text-slate-800 font-bold">العملة الافتراضية في النظام والمطبوعات والتقارير *</label>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {['ريال يمني', 'ريال سعودي', 'دولار أمريكي ($)', 'درهم إماراتي', 'دينار'].map(curr => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => setFormData({ ...formData, currency: curr })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      formData.currency === curr 
                        ? 'bg-amber-500 text-slate-950 shadow' 
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                placeholder="أدخل اسم العملة (مثال: ريال يمني)"
                value={formData.currency}
                onChange={e => setFormData({ ...formData, currency: e.target.value })}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-bold mb-1">شروط وملاحظات الفاتورة والضمان الرئيسية</label>
            <textarea
              rows={2}
              value={formData.invoiceTerms}
              onChange={e => setFormData({ ...formData, invoiceTerms: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-500 leading-relaxed font-bold text-slate-900"
              placeholder="شروط وضمان الورشة..."
            />
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-slate-800 font-bold">ملاحظات إضافية تظهر أسفل الفاتورة (مثل فترة الضمان أو تنبيهات الصيانة)</label>
              <span className="text-[10px] bg-amber-500/10 text-amber-800 font-bold px-2 py-0.5 rounded-full border border-amber-500/20">
                تظهر في أسفل الفاتورة والمطبوعات
              </span>
            </div>

            {/* Quick preset chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-bold text-slate-500">إضافة سريعة:</span>
              {[
                'ضمان لمدة شهر كامل على التوضيب والقطع',
                'ضمان لمدة 3 أشهر على التوضيب الشامل',
                'يرجى مراجعة الورشة لفحص الزيت بعد أول 1,000 كم',
                'ضمان 15 يوماً على الفحص والبرمجة',
                'ملاحظات صيانة إضافية: تم تنظيف فلتر الجير والمخرطة'
              ].map((preset, pIdx) => (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => {
                    const current = formData.invoiceNotes ? formData.invoiceNotes.trim() : '';
                    const updated = current ? `${current} - ${preset}` : preset;
                    setFormData({ ...formData, invoiceNotes: updated });
                  }}
                  className="text-[11px] font-bold bg-white hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200 hover:border-amber-300 px-2.5 py-1 rounded-lg transition cursor-pointer shadow-2xs"
                >
                  + {preset}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={formData.invoiceNotes || ''}
              onChange={e => setFormData({ ...formData, invoiceNotes: e.target.value })}
              placeholder="مثال: ضمان لمدة شهر - يرجى مراجعة الورشة بعد قطع مسافة 1000 كم لفحص مستوى زيت الجير..."
              className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:border-amber-500 leading-relaxed font-bold text-slate-900 text-xs"
            />
          </div>

          {/* LOCAL ACCOUNT PASSWORD CHANGE */}
          <div className="border border-slate-200 bg-slate-50 p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <KeyRound className="w-5 h-5 text-amber-600" />
                <span>تغيير كلمة مرور المدير / الحساب الحالي</span>
              </div>
              <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2.5 py-0.5 rounded-full">
                {currentUser?.username || currentUser?.displayName || 'admin'}
              </span>
            </div>

            {passwordMessage && (
              <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                passwordMessage.type === 'success'
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                  : 'bg-rose-100 text-rose-900 border border-rose-300'
              }`}>
                {passwordMessage.type === 'success'
                  ? <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  : <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />}
                <span>{passwordMessage.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-slate-700 font-bold mb-1">كلمة المرور الحالية</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:border-amber-500 dir-ltr"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">كلمة المرور الجديدة</label>
                <input
                  type="password"
                  placeholder="4 أحرف على الأقل"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:border-amber-500 dir-ltr"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">تأكيد كلمة المرور</label>
                <input
                  type="password"
                  placeholder="إعادة الإدخال"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:border-amber-500 dir-ltr"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handlePasswordChange}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>تحديث كلمة المرور المحلية</span>
              </button>
            </div>
          </div>

          {/* LOCAL BACKUP & RESTORE DATABASE ZONE */}
          <div className="border border-amber-200 bg-amber-50/50 p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <Database className="w-5 h-5 text-amber-600" />
                <span>النسخ الاحتياطي المحلي (Local JSON)</span>
              </div>
              <span className="text-[10px] bg-amber-200 text-amber-900 font-bold px-2.5 py-0.5 rounded-full border border-amber-300">
                حفظ واستعادة بدون إنترنت
              </span>
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">
              تُحفظ جميع بيانات الورشة محلياً داخل ذاكرة جهازك فقط. قم بتصدير نسخة احتياطية كملف <strong className="text-slate-900">JSON</strong> بشكل دوري لحماية بياناتك أو نقلها لجهاز آخر.
            </p>

            {/* Current local data counts */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
              <div className="bg-white border border-amber-200/70 rounded-xl p-2">
                <span className="block font-black text-slate-900 text-sm font-mono">{repairOrders.length}</span>
                <span className="block text-[10px] text-slate-500 font-bold">أمر إصلاح</span>
              </div>
              <div className="bg-white border border-amber-200/70 rounded-xl p-2">
                <span className="block font-black text-slate-900 text-sm font-mono">{salesTransactions.length}</span>
                <span className="block text-[10px] text-slate-500 font-bold">مبيعات</span>
              </div>
              <div className="bg-white border border-amber-200/70 rounded-xl p-2">
                <span className="block font-black text-slate-900 text-sm font-mono">{expenses.length}</span>
                <span className="block text-[10px] text-slate-500 font-bold">مصروف</span>
              </div>
              <div className="bg-white border border-amber-200/70 rounded-xl p-2">
                <span className="block font-black text-slate-900 text-sm font-mono">{workers.length}</span>
                <span className="block text-[10px] text-slate-500 font-bold">عامل</span>
              </div>
              <div className="bg-white border border-amber-200/70 rounded-xl p-2">
                <span className="block font-black text-slate-900 text-sm font-mono">{attendanceRecords.length}</span>
                <span className="block text-[10px] text-slate-500 font-bold">سجل حضور</span>
              </div>
              <div className="bg-white border border-amber-200/70 rounded-xl p-2">
                <span className="block font-black text-slate-900 text-sm font-mono">{inventory.length}</span>
                <span className="block text-[10px] text-slate-500 font-bold">صنف مخزون</span>
              </div>
            </div>

            {backupMessage && (
              <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in ${
                backupMessage.type === 'success' ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' : 'bg-rose-100 text-rose-900 border border-rose-300'
              }`}>
                {backupMessage.type === 'success' ? <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />}
                <span>{backupMessage.text}</span>
              </div>
            )}

            {/* Preview & Warning Confirmation Box before replacing current data */}
            {pendingBackup && (
              <div className="bg-white border-2 border-amber-500 rounded-2xl p-4 space-y-3 shadow-md">
                <div className="flex items-start gap-2 text-amber-900">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-black text-xs">تنبيه قبل الاستبدال: سيتم استبدال جميع البيانات الحالية بمحتوى الملف!</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      الملف: <strong className="dir-ltr inline-block font-mono">{pendingBackup.fileName}</strong>
                      {pendingBackup.exportDate && (
                        <> — تاريخ النسخة: <strong className="font-mono">{new Date(pendingBackup.exportDate).toLocaleDateString('ar-YE')}</strong></>
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-amber-50 p-2.5 rounded-xl border border-amber-200 font-bold text-slate-800">
                  <span>أوامر إصلاح: {pendingBackup.counts.repairs}</span>
                  <span>مبيعات: {pendingBackup.counts.sales}</span>
                  <span>مصروفات: {pendingBackup.counts.expenses}</span>
                  <span>عمال: {pendingBackup.counts.workers}</span>
                  <span>رواتب: {pendingBackup.counts.salaries}</span>
                  <span>حضور: {pendingBackup.counts.attendance}</span>
                  <span>مخزون: {pendingBackup.counts.inventory}</span>
                  <span>حسابات موظفين: {pendingBackup.counts.employees}</span>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingBackup(null)}
                    className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow transition cursor-pointer"
                  >
                    تأكيد الاستبدال والاستعادة
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {/* Export Button */}
              <button
                type="button"
                onClick={handleExportBackup}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold px-4 py-2.5 rounded-xl text-xs shadow-sm transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>تصدير نسخة احتياطية (JSON)</span>
              </button>

              {/* Import / Restore Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-bold px-4 py-2.5 rounded-xl text-xs shadow-xs transition cursor-pointer"
              >
                <Upload className="w-4 h-4 text-amber-600" />
                <span>استيراد نسخة احتياطية (JSON)</span>
              </button>

              <input
                type="file"
                ref={fileInputRef}
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {/* DANGER ZONE: Clear All Records */}
          <div className="border-t border-rose-200 pt-4 bg-rose-50/60 p-4 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-rose-800 font-bold">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <span>إدارة بيانات السجلات والأرشيف (منطقة الخطر)</span>
            </div>
            <p className="text-[11px] text-rose-700 leading-relaxed">
              تتيح لك هذه الميزة تفريغ ومسح جميع سجلات كروت صيانة الجيرات، المصروفات، المبيعات، والدفعات نهائياً من ذاكرة الجهاز.
            </p>

            {clearNotice && (
              <div className="bg-emerald-100 text-emerald-900 border border-emerald-300 p-3 rounded-xl text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{clearNotice}</span>
              </div>
            )}

            {showClearConfirm ? (
              <div className="bg-white p-4 rounded-xl border border-rose-300 space-y-3 text-center">
                <p className="font-black text-rose-700 text-sm">هل أنت متأكد تماماً من مسح وحذف جميع السجلات؟ لا يمكن التراجع عن هذه الخطوة!</p>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(false)}
                    className="px-4 py-2 bg-slate-200 text-slate-800 font-bold rounded-xl cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl shadow-md cursor-pointer"
                  >
                    نعم، امسح كافة السجلات الآن
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-black px-4 py-2 rounded-xl text-xs shadow transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف ومسح جميع السجلات</span>
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black px-6 py-2.5 rounded-xl shadow-lg shadow-amber-500/20 transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>حفظ التغييرات</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
