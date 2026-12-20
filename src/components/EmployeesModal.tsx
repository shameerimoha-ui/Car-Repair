import React, { useState } from 'react';
import { useAuth, ROLE_LABELS, ROLE_DEFAULT_PERMISSIONS } from '../context/AuthContext';
import { WorkshopUser, UserRole, UserPermissions } from '../types';
import { 
  Users, UserPlus, Shield, X, Check, Edit2, Trash2, Key, CheckCircle2, AlertCircle, Phone, Mail, UserCheck, Lock 
} from 'lucide-react';

interface EmployeesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PERMISSION_LABELS: Record<keyof UserPermissions, { label: string; desc: string }> = {
  manageEmployees: { label: 'إدارة الموظفين والصلاحيات', desc: 'إضافة وتعديل وحذف حسابات الموظفين وتعيين أدوارهم' },
  viewFinancials: { label: 'عرض التقارير والمالية', desc: 'الاطلاع على الأرباح والخسائر ومجاميع الإيرادات والمصروفات' },
  createRepairOrder: { label: 'إضافة أوامر إصلاح جديدة', desc: 'فتح كروت صيانة جديدة للسيارات الواردة للورشة' },
  editRepairOrder: { label: 'تعديل أوامر الإصلاح والأسعار', desc: 'تعديل بيانات كرت الإصلاح والخصميات والأسعار المعتمدة' },
  deleteRepairOrder: { label: 'حذف وأرشفة الفواتير والأوامر', desc: 'حذف أو إلغاء كروت الصيانة والمعاملات المالية' },
  processPayment: { label: 'تحصيل الدفعات وإصدار السندات', desc: 'إضافة الدفعات المالية والعرابين وتوثيق طرق الدفع' },
  manageExpenses: { label: 'إدارة المصروفات والرواتب', desc: 'تسجيل المصروفات التشغيلية وصرف رواتب الموظفين' },
  manageInventory: { label: 'إدارة المخزون ومبيعات POS', desc: 'إضافة قطع الغيار والزيوت وإجراء المبيعات المباشرة' },
  manageSettings: { label: 'تعديل إعدادات الورشة والطرق', desc: 'تغيير بيانات الورشة واللوجو والعملة وتأطير طرق الدفع' }
};

export const EmployeesModal: React.FC<EmployeesModalProps> = ({ isOpen, onClose }) => {
  const { employees, createEmployee, updateEmployee, deleteEmployee, currentUser } = useAuth();

  const [isAddMode, setIsAddMode] = useState(false);
  const [editingEmp, setEditingEmp] = useState<WorkshopUser | null>(null);

  const [formData, setFormData] = useState({
    displayName: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    pin: '',
    role: 'technician' as UserRole,
    active: true,
    permissions: { ...ROLE_DEFAULT_PERMISSIONS.technician }
  });

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleRoleChange = (role: UserRole) => {
    setFormData(prev => ({
      ...prev,
      role,
      permissions: { ...ROLE_DEFAULT_PERMISSIONS[role] }
    }));
  };

  const handlePermissionToggle = (permKey: keyof UserPermissions) => {
    setFormData(prev => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [permKey]: !prev.permissions[permKey]
      }
    }));
  };

  const resetForm = () => {
    setIsAddMode(false);
    setEditingEmp(null);
    setFormData({
      displayName: '',
      username: '',
      email: '',
      phone: '',
      password: '',
      pin: '',
      role: 'technician',
      active: true,
      permissions: { ...ROLE_DEFAULT_PERMISSIONS.technician }
    });
    setMessage(null);
  };

  const startEdit = (emp: WorkshopUser) => {
    setEditingEmp(emp);
    setIsAddMode(false);
    setFormData({
      displayName: emp.displayName,
      username: emp.username || '',
      email: emp.email,
      phone: emp.phone || '',
      password: '',
      pin: emp.pin || '',
      role: emp.role,
      active: emp.active,
      permissions: { ...emp.permissions }
    });
    setMessage(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (editingEmp) {
      updateEmployee(
        {
          ...editingEmp,
          displayName: formData.displayName,
          username: formData.username.trim().toLowerCase() || editingEmp.username,
          email: formData.email,
          phone: formData.phone,
          pin: formData.pin.trim() || undefined,
          role: formData.role,
          active: formData.active,
          permissions: formData.permissions
        },
        formData.password.trim() || undefined
      );
      setMessage({ type: 'success', text: 'تم تحديث بيانات الموظف والصلاحيات بنجاح!' });
      setTimeout(() => resetForm(), 1200);
    } else {
      const result = createEmployee({
        displayName: formData.displayName,
        username: formData.username.trim().toLowerCase() || undefined,
        email: formData.email,
        phone: formData.phone,
        pin: formData.pin.trim() || undefined,
        role: formData.role,
        active: formData.active,
        permissions: formData.permissions,
        password: formData.password
      });

      if (result.success) {
        setMessage({ type: 'success', text: result.message });
        setTimeout(() => resetForm(), 1200);
      } else {
        setMessage({ type: 'error', text: result.message });
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black">إدارة حسابات الموظفين والصلاحيات</h2>
              <p className="text-xs text-slate-400">إنشاء حسابات كادر الورشة وتحديد صلاحيات كل موظف حسب قسمه</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">

          {message && (
            <div className={`p-4 rounded-2xl flex items-center gap-3 text-sm font-bold ${
              message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'
            }`}>
              {message.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" /> : <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />}
              <span>{message.text}</span>
            </div>
          )}

          {!isAddMode && !editingEmp ? (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">قائمة الموظفين المسجلين بالنظام ({employees.length})</h3>
                  <p className="text-xs text-slate-500">يمكنك تعديل الصلاحيات أو إضافة موظفين جدد</p>
                </div>
                <button
                  onClick={() => setIsAddMode(true)}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition shadow-xs"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>إضافة موظف جديد</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {employees.map(emp => {
                  const isCurrent = currentUser?.uid === emp.uid;
                  const activePermsCount = Object.values(emp.permissions || {}).filter(Boolean).length;

                  return (
                    <div 
                      key={emp.uid} 
                      className={`p-4 rounded-2xl border transition relative ${
                        isCurrent 
                          ? 'border-amber-400 bg-amber-50/30 shadow-xs' 
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm text-white ${
                            emp.role === 'owner' ? 'bg-amber-600' :
                            emp.role === 'manager' ? 'bg-blue-600' :
                            emp.role === 'accountant' ? 'bg-emerald-600' :
                            emp.role === 'receptionist' ? 'bg-purple-600' : 'bg-slate-700'
                          }`}>
                            {emp.displayName.substring(0, 2)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-slate-900 text-sm">{emp.displayName}</h4>
                              {isCurrent && (
                                <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-300">
                                  أنت (الحالي)
                                </span>
                              )}
                              {!emp.active && (
                                <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                  معطل
                                </span>
                              )}
                              {emp.pin && (
                                <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-slate-300" title="محمي برمز PIN عند التبديل السريع">
                                  <Lock className="w-2.5 h-2.5 text-slate-500" />
                                  <span>PIN</span>
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-semibold text-slate-600 mt-0.5">
                              {ROLE_LABELS[emp.role] || emp.role}
                            </p>
                            <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                              <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {emp.email}</span>
                              {emp.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {emp.phone}</span>}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => startEdit(emp)}
                            className="p-2 rounded-xl text-slate-600 hover:text-amber-600 hover:bg-slate-100 transition"
                            title="تعديل الصلاحيات والحساب"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {emp.role !== 'owner' && (
                            <button
                              onClick={() => {
                                if (confirm(`هل أنت متأكد من حذف حساب الموظف (${emp.displayName})؟`)) {
                                  const res = deleteEmployee(emp.uid);
                                  if (!res.success && res.message) {
                                    setMessage({ type: 'error', text: res.message });
                                  }
                                }
                              }}
                              className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                              title="حذف الحساب"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Permissions overview bar */}
                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-500 font-medium">عدد الصلاحيات الممنوحة:</span>
                        <span className="font-black text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200">
                          {emp.role === 'owner' ? 'جميع الصلاحيات (مطلق)' : `${activePermsCount} من 9 صلاحيات`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Add or Edit Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-black text-slate-900 text-base">
                  {editingEmp ? `تعديل صلاحيات الموظف: ${editingEmp.displayName}` : 'إنشاء حساب موظف جديد'}
                </h3>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 underline"
                >
                  الرجوع لقائمة الموظفين
                </button>
              </div>

              {/* Employee Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold text-xs mb-1">اسم الموظف الثلاثي *</label>
                  <input
                    type="text"
                    required
                    placeholder="أدخل اسم الموظف الثلاثي"
                    value={formData.displayName}
                    onChange={e => setFormData({ ...formData, displayName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs mb-1">اسم المستخدم (للدخول المحلي)</label>
                  <input
                    type="text"
                    placeholder="مثال: ahmed"
                    value={formData.username}
                    onChange={e => setFormData({ ...formData, username: e.target.value.replace(/\s+/g, '') })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:border-amber-500 dir-ltr"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs mb-1">البريد الإلكتروني *</label>
                  <input
                    type="email"
                    required
                    placeholder="name@workshop.local"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:border-amber-500 dir-ltr"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs mb-1">رقم جوال الموظف</label>
                  <input
                    type="text"
                    placeholder="0773070100"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:border-amber-500 dir-ltr"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs mb-1">
                    {editingEmp ? 'كلمة مرور جديدة (اختياري)' : 'كلمة المرور *'}
                  </label>
                  <input
                    type="password"
                    required={!editingEmp}
                    minLength={4}
                    placeholder={editingEmp ? 'اتركها فارغة للاحتفاظ بالحالية' : '••••••••'}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:border-amber-500 dir-ltr"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs mb-1">الدور الوظيفي الرئيسي *</label>
                  <select
                    value={formData.role}
                    onChange={e => handleRoleChange(e.target.value as UserRole)}
                    className="w-full p-2.5 bg-amber-50 border border-amber-300 rounded-xl font-bold text-xs text-amber-950 focus:border-amber-500"
                  >
                    <option value="owner">مالك / مدير عام الورشة (جميع الصلاحيات)</option>
                    <option value="manager">مدير ورشة</option>
                    <option value="receptionist">موظف استقبال وكاشير</option>
                    <option value="technician">مهندس / فني جيرات</option>
                    <option value="accountant">محاسب مالي</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs mb-1">حالة الحساب</label>
                  <select
                    value={formData.active ? 'active' : 'inactive'}
                    onChange={e => setFormData({ ...formData, active: e.target.value === 'active' })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:border-amber-500"
                  >
                    <option value="active">مفعل (يمكنه الدخول للنظام)</option>
                    <option value="inactive">معطل (موقوف عن العمل)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs mb-1 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-amber-600" />
                    <span>رمز PIN للتبديل السريع (اختياري)</span>
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="اتركه فارغاً للتبديل بدون رمز"
                    value={formData.pin}
                    onChange={e => setFormData({ ...formData, pin: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-xs focus:border-amber-500 dir-ltr"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">4 إلى 6 أرقام لحماية تبديل هذا الحساب داخل الورشة.</span>
                </div>
              </div>

              {/* Granular Permissions Section */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <div className="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-amber-600" />
                    <h4 className="font-black text-slate-900 text-sm">تخصيص الصلاحيات الدقيقة للموظف</h4>
                  </div>
                  <span className="text-xs text-slate-500">حدد ما يحق لهذا الموظف القيام به</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(Object.keys(PERMISSION_LABELS) as Array<keyof UserPermissions>).map(permKey => {
                    const permInfo = PERMISSION_LABELS[permKey];
                    const isChecked = formData.permissions[permKey];

                    return (
                      <label 
                        key={permKey}
                        className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition select-none ${
                          isChecked 
                            ? 'bg-amber-50/70 border-amber-300 text-amber-950' 
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handlePermissionToggle(permKey)}
                          className="mt-1 w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
                        />
                        <div>
                          <span className="font-bold text-xs block text-slate-900">{permInfo.label}</span>
                          <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">{permInfo.desc}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition shadow-md"
                >
                  {editingEmp ? 'حفظ التعديلات' : 'إنشاء حساب الموظف'}
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};
