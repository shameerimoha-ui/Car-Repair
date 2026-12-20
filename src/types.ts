export type PaymentMethod = string;

export type UserRole = 'owner' | 'manager' | 'receptionist' | 'technician' | 'accountant';

export interface UserPermissions {
  manageEmployees: boolean;      // إدارة الموظفين والصلاحيات
  viewFinancials: boolean;       // رؤية التقارير والمالية والإحصائيات
  createRepairOrder: boolean;    // إضافة أمر إصلاح جديد
  editRepairOrder: boolean;      // تعديل أمر إصلاح والأسعار
  deleteRepairOrder: boolean;    // حذف/أرشفة أمر إصلاح
  processPayment: boolean;       // تحصيل الدفعات وإصدار السندات
  manageExpenses: boolean;       // إدارة المصروفات والرواتب
  manageInventory: boolean;      // إدارة قطع الغيار بالمخزون ومبيعات POS
  manageSettings: boolean;       // تعديل إعدادات الورشة والطرق الشائعة
}

export interface WorkshopUser {
  uid: string;
  username?: string;             // اسم المستخدم المحلي (مثل: admin)
  email: string;
  displayName: string;
  role: UserRole;
  phone?: string;
  active: boolean;
  permissions: UserPermissions;
  pin?: string;                  // رمز PIN اختياري للتبديل السريع بين الموظفين
  passwordHash?: string;         // تجزئة كلمة المرور المحلية (SHA-256)
  createdAt: string;
}

export type RepairStatus = 
  | 'inspection'      // قيد الفحص والتفكيك
  | 'waiting_parts'   // بانتظار قطع الغيار
  | 'in_progress'     // قيد الإصلاح والتركيب
  | 'testing'         // قيد التجربة والفحص النهائي
  | 'ready'           // جاهز للتسليم
  | 'delivered';      // مكتمل ومسدد

export type TransmissionType = 
  | 'automatic'       // أوتوماتيكي
  | 'manual';          // يدوي

export interface AuditLog {
  id: string;
  timestamp: string; // ISO string
  action: 'created' | 'updated' | 'status_change' | 'payment_added' | 'deleted';
  performedBy: string; // اسم المستخدم أو المحاسب
  details: string; // بيان التعديل بالتفصيل
}

export interface PaymentRecord {
  id: string;
  amount: number;
  date: string; // ISO string Date & Time
  paymentMethod: PaymentMethod;
  notes?: string;
  receivedBy?: string;
  isInitialDeposit?: boolean;
}

export interface RepairOrder {
  id: string;
  orderNumber: string;        // e.g., ORD-2026-001
  clientSerialNumber: string; // رقم العميل التسلسلي e.g., CUST-1001
  createdAt: string;          // تاريخ ووقت دخول السيارة للورشة
  expectedDeliveryDate?: string; // تاريخ الاستلام المتوقع للسيارة
  
  // Owner Info
  ownerName: string;          // اسم العميل
  ownerPhone: string;         // رقم جوال العميل
  ownerIdNumber?: string;
  
  // Car Info
  carMake: string;            // ماركة السيارة
  carModel: string;           // موديل السيارة
  carYear: number;            // سنة الصنع
  plateNumber: string;        // رقم اللوحة الخاصة بالسيارة
  chassisNumber?: string;     // رقم الشاسي / VIN
  transmissionType: TransmissionType;
  
  // Job Info
  problemDescription: string; // نوع الخراب او العطل في السيارة
  servicesRequested: string;  // الأعمال والإصلاحات المطلوبة
  assignedTechnician?: string;
  status: RepairStatus;
  
  // Financials
  totalEstimatedCost: number; // اجمالي المبلغ المتفق عليه للاصلاح
  discount: number;           // اجمالي المبلغ المخصوم "الخصميات"
  payments: PaymentRecord[];   // سجل الدفعات (المقدم وتاريخ الدفع والطريقة والدفعات الحديثة)
  
  notes?: string;
  clientSignature?: string;    // توقيع العميل إلكترونياً (Base64 Image)
  technicianSignature?: string;// توقيع المهندس / المستلم إلكترونياً (Base64 Image)
  isArchived?: boolean;       // أرشفة الفاتورة عند اكتمالها وتسديدها
  history?: AuditLog[];       // سجل تاريخ التعديلات والاحتفاظ ببيانات من قام بالتعديل
}

export type ExpenseCategory = 
  | 'salaries'       // رواتب وأجور العمال
  | 'utilities'      // كهرباء وماء وهاتف
  | 'rent'           // إيجار الورشة
  | 'tools'          // أدوات وعدة ورشة
  | 'maintenance'    // صيانة معدات الورشة
  | 'hospitality'    // ضيافة ونثريات
  | 'supplies'       // مستلزمات ورشة (منظفات، غراء، بنزين غسيل)
  | 'other';         // أخرى

export interface ExpenseItem {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paymentMethod: PaymentMethod;
  spentBy?: string;
  notes?: string;
  referenceNo?: string;
  linkedSalaryId?: string;       // ربط تلقائي بسجل صرف الراتب لمنع التكرار أو عدم التطابق
  history?: AuditLog[];
}

export interface Worker {
  id: string;
  name: string;
  phone: string;
  jobTitle: string; // فني جيرات, فني مكاترونيك, كهربائي, عامل تنظيف
  monthlySalary: number;
  hireDate: string;
  active: boolean;
  notes?: string;
  history?: AuditLog[];
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

export interface AttendanceRecord {
  id: string;
  workerId: string;
  workerName: string;
  date: string; // YYYY-MM-DD
  checkInTime?: string; // e.g. "08:00"
  checkOutTime?: string; // e.g. "17:00"
  status: AttendanceStatus;
  overtimeHours?: number;
  deductionAmount?: number;
  notes?: string;
  history?: AuditLog[];
}

export interface SalaryPayment {
  id: string;
  workerId: string;
  workerName: string;
  monthYear: string; // e.g. "2026-07"
  baseSalary: number;
  bonus: number;
  deductions: number;
  netPaid: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  notes?: string;
  linkedExpenseId?: string;      // معرف المصروف التلقائي المرتبط بصرف هذا الراتب
  history?: AuditLog[];
}

export type PartCategory = 
  | 'oils'            // زيوت جيرات وتخاليق
  | 'filters'         // فلاتر جير
  | 'clutches'        // كلتشات وأطقم احتكاك
  | 'mechatronics'    // مكاترونيك وحساسات
  | 'gaskets'         // أطقم وجوه وجلب وصوف
  | 'torque_converter'// طنجرة / محول العزم
  | 'spare_parts';    // قطع غيار متنوعة

export interface InventoryItem {
  id: string;
  code: string;       // SKU / رمز القطعة
  name: string;       // اسم القطعة / الزيت
  category: PartCategory;
  costPrice: number;  // سعر التكلفة
  sellingPrice: number; // سعر البيع للعميل
  quantity: number;   // الكمية المتوفرة
  minQuantity: number;// حد إعادة الطلب
  location?: string;  // موقع الرف
  notes?: string;
  history?: AuditLog[];
}

export interface SaleItem {
  itemId: string;
  itemName: string;
  itemCode: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface SalesTransaction {
  id: string;
  invoiceNumber: string; // e.g., POS-2026-101
  date: string;
  clientName?: string;
  clientPhone?: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  history?: AuditLog[];
}

export interface WorkshopSettings {
  workshopName: string;
  taxNumber?: string;
  phone: string;
  address: string;
  currency: string;         // ريال يمني / ر.ي
  invoiceTerms: string;
  invoiceNotes?: string;    // ملاحظات الفاتورة الإضافية (مثل ضمان لمدة شهر، ملاحظات صيانة)
  logoUrl?: string;
}

export type ActiveTab = 'repairs' | 'expenses' | 'sales' | 'reports';

export interface WorkshopBackupData {
  version: string;
  exportedAt: string;
  workshopName: string;
  data: {
    settings: WorkshopSettings;
    repairOrders: RepairOrder[];
    expenses: ExpenseItem[];
    workers: Worker[];
    salaryPayments: SalaryPayment[];
    attendanceRecords: AttendanceRecord[];
    inventory: InventoryItem[];
    salesTransactions: SalesTransaction[];
    paymentMethods?: string[];
    problemTypes?: string[];
    employees?: WorkshopUser[];
  };
}
