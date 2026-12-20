import React, { useState } from 'react';
import { useWorkshop } from '../../context/WorkshopContext';
import { InventoryItem, PartCategory, SalesTransaction, PaymentMethod, SaleItem } from '../../types';
import { RecordHistoryModal } from '../RecordHistoryModal';
import { 
  ShoppingBag, Plus, Search, Filter, ShoppingCart, DollarSign, Package, 
  Trash2, Edit, AlertCircle, CheckCircle2, Receipt, ArrowRight, Minus, History, MessageCircle 
} from 'lucide-react';
import { getSaleWhatsAppUrl } from '../../utils/whatsapp';

interface SalesTabProps {
  onOpenSaleReceipt: (sale: SalesTransaction, autoShowSharePrompt?: boolean) => void;
}

export const SalesTab: React.FC<SalesTabProps> = ({ onOpenSaleReceipt }) => {
  const { 
    inventory, addInventoryItem, updateInventoryItem, deleteInventoryItem, 
    salesTransactions, processSale, settings, paymentMethods, addPaymentMethod, getPaymentMethodLabel
  } = useWorkshop();

  const [activeSubTab, setActiveSubTab] = useState<'pos' | 'inventory' | 'history'>('pos');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // POS CART STATE
  const [cart, setCart] = useState<{ item: InventoryItem; quantity: number }[]>([]);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [discount, setDiscount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<string>('كاش');
  const [isCustomPayment, setIsCustomPayment] = useState(false);
  const [customPaymentText, setCustomPaymentText] = useState('');

  // MODAL STATES
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [historyItem, setHistoryItem] = useState<InventoryItem | null>(null);
  const [itemForm, setItemForm] = useState({
    code: '',
    name: '',
    category: 'oils' as PartCategory,
    costPrice: '',
    sellingPrice: '',
    quantity: '',
    minQuantity: '5',
    location: '',
    notes: ''
  });

  // Cart operations
  const addToCart = (item: InventoryItem) => {
    if (item.quantity <= 0) {
      alert('القطعة / الزيت نفد من المخزون حالياً!');
      return;
    }
    setCart(prev => {
      const existing = prev.find(i => i.item.id === item.id);
      if (existing) {
        if (existing.quantity >= item.quantity) {
          alert('وصلت للحد الأقصى للكمية المتاحة بالمخزون');
          return prev;
        }
        return prev.map(i => i.item.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const updateCartQuantity = (itemId: string, delta: number) => {
    setCart(prev => prev.map(cartItem => {
      if (cartItem.item.id !== itemId) return cartItem;
      const newQty = cartItem.quantity + delta;
      if (newQty > cartItem.item.quantity) {
        alert('الكمية المطلوبة غير متوفرة بالمخزون');
        return cartItem;
      }
      return newQty > 0 ? { ...cartItem, quantity: newQty } : null;
    }).filter(Boolean) as { item: InventoryItem; quantity: number }[]);
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => prev.filter(i => i.item.id !== itemId));
  };

  // Cart Totals
  const subtotal = cart.reduce((sum, i) => sum + (i.item.sellingPrice * i.quantity), 0);
  const discountVal = parseFloat(discount) || 0;
  const totalAmount = Math.max(0, subtotal - discountVal);

  // Complete POS Sale
  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('السلة فارغة! اختر أصنافاً أولاً للبيع');
      return;
    }

    const finalPayMethod = isCustomPayment && customPaymentText.trim()
      ? customPaymentText.trim()
      : paymentMethod;

    if (isCustomPayment && customPaymentText.trim()) {
      addPaymentMethod(customPaymentText.trim());
    }

    const saleItems: SaleItem[] = cart.map(c => ({
      itemId: c.item.id,
      itemName: c.item.name,
      itemCode: c.item.code,
      quantity: c.quantity,
      unitPrice: c.item.sellingPrice,
      totalPrice: c.item.sellingPrice * c.quantity
    }));

    const createdSale = processSale({
      date: new Date().toISOString(),
      clientName: clientName || 'عميل نقدي',
      clientPhone,
      items: saleItems,
      subtotal,
      discount: discountVal,
      totalAmount,
      paymentMethod: finalPayMethod
    });

    // Reset Cart
    setCart([]);
    setClientName('');
    setClientPhone('');
    setDiscount('0');
    setIsCustomPayment(false);
    setCustomPaymentText('');

    // Open Printable Receipt with live PDF share prompt
    onOpenSaleReceipt(createdSale, true);
  };

  // Add Inventory Item Submit
  const handleAddItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.name || !itemForm.sellingPrice) return;

    addInventoryItem({
      code: itemForm.code || `SKU-${Math.floor(Math.random() * 9000 + 1000)}`,
      name: itemForm.name,
      category: itemForm.category,
      costPrice: parseFloat(itemForm.costPrice) || 0,
      sellingPrice: parseFloat(itemForm.sellingPrice) || 0,
      quantity: parseInt(itemForm.quantity) || 0,
      minQuantity: parseInt(itemForm.minQuantity) || 5,
      location: itemForm.location,
      notes: itemForm.notes
    });

    setIsAddItemOpen(false);
    setItemForm({
      code: '',
      name: '',
      category: 'oils',
      costPrice: '',
      sellingPrice: '',
      quantity: '',
      minQuantity: '5',
      location: '',
      notes: ''
    });
  };

  const getCategoryLabel = (cat: PartCategory) => {
    switch (cat) {
      case 'oils': return 'زيوت جيرات وتخاليق';
      case 'filters': return 'فلاتر جير';
      case 'clutches': return 'كلتشات وأطقم احتكاك';
      case 'mechatronics': return 'مكاترونيك وحساسات';
      case 'gaskets': return 'أطقم وجوه وجلب';
      case 'torque_converter': return 'طنجرة العزم';
      case 'spare_parts': return 'قطع غيار متنوعة';
    }
  };

  // Filter Catalog
  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.name.includes(searchTerm) || item.code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">

      {/* Header Subtabs */}
      <div className="bg-white rounded-2xl p-2 shadow-sm border border-slate-200 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('pos')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'pos' 
                ? 'bg-amber-500 text-slate-950 shadow-sm' 
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>نقطة بيع قطع الغيار والزيوت المباشرة (POS)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('inventory')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'inventory' 
                ? 'bg-amber-500 text-slate-950 shadow-sm' 
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>كتالوج ودليل المخزون الأصلي ({inventory.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('history')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'history' 
                ? 'bg-amber-500 text-slate-950 shadow-sm' 
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>سجل فواتير المبيعات المباشرة ({salesTransactions.length})</span>
          </button>
        </div>

        {activeSubTab === 'inventory' && (
          <button
            onClick={() => setIsAddItemOpen(true)}
            className="flex items-center gap-2 bg-slate-900 text-amber-400 font-bold px-4 py-2.5 rounded-xl text-xs shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة صنف / زيت جديد للمخزون</span>
          </button>
        )}
      </div>

      {/* SUBTAB 1: POS CASHIER */}
      {activeSubTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Catalog Selection Grid (8 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="بحث في اسم القطعة، الماركة، أو رمز الكود..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
              >
                <option value="all">كافة الأصناف</option>
                <option value="oils">زيوت جيرات</option>
                <option value="filters">فلاتر جير</option>
                <option value="clutches">كلتشات</option>
                <option value="mechatronics">مكاترونيك</option>
                <option value="spare_parts">قطع غيار متنوعة</option>
              </select>
            </div>

            {/* Catalog Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[600px] overflow-y-auto p-1">
              {filteredInventory.map(item => (
                <button
                  key={item.id}
                  onClick={() => addToCart(item)}
                  disabled={item.quantity <= 0}
                  className={`text-right p-3 rounded-xl border transition flex flex-col justify-between cursor-pointer ${
                    item.quantity <= 0 
                      ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed' 
                      : 'bg-slate-50 border-slate-200 hover:border-amber-500 hover:shadow-md'
                  }`}
                >
                  <div>
                    <span className="font-mono text-[10px] text-slate-400 block">{item.code}</span>
                    <h4 className="font-bold text-slate-900 text-xs mt-0.5 line-clamp-2">{item.name}</h4>
                  </div>
                  
                  <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between">
                    <span className="font-black text-amber-700 font-mono text-xs">{item.sellingPrice} {settings.currency}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      item.quantity <= 3 ? 'bg-rose-100 text-rose-800' : 'bg-slate-200 text-slate-700'
                    }`}>
                      المتبقي: {item.quantity}
                    </span>
                  </div>
                </button>
              ))}
            </div>

          </div>

          {/* Cart & Checkout Panel (5 Cols) */}
          <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-xl space-y-4 sticky top-24">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-base">سلة الفاتورة والمبيعات</h3>
              </div>
              <span className="bg-amber-500/20 text-amber-400 font-mono font-bold text-xs px-2.5 py-0.5 rounded-full border border-amber-500/30">
                {cart.length} أصناف
              </span>
            </div>

            {/* Cart Items list */}
            <div className="space-y-2 max-h-[250px] overflow-y-auto text-xs pr-1">
              {cart.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Package className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                  <p>انقر على الأصناف من الكتالوج لإضافتها للمبيعات</p>
                </div>
              ) : (
                cart.map(c => (
                  <div key={c.item.id} className="bg-slate-800/80 p-3 rounded-xl flex items-center justify-between gap-2 border border-slate-700/60">
                    <div className="flex-1">
                      <h5 className="font-bold text-white text-xs">{c.item.name}</h5>
                      <span className="text-[10px] text-amber-400 font-mono">{c.item.sellingPrice} {settings.currency} × {c.quantity}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button 
                        onClick={() => updateCartQuantity(c.item.id, -1)}
                        className="w-6 h-6 bg-slate-700 hover:bg-slate-600 text-white rounded flex items-center justify-center font-bold"
                      >
                        -
                      </button>
                      <span className="font-bold font-mono text-xs w-4 text-center">{c.quantity}</span>
                      <button 
                        onClick={() => updateCartQuantity(c.item.id, 1)}
                        className="w-6 h-6 bg-slate-700 hover:bg-slate-600 text-white rounded flex items-center justify-center font-bold"
                      >
                        +
                      </button>
                      <button 
                        onClick={() => removeFromCart(c.item.id)}
                        className="text-rose-400 hover:text-rose-300 mr-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Client & Payment Info Form */}
            <form onSubmit={handleCheckout} className="space-y-3 pt-3 border-t border-slate-800 text-xs">
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">اسم العميل / الورشة</label>
                  <input
                    type="text"
                    placeholder="عميل نقدي"
                    value={clientName}
                    onChange={e => setClientName(e.target.value)}
                    className="w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">رقم الجوال</label>
                  <input
                    type="text"
                    placeholder="770000000"
                    value={clientPhone}
                    onChange={e => setClientPhone(e.target.value)}
                    className="w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-xs font-mono dir-ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">طريقة الدفع</label>
                  {!isCustomPayment ? (
                    <select
                      value={paymentMethod}
                      onChange={e => {
                        if (e.target.value === '__add_new__') {
                          setIsCustomPayment(true);
                          setCustomPaymentText('');
                        } else {
                          setPaymentMethod(e.target.value);
                        }
                      }}
                      className="w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-xs font-bold"
                    >
                      {paymentMethods.map((pm, idx) => (
                        <option key={`sales-pm-${pm}-${idx}`} value={pm}>{getPaymentMethodLabel(pm)}</option>
                      ))}
                      <option key="sales-pm-add-option" value="__add_new__">+ إضافة طريقة جديدة...</option>
                    </select>
                  ) : (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        required
                        placeholder="طريقة الدفع..."
                        value={customPaymentText}
                        onChange={e => setCustomPaymentText(e.target.value)}
                        className="w-full p-2 bg-slate-800 border border-amber-500 rounded-lg text-white text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => setIsCustomPayment(false)}
                        className="text-[10px] text-amber-400 hover:underline shrink-0"
                      >
                        إلغاء
                      </button>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">الخصم ({settings.currency})</label>
                  <input
                    type="number"
                    value={discount}
                    onChange={e => setDiscount(e.target.value)}
                    className="w-full p-2 bg-slate-800 border border-slate-700 rounded-lg text-amber-400 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              {/* Totals */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1 font-mono">
                <div className="flex justify-between text-slate-400">
                  <span>المجموع الفرعي:</span>
                  <span>{subtotal.toLocaleString('ar-SA')} {settings.currency}</span>
                </div>
                <div className="flex justify-between text-2xl font-black text-emerald-400 pt-2 border-t border-slate-800">
                  <span className="text-sm font-sans font-bold text-white">إجمالي الفاتورة:</span>
                  <span>{totalAmount.toLocaleString('ar-SA')} {settings.currency}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={cart.length === 0}
                className="w-full py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-black rounded-xl transition shadow-lg flex items-center justify-center gap-2 cursor-pointer text-sm"
                id="btn-complete-sale"
              >
                <Receipt className="w-4 h-4" />
                <span>إتمام البيع وطباعة الفاتورة</span>
              </button>

            </form>

          </div>

        </div>
      )}

      {/* SUBTAB 2: INVENTORY CATALOG */}
      {activeSubTab === 'inventory' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="بحث في اسم القطعة أو الكود..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
            >
              <option value="all">كافة التصنيفات</option>
              <option value="oils">زيوت جيرات</option>
              <option value="filters">فلاتر جير</option>
              <option value="clutches">كلتشات</option>
              <option value="mechatronics">مكاترونيك</option>
              <option value="spare_parts">قطع غيار متنوعة</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-4">رمز SKU</th>
                  <th className="p-4">اسم القطعة / الزيت</th>
                  <th className="p-4">التصنيف</th>
                  <th className="p-4 text-left">سعر التكلفة</th>
                  <th className="p-4 text-left">سعر البيع</th>
                  <th className="p-4 text-center">الكمية بالمخزن</th>
                  <th className="p-4">الموقع / الرف</th>
                  <th className="p-4 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {filteredInventory.map((item) => {
                  const isLow = item.quantity <= item.minQuantity;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition">
                      <td className="p-4 font-mono font-bold text-slate-500">{item.code}</td>
                      <td className="p-4 font-bold text-slate-900">{item.name}</td>
                      <td className="p-4">
                        <span className="bg-slate-100 text-slate-800 font-bold px-2.5 py-1 rounded text-[11px]">
                          {getCategoryLabel(item.category)}
                        </span>
                      </td>
                      <td className="p-4 text-left font-mono text-slate-600">{item.costPrice} {settings.currency}</td>
                      <td className="p-4 text-left font-mono font-bold text-amber-700 text-sm">{item.sellingPrice} {settings.currency}</td>
                      <td className="p-4 text-center font-bold">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-black ${
                          isLow ? 'bg-rose-100 text-rose-800 border border-rose-300' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {item.quantity} {isLow && '⚠️ تنبيه نقص'}
                        </span>
                      </td>
                      <td className="p-4 text-slate-600">{item.location || '-'}</td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setHistoryItem(item)}
                            className="p-1.5 text-slate-400 hover:text-amber-600 rounded-lg transition"
                            title="سجل التعديلات والأرشيف"
                          >
                            <History className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteInventoryItem(item.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition"
                            title="حذف القطعة"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* SUBTAB 3: SALES HISTORY */}
      {activeSubTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
            <h3 className="font-bold text-slate-900 text-sm">سجل فواتير مبيعات الزيوت والقطع المباشرة</h3>
            <span className="text-xs text-slate-500">إجمالي الفواتير: {salesTransactions.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-4">رقم الفاتورة</th>
                  <th className="p-4">التاريخ والوقت</th>
                  <th className="p-4">العميل</th>
                  <th className="p-4">عدد الأصناف</th>
                  <th className="p-4">طريقة الدفع</th>
                  <th className="p-4 text-left">إجمالي الفاتورة</th>
                  <th className="p-4 text-center">الفاتورة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {salesTransactions.map(sale => (
                  <tr key={sale.id} className="hover:bg-slate-50 transition">
                    <td className="p-4 font-mono font-bold text-amber-700">{sale.invoiceNumber}</td>
                    <td className="p-4 font-mono text-slate-500">{new Date(sale.date).toLocaleString('ar-SA')}</td>
                    <td className="p-4 font-bold text-slate-900">{sale.clientName || 'عميل نقدي'}</td>
                    <td className="p-4">{sale.items.length} أصناف</td>
                    <td className="p-4">
                      {getPaymentMethodLabel(sale.paymentMethod)}
                    </td>
                    <td className="p-4 text-left font-mono font-black text-slate-900 text-sm">
                      {sale.totalAmount.toLocaleString('ar-SA')} {settings.currency}
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => onOpenSaleReceipt(sale)}
                          className="bg-slate-900 text-amber-400 font-bold px-3 py-1.5 rounded-lg text-xs hover:bg-slate-800"
                        >
                          معاينة وطباعة
                        </button>
                        <a
                          href={getSaleWhatsAppUrl(sale, settings)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 shadow-xs"
                          title="إرسال فاتورة المبيعات عبر واتساب"
                        >
                          <MessageCircle className="w-3.5 h-3.5 fill-emerald-100" />
                          <span>واتساب</span>
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: ADD ITEM TO INVENTORY */}
      {isAddItemOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Package className="w-5 h-5 text-amber-400" />
                إضافة صنف / زيت جديد للمخزن
              </h3>
              <button onClick={() => setIsAddItemOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddItemSubmit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">كود SKU / رمز القطعة</label>
                  <input
                    type="text"
                    placeholder="OIL-TOY-CVT"
                    value={itemForm.code}
                    onChange={e => setItemForm({ ...itemForm, code: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">التصنيف *</label>
                  <select
                    value={itemForm.category}
                    onChange={e => setItemForm({ ...itemForm, category: e.target.value as PartCategory })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="oils">زيوت جيرات وتخاليق</option>
                    <option value="filters">فلاتر جير</option>
                    <option value="clutches">كلتشات وأطقم احتكاك</option>
                    <option value="mechatronics">مكاترونيك وحساسات</option>
                    <option value="gaskets">أطقم وجوه وجلب</option>
                    <option value="torque_converter">طنجرة العزم</option>
                    <option value="spare_parts">قطع غيار متنوعة</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">اسم الصنف أو الزيت كاملاً *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: زيت جير تويوتا أصلي CVT FE"
                  value={itemForm.name}
                  onChange={e => setItemForm({ ...itemForm, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">سعر التكلفة (شراء) *</label>
                  <input
                    type="number"
                    required
                    placeholder="120"
                    value={itemForm.costPrice}
                    onChange={e => setItemForm({ ...itemForm, costPrice: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">سعر البيع للعميل *</label>
                  <input
                    type="number"
                    required
                    placeholder="180"
                    value={itemForm.sellingPrice}
                    onChange={e => setItemForm({ ...itemForm, sellingPrice: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-amber-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">الكمية الابتدائية *</label>
                  <input
                    type="number"
                    required
                    placeholder="20"
                    value={itemForm.quantity}
                    onChange={e => setItemForm({ ...itemForm, quantity: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">مكان الرف / المستودع</label>
                  <input
                    type="text"
                    placeholder="رف A-1"
                    value={itemForm.location}
                    onChange={e => setItemForm({ ...itemForm, location: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddItemOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-slate-900 text-amber-400 font-bold px-5 py-2 rounded-xl shadow-md"
                >
                  إضافة للمخزن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RECORD HISTORY */}
      <RecordHistoryModal
        isOpen={!!historyItem}
        onClose={() => setHistoryItem(null)}
        title="صنف المخزون"
        itemNumberOrName={historyItem?.name || ''}
        history={historyItem?.history || []}
      />

    </div>
  );
};
