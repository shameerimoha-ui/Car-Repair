import React, { useState, useEffect } from 'react';
import { Worker } from '../types';
import { useWorkshop } from '../context/WorkshopContext';
import { Edit, X, Save, UserCheck, Trash2 } from 'lucide-react';

interface EditWorkerModalProps {
  worker: Worker | null;
  isOpen: boolean;
  onClose: () => void;
}

export const EditWorkerModal: React.FC<EditWorkerModalProps> = ({
  worker,
  isOpen,
  onClose
}) => {
  const { updateWorker, deleteWorker, settings } = useWorkshop();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    jobTitle: 'فني صيانة وتوضيب جيرات',
    monthlySalary: '',
    hireDate: new Date().toISOString().split('T')[0],
    active: true,
    notes: '',
    performedBy: 'مدير الورشة',
    editReason: ''
  });

  useEffect(() => {
    if (worker) {
      setFormData({
        name: worker.name || '',
        phone: worker.phone || '',
        jobTitle: worker.jobTitle || 'فني صيانة وتوضيب جيرات',
        monthlySalary: worker.monthlySalary ? worker.monthlySalary.toString() : '0',
        hireDate: worker.hireDate || new Date().toISOString().split('T')[0],
        active: worker.active !== undefined ? worker.active : true,
        notes: worker.notes || '',
        performedBy: 'مدير الورشة',
        editReason: 'تعديل البيانات الراتبية أو الوظيفية'
      });
    }
  }, [worker]);

  if (!isOpen || !worker) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const updatedWorker: Worker = {
      ...worker,
      name: formData.name,
      phone: formData.phone,
      jobTitle: formData.jobTitle,
      monthlySalary: parseFloat(formData.monthlySalary) || 0,
      hireDate: formData.hireDate,
      active: formData.active,
      notes: formData.notes || undefined
    };

    updateWorker(updatedWorker, formData.performedBy || 'مدير الورشة', formData.editReason || 'تعديل بيانات الموظف');
    onClose();
  };

  const handleDelete = () => {
    if (window.confirm(`هل أنت متأكد من حذف الموظف/المهندس (${worker.name}) من النظام نهائياً؟`)) {
      deleteWorker(worker.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-base">تعديل بيانات المهندس / الموظف</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          
          <div>
            <label className="block text-slate-700 font-bold mb-1">اسم الموظف / المهندس بالكامل *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">المسمى الوظيفي والتخصص *</label>
              <input
                type="text"
                required
                value={formData.jobTitle}
                onChange={e => setFormData({ ...formData, jobTitle: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                placeholder="مثال: مهندس جيرات / كهربائي"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">رقم الجوال *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono dir-ltr text-left"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">الراتب الشهر الأساسي *</label>
              <div className="relative">
                <input
                  type="number"
                  required
                  value={formData.monthlySalary}
                  onChange={e => setFormData({ ...formData, monthlySalary: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-emerald-700"
                />
                <span className="absolute left-3 top-2.5 text-slate-400">{settings.currency}</span>
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">تاريخ التعيين / الانضمام</label>
              <input
                type="date"
                value={formData.hireDate}
                onChange={e => setFormData({ ...formData, hireDate: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">الحالة الوظيفية</label>
              <select
                value={formData.active ? 'true' : 'false'}
                onChange={e => setFormData({ ...formData, active: e.target.value === 'true' })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              >
                <option value="true">نشط وفعال بالعمل</option>
                <option value="false">إجازة / غير متواجد</option>
              </select>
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
            <label className="block text-slate-700 font-bold mb-1">ملاحظات إضافية</label>
            <textarea
              rows={2}
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={handleDelete}
              className="flex items-center gap-1.5 px-4 py-2 bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold rounded-xl transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>حذف المهندس</span>
            </button>

            <div className="flex items-center gap-2">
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
                حفظ البيانات
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
