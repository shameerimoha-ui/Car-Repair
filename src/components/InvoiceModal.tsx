import React, { useState } from 'react';
import { RepairOrder, SalesTransaction, WorkshopSettings } from '../types';
import { useWorkshop } from '../context/WorkshopContext';
import { Printer, X, Wrench, Phone, MapPin, Receipt, ArrowRightLeft, MessageCircle, Download, PenTool, Droplets, Share2, CheckCircle2, Trash2, AlertCircle } from 'lucide-react';
import { getRepairOrderWhatsAppUrl, getSaleWhatsAppUrl } from '../utils/whatsapp';
import { SignatureModal } from './SignatureModal';
import { exportElementToPdf, shareOrDownloadPdf } from '../utils/pdfGenerator';

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  repairOrder?: RepairOrder | null;
  saleTransaction?: SalesTransaction | null;
  settings?: WorkshopSettings;
  latestPaymentId?: string;
  autoShowSharePrompt?: boolean;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  isOpen,
  onClose,
  repairOrder,
  saleTransaction,
  settings: propsSettings,
  latestPaymentId,
  autoShowSharePrompt = false
}) => {
  const { settings: contextSettings, getPaymentMethodLabel, updateOrderSignature, clearOrderSignature } = useWorkshop();
  const settings = propsSettings || contextSettings;

  const [activeSignTarget, setActiveSignTarget] = useState<'client' | 'technician' | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isSharingPdf, setIsSharingPdf] = useState(false);
  const [isSimplePrintMode, setIsSimplePrintMode] = useState(false);
  const [shareBannerDismissed, setShareBannerDismissed] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  React.useEffect(() => {
    setShareBannerDismissed(false);
    setShareFeedback(null);
  }, [isOpen, repairOrder?.id, saleTransaction?.id, autoShowSharePrompt]);

  React.useEffect(() => {
    if (!isOpen) return;
    const originalTitle = document.title;
    if (repairOrder) {
      const clientSerial = repairOrder.clientSerialNumber || `CUST-${repairOrder.id.slice(-4)}`;
      document.title = `فاتورة_${repairOrder.ownerName}_${repairOrder.ownerPhone}_${clientSerial}_${repairOrder.orderNumber}`;
    } else if (saleTransaction) {
      const clientName = saleTransaction.clientName || 'عميل_نقدي';
      const clientPhone = saleTransaction.clientPhone || 'بدون_رقم';
      document.title = `فاتورة_مبيعات_${clientName}_${clientPhone}_${saleTransaction.invoiceNumber}`;
    }
    return () => {
      document.title = originalTitle;
    };
  }, [isOpen, repairOrder, saleTransaction]);

  if (!isOpen || (!repairOrder && !saleTransaction)) return null;

  const handlePrint = () => {
    const originalTitle = document.title;
    if (repairOrder) {
      const clientSerial = repairOrder.clientSerialNumber || `CUST-${repairOrder.id.slice(-4)}`;
      document.title = `فاتورة_${repairOrder.ownerName}_${repairOrder.ownerPhone}_${clientSerial}_${repairOrder.orderNumber}`;
    } else if (saleTransaction) {
      const clientName = saleTransaction.clientName || 'عميل_نقدي';
      const clientPhone = saleTransaction.clientPhone || 'بدون_رقم';
      document.title = `فاتورة_مبيعات_${clientName}_${clientPhone}_${saleTransaction.invoiceNumber}`;
    }
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 1000);
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    setShareFeedback(null);
    const fileName = repairOrder 
      ? `فاتورة_${repairOrder.orderNumber}_${repairOrder.ownerName}.pdf`
      : `فاتورة_مبيعات_${saleTransaction?.invoiceNumber}.pdf`;

    const blob = await exportElementToPdf('printable-invoice-content', fileName);
    setIsExportingPdf(false);
    if (blob) {
      setShareFeedback({ type: 'success', text: 'تم تنزيل ملف PDF للفاتورة بنجاح!' });
    } else {
      setShareFeedback({ type: 'error', text: 'تعذر تجهيز ملف PDF. يمكنك استخدام زر الطباعة وحفظها كـ PDF.' });
    }
  };

  const handleSharePdf = async () => {
    setIsSharingPdf(true);
    setShareFeedback(null);
    const fileName = repairOrder
      ? `فاتورة_${repairOrder.orderNumber}_${repairOrder.ownerName}.pdf`
      : `فاتورة_مبيعات_${saleTransaction?.invoiceNumber}.pdf`;
    const title = repairOrder
      ? `فاتورة صيانة ${repairOrder.orderNumber}`
      : `فاتورة مبيعات ${saleTransaction?.invoiceNumber}`;
    const text = repairOrder
      ? `${settings.workshopName} - فاتورة العميل ${repairOrder.ownerName}`
      : `${settings.workshopName} - فاتورة مبيعات ${saleTransaction?.invoiceNumber}`;

    const status = await shareOrDownloadPdf('printable-invoice-content', fileName, title, text);
    setIsSharingPdf(false);

    if (status === 'shared') {
      setShareFeedback({ type: 'success', text: 'تمت مشاركة الفاتورة بصيغة PDF بنجاح.' });
    } else if (status === 'downloaded') {
      setShareFeedback({
        type: 'success',
        text: 'تم تنزيل ملف PDF على جهازك؛ اضغط على "إرسال عبر واتساب" لإرفاق الملف للعميل.'
      });
    } else {
      setShareFeedback({ type: 'error', text: 'تعذر إنشاء ملف PDF. يرجى المحاولة مرة أخرى.' });
    }
  };

  const handleSaveSignature = (dataUrl: string) => {
    if (repairOrder && activeSignTarget) {
      updateOrderSignature(repairOrder.id, activeSignTarget, dataUrl);
      setShareFeedback({
        type: 'success',
        text: activeSignTarget === 'client' ? 'تم حفظ توقيع العميل وإظهاره على الفاتورة مباشرة.' : 'تم حفظ توقيع الفني وإظهاره على الفاتورة مباشرة.'
      });
    }
  };

  const getTransmissionLabel = (type?: string) => {
    if (type === 'manual') return 'يدوي';
    return 'أوتوماتيكي';
  };

  // Calculations for Repair Invoice
  let totalCost = 0;
  let discount = 0;
  let netAgreed = 0;
  let totalPaidSoFar = 0;
  let remainingBalance = 0;
  let latestPayment = repairOrder?.payments[repairOrder.payments.length - 1];

  if (repairOrder) {
    totalCost = repairOrder.totalEstimatedCost;
    discount = repairOrder.discount || 0;
    netAgreed = Math.max(0, totalCost - discount);
    totalPaidSoFar = repairOrder.payments.reduce((sum, p) => sum + p.amount, 0);
    remainingBalance = Math.max(0, netAgreed - totalPaidSoFar);

    if (latestPaymentId) {
      const found = repairOrder.payments.find(p => p.id === latestPaymentId);
      if (found) latestPayment = found;
    }
  }

  const whatsappUrl = repairOrder 
    ? getRepairOrderWhatsAppUrl(repairOrder, settings) 
    : saleTransaction 
    ? getSaleWhatsAppUrl(saleTransaction, settings) 
    : '#';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static print:inset-auto">
      
      {/* Modal Container */}
      <div className="relative bg-white text-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl my-4 overflow-hidden print:shadow-none print:m-0 print:w-full print:max-w-none print:rounded-none border border-slate-200 print:border-none">
        
        {/* Action Header bar (Hidden during print) */}
        <div className="flex flex-wrap items-center justify-between bg-slate-900 text-white px-5 py-3.5 border-b border-slate-800 print:hidden gap-2">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-base">معاينة وطباعة الفاتورة الرسمية</span>
          </div>
          <div className="flex items-center flex-wrap gap-2">
            {/* Ink Saver Simple Print Mode Toggle */}
            <button
              type="button"
              onClick={() => setIsSimplePrintMode(!isSimplePrintMode)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                isSimplePrintMode
                  ? 'bg-amber-400 text-slate-950 border-amber-300 font-black shadow-xs'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700 hover:text-white'
              }`}
              id="btn-toggle-simple-print-mode"
              title="تفعيل التنسيق البسيط الخالي من الألوان لتوفير حبر الطباعة"
            >
              <Droplets className={`w-4 h-4 ${isSimplePrintMode ? 'text-slate-950' : 'text-amber-400'}`} />
              <span>{isSimplePrintMode ? 'تنسيق بسيط (توفير الحبر) مفعّل' : 'تنشيط توفير الحبر (تنسيق بسيط)'}</span>
            </button>

            <button
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white font-black px-3.5 py-2 rounded-xl text-xs transition cursor-pointer shadow-sm border border-rose-500 disabled:opacity-50"
              id="btn-export-pdf-invoice"
              title="تصدير وأرشفة الفاتورة بصيغة PDF فورية"
            >
              <Download className="w-4 h-4" />
              <span>{isExportingPdf ? 'جاري تجهيز PDF...' : 'أرشفة وتنزيل PDF'}</span>
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black px-3.5 py-2 rounded-xl text-xs transition cursor-pointer shadow-sm border border-emerald-500"
              id="btn-whatsapp-invoice"
              title="إرسال تفاصيل الفاتورة ومبلغ المديونية للعميل عبر واتساب"
            >
              <MessageCircle className="w-4 h-4 fill-emerald-100" />
              <span>إرسال للعميل عبر واتساب</span>
            </a>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-4 py-2 rounded-xl text-xs transition cursor-pointer shadow-sm"
              id="btn-print-invoice"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة الفاتورة (A4)</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
              id="btn-close-invoice"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Post-Save Live PDF Share Dialog Bar */}
        {autoShowSharePrompt && !shareBannerDismissed && (
          <div className="bg-emerald-950 text-white px-5 py-3.5 border-b border-emerald-800 print:hidden flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <div className="font-bold text-xs sm:text-sm text-emerald-200">
                  تم حفظ الفاتورة بنجاح! هل تريد مشاركتها بصيغة PDF مع العميل الآن؟
                </div>
                <div className="text-[11px] text-emerald-300/80">
                  اضغط لمشاركة ملف PDF مباشرة أو تنزيله لإرفاقه عبر واتساب.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSharePdf}
                disabled={isSharingPdf}
                className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-3.5 py-2 rounded-xl text-xs transition cursor-pointer shadow-sm disabled:opacity-50"
                id="btn-share-pdf-after-save"
              >
                <Share2 className="w-4 h-4" />
                <span>{isSharingPdf ? 'جاري التجهيز...' : 'مشاركة PDF للعميل'}</span>
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-white font-bold px-3 py-2 rounded-xl text-xs transition border border-emerald-700"
              >
                <MessageCircle className="w-4 h-4" />
                <span>واتساب</span>
              </a>
              <button
                type="button"
                onClick={() => setShareBannerDismissed(true)}
                className="p-1.5 text-emerald-300 hover:text-white rounded-lg hover:bg-emerald-900 transition cursor-pointer"
                title="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Inline Share / Export Status Notice */}
        {shareFeedback && (
          <div className={`px-5 py-2.5 text-xs font-bold flex items-center justify-between gap-2 print:hidden border-b ${
            shareFeedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-rose-50 text-rose-900 border-rose-200'
          }`}>
            <div className="flex items-center gap-2">
              {shareFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{shareFeedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setShareFeedback(null)}
              className="text-current opacity-60 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* PRINTABLE AREA (A4 Optimized) */}
        <div
          className={`p-5 sm:p-6 print:p-2 bg-white dir-rtl space-y-3 print:space-y-1.5 text-xs print:text-[10px] leading-tight print:leading-snug max-w-full transition-all ${
            isSimplePrintMode ? 'eco-print-mode border-2 border-slate-900 rounded-xl' : ''
          }`}
          id="printable-invoice-content"
          dir="rtl"
        >

          
          {/* Top Header: Logo, Name, Location, Phone, Invoice Metadata */}
          <div className="flex flex-wrap items-center justify-between border-b-2 border-slate-900 pb-3 print:pb-1.5 gap-2">
            
            {/* Left/Right Workshop Brand */}
            <div className="flex items-center gap-3 print:gap-2">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.workshopName}
                  className="w-14 h-14 sm:w-16 sm:h-16 print:w-11 print:h-11 rounded-xl border border-slate-300 object-cover shadow-sm bg-slate-950 shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 print:w-10 print:h-10 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-black text-lg shrink-0 border border-slate-800 shadow-sm">
                  <Wrench className="w-6 h-6 print:w-5 print:h-5" />
                </div>
              )}
              
              <div>
                <h1 className="text-lg sm:text-xl print:text-base font-black text-slate-900 tracking-tight">
                  {settings.workshopName}
                </h1>
                <p className="text-xs print:text-[10px] font-bold text-amber-700 mt-0.5">
                  مركز صيانة وتوضيب جيرات السيارات
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-600 mt-1 font-medium text-[11px] print:text-[9.5px]">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    {settings.address}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <span className="font-mono dir-ltr font-bold text-slate-800">{settings.phone}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Invoice Badge & Number */}
            <div className="bg-slate-900 text-white p-2.5 sm:p-3 print:p-1.5 rounded-xl min-w-[160px] print:min-w-[130px] text-center border border-slate-800">
              <div className="text-[10px] print:text-[8.5px] text-amber-400 font-bold tracking-wider uppercase mb-0.5">
                {repairOrder 
                  ? (remainingBalance === 0 ? 'فاتورة سداد نهائي' : 'فاتورة صيانة واستلام') 
                  : 'فاتورة مبيعات قطع غيار'}
              </div>
              <div className="text-sm sm:text-base print:text-xs font-black font-mono tracking-wider text-white dir-ltr">
                {repairOrder ? repairOrder.orderNumber : saleTransaction?.invoiceNumber}
              </div>
              <div className="text-[10px] print:text-[8.5px] text-slate-300 mt-0.5 font-mono">
                {new Date(repairOrder?.createdAt || saleTransaction?.date || '').toLocaleDateString('ar-YE')}
              </div>
            </div>
          </div>

          {/* REPAIR ORDER INVOICE SECTION */}
          {repairOrder && (
            <div className="space-y-2.5 print:space-y-1.5">
              
              {/* Owner & Vehicle Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 print:gap-1.5 bg-slate-50 p-2.5 print:p-1.5 rounded-xl border border-slate-200 text-xs print:text-[10px]">
                <div className="space-y-1 print:space-y-0.5">
                  <h3 className="font-bold text-slate-900 text-xs print:text-[10px] border-b border-slate-200 pb-0.5 mb-1 flex items-center justify-between">
                    <span>بيانات العميل</span>
                    <span className="font-mono text-slate-500 font-normal">رقم العميل: {repairOrder.clientSerialNumber || `CUST-${repairOrder.id.slice(-4)}`}</span>
                  </h3>
                  <p><span className="text-slate-500">اسم العميل:</span> <strong className="text-slate-900 font-bold">{repairOrder.ownerName}</strong></p>
                  <p><span className="text-slate-500">رقم الجوال:</span> <span className="dir-ltr font-mono font-bold text-slate-800">{repairOrder.ownerPhone}</span></p>
                  <p><span className="text-slate-500">تاريخ الدخول:</span> <span className="font-mono text-slate-700">{new Date(repairOrder.createdAt).toLocaleString('ar-YE')}</span></p>
                </div>

                <div className="space-y-1 print:space-y-0.5">
                  <h3 className="font-bold text-slate-900 text-xs print:text-[10px] border-b border-slate-200 pb-0.5 mb-1">
                    مواصفات السيارة
                  </h3>
                  <p><span className="text-slate-500">السيارة والموديل:</span> <strong className="text-slate-900 font-bold">{repairOrder.carMake} {repairOrder.carModel} ({repairOrder.carYear})</strong></p>
                  <p><span className="text-slate-500">رقم اللوحة:</span> <span className="bg-amber-100 text-amber-950 px-1.5 py-0.5 rounded font-bold font-mono border border-amber-300">{repairOrder.plateNumber}</span></p>
                  <p><span className="text-slate-500">نوع ناقل الحركة (الجير):</span> <strong className="text-slate-900 font-bold bg-slate-200 px-1.5 py-0.5 rounded">{getTransmissionLabel(repairOrder.transmissionType)}</strong></p>
                  {repairOrder.chassisNumber && <p><span className="text-slate-500">رقم الهيكل (VIN):</span> <span className="font-mono text-slate-700">{repairOrder.chassisNumber}</span></p>}
                </div>
              </div>

              {/* Problem & Requested Services */}
              <div className="border border-slate-200 rounded-xl p-2.5 print:p-1.5 bg-white space-y-1.5 print:space-y-1">
                <div>
                  <span className="font-bold text-slate-900 text-[10px] text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-200 inline-block mb-0.5">نوع الخراب / العطل في السيارة:</span>
                  <p className="text-slate-800 font-medium bg-slate-50 p-1.5 print:p-1 rounded-lg border border-slate-200 text-xs print:text-[9.5px]">{repairOrder.problemDescription}</p>
                </div>
                <div>
                  <span className="font-bold text-slate-900 text-[10px] text-emerald-900 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200 inline-block mb-0.5">الأعمال والإصلاحات المتفق عليها:</span>
                  <p className="text-slate-800 font-medium bg-slate-50 p-1.5 print:p-1 rounded-lg border border-slate-200 text-xs print:text-[9.5px]">{repairOrder.servicesRequested}</p>
                </div>
              </div>

              {/* PAYMENTS HISTORY TABLE */}
              <div>
                <h3 className="font-bold text-slate-900 text-xs print:text-[10px] mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <ArrowRightLeft className="w-3 h-3 text-amber-600" />
                    جدول الدفعات والمقبوضات المسجلة
                  </span>
                  <span className="text-[10px] text-slate-500">إجمالي عدد الدفعات: {repairOrder.payments.length}</span>
                </h3>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-right text-xs print:text-[9.5px]">
                    <thead className="bg-slate-900 text-white font-bold">
                      <tr>
                        <th className="p-1.5 print:p-1 text-center">#</th>
                        <th className="p-1.5 print:p-1">نوع الدفعة</th>
                        <th className="p-1.5 print:p-1">التاريخ والوقت</th>
                        <th className="p-1.5 print:p-1">طريقة الدفع</th>
                        <th className="p-1.5 print:p-1">البيان / الملاحظة</th>
                        <th className="p-1.5 print:p-1 text-left">المبلغ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                      {repairOrder.payments.map((p, index) => {
                        const isLatest = latestPaymentId ? p.id === latestPaymentId : index === repairOrder.payments.length - 1;
                        return (
                          <tr 
                            key={p.id} 
                            className={isLatest ? 'bg-amber-50/90 font-bold' : index % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}
                          >
                            <td className="p-1.5 print:p-1 text-center text-slate-400 font-mono">{index + 1}</td>
                            <td className="p-1.5 print:p-1">
                              {p.isInitialDeposit ? (
                                <span className="bg-blue-100 text-blue-900 text-[9px] font-bold px-1.5 py-0.5 rounded border border-blue-200">مقدم / عربون</span>
                              ) : (
                                <span className="bg-emerald-100 text-emerald-900 text-[9px] font-bold px-1.5 py-0.5 rounded border border-emerald-200">دفعة سداد</span>
                              )}
                            </td>
                            <td className="p-1.5 print:p-1 font-mono text-slate-700">{new Date(p.date).toLocaleString('ar-YE')}</td>
                            <td className="p-1.5 print:p-1">{getPaymentMethodLabel(p.paymentMethod)}</td>
                            <td className="p-1.5 print:p-1 text-slate-600">{p.notes || '-'}</td>
                            <td className="p-1.5 print:p-1 text-left font-bold text-slate-900 font-mono">
                              {p.amount.toLocaleString('ar-YE')} {settings.currency}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* FINANCIAL TOTALS SUMMARY BOX */}
              <div className="bg-slate-900 text-white rounded-xl p-3 print:p-2 shadow-sm border border-slate-800 space-y-2 print:space-y-1">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 print:gap-1 text-center divide-x divide-x-reverse divide-slate-800">
                  
                  {/* Total Agreed Cost */}
                  <div>
                    <div className="text-[10px] print:text-[8.5px] text-slate-400 font-medium mb-0.5">تكلفة الإصلاح الكلية</div>
                    <div className="text-sm print:text-xs font-black text-white font-mono">
                      {totalCost.toLocaleString('ar-YE')} {settings.currency}
                    </div>
                  </div>

                  {/* Total Paid So Far */}
                  <div className="bg-emerald-500/10 rounded-lg p-1 border border-emerald-500/30">
                    <div className="text-[10px] print:text-[8.5px] text-emerald-400 font-bold mb-0.5">إجمالي المقبوضات المدفوعة</div>
                    <div className="text-base print:text-xs font-black text-emerald-400 font-mono">
                      {totalPaidSoFar.toLocaleString('ar-YE')} {settings.currency}
                    </div>
                  </div>

                  {/* Latest Payment Date */}
                  <div>
                    <div className="text-[10px] print:text-[8.5px] text-slate-400 font-medium mb-0.5">تاريخ أحدث دفعة</div>
                    <div className="text-[11px] print:text-[9.5px] font-mono font-bold text-amber-300 mt-0.5">
                      {latestPayment ? new Date(latestPayment.date).toLocaleDateString('ar-YE') : new Date(repairOrder.createdAt).toLocaleDateString('ar-YE')}
                    </div>
                  </div>

                  {/* Remaining Balance */}
                  <div>
                    <div className="text-[10px] print:text-[8.5px] text-slate-400 font-medium mb-0.5">المبلغ المتبقي المطلـوب</div>
                    <div className={`text-base print:text-xs font-black font-mono ${remainingBalance > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {remainingBalance > 0 ? `${remainingBalance.toLocaleString('ar-YE')} ${settings.currency}` : '0 (مكتمل السداد)'}
                    </div>
                  </div>

                </div>

                {/* CONDITIONAL DISCOUNT ROW - ONLY RENDER IF DISCOUNT > 0 */}
                {discount > 0 && (
                  <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between px-2 text-[11px] print:text-[9.5px]">
                    <span className="text-rose-300 font-bold flex items-center gap-1">
                      <span>إجمالي المبلغ المخصوم (الخصميات):</span>
                    </span>
                    <span className="font-mono font-black text-rose-400 text-xs bg-rose-950/80 px-2 py-0.5 rounded border border-rose-800">
                      -{discount.toLocaleString('ar-YE')} {settings.currency}
                    </span>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* PARTS SALES RECEIPT SECTION */}
          {saleTransaction && (
            <div className="space-y-3 print:space-y-1.5">
              <div className="bg-slate-50 p-2.5 print:p-1.5 rounded-xl border border-slate-200 text-xs print:text-[10px] flex justify-between items-center">
                <div>
                  <span className="text-slate-500 block">اسم العميل:</span>
                  <strong className="text-slate-900 text-xs font-bold">{saleTransaction.clientName || 'عميل نقدي'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">طريقة الدفع:</span>
                  <span className="font-bold text-emerald-700">{getPaymentMethodLabel(saleTransaction.paymentMethod)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">عدد القطع:</span>
                  <span className="font-mono font-bold">{saleTransaction.items.length} قطع</span>
                </div>
              </div>

              {/* Items table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-right text-xs print:text-[9.5px]">
                  <thead className="bg-slate-900 text-white font-bold">
                    <tr>
                      <th className="p-2 print:p-1">المنتَج / اسم قطعة الغيار</th>
                      <th className="p-2 print:p-1 text-center">الكمية</th>
                      <th className="p-2 print:p-1 text-center">سعر الوحدة</th>
                      <th className="p-2 print:p-1 text-left">الإجمالي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {saleTransaction.items.map((item, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                        <td className="p-2 print:p-1 font-bold text-slate-900">{item.itemName}</td>
                        <td className="p-2 print:p-1 text-center font-mono font-bold">{item.quantity}</td>
                        <td className="p-2 print:p-1 text-center font-mono">{item.unitPrice.toLocaleString('ar-YE')} {settings.currency}</td>
                        <td className="p-2 print:p-1 text-left font-mono font-bold text-slate-900">{item.totalPrice.toLocaleString('ar-YE')} {settings.currency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Financial Totals for Sales */}
              <div className="bg-slate-900 text-white rounded-xl p-3 print:p-2 flex justify-between items-center font-mono">
                {saleTransaction.discount > 0 ? (
                  <div className="space-y-0.5">
                    <div className="text-[11px] print:text-[9.5px] text-slate-400">المجموع الفرعي: {saleTransaction.subtotal.toLocaleString('ar-YE')} {settings.currency}</div>
                    <div className="text-[11px] print:text-[9.5px] text-rose-400 font-bold">مبلغ الخصم: -{saleTransaction.discount.toLocaleString('ar-YE')} {settings.currency}</div>
                  </div>
                ) : (
                  <div className="text-xs print:text-[10px] text-slate-300 font-sans">فاتورة مبيعات مباشرة شاملة القطع والزيوت</div>
                )}

                <div className="text-left">
                  <span className="text-[9px] print:text-[8px] text-slate-400 block font-sans">المبلغ المصلوح والمدفوع</span>
                  <span className="text-lg print:text-base font-black text-emerald-400">
                    {saleTransaction.totalAmount.toLocaleString('ar-YE')} {settings.currency}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Terms, Additional Notes & Official Stamp / Signatures Footer */}
          <div className="pt-2 print:pt-1 border-t border-slate-200 text-slate-600 space-y-2 print:space-y-1">
            {settings.invoiceTerms && (
              <div className="bg-slate-50 p-2 print:p-1 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-900 block mb-0.5 text-[10px] print:text-[9px]">الشروط والأحكام والضمان العامة:</span>
                <p className="text-[10px] print:text-[8.5px] text-slate-600 leading-snug">{settings.invoiceTerms}</p>
              </div>
            )}

            {settings.invoiceNotes && (
              <div className="bg-amber-50/80 p-2 print:p-1 rounded-lg border border-amber-200/90 text-amber-950">
                <span className="font-bold block mb-0.5 text-[10px] print:text-[9px]">ملاحظات إضافية وفترة الضمان:</span>
                <p className="text-[10px] print:text-[8.5px] font-bold leading-snug whitespace-pre-line text-slate-900">{settings.invoiceNotes}</p>
              </div>
            )}

            <div className="flex items-end justify-between pt-2 px-4 text-center">
              {/* Technician Signature */}
              <div className="flex flex-col items-center">
                <span className="block text-slate-700 text-[10px] print:text-[8.5px] mb-1 font-bold">توقيع المستلم / الفني القائم بالعمل</span>
                {repairOrder?.technicianSignature ? (
                  <div className="relative group">
                    <img
                      src={repairOrder.technicianSignature}
                      alt="توقيع الفني"
                      className="h-12 print:h-9 object-contain border-b-2 border-slate-900"
                    />
                    <div className="print:hidden absolute -top-2 -right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button
                        type="button"
                        onClick={() => setActiveSignTarget('technician')}
                        className="bg-slate-900 text-amber-400 rounded-full p-1 shadow-xs cursor-pointer"
                        title="إعادة التوقيع"
                      >
                        <PenTool className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => clearOrderSignature(repairOrder.id, 'technician')}
                        className="bg-rose-600 text-white rounded-full p-1 shadow-xs cursor-pointer"
                        title="حذف التوقيع"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => setActiveSignTarget('technician')}
                      className="print:hidden flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-bold px-2.5 py-1 rounded-lg border border-slate-300 transition mb-1 cursor-pointer"
                    >
                      <PenTool className="w-3 h-3 text-amber-600" />
                      <span>توقيع إلكتروني</span>
                    </button>
                    <span className="border-b-2 border-slate-400 inline-block w-28 sm:w-36 h-6"></span>
                  </div>
                )}
              </div>
              
              {/* Official Stamp */}
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 print:w-10 print:h-10 rounded-full border-2 border-dashed border-amber-600 flex items-center justify-center bg-amber-50 text-amber-950 font-black text-[9px] print:text-[8px] text-center p-0.5 leading-tight shadow-xs">
                  ختم الورشة<br />والمركز
                </div>
              </div>

              {/* Client Signature */}
              <div className="flex flex-col items-center">
                <span className="block text-slate-700 text-[10px] print:text-[8.5px] mb-1 font-bold">توقيع وموافقة العميل</span>
                {repairOrder?.clientSignature ? (
                  <div className="relative group">
                    <img
                      src={repairOrder.clientSignature}
                      alt="توقيع العميل"
                      className="h-12 print:h-9 object-contain border-b-2 border-slate-900"
                    />
                    <div className="print:hidden absolute -top-2 -right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button
                        type="button"
                        onClick={() => setActiveSignTarget('client')}
                        className="bg-slate-900 text-amber-400 rounded-full p-1 shadow-xs cursor-pointer"
                        title="إعادة التوقيع"
                      >
                        <PenTool className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => clearOrderSignature(repairOrder.id, 'client')}
                        className="bg-rose-600 text-white rounded-full p-1 shadow-xs cursor-pointer"
                        title="حذف التوقيع"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => setActiveSignTarget('client')}
                      className="print:hidden flex items-center gap-1 bg-amber-100 hover:bg-amber-200 text-amber-950 text-[10px] font-bold px-2.5 py-1 rounded-lg border border-amber-300 transition mb-1 cursor-pointer"
                    >
                      <PenTool className="w-3 h-3 text-amber-800" />
                      <span>توقيع العميل إلكترونياً</span>
                    </button>
                    <span className="border-b-2 border-slate-400 inline-block w-28 sm:w-36 h-6"></span>
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Signature Pad Modal */}
      <SignatureModal
        isOpen={activeSignTarget !== null}
        onClose={() => setActiveSignTarget(null)}
        onSave={handleSaveSignature}
        signeeName={activeSignTarget === 'client' ? (repairOrder?.ownerName || 'العميل') : 'فني المركز والمستلم'}
        initialSignature={activeSignTarget === 'client' ? repairOrder?.clientSignature : repairOrder?.technicianSignature}
      />
    </div>
  );
};
