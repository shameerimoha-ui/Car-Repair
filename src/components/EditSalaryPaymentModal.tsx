import React, { useState, useEffect } from 'react';
import { SalaryPayment, PaymentMethod } from '../types';
import { useWorkshop } from '../context/WorkshopContext';
import { Edit, X, Save, DollarSign, UserCheck, AlertCircle } from 'lucide-react';

interface EditSalaryPaymentModalProps {
  salaryPayment: SalaryPayment | null;
  isOpen: boolean;
  onClose: () => void;
}

export const EditSalaryPaymentModal: React.FC<EditSalaryPaymentModalProps> = ({
  salaryPayment,
  isOpen,
  onClose
}) => {
  const { updateSalaryPayment, workers, settings, paymentMethods, getPaymentMethodLabel } = useWorkshop();

  const [formData, setFormData] = useState({
    workerId: '',
    workerName: '',
    monthYear: new Date().toISOString().slice(0, 7),
    baseSalary: '0',
    bonus: '0',
    deductions: '0',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: (paymentMethods[0] || 'كاش') as PaymentMethod,
    notes: '',
    performedBy: 'محاسب الورشة',
    editReason: ''
  });

  useEffect(() => {
    if (salaryPayment) {
      setFormData({
        workerId: salaryPayment.workerId || '',
        workerName: salaryPayment.workerName || '',
        monthYear: salaryPayment.monthYear || new Date().toISOString().slice(0, 7),
        baseSalary: salaryPayment.baseSalary ? salaryPayment.baseSalary.toString() : '0',
        bonus: salaryPayment.bonus ? salaryPayment.bonus.toString() : '0',
        deductions: salaryPayment.deductions ? salaryPayment.deductions.toString() : '0',
        paymentDate: salaryPayment.paymentDate || new Date().toISOString().split('T')[0],
        paymentMethod: (salaryPayment.paymentMethod || paymentMethods[0] || 'كاش') as PaymentMethod,
        notes: salaryPayment.notes || '',
        performedBy: 'محاسب الورشة',
        editReason: 'تعديل بيانات أو قيمة راتب الموظف'
      });
    }
  }, [salaryPayment, paymentMethods]);

  if (!isOpen || !salaryPayment) return null;

  const baseSalaryNum = parseFloat(formData.baseSalary) || 0;
  const bonusNum = parseFloat(formData.bonus) || 0;
  const deductionsNum = parseFloat(formData.deductions) || 0;
  const netPaidNum = Math.max(0, baseSalaryNum + bonusNum - deductionsNum);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedWorker = workers.find(w => w.id === formData.workerId);
    const workerName = selectedWorker ? selectedWorker.name : formData.workerName;

    const updatedSalary: SalaryPayment = {
      ...salaryPayment,
      workerId: formData.workerId,
      workerName: workerName,
      monthYear: formData.monthYear,
      baseSalary: baseSalaryNum,
      bonus: bonusNum,
      deductions: deductionsNum,
      netPaid: netPaidNum,
      paymentDate: formData.paymentDate,
      paymentMethod: formData.paymentMethod,
      notes: formData.notes || undefined
    };

    updateSalaryPayment(
      updatedSalary, 
      formData.performedBy || 'محاسب الورشة', 
      formData.editReason || 'تعديل بيانات سجل الراتب'
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-base">تعديل سجل راتب الشهر</h2>
          </div>
          <button 
            onClick={onClose} 
            className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs dir-rtl">
          
          <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>يمكنك تعديل تفاصيل الراتب الصافي، المكافآت، الخصميات وطريقة الدفع المسجلة لهذا الشهر.</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">اسم الفني / الموظف *</label>
              <select
                required
                value={formData.workerId}
                onChange={e => {
                  const w = workers.find(item => item.id === e.target.value);
                  setFormData({ 
                    ...formData, 
                    workerId: e.target.value,
                    workerName: w ? w.name : formData.workerName,
                    baseSalary: w ? w.monthlySalary.toString() : formData.baseSalary
                  });
                }}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
              >
                <option value="">اختر الموظف...</option>
                {workers.map(w => (
                  <option key={w.id} value={w.id}>{w.name} ({w.jobTitle})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">عن شهر / سنة *</label>
              <input
                type="month"
                required
                value={formData.monthYear}
                onChange={e => setFormData({ ...formData, monthYear: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-purple-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 font-bold mb-1">الراتب الأساسي *</label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={formData.baseSalary}
                onChange={e => setFormData({ ...formData, baseSalary: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-emerald-700">المكافأة (+)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={formData.bonus}
                onChange={e => setFormData({ ...formData, bonus: e.target.value })}
                className="w-full p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl font-mono font-bold text-emerald-900"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-rose-700">الخصومات (-)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={formData.deductions}
                onChange={e => setFormData({ ...formData, deductions: e.target.value })}
                className="w-full p-2.5 bg-rose-50 border border-rose-200 rounded-xl font-mono font-bold text-rose-900"
              />
            </div>
          </div>

          {/* Net Amount Highlight Box */}
          <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between border border-slate-800">
            <span className="font-bold text-slate-300">الصافي المدفوع المعدّل:</span>
            <span className="font-mono text-base font-black text-emerald-400">
              {netPaidNum.toLocaleString('ar-SA')} {settings.currency}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">تاريخ الصرف *</label>
              <input
                type="date"
                required
                value={formData.paymentDate}
                onChange={e => setFormData({ ...formData, paymentDate: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">طريقة الدفع *</label>
              <select
                value={formData.paymentMethod}
                onChange={e => setFormData({ ...formData, paymentMethod: e.target.value as PaymentMethod })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              >
                {paymentMethods.map((pm, idx) => (
                  <option key={`edit-sal-pm-${pm}-${idx}`} value={pm}>
                    {getPaymentMethodLabel(pm)}
                  </option>
                ))}
                {!paymentMethods.includes(formData.paymentMethod) && formData.paymentMethod && (
                  <option key={`edit-sal-pm-custom-${formData.paymentMethod}`} value={formData.paymentMethod}>
                    {getPaymentMethodLabel(formData.paymentMethod)}
                  </option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-bold mb-1">ملاحظات وبيان الصرف</label>
            <textarea
              rows={2}
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              placeholder="مثال: صرف راتب + مكافأة إنجاز..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-slate-700 font-bold mb-1">القائم بالتعديل *</label>
              <input
                type="text"
                required
                value={formData.performedBy}
                onChange={e => setFormData({ ...formData, performedBy: e.target.value })}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">سبب التعديل *</label>
              <input
                type="text"
                required
                value={formData.editReason}
                onChange={e => setFormData({ ...formData, editReason: e.target.value })}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold transition flex items-center gap-1.5 shadow-md shadow-purple-600/20 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>حفظ التعديلات</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
