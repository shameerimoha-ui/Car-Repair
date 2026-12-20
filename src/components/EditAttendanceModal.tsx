import React, { useState, useEffect } from 'react';
import { useWorkshop } from '../context/WorkshopContext';
import { AttendanceRecord, AttendanceStatus } from '../types';
import { Clock, X, Save, AlertCircle } from 'lucide-react';

interface EditAttendanceModalProps {
  record: AttendanceRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const EditAttendanceModal: React.FC<EditAttendanceModalProps> = ({ record, isOpen, onClose }) => {
  const { updateAttendanceRecord } = useWorkshop();
  
  const [formData, setFormData] = useState({
    date: '',
    status: 'present' as AttendanceStatus,
    checkInTime: '08:00',
    checkOutTime: '17:00',
    overtimeHours: '0',
    deductionAmount: '0',
    notes: '',
    editReason: ''
  });

  useEffect(() => {
    if (record) {
      setFormData({
        date: record.date || new Date().toISOString().split('T')[0],
        status: record.status || 'present',
        checkInTime: record.checkInTime || '08:00',
        checkOutTime: record.checkOutTime || '17:00',
        overtimeHours: record.overtimeHours ? record.overtimeHours.toString() : '0',
        deductionAmount: record.deductionAmount ? record.deductionAmount.toString() : '0',
        notes: record.notes || '',
        editReason: ''
      });
    }
  }, [record]);

  if (!isOpen || !record) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateAttendanceRecord({
      ...record,
      date: formData.date,
      status: formData.status,
      checkInTime: formData.checkInTime,
      checkOutTime: formData.checkOutTime,
      overtimeHours: parseFloat(formData.overtimeHours) || 0,
      deductionAmount: parseFloat(formData.deductionAmount) || 0,
      notes: formData.notes
    }, 'مدير الورشة');

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-bold text-base">تعديل سجل الحضور والانصراف</h3>
              <p className="text-xs text-slate-400">{record.workerName} - {record.date}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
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
              <label className="block text-slate-700 font-bold mb-1">حالة الحضور *</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as AttendanceStatus })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              >
                <option value="present">حاضر ✓</option>
                <option value="late">متأخر ⏱️</option>
                <option value="absent">غائب ❌</option>
                <option value="leave">إجازة 🌴</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-bold mb-1">وقت الحضور (البصمة)</label>
              <input
                type="time"
                value={formData.checkInTime}
                onChange={e => setFormData({ ...formData, checkInTime: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-center"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">وقت الانصراف</label>
              <input
                type="time"
                value={formData.checkOutTime}
                onChange={e => setFormData({ ...formData, checkOutTime: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-center"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-purple-900 font-bold mb-1">ساعات العمل الإضافي</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={formData.overtimeHours}
                onChange={e => setFormData({ ...formData, overtimeHours: e.target.value })}
                className="w-full p-2.5 bg-purple-50 border border-purple-200 rounded-xl font-mono font-bold text-purple-800"
              />
            </div>

            <div>
              <label className="block text-rose-900 font-bold mb-1">مبلغ الخصم المستحق</label>
              <input
                type="number"
                min="0"
                value={formData.deductionAmount}
                onChange={e => setFormData({ ...formData, deductionAmount: e.target.value })}
                className="w-full p-2.5 bg-rose-50 border border-rose-200 rounded-xl font-mono font-bold text-rose-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-bold mb-1">ملاحظات التغيير / السبب</label>
            <input
              type="text"
              placeholder="مثال: تعديل الدوام بناء على إذن مسبق من الإدارة"
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 transition cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold px-5 py-2 rounded-xl shadow-md transition cursor-pointer"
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
