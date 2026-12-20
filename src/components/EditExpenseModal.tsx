import React, { useState, useEffect } from 'react';
import { ExpenseItem, ExpenseCategory, PaymentMethod } from '../types';
import { useWorkshop } from '../context/WorkshopContext';
import { Edit, X, Save, Wallet } from 'lucide-react';

interface EditExpenseModalProps {
  expense: ExpenseItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export const EditExpenseModal: React.FC<EditExpenseModalProps> = ({
  expense,
  isOpen,
  onClose
}) => {
  const { updateExpense, settings, paymentMethods, getPaymentMethodLabel } = useWorkshop();

  const [formData, setFormData] = useState({
    title: '',
    category: 'tools' as ExpenseCategory,
    amount: '',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: (paymentMethods[0] || 'كاش') as PaymentMethod,
    spentBy: '',
    notes: '',
    performedBy: 'محاسب الورشة',
    editReason: ''
  });

  useEffect(() => {
    if (expense) {
      setFormData({
        title: expense.title || '',
        category: expense.category || 'tools',
        amount: expense.amount ? expense.amount.toString() : '0',
        date: expense.date || new Date().toISOString().split('T')[0],
        paymentMethod: expense.paymentMethod || paymentMethods[0] || 'كاش',
        spentBy: expense.spentBy || '',
        notes: expense.notes || '',
        performedBy: 'محاسب الورشة',
        editReason: 'تعديل بيانات أو قيمة المصروف'
      });
    }
  }, [expense, paymentMethods]);

  if (!isOpen || !expense) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const updatedExpense: ExpenseItem = {
      ...expense,
      title: formData.title,
      category: formData.category,
      amount: parseFloat(formData.amount) || 0,
      date: formData.date,
      paymentMethod: formData.paymentMethod,
      spentBy: formData.spentBy || undefined,
      notes: formData.notes || undefined
    };

    updateExpense(updatedExpense, formData.performedBy || 'محاسب الورشة', formData.editReason || 'تعديل بيانات المصروف');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-base">تعديل بيان المصروف التشغيلي</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          
          <div>
            <label className="block text-slate-700 font-bold mb-1">عنوان أو بيان المصروف *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">التصنيف *</label>
              <select
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value as ExpenseCategory })}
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
                  min="0"
                  step="any"
                  required
                  value={formData.amount}
                  onChange={e => setFormData({ ...formData, amount: e.target.value })}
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
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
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
                  <option key={`edit-exp-pm-${pm}-${idx}`} value={pm}>{getPaymentMethodLabel(pm)}</option>
                ))}
                {!paymentMethods.includes(formData.paymentMethod) && formData.paymentMethod && (
                  <option key={`edit-exp-pm-custom-${formData.paymentMethod}`} value={formData.paymentMethod}>
                    {getPaymentMethodLabel(formData.paymentMethod)}
                  </option>
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">الشخص المنفق / المسؤول</label>
              <input
                type="text"
                value={formData.spentBy}
                onChange={e => setFormData({ ...formData, spentBy: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-amber-700 font-bold mb-1">اسم القائم بالتعديل *</label>
              <input
                type="text"
                required
                value={formData.performedBy}
                onChange={e => setFormData({ ...formData, performedBy: e.target.value })}
                className="w-full p-2.5 bg-amber-50 border border-amber-300 rounded-xl font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-bold mb-1">سبب التعديل</label>
            <input
              type="text"
              placeholder="مثال: التصحيح المحاسبي للمبلغ"
              value={formData.editReason}
              onChange={e => setFormData({ ...formData, editReason: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-5 py-2 rounded-xl shadow-md"
            >
              حفظ التعديل
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
