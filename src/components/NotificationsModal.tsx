import React, { useState, useMemo } from 'react';
import { useWorkshop } from '../context/WorkshopContext';
import { RepairOrder } from '../types';
import { 
  Bell, X, Clock, Calendar, AlertCircle, CheckCircle2, 
  DollarSign, FileText, Car, ChevronRight, ShieldAlert,
  Filter, CheckCheck, ExternalLink
} from 'lucide-react';

export interface SystemNotification {
  id: string;
  type: 'delivery_delayed' | 'delivery_today' | 'delivery_tomorrow' | 'car_ready' | 'invoice_due' | 'no_deposit';
  severity: 'high' | 'medium' | 'info';
  title: string;
  message: string;
  dateStr?: string;
  order: RepairOrder;
  remainingAmount: number;
}

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectOrderInvoice: (order: RepairOrder) => void;
  onSelectOrderTab: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  onSelectOrderInvoice,
  onSelectOrderTab
}) => {
  const { repairOrders, settings } = useWorkshop();
  const [filter, setFilter] = useState<'all' | 'deliveries' | 'invoices' | 'urgent'>('all');
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  // Compute all system notifications dynamically
  const notifications: SystemNotification[] = useMemo(() => {
    const list: SystemNotification[] = [];
    const today = new Date().toISOString().slice(0, 10);
    
    const tomorrowObj = new Date();
    tomorrowObj.setDate(tomorrowObj.getDate() + 1);
    const tomorrow = tomorrowObj.toISOString().slice(0, 10);

    repairOrders.forEach(order => {
      const netPrice = order.totalEstimatedCost - (order.discount || 0);
      const paid = order.payments.reduce((sum, p) => sum + p.amount, 0);
      const remaining = Math.max(0, netPrice - paid);

      // 1. Check Delayed Delivery (Overdue)
      if (order.expectedDeliveryDate && order.expectedDeliveryDate < today && order.status !== 'delivered') {
        list.push({
          id: `delay-${order.id}`,
          type: 'delivery_delayed',
          severity: 'high',
          title: `تأخير في موعد تسليم السيارة (${order.carMake} ${order.carModel})`,
          message: `كان من المتوقع تسليم السيارة بتاريخ ${order.expectedDeliveryDate}. الحالة الحالية: ${getStatusLabel(order.status)}.`,
          dateStr: order.expectedDeliveryDate,
          order,
          remainingAmount: remaining
        });
      }

      // 2. Check Delivery Due Today
      if (order.expectedDeliveryDate === today && order.status !== 'delivered') {
        list.push({
          id: `due-today-${order.id}`,
          type: 'delivery_today',
          severity: 'high',
          title: `موعد تسليم السيارة اليوم (${order.plateNumber})`,
          message: `السيارة (${order.carMake} ${order.carModel}) للمالك ${order.ownerName} محدد تسليمها اليوم.`,
          dateStr: today,
          order,
          remainingAmount: remaining
        });
      }

      // 3. Check Delivery Due Tomorrow
      if (order.expectedDeliveryDate === tomorrow && order.status !== 'delivered') {
        list.push({
          id: `due-tomorrow-${order.id}`,
          type: 'delivery_tomorrow',
          severity: 'medium',
          title: `موعد تسليم السيارة غداً`,
          message: `السيارة (${order.carMake} ${order.carModel}) - اللوحة: ${order.plateNumber}. يرجى إنهاء الفحص والتجربة.`,
          dateStr: tomorrow,
          order,
          remainingAmount: remaining
        });
      }

      // 4. Check Ready Cars waiting for pickup & payment
      if (order.status === 'ready') {
        list.push({
          id: `ready-${order.id}`,
          type: 'car_ready',
          severity: 'medium',
          title: `السيارة جاهزة للتسليم بالورشة`,
          message: `تم الانتهاء من توضيب جير (${order.carMake} ${order.carModel}). المتبقي للتسديد: ${remaining.toLocaleString('ar-YE')} ${settings.currency}.`,
          order,
          remainingAmount: remaining
        });
      }

      // 5. Check Full Payment Due (Ready or Delivered with remaining balance)
      if (remaining > 0 && (order.status === 'ready' || order.status === 'delivered')) {
        list.push({
          id: `inv-due-${order.id}`,
          type: 'invoice_due',
          severity: remaining > 100000 ? 'high' : 'medium',
          title: `فاتورة مستحقة الدفع بالكامل (${order.orderNumber})`,
          message: `العميل ${order.ownerName} لديه متبقي غير مسدد بمبلغ ${remaining.toLocaleString('ar-YE')} ${settings.currency}.`,
          order,
          remainingAmount: remaining
        });
      }

      // 6. Warning for orders without deposit payment
      if (order.payments.length === 0 && order.status !== 'delivered') {
        list.push({
          id: `nodep-${order.id}`,
          type: 'no_deposit',
          severity: 'info',
          title: `كارت إصلاح بدون عربون أو دفعة أولى`,
          message: `السيارة ${order.carMake} (${order.plateNumber}) تم إدخالها ولم يتم تقييد أي دفعة عربون حتى الآن.`,
          order,
          remainingAmount: remaining
        });
      }
    });

    return list;
  }, [repairOrders, settings.currency]);

  // Filtered list after dismissal & tab filter
  const visibleNotifications = notifications.filter(n => {
    if (dismissedIds.includes(n.id)) return false;

    if (filter === 'urgent') return n.severity === 'high';
    if (filter === 'deliveries') return ['delivery_delayed', 'delivery_today', 'delivery_tomorrow', 'car_ready'].includes(n.type);
    if (filter === 'invoices') return ['invoice_due', 'no_deposit'].includes(n.type);
    return true;
  });

  const dismissNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissedIds(prev => [...prev, id]);
  };

  const clearAllVisible = () => {
    setDismissedIds(prev => [...prev, ...visibleNotifications.map(n => n.id)]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 dir-rtl print:hidden">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <span>تنبيهات النظام والمواعيد</span>
                {visibleNotifications.length > 0 && (
                  <span className="bg-amber-500 text-slate-950 text-xs font-black px-2 py-0.5 rounded-full">
                    {visibleNotifications.length}
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                متابعة السيارات المؤجلة، مواعيد الاستلام، والفواتير المستحقة الدفع
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Navigation Bar */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 bg-slate-200/60 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition ${filter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              الكل ({notifications.filter(n => !dismissedIds.includes(n.id)).length})
            </button>
            <button
              onClick={() => setFilter('deliveries')}
              className={`px-3 py-1.5 rounded-lg transition ${filter === 'deliveries' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              مواعيد الاستلام
            </button>
            <button
              onClick={() => setFilter('invoices')}
              className={`px-3 py-1.5 rounded-lg transition ${filter === 'invoices' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              استحقاق الفواتير
            </button>
            <button
              onClick={() => setFilter('urgent')}
              className={`px-3 py-1.5 rounded-lg transition ${filter === 'urgent' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              عاجل 🚨
            </button>
          </div>

          {visibleNotifications.length > 0 && (
            <button
              onClick={clearAllVisible}
              className="text-xs font-bold text-slate-500 hover:text-rose-600 flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-slate-200/50 transition cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>تجاهل الظاهر</span>
            </button>
          )}
        </div>

        {/* Notification Cards List */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1 bg-slate-50/50">
          {visibleNotifications.length > 0 ? (
            visibleNotifications.map((notif) => (
              <div
                key={notif.id}
                className={`p-4 rounded-2xl border transition shadow-xs hover:shadow-md flex flex-col sm:flex-row items-start justify-between gap-4 ${getSeverityStyle(notif.severity)}`}
              >
                <div className="flex items-start gap-3 flex-1">
                  <div className="mt-0.5">
                    {getTypeIcon(notif.type)}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-slate-900 text-sm">
                        {notif.title}
                      </h4>
                      <span className="text-[10px] font-mono font-bold bg-slate-900 text-amber-400 px-2 py-0.5 rounded-md">
                        {notif.order.orderNumber}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {notif.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1 font-medium">
                      <span>العميل: <strong className="text-slate-800">{notif.order.ownerName}</strong> ({notif.order.ownerPhone})</span>
                      <span>•</span>
                      <span>السيارة: <strong className="text-slate-800">{notif.order.carMake} {notif.order.carModel} ({notif.order.plateNumber})</strong></span>
                      {notif.remainingAmount > 0 && (
                        <>
                          <span>•</span>
                          <span className="text-rose-600 font-bold font-mono">
                            متبقي: {notif.remainingAmount.toLocaleString('ar-YE')} {settings.currency}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick Action Buttons */}
                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <button
                    onClick={() => {
                      onClose();
                      onSelectOrderInvoice(notif.order);
                    }}
                    className="flex items-center gap-1 bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 text-xs font-bold px-3 py-1.5 rounded-xl transition shadow-2xs cursor-pointer"
                    title="فتح الفاتورة المطبوعة"
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-500" />
                    <span>الفاتورة</span>
                  </button>

                  <button
                    onClick={() => {
                      onClose();
                      onSelectOrderTab();
                    }}
                    className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition shadow-2xs cursor-pointer"
                    title="الانتقال لجدول صيانة السيارات"
                  >
                    <Car className="w-3.5 h-3.5 text-amber-400" />
                    <span>الكارت</span>
                  </button>

                  <button
                    onClick={(e) => dismissNotification(notif.id, e)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                    title="إخفاء التنبيه"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-12 text-center space-y-3 bg-white rounded-2xl border border-dashed border-slate-200">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h4 className="font-bold text-slate-800 text-base">لا توجد تنبيهات معلقة حالياً</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                جميع السيارات سارية الجدول الزمني ولا توجد متأخرات تسليم أو فواتير مستحقة متأخرة الدفع.
              </p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-white p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 font-bold">
          <span>إجمالي التنبيهات النشطة: {notifications.length} تنبيهات</span>
          <button
            onClick={onClose}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2 rounded-xl transition cursor-pointer"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};

// Helper style maps
function getSeverityStyle(severity: 'high' | 'medium' | 'info') {
  switch (severity) {
    case 'high':
      return 'bg-rose-50/90 border-rose-300 text-rose-950';
    case 'medium':
      return 'bg-amber-50/90 border-amber-300 text-amber-950';
    default:
      return 'bg-blue-50/90 border-blue-300 text-blue-950';
  }
}

function getTypeIcon(type: SystemNotification['type']) {
  switch (type) {
    case 'delivery_delayed':
      return <ShieldAlert className="w-5 h-5 text-rose-600" />;
    case 'delivery_today':
      return <Clock className="w-5 h-5 text-amber-600" />;
    case 'delivery_tomorrow':
      return <Calendar className="w-5 h-5 text-blue-600" />;
    case 'car_ready':
      return <CheckCircle2 className="w-5 h-5 text-emerald-600" />;
    case 'invoice_due':
      return <DollarSign className="w-5 h-5 text-rose-600" />;
    case 'no_deposit':
      return <AlertCircle className="w-5 h-5 text-blue-600" />;
  }
}

function getStatusLabel(status: string) {
  switch (status) {
    case 'inspection': return 'قيد الفحص والتفكيك';
    case 'waiting_parts': return 'بانتظار قطع الغيار';
    case 'in_progress': return 'قيد الإصلاح والتركيب';
    case 'testing': return 'قيد التجربة والفحص النهائي';
    case 'ready': return 'جاهز للتسليم';
    default: return 'مستلم';
  }
}
