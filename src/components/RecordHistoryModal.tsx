import React from 'react';
import { AuditLog } from '../types';
import { History, X, User, Calendar, Clock, ShieldCheck, Edit, Plus, Trash2 } from 'lucide-react';

interface RecordHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  itemNumberOrName: string;
  history?: AuditLog[];
}

export const RecordHistoryModal: React.FC<RecordHistoryModalProps> = ({
  isOpen,
  onClose,
  title,
  itemNumberOrName,
  history = []
}) => {
  if (!isOpen) return null;

  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleString('ar-YE', {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch {
      return isoStr;
    }
  };

  const getActionBadge = (action: AuditLog['action']) => {
    switch (action) {
      case 'created':
        return <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1"><Plus className="w-3 h-3" /> إنشاء جديد</span>;
      case 'updated':
        return <span className="bg-blue-100 text-blue-800 border border-blue-300 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1"><Edit className="w-3 h-3" /> تعديل بيانات</span>;
      case 'status_change':
        return <span className="bg-purple-100 text-purple-800 border border-purple-300 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1"><Clock className="w-3 h-3" /> تغيير حالة</span>;
      case 'payment_added':
        return <span className="bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> إضافة دفعة سداد</span>;
      case 'deleted':
        return <span className="bg-rose-100 text-rose-800 border border-rose-300 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1"><Trash2 className="w-3 h-3" /> حذف</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-bold">إجراء</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base">سجل الأرشيف وتاريخ التعديلات</h2>
              <p className="text-xs text-slate-400 mt-0.5">{title}: <strong className="text-amber-400">{itemNumberOrName}</strong></p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Timeline */}
        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4 dir-rtl text-xs">
          {history.length === 0 ? (
            <div className="text-center py-10 text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <History className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-slate-700">لا توجد سجلات تعديل سابقة مدوّنة</p>
              <p className="text-[11px] text-slate-400 mt-1">يتم تسجل كافة التحديثات وتغييرات البيانات وتاريخها تلقائياً عند إجراء أي تعديل</p>
            </div>
          ) : (
            <div className="relative border-r-2 border-slate-200 mr-3 pr-5 space-y-6">
              {history.map((log) => (
                <div key={log.id} className="relative">
                  {/* Timeline dot */}
                  <div className="absolute -right-[27px] top-0 w-3.5 h-3.5 rounded-full bg-slate-900 border-2 border-amber-400 shadow-sm"></div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2 hover:bg-amber-50/30 transition">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        {getActionBadge(log.action)}
                        <span className="font-bold text-slate-900 text-xs flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>بواسطة: {log.performedBy}</span>
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1 dir-ltr">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {formatDate(log.timestamp)}
                      </span>
                    </div>

                    <p className="text-slate-800 font-medium leading-relaxed bg-white p-2.5 rounded-xl border border-slate-200">
                      {log.details}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 text-white font-bold text-xs rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
