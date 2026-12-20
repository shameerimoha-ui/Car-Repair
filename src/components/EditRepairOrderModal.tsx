import React, { useState, useEffect } from 'react';
import { RepairOrder, TransmissionType, PaymentMethod } from '../types';
import { useWorkshop } from '../context/WorkshopContext';
import { VinScannerModal, ScannedVehicleResult } from './VinScannerModal';
import { Edit, X, Save, Car, DollarSign, User, Scan } from 'lucide-react';

interface EditRepairOrderModalProps {
  order: RepairOrder | null;
  isOpen: boolean;
  onClose: () => void;
}

export const EditRepairOrderModal: React.FC<EditRepairOrderModalProps> = ({
  order,
  isOpen,
  onClose
}) => {
  const { updateRepairOrder, settings, problemTypes, addProblemType } = useWorkshop();

  const [isCustomProblem, setIsCustomProblem] = useState(false);
  const [customProblemText, setCustomProblemText] = useState('');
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
  };

  const [formData, setFormData] = useState({
    ownerName: '',
    ownerPhone: '',
    ownerIdNumber: '',
    carMake: 'تويوتا',
    carModel: '',
    carYear: new Date().getFullYear(),
    plateNumber: '',
    chassisNumber: '',
    transmissionType: 'automatic' as TransmissionType,
    problemDescription: '',
    servicesRequested: '',
    assignedTechnician: '',
    totalEstimatedCost: '',
    discount: '0',
    expectedDeliveryDate: '',
    notes: '',
    performedBy: 'مدير الورشة',
    editReason: ''
  });

  useEffect(() => {
    if (order) {
      setFormData({
        ownerName: order.ownerName || '',
        ownerPhone: order.ownerPhone || '',
        ownerIdNumber: order.ownerIdNumber || '',
        carMake: order.carMake || 'تويوتا',
        carModel: order.carModel || '',
        carYear: order.carYear || new Date().getFullYear(),
        plateNumber: order.plateNumber || '',
        chassisNumber: order.chassisNumber || '',
        transmissionType: (order.transmissionType === 'manual' ? 'manual' : 'automatic') as TransmissionType,
        problemDescription: order.problemDescription || '',
        servicesRequested: order.servicesRequested || '',
        assignedTechnician: order.assignedTechnician || '',
        totalEstimatedCost: order.totalEstimatedCost ? order.totalEstimatedCost.toString() : '0',
        discount: order.discount ? order.discount.toString() : '0',
        expectedDeliveryDate: order.expectedDeliveryDate || '',
        notes: order.notes || '',
        performedBy: 'مدير الورشة',
        editReason: 'تحديث بيانات وسعر كرت الصيانة'
      });
    }
  }, [order]);

  if (!isOpen || !order) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const finalProblem = isCustomProblem && customProblemText.trim()
      ? customProblemText.trim()
      : formData.problemDescription;

    if (isCustomProblem && customProblemText.trim()) {
      addProblemType(customProblemText.trim());
    }

    const updatedOrder: RepairOrder = {
      ...order,
      ownerName: formData.ownerName,
      ownerPhone: formData.ownerPhone,
      ownerIdNumber: formData.ownerIdNumber || undefined,
      carMake: formData.carMake,
      carModel: formData.carModel,
      carYear: Number(formData.carYear),
      plateNumber: formData.plateNumber,
      chassisNumber: formData.chassisNumber || undefined,
      transmissionType: formData.transmissionType,
      problemDescription: finalProblem,
      servicesRequested: formData.servicesRequested,
      assignedTechnician: formData.assignedTechnician || undefined,
      totalEstimatedCost: parseFloat(formData.totalEstimatedCost) || 0,
      discount: parseFloat(formData.discount) || 0,
      expectedDeliveryDate: formData.expectedDeliveryDate || undefined,
      notes: formData.notes || undefined
    };

    updateRepairOrder(updatedOrder, formData.performedBy || 'مدير الورشة', formData.editReason || 'تعديل البيانات العامة');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl my-8 overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold">
              <Edit className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold">تعديل كرت صيانة - {order.orderNumber}</h2>
              <p className="text-xs text-slate-400 mt-0.5">تعديل كافة بيانات الادخال والاحتفاظ بتاريخ التعديل ومن قام بالتعديل</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 text-xs max-h-[80vh] overflow-y-auto">
          
          {/* Section 1: Owner Info */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2 mb-3">بيانات العميل واسم القائم بالتعديل</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1">اسم العميل *</label>
                <input
                  type="text"
                  required
                  value={formData.ownerName}
                  onChange={e => setFormData({ ...formData, ownerName: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">رقم جوال العميل *</label>
                <input
                  type="text"
                  required
                  value={formData.ownerPhone}
                  onChange={e => setFormData({ ...formData, ownerPhone: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono dir-ltr text-left"
                />
              </div>

              <div>
                <label className="block text-amber-700 font-bold mb-1">اسم القائم بالتعديل (لأرشيف السجل) *</label>
                <input
                  type="text"
                  required
                  value={formData.performedBy}
                  onChange={e => setFormData({ ...formData, performedBy: e.target.value })}
                  className="w-full p-2.5 bg-amber-50 border border-amber-300 rounded-xl font-bold text-amber-950"
                  placeholder="اسم المحاسب / المدير"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Vehicle Spec */}
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>بيانات السيارة واللوحة ونوع ناقل الحركة</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsVinScannerOpen(true)}
                className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 px-3 py-1 rounded-xl font-black text-xs transition cursor-pointer shadow-2xs"
              >
                <Scan className="w-3.5 h-3.5" />
                <span>مسح الشاسيه بالكاميرا (VIN)</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1">الماركة *</label>
                <input
                  type="text"
                  required
                  value={formData.carMake}
                  onChange={e => setFormData({ ...formData, carMake: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">موديل السيارة *</label>
                <input
                  type="text"
                  required
                  value={formData.carModel}
                  onChange={e => setFormData({ ...formData, carModel: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">سنة الصنع</label>
                <input
                  type="number"
                  value={formData.carYear}
                  onChange={e => setFormData({ ...formData, carYear: Number(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">رقم اللوحة (أرقام فقط) *</label>
                <input
                  type="text"
                  required
                  placeholder="أرقام فقط (مثال: 45892)"
                  value={formData.plateNumber}
                  onChange={e => setFormData({ ...formData, plateNumber: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
              <div>
                <label className="block text-slate-700 font-bold mb-1">نوع ناقل الحركة (الجير)</label>
                <select
                  value={formData.transmissionType}
                  onChange={e => setFormData({ ...formData, transmissionType: e.target.value as TransmissionType })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="automatic">أوتوماتيكي</option>
                  <option value="manual">يدوي</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">موعد الاستلام المتوقع</label>
                <input
                  type="date"
                  value={formData.expectedDeliveryDate}
                  onChange={e => setFormData({ ...formData, expectedDeliveryDate: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Job Description */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2 mb-3">وصف الخراب والخدمات المتفق عليها</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-slate-700 font-bold mb-1">نوع الخراب / العطل بالسيارة *</label>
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
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    {problemTypes.map((pType, idx) => (
                      <option key={`edit-ptype-${idx}-${pType}`} value={pType}>{pType}</option>
                    ))}
                    {!problemTypes.includes(formData.problemDescription) && formData.problemDescription && (
                      <option key={`edit-ptype-custom-${formData.problemDescription}`} value={formData.problemDescription}>{formData.problemDescription}</option>
                    )}
                    <option key="edit-ptype-add-new-option" value="__add_new__">+ إضافة عطل جديد...</option>
                  </select>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      placeholder="اكتب العطل الجديد هنا..."
                      value={customProblemText}
                      onChange={e => setCustomProblemText(e.target.value)}
                      className="w-full p-2.5 bg-amber-50 border border-amber-300 rounded-xl font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setIsCustomProblem(false)}
                      className="text-xs text-slate-500 underline shrink-0 font-bold"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">الخدمات والأعمال المتفق عليها</label>
                <textarea
                  rows={2}
                  value={formData.servicesRequested}
                  onChange={e => setFormData({ ...formData, servicesRequested: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Financials & Reason */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2">المبالغ المالية المتفق عليها وسبب التعديل</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1">المبلغ المتفق عليه للإصلاح</label>
                <input
                  type="number"
                  required
                  value={formData.totalEstimatedCost}
                  onChange={e => setFormData({ ...formData, totalEstimatedCost: e.target.value })}
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-mono font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">مبلغ الخصم</label>
                <input
                  type="number"
                  value={formData.discount}
                  onChange={e => setFormData({ ...formData, discount: e.target.value })}
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-mono font-bold text-rose-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">سبب التعديل (يتم تدوينه في السجل والتاريخ)</label>
              <input
                type="text"
                placeholder="مثال: خصم إضافي للعميل / تعديل في وصف قطع الغيار"
                value={formData.editReason}
                onChange={e => setFormData({ ...formData, editReason: e.target.value })}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-6 py-2.5 rounded-xl shadow-md transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>حفظ وتوثيق التعديل</span>
            </button>
          </div>

        </form>

      </div>

      <VinScannerModal
        isOpen={isVinScannerOpen}
        onClose={() => setIsVinScannerOpen(false)}
        onApply={handleVinScannerApply}
      />
    </div>
  );
};
