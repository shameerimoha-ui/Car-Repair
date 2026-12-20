import React, { useState } from 'react';
import { useWorkshop } from '../../context/WorkshopContext';
import { RepairOrder, RepairStatus, PaymentMethod, TransmissionType } from '../../types';
import { EditRepairOrderModal } from '../EditRepairOrderModal';
import { RecordHistoryModal } from '../RecordHistoryModal';
import { VinScannerModal, ScannedVehicleResult } from '../VinScannerModal';
import { 
  Car, Plus, Search, Filter, Receipt, DollarSign, Clock, CheckCircle2, 
  Wrench, Phone, AlertCircle, ArrowUpRight, Trash2, Edit, ChevronDown, Check, ShieldCheck,
  X, Tag, User, Hash, History, MessageCircle, Scan, Sparkles, Archive
} from 'lucide-react';
import { getRepairOrderWhatsAppUrl } from '../../utils/whatsapp';

interface RepairOrdersTabProps {
  onOpenInvoice: (order: RepairOrder, latestPaymentId?: string, autoShowSharePrompt?: boolean) => void;
  isNewModalOpen?: boolean;
  setIsNewModalOpen?: (open: boolean) => void;
  autoOpenNewModal?: boolean;
  onCloseAutoNewModal?: () => void;
}

export const RepairOrdersTab: React.FC<RepairOrdersTabProps> = ({
  onOpenInvoice,
  isNewModalOpen: propIsNewModalOpen,
  setIsNewModalOpen: propSetIsNewModalOpen,
  autoOpenNewModal,
  onCloseAutoNewModal
}) => {
  const { 
    repairOrders, 
    addRepairOrder, 
    addPaymentToOrder, 
    updateRepairStatus, 
    updateRepairOrder,
    toggleArchiveOrder,
    deleteRepairOrder, 
    settings, 
    salesTransactions,
    paymentMethods,
    addPaymentMethod,
    problemTypes,
    addProblemType,
    getPaymentMethodLabel
  } = useWorkshop();

  const [internalIsNewModalOpen, setInternalIsNewModalOpen] = useState(false);
  const isNewModalOpen = propIsNewModalOpen ?? (autoOpenNewModal || internalIsNewModalOpen);
  const setIsNewModalOpen = (open: boolean) => {
    if (propSetIsNewModalOpen) {
      propSetIsNewModalOpen(open);
    } else {
      setInternalIsNewModalOpen(open);
    }
    if (!open && onCloseAutoNewModal) {
      onCloseAutoNewModal();
    }
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState<string>('all');
  const [viewTab, setViewTab] = useState<'active' | 'archived'>('active');
  
  // Archive Counts
  const activeOrdersCount = repairOrders.filter(o => !o.isArchived).length;
  const archivedOrdersCount = repairOrders.filter(o => o.isArchived).length;
  const fullyPaidActiveOrdersCount = repairOrders.filter(o => {
    if (o.isArchived) return false;
    const netPrice = o.totalEstimatedCost - (o.discount || 0);
    const totalPaid = o.payments.reduce((s, p) => s + p.amount, 0);
    return o.status === 'delivered' || (netPrice > 0 && totalPaid >= netPrice);
  }).length;
  
  // Payment Modal State
  const [paymentModalOrder, setPaymentModalOrder] = useState<RepairOrder | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('كاش');
  const [newCustomPaymentMethodModal, setNewCustomPaymentMethodModal] = useState<string>('');
  const [isAddingCustomPaymentModal, setIsAddingCustomPaymentModal] = useState(false);
  const [paymentNotes, setPaymentNotes] = useState<string>('');

  // Edit & History & VIN Scanner Modal State
  const [editingOrder, setEditingOrder] = useState<RepairOrder | null>(null);
  const [historyOrder, setHistoryOrder] = useState<RepairOrder | null>(null);
  const [isVinScannerOpen, setIsVinScannerOpen] = useState(false);

  const handleVinScannerApply = (scannedData: ScannedVehicleResult) => {
    setFormData(prev => ({
      ...prev,
      chassisNumber: scannedData.chassisNumber || prev.chassisNumber,
      carMake: scannedData.carMake || prev.carMake,
      carModel: scannedData.carModel || prev.carModel,
      carYear: scannedData.carYear || prev.carYear,
      transmissionType: scannedData.transmissionType || prev.transmissionType,
      plateNumber: scannedData.plateNumber || prev.plateNumber,
      ownerName: scannedData.ownerName || prev.ownerName,
      ownerPhone: scannedData.ownerPhone || prev.ownerPhone,
      ownerIdNumber: scannedData.ownerIdNumber || prev.ownerIdNumber
    }));

    // Open new order modal automatically if not open
    if (!isNewModalOpen) {
      setIsNewModalOpen(true);
    }
  };

  // Custom inline states for New Order Form
  const [isCustomProblem, setIsCustomProblem] = useState(false);
  const [customProblemText, setCustomProblemText] = useState('');
  const [isCustomPaymentNewOrder, setIsCustomPaymentNewOrder] = useState(false);
  const [customPaymentNewOrderText, setCustomPaymentNewOrderText] = useState('');

  // Form State for New Repair Order
  const [formData, setFormData] = useState({
    clientSerialNumber: '',
    ownerName: '',
    ownerPhone: '',
    ownerIdNumber: '',
    createdAt: new Date().toISOString().slice(0, 16), // YYYY-MM-THH:mm
    expectedDeliveryDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10), // Default 2 days later
    carMake: 'تويوتا',
    carModel: '',
    carYear: new Date().getFullYear(),
    plateNumber: '',
    chassisNumber: '',
    transmissionType: 'automatic' as TransmissionType,
    problemDescription: 'توضيب جير',
    servicesRequested: '',
    assignedTechnician: '',
    totalEstimatedCost: '',
    discount: '0',
    initialDeposit: '',
    paymentMethod: 'كاش',
    depositNotes: '',
    notes: ''
  });

  // Reset Form
  const resetForm = () => {
    setIsCustomProblem(false);
    setCustomProblemText('');
    setIsCustomPaymentNewOrder(false);
    setCustomPaymentNewOrderText('');
    setFormData({
      clientSerialNumber: '',
      ownerName: '',
      ownerPhone: '',
      ownerIdNumber: '',
      createdAt: new Date().toISOString().slice(0, 16),
      expectedDeliveryDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      carMake: 'تويوتا',
      carModel: '',
      carYear: new Date().getFullYear(),
      plateNumber: '',
      chassisNumber: '',
      transmissionType: 'automatic',
      problemDescription: 'توضيب جير',
      servicesRequested: '',
      assignedTechnician: '',
      totalEstimatedCost: '',
      discount: '0',
      initialDeposit: '',
      paymentMethod: 'كاش',
      depositNotes: '',
      notes: ''
    });
  };

  // Submit New Repair Order
  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.ownerName || !formData.carModel || !formData.totalEstimatedCost) {
      alert('يرجى ملء البيانات الأساسية: اسم العميل، موديل السيارة، وتكلفة الإصلاح المتفق عليها');
      return;
    }

    const problemDesc = isCustomProblem && customProblemText.trim()
      ? customProblemText.trim()
      : formData.problemDescription || 'توضيب جير';

    if (isCustomProblem && customProblemText.trim()) {
      addProblemType(customProblemText.trim());
    }

    const payMeth = isCustomPaymentNewOrder && customPaymentNewOrderText.trim()
      ? customPaymentNewOrderText.trim()
      : formData.paymentMethod || 'كاش';

    if (isCustomPaymentNewOrder && customPaymentNewOrderText.trim()) {
      addPaymentMethod(customPaymentNewOrderText.trim());
    }

    const cost = parseFloat(formData.totalEstimatedCost) || 0;
    const deposit = parseFloat(formData.initialDeposit) || 0;
    const disc = parseFloat(formData.discount) || 0;
    const entryDateIso = formData.createdAt ? new Date(formData.createdAt).toISOString() : new Date().toISOString();

    const createdOrder = addRepairOrder({
      clientSerialNumber: formData.clientSerialNumber || undefined,
      createdAt: entryDateIso,
      ownerName: formData.ownerName,
      ownerPhone: formData.ownerPhone,
      ownerIdNumber: formData.ownerIdNumber,
      carMake: formData.carMake,
      carModel: formData.carModel,
      carYear: Number(formData.carYear),
      plateNumber: formData.plateNumber,
      chassisNumber: formData.chassisNumber,
      transmissionType: formData.transmissionType,
      problemDescription: problemDesc,
      servicesRequested: formData.servicesRequested || 'توضيب واستبدال طقم الكلتشات والزيت الأصلي',
      assignedTechnician: formData.assignedTechnician,
      status: 'inspection',
      expectedDeliveryDate: formData.expectedDeliveryDate || undefined,
      totalEstimatedCost: cost,
      initialDeposit: deposit,
      paymentMethod: payMeth,
      depositNotes: formData.depositNotes || 'مقدم عربون حجز وتفكيك الجير',
      discount: disc,
      notes: formData.notes
    });

    setIsNewModalOpen(false);
    resetForm();

    // Instantly open printable client invoice with live PDF share prompt!
    const latestPayId = createdOrder.payments[0]?.id;
    onOpenInvoice(createdOrder, latestPayId, true);
  };

  // Submit Additional / Remaining Payment
  const handleAddPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalOrder) return;
    const amt = parseFloat(paymentAmount);
    if (isNaN(amt) || amt <= 0) {
      alert('يرجى إدخال مبلغ دفع صحيح');
      return;
    }

    const finalPayMethod = isAddingCustomPaymentModal && newCustomPaymentMethodModal.trim()
      ? newCustomPaymentMethodModal.trim()
      : paymentMethod;

    if (isAddingCustomPaymentModal && newCustomPaymentMethodModal.trim()) {
      addPaymentMethod(newCustomPaymentMethodModal.trim());
    }

    const payDate = new Date().toISOString();
    const payRecord = {
      amount: amt,
      date: payDate,
      paymentMethod: finalPayMethod,
      notes: paymentNotes || 'تسديد دفعة/المتبقي لحساب إصلاح الجير',
      receivedBy: 'محاسب الورشة',
      isInitialDeposit: false
    };

    const createdPayment = addPaymentToOrder(paymentModalOrder.id, payRecord);

    // Refresh order reference with the real payment ID for instant printable invoice
    const updatedOrder: RepairOrder = createdPayment
      ? {
          ...paymentModalOrder,
          payments: [...paymentModalOrder.payments, createdPayment]
        }
      : paymentModalOrder;

    setPaymentModalOrder(null);
    setPaymentAmount('');
    setPaymentNotes('');

    // Auto open invoice showing updated payment breakdown and share prompt
    onOpenInvoice(updatedOrder, createdPayment?.id, true);
  };

  // Filter Orders with advanced instant multi-field search (phone, name, plate, chassis, order number)
  const filteredOrders = repairOrders.filter(order => {
    // Check viewTab (Active operations vs Archive)
    const isArchived = Boolean(order.isArchived);
    if (viewTab === 'active' && isArchived) return false;
    if (viewTab === 'archived' && !isArchived) return false;

    const rawSearch = searchTerm.trim().toLowerCase();
    if (!rawSearch) {
      const matchesStatus = selectedStatus === 'all' || order.status === selectedStatus;
      const netPrice = order.totalEstimatedCost - (order.discount || 0);
      const totalPaid = order.payments.reduce((sum, p) => sum + p.amount, 0);
      let paymentState = 'pending';
      if (netPrice > 0 && totalPaid >= netPrice) {
        paymentState = 'paid';
      } else if (totalPaid > 0) {
        paymentState = 'partial';
      }
      const matchesPaymentStatus = selectedPaymentStatus === 'all' || selectedPaymentStatus === paymentState;
      return matchesStatus && matchesPaymentStatus;
    }
    
    // Normalize digits (convert Eastern Arabic digits ٠-٩ to 0-9) and strip spaces/dashes
    const normSearch = rawSearch
      .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString())
      .replace(/[\s\-_]/g, '');

    const normPhone = order.ownerPhone
      .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString())
      .replace(/[\s\-_]/g, '');

    const normPlate = order.plateNumber
      .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString())
      .replace(/[\s\-_]/g, '');

    const matchesSearch = 
      order.ownerName.toLowerCase().includes(rawSearch) ||
      order.ownerPhone.toLowerCase().includes(rawSearch) ||
      (normPhone.length > 0 && normPhone.includes(normSearch)) ||
      order.plateNumber.toLowerCase().includes(rawSearch) ||
      (normPlate.length > 0 && normPlate.includes(normSearch)) ||
      (order.clientSerialNumber && order.clientSerialNumber.toLowerCase().includes(rawSearch)) ||
      order.carMake.toLowerCase().includes(rawSearch) ||
      order.carModel.toLowerCase().includes(rawSearch) ||
      (order.chassisNumber && order.chassisNumber.toLowerCase().includes(rawSearch)) ||
      order.orderNumber.toLowerCase().includes(rawSearch);
    
    const matchesStatus = selectedStatus === 'all' || order.status === selectedStatus;

    const netPrice = order.totalEstimatedCost - (order.discount || 0);
    const totalPaid = order.payments.reduce((sum, p) => sum + p.amount, 0);

    let paymentState = 'pending';
    if (netPrice > 0 && totalPaid >= netPrice) {
      paymentState = 'paid';
    } else if (totalPaid > 0) {
      paymentState = 'partial';
    }

    const matchesPaymentStatus = selectedPaymentStatus === 'all' || selectedPaymentStatus === paymentState;

    return matchesSearch && matchesStatus && matchesPaymentStatus;
  });

  // Quick Metrics & Summary Calculations
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayRepairRevenue = repairOrders.reduce((sum, o) => 
    sum + o.payments.filter(p => p.date && p.date.startsWith(todayStr)).reduce((pSum, p) => pSum + p.amount, 0), 0
  );
  const todaySalesRevenue = salesTransactions.filter(s => s.date && s.date.startsWith(todayStr)).reduce((sum, s) => sum + s.totalAmount, 0);
  const todayTotalRevenue = todayRepairRevenue + todaySalesRevenue;

  const totalCostAll = repairOrders.reduce((sum, o) => sum + (o.totalEstimatedCost - (o.discount || 0)), 0);
  const totalPaidAll = repairOrders.reduce((sum, o) => sum + o.payments.reduce((pSum, p) => pSum + p.amount, 0), 0);
  const totalRemainingAll = Math.max(0, totalCostAll - totalPaidAll);
  
  const unpaidOrdersCount = repairOrders.filter(o => {
    const net = o.totalEstimatedCost - (o.discount || 0);
    const paid = o.payments.reduce((s, p) => s + p.amount, 0);
    return (net - paid) > 0;
  }).length;

  const activeCarsCount = repairOrders.filter(o => o.status !== 'delivered').length;
  const readyCarsCount = repairOrders.filter(o => o.status === 'ready').length;
  const inProgressCarsCount = repairOrders.filter(o => o.status === 'in_progress' || o.status === 'inspection' || o.status === 'waiting_parts').length;

  const getStatusBadge = (status: RepairStatus) => {
    switch (status) {
      case 'inspection':
        return <span className="bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> قيد الفحص والتفكيك</span>;
      case 'waiting_parts':
        return <span className="bg-purple-100 text-purple-900 border border-purple-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1"><Wrench className="w-3.5 h-3.5" /> بانتظار قطع الغيار</span>;
      case 'in_progress':
        return <span className="bg-blue-100 text-blue-900 border border-blue-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1"><Car className="w-3.5 h-3.5 text-blue-700" /> قيد الإصلاح والتركيب</span>;
      case 'testing':
        return <span className="bg-indigo-100 text-indigo-900 border border-indigo-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> قيد التجربة والفحص</span>;
      case 'ready':
        return <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> جاهز للتسليم</span>;
      case 'delivered':
        return <span className="bg-slate-200 text-slate-800 border border-slate-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1"><Check className="w-3.5 h-3.5" /> مكتمل ومسدد</span>;
    }
  };

  const getPaymentStatusBadge = (totalPaid: number, netPrice: number) => {
    if (netPrice > 0 && totalPaid >= netPrice) {
      return (
        <span className="bg-emerald-100 text-emerald-950 border border-emerald-400 px-2.5 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 shadow-2xs">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          مدفوعة كلياً
        </span>
      );
    }
    if (totalPaid > 0) {
      return (
        <span className="bg-amber-100 text-amber-950 border border-amber-400 px-2.5 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 shadow-2xs">
          <Clock className="w-3.5 h-3.5 text-amber-700" />
          مدفوعة جزئياً
        </span>
      );
    }
    return (
      <span className="bg-rose-100 text-rose-950 border border-rose-400 px-2.5 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 shadow-2xs">
        <AlertCircle className="w-3.5 h-3.5 text-rose-700" />
        معلقة (غير مدفوعة)
      </span>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Quick Summary Cards Header Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Total Outstanding Debts (إجمالي المديونيات الحالية) */}
        <div 
          onClick={() => {
            setSelectedPaymentStatus(selectedPaymentStatus === 'partial' ? 'all' : 'partial');
          }}
          className={`bg-slate-900 text-white rounded-2xl p-5 border transition cursor-pointer hover:border-rose-500/70 shadow-lg flex flex-col justify-between relative overflow-hidden group ${
            selectedPaymentStatus === 'partial' || selectedPaymentStatus === 'pending' ? 'ring-2 ring-rose-500 border-rose-500' : 'border-slate-800'
          }`}
          title="انقر لتصفية السيارات ذات الديون والمستحقات المتبقية"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-rose-300 font-extrabold flex items-center gap-1.5 bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20">
              <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
              إجمالي المديونيات الحالية
            </span>
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 font-bold group-hover:scale-110 transition">
              <Receipt className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-3">
            <span className="text-2xl font-black text-rose-400 font-mono block">
              {totalRemainingAll.toLocaleString('ar-YE')} <span className="text-sm font-sans font-bold text-slate-300">{settings.currency}</span>
            </span>
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium mt-1">
              <span>{unpaidOrdersCount > 0 ? `${unpaidOrdersCount} فواتير معلقة / غير مسددة` : 'لا توجد ديون معلقة'}</span>
              <span className="text-rose-400 text-[10px] font-bold group-hover:underline">تصفية الجدول ←</span>
            </div>
          </div>
        </div>

        {/* Card 2: Cars in Workshop (عدد السيارات في الورشة) */}
        <div 
          onClick={() => {
            setSelectedStatus(selectedStatus !== 'all' ? 'all' : 'in_progress');
          }}
          className={`bg-slate-900 text-white rounded-2xl p-5 border transition cursor-pointer hover:border-amber-500/70 shadow-lg flex flex-col justify-between relative overflow-hidden group ${
            selectedStatus !== 'all' ? 'ring-2 ring-amber-500 border-amber-500' : 'border-slate-800'
          }`}
          title="انقر لعرض السيارات النشطة في الورشة"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-amber-300 font-extrabold flex items-center gap-1.5 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
              <Car className="w-3.5 h-3.5 text-amber-400" />
              عدد السيارات في الورشة
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold group-hover:scale-110 transition">
              <Wrench className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-3 flex items-baseline justify-between">
            <div>
              <span className="text-2xl font-black text-amber-400 font-mono block">
                {activeCarsCount} <span className="text-sm font-sans font-bold text-slate-300">سيارات</span>
              </span>
              <div className="flex items-center gap-2 text-[11px] text-slate-400 font-medium mt-1">
                <span>جاهزة: <strong className="text-emerald-400">{readyCarsCount}</strong></span>
                <span>•</span>
                <span>قيد العمل: <strong className="text-amber-300">{inProgressCarsCount}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Today's Sales (مبيعات اليوم) */}
        <div 
          className="bg-gradient-to-br from-amber-500 via-amber-500 to-amber-600 text-slate-950 rounded-2xl p-5 shadow-lg border border-amber-400 flex flex-col justify-between relative overflow-hidden group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black tracking-wide bg-slate-950/20 text-slate-950 px-2.5 py-1 rounded-full flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              مبيعات اليوم ({new Date().toLocaleDateString('ar-YE', { day: 'numeric', month: 'short' })})
            </span>
            <div className="w-10 h-10 rounded-xl bg-slate-950/15 flex items-center justify-center text-slate-950 font-bold group-hover:scale-110 transition">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-3">
            <span className="text-2xl font-black font-mono block tracking-tight">
              {todayTotalRevenue.toLocaleString('ar-YE')} {settings.currency}
            </span>
            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-900/80 mt-1">
              <span>صيانة: {todayRepairRevenue.toLocaleString('ar-YE')}</span>
              <span>•</span>
              <span>قطع غيار (POS): {todaySalesRevenue.toLocaleString('ar-YE')}</span>
            </div>
          </div>
        </div>

        {/* Card 4: Total Payments Collected (إجمالي المقبوضات المحصلة) */}
        <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-300 font-extrabold flex items-center gap-1.5 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              إجمالي الدفعات المحصلة
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-3">
            <span className="text-2xl font-black text-emerald-400 font-mono block">
              {totalPaidAll.toLocaleString('ar-YE')} <span className="text-sm font-sans font-bold text-slate-300">{settings.currency}</span>
            </span>
            <p className="text-[11px] text-slate-400 font-medium mt-1">
              إجمالي السيولة النقدية والمقبوضات الفعلية
            </p>
          </div>
        </div>

      </div>

      {/* Sub-Tab Navigation: Active Operations vs Archive */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewTab('active')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer ${
              viewTab === 'active'
                ? 'bg-slate-900 text-amber-400 shadow-md'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
            id="tab-active-orders"
          >
            <Wrench className="w-4 h-4 text-amber-400" />
            <span>العمليات والطلبات الحالية</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-black ${
              viewTab === 'active' ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-200 text-slate-800'
            }`}>
              {activeOrdersCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewTab('archived')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer ${
              viewTab === 'archived'
                ? 'bg-amber-600 text-slate-950 shadow-md border border-amber-400'
                : 'bg-slate-100 hover:bg-amber-50 text-slate-700 hover:text-amber-950 hover:border-amber-300'
            }`}
            id="tab-archived-orders"
          >
            <Archive className="w-4 h-4" />
            <span>أرشيف الفواتير المكتملة</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-black ${
              viewTab === 'archived' ? 'bg-slate-900 text-amber-400' : 'bg-amber-100 text-amber-900'
            }`}>
              {archivedOrdersCount}
            </span>
          </button>
        </div>

        {viewTab === 'active' && fullyPaidActiveOrdersCount > 0 && (
          <button
            type="button"
            onClick={() => {
              if (confirm(`هل تريد أرشفة جميع الفواتير المكتملة والمسددة بالكامل عدد (${fullyPaidActiveOrdersCount}) ونقلها إلى سجل الأرشيف؟`)) {
                repairOrders.forEach(o => {
                  if (!o.isArchived) {
                    const netPrice = o.totalEstimatedCost - (o.discount || 0);
                    const totalPaid = o.payments.reduce((s, p) => s + p.amount, 0);
                    if (o.status === 'delivered' || (netPrice > 0 && totalPaid >= netPrice)) {
                      toggleArchiveOrder(o.id);
                    }
                  }
                });
              }
            }}
            className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3.5 py-2.5 rounded-xl text-xs transition shadow-2xs border border-emerald-600 cursor-pointer"
            id="btn-auto-archive-paid"
          >
            <Archive className="w-4 h-4 text-emerald-300" />
            <span>أرشفة الفواتير المسددة بالكامل تلقائياً ({fullyPaidActiveOrdersCount})</span>
          </button>
        )}
      </div>

      {/* Advanced Search & Control Bar: Search, Filter, New Repair Button */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
        
        <div className="flex flex-wrap items-center justify-between gap-4">
          
          <div className="flex items-center gap-3 flex-1 min-w-[280px]">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-amber-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="بحث فوري برقم اللوحة (أرقام)، رقم الجوال، اسم العميل، أو رقم الفاتورة..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-11 pl-20 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 font-bold focus:outline-none focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20 transition shadow-2xs"
                id="input-search-repairs"
              />
              
              <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-lg transition cursor-pointer"
                    title="مسح البحث"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                {searchTerm && (
                  <span className="bg-amber-100 text-amber-950 font-mono text-[11px] font-black px-2 py-0.5 rounded-md border border-amber-300">
                    {filteredOrders.length} نتيجة
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="w-4 h-4 text-slate-500" />
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:border-amber-500"
                id="select-filter-status"
              >
                <option value="all">كل الحالات التشغيلية ({repairOrders.length})</option>
                <option value="inspection">قيد الفحص والتفكيك</option>
                <option value="waiting_parts">بانتظار قطع الغيار</option>
                <option value="in_progress">قيد الإصلاح والتركيب</option>
                <option value="testing">قيد التجربة والفحص</option>
                <option value="ready">جاهز للتسليم</option>
                <option value="delivered">مكتمل ومسدد</option>
              </select>

              <select
                value={selectedPaymentStatus}
                onChange={(e) => setSelectedPaymentStatus(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:border-amber-500"
                id="select-filter-payment-status"
              >
                <option value="all">جميع حالات الفواتير</option>
                <option value="paid">مدفوعة كلياً (مسدد)</option>
                <option value="partial">مدفوعة جزئياً (مقدم/دفعة)</option>
                <option value="pending">معلقة (غير مدفوعة)</option>
              </select>

              {(searchTerm || selectedStatus !== 'all' || selectedPaymentStatus !== 'all') && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedStatus('all');
                    setSelectedPaymentStatus('all');
                  }}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-2 rounded-xl transition cursor-pointer flex items-center gap-1 border border-rose-200"
                  title="إعادة ضبط الفلاتر"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>تصفير</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setIsVinScannerOpen(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black px-4 py-3 rounded-xl text-xs transition cursor-pointer shadow-md border border-amber-400"
              id="btn-scan-vin-camera"
            >
              <Scan className="w-4 h-4" />
              <span>مسح رمز السيارة بالكاميرا (VIN)</span>
            </button>

            <button
              onClick={() => setIsNewModalOpen(true)}
              className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-3 rounded-xl text-sm transition cursor-pointer shadow-md"
              id="btn-add-new-car-repair"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>تسجيل كرت إصلاح جير جديد</span>
            </button>
          </div>

        </div>

        {/* Quick Search Chips for fast access */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-xs text-slate-500">
          <span className="font-bold text-slate-600 flex items-center gap-1">
            <Tag className="w-3.5 h-3.5 text-amber-500" />
            <span>مقترحات البحث السريع:</span>
          </span>
          {repairOrders.slice(0, 5).map((order) => (
            <button
              key={`chip-${order.id}`}
              type="button"
              onClick={() => setSearchTerm(order.plateNumber)}
              className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] font-bold transition cursor-pointer ${
                searchTerm === order.plateNumber 
                  ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-2xs' 
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-amber-50 hover:text-amber-900 hover:border-amber-300'
              }`}
            >
              اللوحة: {order.plateNumber} ({order.ownerName})
            </button>
          ))}
        </div>

      </div>

      {/* ORDERS CARDS LIST */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 text-slate-500 space-y-2">
            {viewTab === 'archived' ? (
              <>
                <Archive className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-700">لا توجد فواتير مؤرشفة حالياً</h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  يمكنك أرشفة الفواتير المنتهية والمسددة بالكامل من قائمة العمليات الحالية لتنظيف قائمة العمليات وسهولة المتابعة.
                </p>
              </>
            ) : (
              <>
                <Car className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-700">لا توجد طلبات إصلاح نشطة تطابق البحث</h3>
                <p className="text-sm text-slate-500">تأكد من كلمات البحث، أو قم بإلغاء التصفية أو تسجيل كرت إصلاح جديد</p>
              </>
            )}
          </div>
        ) : (
          filteredOrders.map(order => {
            const disc = order.discount || 0;
            const netPrice = order.totalEstimatedCost - disc;
            const totalPaid = order.payments.reduce((sum, p) => sum + p.amount, 0);
            const remaining = Math.max(0, netPrice - totalPaid);
            const initialDep = order.payments.find(p => p.isInitialDeposit) || order.payments[0];

            const formatPaymentMethod = (method?: string) => {
              return getPaymentMethodLabel(method);
            };

            const formatDate = (isoStr: string) => {
              try {
                const d = new Date(isoStr);
                return d.toLocaleString('ar-YE', {
                  year: 'numeric',
                  month: 'numeric',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                });
              } catch {
                return isoStr;
              }
            };

            return (
              <div 
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition p-6 space-y-4"
                id={`order-card-${order.id}`}
              >
                {/* Header Bar */}
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  
                  {/* Car & Owner Info */}
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-black text-lg shadow-md shrink-0">
                      <Car className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="bg-slate-900 text-amber-400 font-mono font-bold px-2 py-0.5 rounded text-xs border border-slate-700" title="1. رقم العميل التسلسلي">
                          رقم العميل: {order.clientSerialNumber || `CUST-${order.id.slice(-4)}`}
                        </span>
                        <h2 className="text-lg font-bold text-slate-900" title="5. نوع وموديل السيارة">
                          {order.carMake} {order.carModel} ({order.carYear})
                        </h2>
                        <span className="bg-amber-100 text-amber-900 font-mono font-bold px-2.5 py-0.5 rounded text-xs border border-amber-300" title="6. رقم اللوحة">
                          لوحة: {order.plateNumber}
                        </span>
                        {getStatusBadge(order.status)}
                        {getPaymentStatusBadge(totalPaid, netPrice)}
                        {order.isArchived && (
                          <span className="bg-slate-800 text-amber-300 font-bold px-2.5 py-0.5 rounded-full text-xs flex items-center gap-1 border border-slate-700">
                            <Archive className="w-3.5 h-3.5 text-amber-400" />
                            <span>مؤرشف في الأرشيف</span>
                          </span>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-2">
                        <span>2. اسم العميل: <strong className="text-slate-900">{order.ownerName}</strong></span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          3. رقم الجوال: <span className="dir-ltr font-mono font-bold text-slate-800">{order.ownerPhone}</span>
                          <a
                            href={getRepairOrderWhatsAppUrl(order, settings)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-600 hover:text-emerald-700 p-0.5 rounded transition"
                            title="إرسال الفاتورة والمديونية عبر واتساب"
                          >
                            <MessageCircle className="w-4 h-4 fill-emerald-100" />
                          </a>
                        </span>
                        <span>•</span>
                        <span>4. تاريخ دخول الورشة: <span className="font-mono text-slate-700 font-bold">{formatDate(order.createdAt)}</span></span>
                        <span>•</span>
                        <span>رقم الكرت: <span className="font-mono text-slate-700">{order.orderNumber}</span></span>
                      </div>
                    </div>
                  </div>

                  {/* Right Status Controller */}
                  <div className="flex items-center gap-2">
                    <select
                      value={order.status}
                      onChange={(e) => updateRepairStatus(order.id, e.target.value as RepairStatus)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                    >
                      <option value="inspection">قيد الفحص والتفكيك</option>
                      <option value="waiting_parts">بانتظار قطع الغيار</option>
                      <option value="in_progress">قيد الإصلاح والتركيب</option>
                      <option value="testing">قيد التجربة والفحص</option>
                      <option value="ready">جاهز للتسليم</option>
                      <option value="delivered">مكتمل ومسدد</option>
                    </select>

                    <button
                      onClick={() => deleteRepairOrder(order.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                      title="حذف الطلب"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                </div>

                {/* 7. Body Details: Type of fault & Services */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-3 text-xs text-slate-700 bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <div>
                    <span className="font-bold text-slate-900 block mb-1">7. نوع الخراب / العطل في السيارة:</span>
                    <p className="text-slate-700 leading-relaxed font-semibold bg-white p-2 rounded-lg border border-slate-200">{order.problemDescription}</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block mb-1">الأعمال والخدمات المتفق عليها:</span>
                    <p className="text-slate-700 leading-relaxed bg-white p-2 rounded-lg border border-slate-200">{order.servicesRequested}</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block mb-1">بيانات الدفع الأولية:</span>
                    <div className="bg-white p-2 rounded-lg border border-slate-200 space-y-1">
                      <p><strong>10. طريقة الدفع:</strong> <span className="text-amber-700 font-bold">{initialDep ? formatPaymentMethod(initialDep.paymentMethod) : 'غير مسجل'}</span></p>
                      <p><strong>11. تاريخ الدفع الأول:</strong> <span className="font-mono text-slate-800">{initialDep ? formatDate(initialDep.date) : 'غير مسجل'}</span></p>
                    </div>
                  </div>
                </div>

                {/* 13 Breakdown Fields Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 bg-slate-900 text-white rounded-xl p-4 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">8. المبلغ المتفق عليه</span>
                    <span className="text-base font-bold font-mono text-amber-300">
                      {order.totalEstimatedCost.toLocaleString('ar-YE')} {settings.currency}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">13. المبلغ المخصوم</span>
                    <span className="text-base font-bold font-mono text-rose-400">
                      {disc > 0 ? `${disc.toLocaleString('ar-YE')} ${settings.currency}` : 'لا يوجد خصم'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">9. اجمالي المقدم (العربون)</span>
                    <span className="text-base font-bold font-mono text-emerald-400">
                      {(initialDep?.amount || 0).toLocaleString('ar-YE')} {settings.currency}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">إجمالي المقبوضات</span>
                    <span className="text-base font-bold font-mono text-emerald-300">
                      {totalPaid.toLocaleString('ar-YE')} {settings.currency}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">12. اجمالي المبلغ المتبقي</span>
                    <span className={`text-base font-black font-mono ${remaining > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                      {remaining > 0 ? `${remaining.toLocaleString('ar-YE')} ${settings.currency}` : '0 (مسدد بالكامل)'}
                    </span>
                  </div>
                </div>

                {/* Financial Footer & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="text-xs text-slate-500">
                    عدد الدفعات المستلمة: <strong className="text-slate-800 font-mono">{order.payments.length} دفعات</strong>
                  </div>

                  {/* Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setHistoryOrder(order)}
                      className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-3 py-2 rounded-xl text-xs transition border border-slate-300 cursor-pointer"
                      title="عرض تاريخ الأرشيف ومن قام بالتعديل"
                    >
                      <History className="w-3.5 h-3.5 text-amber-600" />
                      <span>سجل التعديلات ({order.history?.length || 1})</span>
                    </button>

                    <button
                      onClick={() => setEditingOrder(order)}
                      className="flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold px-3 py-2 rounded-xl text-xs transition border border-amber-300 cursor-pointer"
                      title="تعديل كافة بيانات كرت الصيانة والمبالغ"
                    >
                      <Edit className="w-3.5 h-3.5 text-amber-700" />
                      <span>تعديل الكرت</span>
                    </button>

                    {remaining > 0 && (
                      <button
                        onClick={() => {
                          setPaymentModalOrder(order);
                          setPaymentAmount(remaining.toString());
                        }}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs transition shadow-xs cursor-pointer"
                        id={`btn-pay-remaining-${order.id}`}
                      >
                        <DollarSign className="w-4 h-4" />
                        <span>إدخال دفع / تسديد المتبقي ({remaining} {settings.currency})</span>
                      </button>
                    )}

                    <button
                      onClick={() => onOpenInvoice(order)}
                      className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
                      id={`btn-invoice-${order.id}`}
                    >
                      <Receipt className="w-4 h-4" />
                      <span>عرض وطباعة الفاتورة</span>
                    </button>

                    {order.isArchived ? (
                      <button
                        onClick={() => toggleArchiveOrder(order.id)}
                        className="flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold px-3.5 py-2 rounded-xl text-xs transition border border-amber-300 cursor-pointer"
                        title="إلغاء أرشفة الفاتورة وإعادتها إلى قائمة العمليات الحالية"
                        id={`btn-unarchive-${order.id}`}
                      >
                        <Archive className="w-4 h-4 text-amber-800" />
                        <span>إلغاء الأرشفة (استعادة)</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => toggleArchiveOrder(order.id)}
                        className={`flex items-center gap-1.5 font-bold px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${
                          remaining === 0 || order.status === 'delivered'
                            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border border-emerald-300 shadow-2xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300'
                        }`}
                        title="نقل الفاتورة إلى سجل الأرشيف النهائي"
                        id={`btn-archive-${order.id}`}
                      >
                        <Archive className="w-4 h-4 text-amber-700" />
                        <span>أرشفة الفاتورة</span>
                      </button>
                    )}

                    <a
                      href={getRepairOrderWhatsAppUrl(order, settings)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs transition cursor-pointer shadow-xs border border-emerald-500"
                      id={`btn-whatsapp-${order.id}`}
                      title="إرسال تفاصيل الفاتورة ومبلغ المديونية المتبقي للعميل عبر واتساب"
                    >
                      <MessageCircle className="w-4 h-4 fill-emerald-100" />
                      <span>إرسال عبر واتساب</span>
                    </a>
                  </div>

                </div>

              </div>
            );
          })
        )}
      </div>

      {/* MODAL 1: NEW REPAIR ORDER ENTRY */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-8 overflow-hidden border border-slate-200">
            
            <div className="bg-slate-900 text-white p-6 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Car className="w-6 h-6 text-amber-400" />
                <h2 className="text-xl font-bold">تسجيل كرت جديد - إدخال كافة البيانات الـ 13 المطلوبة</h2>
              </div>
              <button 
                onClick={() => setIsNewModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              
              {/* Section 1: Client & Entry Info */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
                  <span>1. بيانات العميل وتاريخ دخول الورشة</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">1. رقم العميل التسلسلي</label>
                    <input
                      type="text"
                      placeholder="تلقائي: CUST-1005"
                      value={formData.clientSerialNumber}
                      onChange={e => setFormData({ ...formData, clientSerialNumber: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">2. اسم العميل *</label>
                    <input
                      type="text"
                      required
                      placeholder="أدخل اسم مالك السيارة"
                      value={formData.ownerName}
                      onChange={e => setFormData({ ...formData, ownerName: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">3. رقم جوال العميل *</label>
                    <input
                      type="text"
                      required
                      placeholder="770000000"
                      value={formData.ownerPhone}
                      onChange={e => setFormData({ ...formData, ownerPhone: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left focus:border-amber-500 dir-ltr"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">4. تاريخ ووقت الدخول *</label>
                    <input
                      type="datetime-local"
                      required
                      value={formData.createdAt}
                      onChange={e => setFormData({ ...formData, createdAt: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-700 font-bold mb-1">5. موعد الاستلام المتوقع</label>
                    <input
                      type="date"
                      value={formData.expectedDeliveryDate}
                      onChange={e => setFormData({ ...formData, expectedDeliveryDate: e.target.value })}
                      className="w-full p-2.5 bg-amber-500/10 border border-amber-500/30 text-amber-950 font-bold rounded-xl font-mono focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Car & Transmission Specs */}
              <div>
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-4">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <span>2. بيانات السيارة ونوع الجير ورقم اللوحة</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsVinScannerOpen(true)}
                    className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 px-3 py-1.5 rounded-xl font-black text-xs transition cursor-pointer shadow-2xs"
                  >
                    <Scan className="w-4 h-4" />
                    <span>مسح شاسيه السيارة (VIN) بالكاميرا</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">الماركة *</label>
                    <select
                      value={formData.carMake}
                      onChange={e => setFormData({ ...formData, carMake: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-500"
                    >
                      <option value="تويوتا">تويوتا</option>
                      <option value="لكزس">لكزس</option>
                      <option value="نيسان">نيسان</option>
                      <option value="هوندا">هوندا</option>
                      <option value="أودي">أودي</option>
                      <option value="مرسيدس">مرسيدس</option>
                      <option value="بي إم دبليو">بي إم دبليو</option>
                      <option value="شفروليه">شفروليه</option>
                      <option value="فورد">فورد</option>
                      <option value="جيمس">جيمس</option>
                      <option value="هيونداي">هيونداي</option>
                      <option value="كيا">كيا</option>
                      <option value="أخرى">ماركة أخرى</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">5. موديل السيارة *</label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: كامري GLX"
                      value={formData.carModel}
                      onChange={e => setFormData({ ...formData, carModel: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">سنة الصنع</label>
                    <input
                      type="number"
                      value={formData.carYear}
                      onChange={e => setFormData({ ...formData, carYear: Number(e.target.value) })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">6. رقم اللوحة الخاصة بالسيارة (أرقام فقط) *</label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: 45892"
                      value={formData.plateNumber}
                      onChange={e => setFormData({ ...formData, plateNumber: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs mt-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">نوع ناقل الحركة (الجير) *</label>
                    <select
                      value={formData.transmissionType}
                      onChange={e => setFormData({ ...formData, transmissionType: e.target.value as TransmissionType })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-500 font-semibold"
                    >
                      <option value="automatic">أوتوماتيكي</option>
                      <option value="manual">يدوي</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">رقم الهيكل / VIN (اختياري)</label>
                    <input
                      type="text"
                      placeholder="JTD..."
                      value={formData.chassisNumber}
                      onChange={e => setFormData({ ...formData, chassisNumber: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Problem & Services */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
                  <span>3. تفاصيل العطل والخدمات المطلوبة</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">7. نوع الخراب او العطل في السيارة *</label>
                    {!isCustomProblem ? (
                      <select
                        value={formData.problemDescription}
                        onChange={e => {
                          if (e.target.value === '__add_new__') {
                            setIsCustomProblem(true);
                            setCustomProblemText('');
                          } else {
                            setFormData({ ...formData, problemDescription: e.target.value });
                          }
                        }}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:border-amber-500"
                      >
                        {problemTypes.map((pType, idx) => (
                          <option key={`ptype-${idx}-${pType}`} value={pType}>{pType}</option>
                        ))}
                        {!problemTypes.includes(formData.problemDescription) && formData.problemDescription && (
                          <option key={`ptype-custom-${formData.problemDescription}`} value={formData.problemDescription}>{formData.problemDescription}</option>
                        )}
                        <option key="ptype-add-new-option" value="__add_new__">+ إضافة بند عطل جديد...</option>
                      </select>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          placeholder="اكتب العطل الجديد هنا..."
                          value={customProblemText}
                          onChange={e => setCustomProblemText(e.target.value)}
                          className="w-full p-2.5 bg-amber-50 border border-amber-300 rounded-xl font-bold focus:border-amber-500"
                        />
                        <button
                          type="button"
                          onClick={() => setIsCustomProblem(false)}
                          className="text-xs text-slate-500 hover:text-slate-800 underline shrink-0"
                        >
                          إلغاء
                        </button>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">الأعمال والخدمات المطلوبة</label>
                    <textarea
                      rows={2}
                      placeholder="توضيب جير كامل، استبدال طقم كلتشات، تغيير فلتر وزيت أصلي..."
                      value={formData.servicesRequested}
                      onChange={e => setFormData({ ...formData, servicesRequested: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Financials & Payments (All financial fields 8, 9, 10, 11, 12, 13) */}
              <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200 space-y-4">
                <h3 className="text-sm font-black text-amber-900 flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-amber-600" />
                  <span>4. البيانات المالية كاملة (الحقول المالية من 8 إلى 13)</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div>
                    <label className="block text-amber-950 font-bold mb-1">8. اجمالي المبلغ المتفق عليه للاصلاح *</label>
                    <div className="relative">
                      <input
                        type="number"
                        required
                        placeholder="مثال: 4500"
                        value={formData.totalEstimatedCost}
                        onChange={e => setFormData({ ...formData, totalEstimatedCost: e.target.value })}
                        className="w-full p-2.5 bg-white border border-amber-300 rounded-xl font-bold font-mono text-slate-900 focus:border-amber-500"
                      />
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold">{settings.currency}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-amber-950 font-bold mb-1">13. اجمالي المبلغ المخصوم (الخصميات)</label>
                    <div className="relative">
                      <input
                        type="number"
                        placeholder="0"
                        value={formData.discount}
                        onChange={e => setFormData({ ...formData, discount: e.target.value })}
                        className="w-full p-2.5 bg-white border border-amber-300 rounded-xl font-bold font-mono text-rose-600 focus:border-amber-500"
                      />
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold">{settings.currency}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-amber-950 font-bold mb-1">9. اجمالي المبلغ المقدم (العربون) *</label>
                    <div className="relative">
                      <input
                        type="number"
                        placeholder="مثال: 2000"
                        value={formData.initialDeposit}
                        onChange={e => setFormData({ ...formData, initialDeposit: e.target.value })}
                        className="w-full p-2.5 bg-white border border-amber-300 rounded-xl font-bold font-mono text-emerald-700 focus:border-amber-500"
                      />
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold">{settings.currency}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-amber-950 font-bold mb-1">10. طريقة الدفع *</label>
                    {!isCustomPaymentNewOrder ? (
                      <select
                        value={formData.paymentMethod}
                        onChange={e => {
                          if (e.target.value === '__add_new__') {
                            setIsCustomPaymentNewOrder(true);
                            setCustomPaymentNewOrderText('');
                          } else {
                            setFormData({ ...formData, paymentMethod: e.target.value });
                          }
                        }}
                        className="w-full p-2.5 bg-white border border-amber-300 rounded-xl font-bold text-slate-900 focus:border-amber-500"
                      >
                        {paymentMethods.map((pm, idx) => (
                          <option key={`pm-create-${pm}-${idx}`} value={pm}>{getPaymentMethodLabel(pm)}</option>
                        ))}
                        {!paymentMethods.includes(formData.paymentMethod) && formData.paymentMethod && (
                          <option key={`pm-create-custom-${formData.paymentMethod}`} value={formData.paymentMethod}>{getPaymentMethodLabel(formData.paymentMethod)}</option>
                        )}
                        <option key="pm-create-add-option" value="__add_new__">+ إضافة طريقة دفع جديدة...</option>
                      </select>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          placeholder="اكتب طريقة الدفع الجديدة..."
                          value={customPaymentNewOrderText}
                          onChange={e => setCustomPaymentNewOrderText(e.target.value)}
                          className="w-full p-2.5 bg-white border border-amber-400 rounded-xl font-bold text-slate-900 focus:border-amber-500"
                        />
                        <button
                          type="button"
                          onClick={() => setIsCustomPaymentNewOrder(false)}
                          className="text-xs text-amber-900 underline shrink-0 font-bold"
                        >
                          إلغاء
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Calculated Auto Preview of 12. Remaining Balance and 11. Payment date */}
                <div className="bg-white p-3 rounded-xl border border-amber-200 flex flex-wrap items-center justify-between text-xs gap-3">
                  <div>
                    <span className="text-slate-500 block">11. تاريخ الدفع المقيد:</span>
                    <span className="font-mono font-bold text-slate-800">{new Date(formData.createdAt).toLocaleString('ar-SA')}</span>
                  </div>
                  <div>
                    <span className="text-amber-950 font-bold block">12. اجمالي المبلغ المتبقي المستحق:</span>
                    <span className="text-base font-black text-rose-700 font-mono">
                      {Math.max(0, ((parseFloat(formData.totalEstimatedCost) || 0) - (parseFloat(formData.discount) || 0)) - (parseFloat(formData.initialDeposit) || 0)).toLocaleString('ar-SA')} {settings.currency}
                    </span>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-black px-6 py-2.5 rounded-xl text-xs transition shadow-md cursor-pointer"
                  id="btn-save-repair-order"
                >
                  <Receipt className="w-4 h-4" />
                  <span>حفظ وإصدار الفاتورة فوراً</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* MODAL 2: ADD REMAINING PAYMENT */}
      {paymentModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
            
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">إدخال دفعة جديدة / تسديد المتبقي</h3>
              </div>
              <button onClick={() => setPaymentModalOrder(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddPaymentSubmit} className="p-5 space-y-4 text-xs">
              
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <p className="font-bold text-slate-900">{paymentModalOrder.carMake} {paymentModalOrder.carModel} ({paymentModalOrder.plateNumber})</p>
                <p className="text-slate-600 mt-1">مالك السيارة: {paymentModalOrder.ownerName}</p>
                <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-200 font-mono">
                  <span className="text-slate-500">المبلغ المتبقي المسجل:</span>
                  <span className="font-bold text-rose-600">
                    {Math.max(0, (paymentModalOrder.totalEstimatedCost - (paymentModalOrder.discount || 0)) - paymentModalOrder.payments.reduce((s, p) => s + p.amount, 0))} {settings.currency}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">المبلغ المدفوع حديثاً *</label>
                <input
                  type="number"
                  required
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 text-sm focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">طريقة الدفع *</label>
                {!isAddingCustomPaymentModal ? (
                  <select
                    value={paymentMethod}
                    onChange={e => {
                      if (e.target.value === '__add_new__') {
                        setIsAddingCustomPaymentModal(true);
                        setNewCustomPaymentMethodModal('');
                      } else {
                        setPaymentMethod(e.target.value);
                      }
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    {paymentMethods.map((pm, idx) => (
                      <option key={`pm-modal-${pm}-${idx}`} value={pm}>{getPaymentMethodLabel(pm)}</option>
                    ))}
                    {!paymentMethods.includes(paymentMethod) && paymentMethod && (
                      <option key={`pm-modal-custom-${paymentMethod}`} value={paymentMethod}>{getPaymentMethodLabel(paymentMethod)}</option>
                    )}
                    <option key="pm-modal-add-option" value="__add_new__">+ إضافة طريقة دفع جديدة...</option>
                  </select>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      placeholder="اكتب طريقة الدفع الجديدة..."
                      value={newCustomPaymentMethodModal}
                      onChange={e => setNewCustomPaymentMethodModal(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setIsAddingCustomPaymentModal(false)}
                      className="text-xs text-slate-500 underline shrink-0 font-bold"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">ملاحظات على الدفعة الحديثة</label>
                <input
                  type="text"
                  placeholder="مثال: تسديد متبقي الحساب عند استلام السيارة"
                  value={paymentNotes}
                  onChange={e => setPaymentNotes(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setPaymentModalOrder(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2 rounded-xl shadow-md flex items-center gap-1.5"
                  id="btn-confirm-payment"
                >
                  <Receipt className="w-4 h-4" />
                  <span>حفظ الفاتورة بالدفعة المحدثة</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* MODAL 3: EDIT REPAIR ORDER */}
      <EditRepairOrderModal
        order={editingOrder}
        isOpen={!!editingOrder}
        onClose={() => setEditingOrder(null)}
      />

      {/* MODAL 4: AUDIT LOG & HISTORY */}
      <RecordHistoryModal
        isOpen={!!historyOrder}
        onClose={() => setHistoryOrder(null)}
        title="كرت صيانة جير رقم"
        itemNumberOrName={historyOrder?.orderNumber || ''}
        history={historyOrder?.history || []}
      />

      {/* MODAL 5: VIN & CAR CAMERA SCANNER */}
      <VinScannerModal
        isOpen={isVinScannerOpen}
        onClose={() => setIsVinScannerOpen(false)}
        onApply={handleVinScannerApply}
      />

    </div>
  );
};
