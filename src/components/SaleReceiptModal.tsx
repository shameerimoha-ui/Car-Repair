import React, { useState } from 'react';
import { SalesTransaction } from '../types';
import { useWorkshop } from '../context/WorkshopContext';
import { ShoppingBag, X, Printer, CheckCircle2, MessageCircle, Download, Share2, AlertCircle } from 'lucide-react';
import { getSaleWhatsAppUrl } from '../utils/whatsapp';
import { exportElementToPdf, shareOrDownloadPdf } from '../utils/pdfGenerator';

interface SaleReceiptModalProps {
  sale: SalesTransaction | null;
  onClose: () => void;
  autoShowSharePrompt?: boolean;
}

export const SaleReceiptModal: React.FC<SaleReceiptModalProps> = ({ sale, onClose, autoShowSharePrompt = false }) => {
  const { settings, getPaymentMethodLabel } = useWorkshop();

  React.useEffect(() => {
    if (!sale) return;
    const originalTitle = document.title;
    const clientName = sale.clientName || 'عميل_نقدي';
    const clientPhone = sale.clientPhone || 'بدون_رقم';
    document.title = `فاتورة_مبيعات_${clientName}_${clientPhone}_${sale.invoiceNumber}`;
    return () => {
      document.title = originalTitle;
    };
  }, [sale]);

  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isSharingPdf, setIsSharingPdf] = useState(false);
  const [shareBannerDismissed, setShareBannerDismissed] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  React.useEffect(() => {
    setShareBannerDismissed(false);
    setShareFeedback(null);
  }, [sale?.id, autoShowSharePrompt]);

  if (!sale) return null;

  const handlePrint = () => {
    const originalTitle = document.title;
    const clientName = sale.clientName || 'عميل_نقدي';
    const clientPhone = sale.clientPhone || 'بدون_رقم';
    document.title = `فاتورة_مبيعات_${clientName}_${clientPhone}_${sale.invoiceNumber}`;
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 1000);
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    setShareFeedback(null);
    const clientName = sale.clientName || 'عميل_نقدي';
    const fileName = `فاتورة_مبيعات_${clientName}_${sale.invoiceNumber}.pdf`;
    const blob = await exportElementToPdf('sale-receipt-content', fileName);
    setIsExportingPdf(false);
    if (blob) {
      setShareFeedback({ type: 'success', text: 'تم تنزيل فاتورة المبيعات بصيغة PDF بنجاح!' });
    } else {
      setShareFeedback({ type: 'error', text: 'تعذر تجهيز ملف PDF. يرجى استخدام زر الطباعة.' });
    }
  };

  const handleSharePdf = async () => {
    setIsSharingPdf(true);
    setShareFeedback(null);
    const clientName = sale.clientName || 'عميل_نقدي';
    const fileName = `فاتورة_مبيعات_${clientName}_${sale.invoiceNumber}.pdf`;
    const status = await shareOrDownloadPdf(
      'sale-receipt-content',
      fileName,
      `فاتورة مبيعات ${sale.invoiceNumber}`,
      `${settings.workshopName} - فاتورة بيع للعميل ${clientName}`
    );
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

  const whatsappUrl = getSaleWhatsAppUrl(sale, settings);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-200">
        
        {/* Header (Hidden in Print) */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-lg">فاتورة بيع قطع غيار - {sale.invoiceNumber}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-black px-3.5 py-2 rounded-xl text-xs transition cursor-pointer shadow-sm border border-blue-500 disabled:opacity-50"
              id="btn-export-pdf-sale-receipt"
              title="تنزيل الفاتورة بصيغة PDF"
            >
              <Download className="w-4 h-4" />
              <span>{isExportingPdf ? 'جاري التحميل...' : 'تنزيل PDF'}</span>
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black px-3.5 py-2 rounded-xl text-xs transition cursor-pointer shadow-sm border border-emerald-500"
              id="btn-whatsapp-sale-receipt"
              title="إرسال إيصال المبيعات عبر واتساب"
            >
              <MessageCircle className="w-4 h-4 fill-emerald-100" />
              <span>إرسال عبر واتساب</span>
            </a>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-4 py-2 rounded-xl text-xs transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Post-Save Live PDF Share Dialog Bar */}
        {autoShowSharePrompt && !shareBannerDismissed && (
          <div className="bg-emerald-950 text-white px-5 py-3 border-b border-emerald-800 print:hidden flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span className="font-bold text-xs text-emerald-200">
                تم حفظ البيع! مشاركة الفاتورة PDF للعميل الآن؟
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSharePdf}
                disabled={isSharingPdf}
                className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-3 py-1.5 rounded-xl text-xs transition cursor-pointer disabled:opacity-50"
                id="btn-share-pdf-sale-after-save"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{isSharingPdf ? 'جاري التجهيز...' : 'مشاركة PDF'}</span>
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 bg-emerald-800 hover:bg-emerald-700 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs transition border border-emerald-700"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>واتساب</span>
              </a>
              <button
                type="button"
                onClick={() => setShareBannerDismissed(true)}
                className="p-1 text-emerald-300 hover:text-white rounded-lg hover:bg-emerald-900 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Inline Share / Export Status Notice */}
        {shareFeedback && (
          <div className={`px-5 py-2 text-xs font-bold flex items-center justify-between gap-2 print:hidden border-b ${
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

        {/* Printable Receipt Body */}
        <div className="p-6 space-y-6 text-slate-800 bg-white dir-rtl" id="sale-receipt-content" dir="rtl">
          
          {/* Header Info */}
          <div className="text-center pb-4 border-b border-slate-200 flex flex-col items-center">
            {settings.logoUrl && (
              <img
                src={settings.logoUrl}
                alt={settings.workshopName}
                className="w-14 h-14 rounded-xl border border-slate-300 object-cover shadow-sm mb-2 bg-slate-950"
                referrerPolicy="no-referrer"
              />
            )}
            <h1 className="text-xl font-black text-slate-900">{settings.workshopName}</h1>
            <p className="text-xs text-slate-500 mt-1">فاتورة بيع ومبيعات قطع غيار وزيوت جيرات</p>
            <div className="mt-2 text-[11px] text-slate-600 space-x-3 space-x-reverse font-mono">
              <span>هاتف: {settings.phone}</span>
              <span>•</span>
              <span>العنوان: {settings.address}</span>
            </div>
          </div>

          {/* Transaction Metadata */}
          <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <span className="text-slate-500 block">رقم الفاتورة:</span>
              <strong className="font-mono text-slate-900">{sale.invoiceNumber}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">التاريخ والوقت:</span>
              <span className="font-mono text-slate-900">{new Date(sale.date).toLocaleString('ar-YE')}</span>
            </div>
            <div>
              <span className="text-slate-500 block">اسم العميل:</span>
              <strong className="text-slate-900">{sale.clientName || 'عميل نقدي'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">طريقة الدفع:</span>
              <span className="font-bold text-emerald-700">
                {getPaymentMethodLabel(sale.paymentMethod)}
              </span>
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-900 text-white font-bold">
                <tr>
                  <th className="p-2.5">القطعة / المنتَج</th>
                  <th className="p-2.5 text-center">الكمية</th>
                  <th className="p-2.5 text-center">سعر الوحدة</th>
                  <th className="p-2.5 text-left">الإجمالي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {sale.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-2.5 font-bold text-slate-900">{item.itemName}</td>
                    <td className="p-2.5 text-center font-mono">{item.quantity}</td>
                    <td className="p-2.5 text-center font-mono">{item.unitPrice.toLocaleString('ar-YE')} {settings.currency}</td>
                    <td className="p-2.5 text-left font-mono font-bold text-slate-900">{item.totalPrice.toLocaleString('ar-YE')} {settings.currency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary Financials */}
          <div className="bg-slate-900 text-white p-4 rounded-xl space-y-2 text-xs font-mono">
            <div className="flex justify-between text-slate-300">
              <span>المجموع الفرعي:</span>
              <span>{sale.subtotal.toLocaleString('ar-YE')} {settings.currency}</span>
            </div>
            {sale.discount > 0 && (
              <div className="flex justify-between text-rose-400">
                <span>الخصم:</span>
                <span>-{sale.discount.toLocaleString('ar-YE')} {settings.currency}</span>
              </div>
            )}
            <div className="flex justify-between text-amber-400 text-sm font-black pt-2 border-t border-slate-800">
              <span>الإجمالي المطلوب والمدفوع:</span>
              <span>{sale.totalAmount.toLocaleString('ar-YE')} {settings.currency}</span>
            </div>
          </div>

          {/* Invoice Additional Notes */}
          {settings.invoiceNotes && (
            <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-xs text-amber-950 font-medium leading-relaxed">
              <strong className="block text-amber-950 font-bold mb-0.5">ملاحظات الفاتورة والضمان:</strong>
              <p className="whitespace-pre-line text-[11px] text-slate-800 font-bold">{settings.invoiceNotes}</p>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
