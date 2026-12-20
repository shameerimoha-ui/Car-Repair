import { RepairOrder, ExpenseItem, Worker, SalaryPayment, InventoryItem, SalesTransaction, WorkshopSettings, AttendanceRecord } from '../types';

export const initialAttendanceRecords: AttendanceRecord[] = [];

export const initialWorkshopSettings: WorkshopSettings = {
  workshopName: 'ورشة عالم الجيرات',
  logoUrl: '/src/assets/images/workshop_logo_1785368491173.jpg',
  phone: '773070100',
  address: 'صنعاء دار الرئاسة جوار محطة اليمني',
  currency: 'ريال يمني',
  invoiceTerms: 'ضمان سنة كاملة أو 20,000 كم على توضيب الجير كاملاً مع تغير الزيت الأصلي. يلغى الضمان في حال سوء الاستخدام أو تهريب الزيت الشديد.',
  invoiceNotes: 'ضمان لمدة شهر - يرجى فحص مستوى زيت الجير بعد أول 1,000 كم ومراجعة الورشة عند وجود أي ملاحظات.'
};

export const initialRepairOrders: RepairOrder[] = [];

export const initialWorkers: Worker[] = [];

export const initialSalaryPayments: SalaryPayment[] = [];

export const initialExpenses: ExpenseItem[] = [];

export const initialInventory: InventoryItem[] = [];

export const initialSalesTransactions: SalesTransaction[] = [];
