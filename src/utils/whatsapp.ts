import { RepairOrder, SalesTransaction, WorkshopSettings } from '../types';

/**
 * Clean phone number and ensure international format if needed (e.g. Yemen 967, Saudi 966, etc.)
 */
export function formatPhoneNumber(phone: string): string {
  if (!phone) return '';
  // Remove non-digit characters
  let cleaned = phone.replace(/\D/g, '');

  // Handle Yemen local numbers (e.g., 0773070100 -> 967773070100, 773070100 -> 967773070100)
  if (cleaned.startsWith('07') && cleaned.length === 10) {
    cleaned = '967' + cleaned.substring(1);
  } else if (cleaned.startsWith('7') && cleaned.length === 9) {
    cleaned = '967' + cleaned;
  }
  // Handle Saudi local numbers (e.g., 0512345678 -> 966512345678, 512345678 -> 966512345678)
  else if (cleaned.startsWith('05') && cleaned.length === 10) {
    cleaned = '966' + cleaned.substring(1);
  } else if (cleaned.startsWith('5') && cleaned.length === 9) {
    cleaned = '966' + cleaned;
  }
  // Handle leading 00
  else if (cleaned.startsWith('00')) {
    cleaned = cleaned.substring(2);
  }

  return cleaned;
}

/**
 * Generate WhatsApp message text for a Repair Order invoice and debt
 */
export function generateRepairOrderWhatsAppMessage(
  order: RepairOrder,
  settings: WorkshopSettings
): string {
  const totalCost = order.totalEstimatedCost;
  const discount = order.discount || 0;
  const netAgreed = Math.max(0, totalCost - discount);
  const totalPaid = order.payments.reduce((sum, p) => sum + p.amount, 0);
  const remaining = Math.max(0, netAgreed - totalPaid);
  const clientSerial = order.clientSerialNumber || `CUST-${order.id.slice(-4)}`;

  let msg = `*${settings.workshopName}* 🛠️\n`;
  msg += `*تفاصيل الفاتورة ومبلغ المديونية*\n\n`;
  msg += `👤 *اسم العميل:* ${order.ownerName}\n`;
  msg += `📱 *رقم جوال العميل:* ${order.ownerPhone}\n`;
  msg += `🔢 *رقم العميل التسلسلي:* ${clientSerial}\n`;
  msg += `📄 *رقم الفاتورة/الكرت:* ${order.orderNumber}\n`;
  msg += `🚗 *السيارة:* ${order.carMake} ${order.carModel} (${order.carYear})\n`;
  msg += `🔢 *رقم اللوحة:* ${order.plateNumber}\n`;
  msg += `🔧 *نوع العطل:* ${order.problemDescription}\n\n`;

  msg += `💵 *تكلفة الإصلاح:* ${totalCost.toLocaleString('ar-YE')} ${settings.currency}\n`;
  if (discount > 0) {
    msg += `🏷️ *الخصم:* -${discount.toLocaleString('ar-YE')} ${settings.currency}\n`;
    msg += `💰 *الصافي المطلوب:* ${netAgreed.toLocaleString('ar-YE')} ${settings.currency}\n`;
  }
  msg += `✅ *إجمالي الدفعات المسددة:* ${totalPaid.toLocaleString('ar-YE')} ${settings.currency}\n`;

  if (remaining > 0) {
    msg += `⚠️ *المبلغ المتبقي (المديونية):* *${remaining.toLocaleString('ar-YE')} ${settings.currency}*\n\n`;
    msg += `يرجى التكرم بالتواصل معنا أو زيارة المركز لسداد المديونية المتبقية. شاكرين تعاونكم معنا.`;
  } else {
    msg += `🎉 *الحالة:* *مسدد بالكامل (0 مديونية)*\n\n`;
    msg += `شكراً لزيارتكم ونتمنى لكم قيادة آمنة!`;
  }

  if (settings.phone) {
    msg += `\n\n📞 *للتواصل والإستفسار:* ${settings.phone}`;
  }

  return msg;
}

/**
 * Generate WhatsApp URL for Repair Order
 */
export function getRepairOrderWhatsAppUrl(
  order: RepairOrder,
  settings: WorkshopSettings
): string {
  const phone = formatPhoneNumber(order.ownerPhone);
  const message = generateRepairOrderWhatsAppMessage(order, settings);
  if (!phone) {
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/**
 * Generate WhatsApp message text for a Sales Transaction
 */
export function generateSaleWhatsAppMessage(
  sale: SalesTransaction,
  settings: WorkshopSettings
): string {
  const clientName = sale.clientName || 'عميل نقدي';
  const clientPhone = sale.clientPhone || 'غير محدد';

  let msg = `*${settings.workshopName}* 📦\n`;
  msg += `*فاتورة بيع قطع غيار - ${clientName}*\n\n`;
  msg += `👤 *اسم العميل:* ${clientName}\n`;
  msg += `📱 *رقم جوال العميل:* ${clientPhone}\n`;
  msg += `📄 *رقم الفاتورة:* ${sale.invoiceNumber}\n`;
  msg += `📅 *التاريخ:* ${new Date(sale.date).toLocaleDateString('ar-YE')}\n\n`;

  msg += `*القطع المشتراة:*\n`;
  sale.items.forEach((item, index) => {
    msg += `${index + 1}. ${item.itemName} (${item.quantity} × ${item.unitPrice.toLocaleString('ar-YE')} = ${item.totalPrice.toLocaleString('ar-YE')} ${settings.currency})\n`;
  });

  msg += `\n💵 *المجموع:* ${sale.subtotal.toLocaleString('ar-YE')} ${settings.currency}\n`;
  if (sale.discount > 0) {
    msg += `🏷️ *الخصم:* -${sale.discount.toLocaleString('ar-YE')} ${settings.currency}\n`;
  }
  msg += `✅ *الإجمالي المدفوع:* *${sale.totalAmount.toLocaleString('ar-YE')} ${settings.currency}*\n\n`;
  msg += `شكراً لتسوقكم معنا!`;

  return msg;
}

/**
 * Generate WhatsApp URL for Sales Transaction
 */
export function getSaleWhatsAppUrl(
  sale: SalesTransaction,
  settings: WorkshopSettings
): string {
  const phone = formatPhoneNumber(sale.clientPhone || '');
  const message = generateSaleWhatsAppMessage(sale, settings);
  if (!phone) {
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
