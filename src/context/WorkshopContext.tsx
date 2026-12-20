import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  RepairOrder, 
  ExpenseItem, 
  Worker, 
  SalaryPayment, 
  InventoryItem, 
  SalesTransaction, 
  WorkshopSettings,
  PaymentRecord,
  RepairStatus,
  AuditLog,
  AttendanceRecord,
  WorkshopBackupData
} from '../types';
import { 
  initialWorkshopSettings, 
  initialRepairOrders, 
  initialExpenses, 
  initialWorkers, 
  initialSalaryPayments, 
  initialInventory, 
  initialSalesTransactions,
  initialAttendanceRecords
} from '../data/mockData';

export interface MonthlyAttendanceSummary {
  presentDays: number;
  absentDays: number;
  lateDays: number;
  leaveDays: number;
  totalOvertimeHours: number;
  totalDeductions: number;
  estimatedOvertimeBonus: number;
}

export const DEFAULT_PAYMENT_METHODS = [
  'كاش',
  'كريمي',
  'ون كاش',
  'جيب',
  'محفظتي',
  'جوالي'
];

export const DEFAULT_PROBLEM_TYPES = [
  'توضيب جير',
  'تغيير زيت الجير',
  'مفاقدة كهرباء الاسبيت',
  'اصلاح الخريطة',
  'تغيير زيت مع فلتر الزيت',
  'فك وتغيير اسبيت'
];

export const getPaymentMethodLabel = (method?: string): string => {
  if (!method) return 'كاش';
  if (method === 'cash') return 'كاش';
  if (method === 'e_wallet') return 'محفظتي';
  if (method === 'card') return 'كريمي';
  if (method === 'bank_transfer') return 'كريمي';
  return method;
};

/**
 * Computes the next unique trailing integer sequence for IDs like ORD-2026-105 or CUST-1005.
 * Never relies on array.length so deletions cannot cause duplicate numbers.
 */
const getNextSequenceNumber = (existingValues: (string | undefined)[], prefix: string, minStart: number): number => {
  let maxNum = minStart - 1;
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exactRegex = new RegExp(`^${escapedPrefix}(\\d+)$`);

  for (const val of existingValues) {
    if (!val) continue;
    const match = val.match(exactRegex);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (!isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return maxNum + 1;
};

/**
 * Returns a Set of ExpenseItem IDs that represent salary payouts already tracked in salaryPayments,
 * preventing double-counting in financial reports and monthly archives.
 */
export const getLinkedSalaryExpenseIds = (expenses: ExpenseItem[], salaryPayments: SalaryPayment[]): Set<string> => {
  const linkedIds = new Set<string>();

  const salaryIds = new Set(salaryPayments.map(s => s.id));
  const salaryLinkedExpenseIds = new Set(
    salaryPayments.map(s => s.linkedExpenseId).filter((id): id is string => Boolean(id))
  );

  for (const exp of expenses) {
    if (exp.linkedSalaryId && salaryIds.has(exp.linkedSalaryId)) {
      linkedIds.add(exp.id);
      continue;
    }
    if (salaryLinkedExpenseIds.has(exp.id)) {
      linkedIds.add(exp.id);
      continue;
    }
    // Legacy auto-created salary expenses (created before explicit linking)
    if (exp.category === 'salaries') {
      const matchingLegacy = salaryPayments.find(sal =>
        exp.title === `راتب شهر ${sal.monthYear} - ${sal.workerName}` &&
        exp.amount === sal.netPaid &&
        exp.date === sal.paymentDate
      );
      if (matchingLegacy) {
        linkedIds.add(exp.id);
      }
    }
  }

  return linkedIds;
};

interface WorkshopContextType {
  settings: WorkshopSettings;
  updateSettings: (newSettings: WorkshopSettings) => void;
  
  paymentMethods: string[];
  addPaymentMethod: (method: string) => void;

  problemTypes: string[];
  addProblemType: (problem: string) => void;

  getPaymentMethodLabel: (method?: string) => string;

  repairOrders: RepairOrder[];
  addRepairOrder: (order: Omit<RepairOrder, 'id' | 'orderNumber' | 'createdAt' | 'payments'> & { initialDeposit: number; paymentMethod: any; depositNotes?: string; performedBy?: string }) => RepairOrder;
  addPaymentToOrder: (orderId: string, payment: Omit<PaymentRecord, 'id'>, performedBy?: string) => PaymentRecord | null;
  updateRepairStatus: (orderId: string, status: RepairStatus, performedBy?: string) => void;
  updateRepairOrder: (order: RepairOrder, performedBy?: string, editReason?: string) => void;
  updateOrderSignature: (orderId: string, type: 'client' | 'technician', signatureDataUrl: string, performedBy?: string) => void;
  clearOrderSignature: (orderId: string, type: 'client' | 'technician', performedBy?: string) => void;
  toggleArchiveOrder: (orderId: string, performedBy?: string) => void;
  deleteRepairOrder: (orderId: string) => void;
  
  expenses: ExpenseItem[];
  addExpense: (expense: Omit<ExpenseItem, 'id'>, performedBy?: string) => void;
  updateExpense: (expense: ExpenseItem, performedBy?: string, editReason?: string) => void;
  deleteExpense: (expenseId: string) => void;
  
  workers: Worker[];
  addWorker: (worker: Omit<Worker, 'id'>, performedBy?: string) => void;
  updateWorker: (worker: Worker, performedBy?: string, editReason?: string) => void;
  deleteWorker: (workerId: string) => void;
  
  salaryPayments: SalaryPayment[];
  payWorkerSalary: (salary: Omit<SalaryPayment, 'id'>, performedBy?: string) => void;
  updateSalaryPayment: (salary: SalaryPayment, performedBy?: string, editReason?: string) => void;
  deleteSalaryPayment: (salaryId: string) => void;
  
  attendanceRecords: AttendanceRecord[];
  addAttendanceRecord: (record: Omit<AttendanceRecord, 'id'>, performedBy?: string) => void;
  updateAttendanceRecord: (record: AttendanceRecord, performedBy?: string) => void;
  deleteAttendanceRecord: (id: string) => void;
  getWorkerMonthlyAttendanceSummary: (workerId: string, monthYear: string) => MonthlyAttendanceSummary;

  inventory: InventoryItem[];
  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => void;
  updateInventoryItem: (item: InventoryItem) => void;
  deleteInventoryItem: (itemId: string) => void;
  
  salesTransactions: SalesTransaction[];
  processSale: (saleData: Omit<SalesTransaction, 'id' | 'invoiceNumber'>, performedBy?: string) => SalesTransaction;
  updateSaleTransaction: (sale: SalesTransaction, performedBy?: string, editReason?: string) => void;
  deleteSaleTransaction: (saleId: string) => void;
  
  clearAllRecords: () => void;
  exportDatabaseBackup: () => void;
  importDatabaseBackup: (backupJson: any) => { success: boolean; message: string };
}

const WorkshopContext = createContext<WorkshopContextType | undefined>(undefined);

const STORAGE_KEYS = {
  SETTINGS: 'workshop_settings_v1',
  REPAIRS: 'workshop_repairs_v1',
  EXPENSES: 'workshop_expenses_v1',
  WORKERS: 'workshop_workers_v1',
  SALARIES: 'workshop_salaries_v1',
  ATTENDANCE: 'workshop_attendance_v1',
  INVENTORY: 'workshop_inventory_v1',
  SALES: 'workshop_sales_v1',
  PAYMENT_METHODS: 'workshop_payment_methods_v2',
  PROBLEM_TYPES: 'workshop_problem_types_v1',
  EMPLOYEES_LIST: 'workshop_employees_list_v1',
  MONTHLY_BACKUP_INDEX: 'monthly_backups_index',
  LAST_AUTO_BACKUP: 'last_auto_backup_month',
  DEMO_DATA_PURGED: 'workshop_demo_data_purged_v2',
};

const DEMO_IDS = {
  REPAIRS: new Set(['ord-101', 'ord-102', 'ord-103', 'ord-104']),
  EXPENSES: new Set(['exp-1', 'exp-2', 'exp-3', 'exp-4', 'exp-5']),
  WORKERS: new Set(['wrk-1', 'wrk-2', 'wrk-3', 'wrk-4']),
  SALARIES: new Set(['sal-1', 'sal-2', 'sal-3']),
  ATTENDANCE: new Set(['att-1', 'att-2', 'att-3', 'att-4', 'att-5', 'att-6']),
  INVENTORY: new Set(['inv-1', 'inv-2', 'inv-3', 'inv-4', 'inv-5', 'inv-6', 'inv-7', 'inv-8']),
  SALES: new Set(['sale-1', 'sale-2']),
};

const loadCleanList = <T extends { id: string }>(key: string, demoSet: Set<string>, fallback: T[]): T[] => {
  const list = readLocalJson<T[]>(key, fallback);
  try {
    if (localStorage.getItem(STORAGE_KEYS.DEMO_DATA_PURGED) !== '1') {
      return list.filter(item => !demoSet.has(item.id));
    }
  } catch {
    // Ignore storage read errors
  }
  return list;
};

const readLocalJson = <T,>(key: string, fallback: T): T => {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    return parsed !== null && parsed !== undefined ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeLocalJson = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`LocalStorage write failed for "${key}":`, err);
  }
};

// Audit Helper
const createAuditLog = (
  action: AuditLog['action'], 
  details: string, 
  performedBy: string = 'مدير الورشة'
): AuditLog => ({
  id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
  timestamp: new Date().toISOString(),
  action,
  performedBy,
  details
});

export const WorkshopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<WorkshopSettings>(() => {
    const parsed = readLocalJson<Partial<WorkshopSettings> | null>(STORAGE_KEYS.SETTINGS, null);
    let alreadyPurged = false;
    try {
      alreadyPurged = localStorage.getItem(STORAGE_KEYS.DEMO_DATA_PURGED) === '1';
    } catch {
      // Ignore storage read errors
    }
    if (parsed) {
      const currency = !alreadyPurged
        ? 'ريال يمني'
        : (parsed.currency && parsed.currency.trim() ? parsed.currency : 'ريال يمني');
      return {
        ...initialWorkshopSettings,
        ...parsed,
        phone: parsed.phone || '773070100',
        address: parsed.address || 'صنعاء دار الرئاسة جوار محطة اليمني',
        currency,
        invoiceNotes: parsed.invoiceNotes !== undefined ? parsed.invoiceNotes : (initialWorkshopSettings.invoiceNotes || '')
      };
    }
    return initialWorkshopSettings;
  });

  const [repairOrders, setRepairOrders] = useState<RepairOrder[]>(() =>
    loadCleanList<RepairOrder>(STORAGE_KEYS.REPAIRS, DEMO_IDS.REPAIRS, initialRepairOrders)
  );

  const [expenses, setExpenses] = useState<ExpenseItem[]>(() =>
    loadCleanList<ExpenseItem>(STORAGE_KEYS.EXPENSES, DEMO_IDS.EXPENSES, initialExpenses)
  );

  const [workers, setWorkers] = useState<Worker[]>(() =>
    loadCleanList<Worker>(STORAGE_KEYS.WORKERS, DEMO_IDS.WORKERS, initialWorkers)
  );

  const [salaryPayments, setSalaryPayments] = useState<SalaryPayment[]>(() =>
    loadCleanList<SalaryPayment>(STORAGE_KEYS.SALARIES, DEMO_IDS.SALARIES, initialSalaryPayments)
  );

  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(() =>
    loadCleanList<AttendanceRecord>(STORAGE_KEYS.ATTENDANCE, DEMO_IDS.ATTENDANCE, initialAttendanceRecords)
  );

  const [inventory, setInventory] = useState<InventoryItem[]>(() =>
    loadCleanList<InventoryItem>(STORAGE_KEYS.INVENTORY, DEMO_IDS.INVENTORY, initialInventory)
  );

  const [salesTransactions, setSalesTransactions] = useState<SalesTransaction[]>(() =>
    loadCleanList<SalesTransaction>(STORAGE_KEYS.SALES, DEMO_IDS.SALES, initialSalesTransactions)
  );

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEYS.DEMO_DATA_PURGED) !== '1') {
        // Also clean any legacy demo records cached inside monthly_backup_* snapshots
        const indexRaw = localStorage.getItem(STORAGE_KEYS.MONTHLY_BACKUP_INDEX);
        if (indexRaw) {
          const months: string[] = JSON.parse(indexRaw);
          if (Array.isArray(months)) {
            const validMonths: string[] = [];
            for (const m of months) {
              const key = `monthly_backup_${m}`;
              const raw = localStorage.getItem(key);
              if (!raw) continue;
              const snap = JSON.parse(raw);
              const d = snap?.data;
              if (d && typeof d === 'object') {
                if (Array.isArray(d.repairOrders)) d.repairOrders = d.repairOrders.filter((x: any) => !DEMO_IDS.REPAIRS.has(x?.id));
                if (Array.isArray(d.expenses)) d.expenses = d.expenses.filter((x: any) => !DEMO_IDS.EXPENSES.has(x?.id));
                if (Array.isArray(d.workers)) d.workers = d.workers.filter((x: any) => !DEMO_IDS.WORKERS.has(x?.id));
                if (Array.isArray(d.salaryPayments)) d.salaryPayments = d.salaryPayments.filter((x: any) => !DEMO_IDS.SALARIES.has(x?.id));
                if (Array.isArray(d.attendanceRecords)) d.attendanceRecords = d.attendanceRecords.filter((x: any) => !DEMO_IDS.ATTENDANCE.has(x?.id));
                if (Array.isArray(d.inventory)) d.inventory = d.inventory.filter((x: any) => !DEMO_IDS.INVENTORY.has(x?.id));
                if (Array.isArray(d.salesTransactions)) d.salesTransactions = d.salesTransactions.filter((x: any) => !DEMO_IDS.SALES.has(x?.id));

                const hasAnyRecord =
                  (d.repairOrders?.length || 0) +
                  (d.expenses?.length || 0) +
                  (d.workers?.length || 0) +
                  (d.salaryPayments?.length || 0) +
                  (d.attendanceRecords?.length || 0) +
                  (d.inventory?.length || 0) +
                  (d.salesTransactions?.length || 0) > 0;

                if (hasAnyRecord) {
                  localStorage.setItem(key, JSON.stringify(snap));
                  validMonths.push(m);
                } else {
                  localStorage.removeItem(key);
                }
              }
            }
            localStorage.setItem(STORAGE_KEYS.MONTHLY_BACKUP_INDEX, JSON.stringify(validMonths));
          }
        }
        localStorage.setItem(STORAGE_KEYS.DEMO_DATA_PURGED, '1');
      }
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const normalizePaymentMethods = (raw: unknown): string[] => {
    if (!Array.isArray(raw)) return DEFAULT_PAYMENT_METHODS;
    const cleaned = raw
      .map(item => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          const obj = item as { name?: unknown; id?: unknown };
          if (typeof obj.name === 'string') return obj.name.trim();
          if (typeof obj.id === 'string') return obj.id.trim();
        }
        return '';
      })
      .filter((item): item is string => Boolean(item));
    const unique = Array.from(new Set(cleaned));
    return unique.length > 0 ? unique : DEFAULT_PAYMENT_METHODS;
  };

  const [paymentMethods, setPaymentMethods] = useState<string[]>(() =>
    normalizePaymentMethods(readLocalJson<unknown>(STORAGE_KEYS.PAYMENT_METHODS, DEFAULT_PAYMENT_METHODS))
  );

  const [problemTypes, setProblemTypes] = useState<string[]>(() =>
    readLocalJson<string[]>(STORAGE_KEYS.PROBLEM_TYPES, DEFAULT_PROBLEM_TYPES)
  );

  const addPaymentMethod = (method: string) => {
    const trimmed = method.trim();
    if (trimmed && !paymentMethods.includes(trimmed)) {
      setPaymentMethods(prev => [...prev, trimmed]);
    }
  };

  const addProblemType = (problem: string) => {
    const trimmed = problem.trim();
    if (trimmed && !problemTypes.includes(trimmed)) {
      setProblemTypes(prev => [...prev, trimmed]);
    }
  };

  // Save to localStorage on state changes
  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.PAYMENT_METHODS, paymentMethods);
  }, [paymentMethods]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.PROBLEM_TYPES, problemTypes);
  }, [problemTypes]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.SETTINGS, settings);
  }, [settings]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.REPAIRS, repairOrders);
  }, [repairOrders]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.EXPENSES, expenses);
  }, [expenses]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.WORKERS, workers);
  }, [workers]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.SALARIES, salaryPayments);
  }, [salaryPayments]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.ATTENDANCE, attendanceRecords);
  }, [attendanceRecords]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.INVENTORY, inventory);
  }, [inventory]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.SALES, salesTransactions);
  }, [salesTransactions]);

  // Automated Monthly Backup System
  useEffect(() => {
    try {
      const now = new Date();
      const currentMonthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const lastBackupMonth = localStorage.getItem('last_auto_backup_month');

      const hasAnyData =
        repairOrders.length +
        expenses.length +
        workers.length +
        salaryPayments.length +
        attendanceRecords.length +
        inventory.length +
        salesTransactions.length > 0;

      if (hasAnyData && lastBackupMonth !== currentMonthYear) {
        const fullBackup: WorkshopBackupData = {
          version: '1.0',
          exportedAt: now.toISOString(),
          workshopName: settings.workshopName,
          data: {
            settings,
            repairOrders,
            expenses,
            workers,
            salaryPayments,
            attendanceRecords,
            inventory,
            salesTransactions
          }
        };

        const backupKey = `monthly_backup_${currentMonthYear}`;
        localStorage.setItem(backupKey, JSON.stringify(fullBackup));
        localStorage.setItem('last_auto_backup_month', currentMonthYear);

        const existingListRaw = localStorage.getItem('monthly_backups_index');
        const existingList: string[] = existingListRaw ? JSON.parse(existingListRaw) : [];
        if (!existingList.includes(currentMonthYear)) {
          existingList.unshift(currentMonthYear);
          localStorage.setItem('monthly_backups_index', JSON.stringify(existingList));
        }
      }
    } catch (e) {
      console.warn('Auto monthly backup failed:', e);
    }
  }, [settings, repairOrders, expenses, workers, salaryPayments, attendanceRecords, inventory, salesTransactions]);

  // Actions
  const updateSettings = (newSettings: WorkshopSettings) => {
    setSettings(newSettings);
  };

  const addRepairOrder = (data: Omit<RepairOrder, 'id' | 'orderNumber' | 'createdAt' | 'payments'> & { createdAt?: string; initialDeposit: number; paymentMethod: any; depositNotes?: string; performedBy?: string }): RepairOrder => {
    const year = new Date().getFullYear();
    const orderPrefix = `ORD-${year}-`;
    const nextOrderSeq = getNextSequenceNumber(repairOrders.map(o => o.orderNumber), orderPrefix, 101);
    const orderNumber = `${orderPrefix}${String(nextOrderSeq).padStart(3, '0')}`;
    const nextClientSeq = getNextSequenceNumber(repairOrders.map(o => o.clientSerialNumber), 'CUST-', 1001);
    const clientSeqNumber = data.clientSerialNumber || `CUST-${nextClientSeq}`;
    const now = data.createdAt || new Date().toISOString();
    const performedBy = data.performedBy || 'محاسب الورشة';

    const initialPayment: PaymentRecord = {
      id: `pay-${Date.now()}-1`,
      amount: data.initialDeposit || 0,
      date: now,
      paymentMethod: data.paymentMethod,
      notes: data.depositNotes || 'دفعة عربون مقدمة عند التسليم',
      receivedBy: performedBy,
      isInitialDeposit: true
    };

    const initialHistory: AuditLog[] = [
      createAuditLog('created', `إنشاء كرت إصلاح جير جديد للسيارة (${data.carMake} ${data.carModel} - لوحة: ${data.plateNumber}) بتكلفة متفق عليها ${data.totalEstimatedCost} ${settings.currency}`, performedBy)
    ];

    if (data.initialDeposit > 0) {
      initialHistory.push(
        createAuditLog('payment_added', `تسليم دفعة مقدّم (عربون) بمبلغ ${data.initialDeposit} ${settings.currency}`, performedBy)
      );
    }

    const newOrder: RepairOrder = {
      id: `ord-${Date.now()}`,
      orderNumber,
      clientSerialNumber: clientSeqNumber,
      createdAt: now,
      ownerName: data.ownerName,
      ownerPhone: data.ownerPhone,
      ownerIdNumber: data.ownerIdNumber,
      carMake: data.carMake,
      carModel: data.carModel,
      carYear: data.carYear,
      plateNumber: data.plateNumber,
      chassisNumber: data.chassisNumber,
      transmissionType: data.transmissionType,
      problemDescription: data.problemDescription,
      servicesRequested: data.servicesRequested,
      assignedTechnician: data.assignedTechnician,
      status: data.status || 'inspection',
      expectedDeliveryDate: data.expectedDeliveryDate,
      totalEstimatedCost: data.totalEstimatedCost,
      payments: data.initialDeposit > 0 ? [initialPayment] : [],
      discount: data.discount || 0,
      notes: data.notes,
      history: initialHistory
    };

    setRepairOrders(prev => [newOrder, ...prev]);
    return newOrder;
  };

  const addPaymentToOrder = (orderId: string, paymentData: Omit<PaymentRecord, 'id'>, performedBy: string = 'محاسب الورشة'): PaymentRecord | null => {
    const targetOrder = repairOrders.find(o => o.id === orderId);
    if (!targetOrder) return null;

    const newPaymentRecord: PaymentRecord = {
      ...paymentData,
      id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    };

    setRepairOrders(prev => prev.map(order => {
      if (order.id !== orderId) return order;

      const updatedPayments = [...order.payments, newPaymentRecord];
      const totalPaid = updatedPayments.reduce((sum, p) => sum + p.amount, 0);

      let newStatus = order.status;
      if (totalPaid >= (order.totalEstimatedCost - (order.discount || 0))) {
        newStatus = 'delivered';
      }

      const auditEntry = createAuditLog('payment_added', `إضافة دفعة سداد جديدة بمبلغ ${paymentData.amount} ${settings.currency} (${paymentData.notes || 'تسديد متبقي'})`, performedBy);

      return {
        ...order,
        payments: updatedPayments,
        status: newStatus,
        history: [auditEntry, ...(order.history || [])]
      };
    }));

    return newPaymentRecord;
  };

  const updateRepairStatus = (orderId: string, status: RepairStatus, performedBy: string = 'مهندس الورشة') => {
    const statusLabels: Record<RepairStatus, string> = {
      inspection: 'قيد الفحص والتفكيك',
      waiting_parts: 'بانتظار قطع الغيار',
      in_progress: 'قيد الإصلاح والتركيب',
      testing: 'قيد التجربة والفحص النهائي',
      ready: 'جاهز للتسليم',
      delivered: 'مكتمل ومسدد'
    };

    setRepairOrders(prev => prev.map(order => {
      if (order.id !== orderId) return order;
      const auditEntry = createAuditLog('status_change', `تغيير الحالة التشغيلية للسيارة إلى: "${statusLabels[status]}"`, performedBy);
      return {
        ...order,
        status,
        history: [auditEntry, ...(order.history || [])]
      };
    }));
  };

  const updateRepairOrder = (updated: RepairOrder, performedBy: string = 'مدير الورشة', editReason?: string) => {
    const totalPaid = (updated.payments || []).reduce((sum, p) => sum + p.amount, 0);
    const netCost = updated.totalEstimatedCost - (updated.discount || 0);
    const shouldRevertToReady = updated.status === 'delivered' && totalPaid < netCost;
    const finalStatus: RepairStatus = shouldRevertToReady ? 'ready' : updated.status;

    const statusNote = shouldRevertToReady ? ' - تم إرجاع الحالة إلى جاهز للتسليم لوجود مبلغ متبقٍ' : '';
    const auditEntry = createAuditLog('updated', `تعديل بيانات كرت الإصلاح (${editReason || 'تحديث البيانات والمعلومات المالية أو مواصفات السيارة'})${statusNote}`, performedBy);
    setRepairOrders(prev => prev.map(order => {
      if (order.id !== updated.id) return order;
      return {
        ...updated,
        status: finalStatus,
        history: [auditEntry, ...(updated.history || order.history || [])]
      };
    }));
  };

  const updateOrderSignature = (orderId: string, type: 'client' | 'technician', signatureDataUrl: string, performedBy: string = 'مدير الورشة') => {
    const auditEntry = createAuditLog(
      'updated',
      type === 'client' ? 'إضافة التوقيع الإلكتروني للعميل على الفاتورة' : 'إضافة توقيع المهندس / المستلم على الفاتورة',
      performedBy
    );
    setRepairOrders(prev => prev.map(order => {
      if (order.id !== orderId) return order;
      return {
        ...order,
        [type === 'client' ? 'clientSignature' : 'technicianSignature']: signatureDataUrl,
        history: [auditEntry, ...(order.history || [])]
      };
    }));
  };

  const clearOrderSignature = (orderId: string, type: 'client' | 'technician', performedBy: string = 'مدير الورشة') => {
    const auditEntry = createAuditLog(
      'updated',
      type === 'client' ? 'حذف التوقيع الإلكتروني للعميل من الفاتورة' : 'حذف توقيع المهندس / المستلم من الفاتورة',
      performedBy
    );
    setRepairOrders(prev => prev.map(order => {
      if (order.id !== orderId) return order;
      return {
        ...order,
        [type === 'client' ? 'clientSignature' : 'technicianSignature']: undefined,
        history: [auditEntry, ...(order.history || [])]
      };
    }));
  };

  const toggleArchiveOrder = (orderId: string, performedBy: string = 'مدير الورشة') => {
    setRepairOrders(prev => prev.map(order => {
      if (order.id !== orderId) return order;
      const isNowArchived = !order.isArchived;
      const auditEntry = createAuditLog(
        'updated',
        isNowArchived ? 'أرشفة الفاتورة ونقلها إلى سجل الأرشيف النهائي' : 'إلغاء أرشفة الفاتورة وإعادتها إلى الفواتير النشطة',
        performedBy
      );
      return {
        ...order,
        isArchived: isNowArchived,
        history: [auditEntry, ...(order.history || [])]
      };
    }));
  };

  const deleteRepairOrder = (orderId: string) => {
    setRepairOrders(prev => prev.filter(order => order.id !== orderId));
  };

  const addExpense = (expenseData: Omit<ExpenseItem, 'id'>, performedBy: string = 'محاسب الورشة') => {
    const auditEntry = createAuditLog('created', `تسجيل مصروف تشغيلي جديد (${expenseData.title}) بمبلغ ${expenseData.amount} ${settings.currency}`, performedBy);
    const newExpense: ExpenseItem = {
      ...expenseData,
      id: `exp-${Date.now()}`,
      history: [auditEntry]
    };
    setExpenses(prev => [newExpense, ...prev]);
  };

  const updateExpense = (updated: ExpenseItem, performedBy: string = 'محاسب الورشة', editReason?: string) => {
    const auditEntry = createAuditLog('updated', `تعديل بيانات المصروف (${editReason || 'تعديل العنوان أو المبلغ'})`, performedBy);
    setExpenses(prev => prev.map(e => e.id === updated.id ? { ...updated, history: [auditEntry, ...(updated.history || e.history || [])] } : e));
  };

  const deleteExpense = (expenseId: string) => {
    const targetExpense = expenses.find(e => e.id === expenseId);
    setExpenses(prev => prev.filter(e => e.id !== expenseId));
    if (targetExpense?.linkedSalaryId) {
      setSalaryPayments(prev => prev.map(sal =>
        sal.id === targetExpense.linkedSalaryId
          ? { ...sal, linkedExpenseId: undefined }
          : sal
      ));
    }
  };

  const addWorker = (workerData: Omit<Worker, 'id'>, performedBy: string = 'مدير الورشة') => {
    const auditEntry = createAuditLog('created', `إضافة المهندس/الموظف الجديد (${workerData.name} - ${workerData.jobTitle}) براتب شهري ${workerData.monthlySalary} ${settings.currency}`, performedBy);
    const newWorker: Worker = {
      ...workerData,
      id: `wrk-${Date.now()}`,
      history: [auditEntry]
    };
    setWorkers(prev => [...prev, newWorker]);
  };

  const updateWorker = (updatedWorker: Worker, performedBy: string = 'مدير الورشة', editReason?: string) => {
    const auditEntry = createAuditLog('updated', `تعديل بيانات الموظف (${editReason || 'تحديث المسمى أو الراتب أو الجوال'})`, performedBy);
    setWorkers(prev => prev.map(w => w.id === updatedWorker.id ? { ...updatedWorker, history: [auditEntry, ...(updatedWorker.history || w.history || [])] } : w));
  };

  const deleteWorker = (workerId: string) => {
    setWorkers(prev => prev.filter(w => w.id !== workerId));
  };

  const payWorkerSalary = (salaryData: Omit<SalaryPayment, 'id'>, performedBy: string = 'محاسب الورشة') => {
    const timestamp = Date.now();
    const salId = `sal-${timestamp}`;
    const expId = `exp-sal-${timestamp}`;

    const auditEntry = createAuditLog('created', `صرف راتب شهر ${salaryData.monthYear} للموظف (${salaryData.workerName}) بمبلغ صافي ${salaryData.netPaid} ${settings.currency}`, performedBy);
    const newSalary: SalaryPayment = {
      ...salaryData,
      id: salId,
      linkedExpenseId: expId,
      history: [auditEntry]
    };
    setSalaryPayments(prev => [newSalary, ...prev]);

    // Automatically log as a linked expense under 'salaries' category
    const expenseAudit = createAuditLog('created', `تسجيل مصروف راتب مرتبط بسجل صرف شهر ${salaryData.monthYear} (${salaryData.workerName}) بمبلغ ${salaryData.netPaid} ${settings.currency}`, performedBy);
    const linkedExpense: ExpenseItem = {
      id: expId,
      title: `راتب شهر ${salaryData.monthYear} - ${salaryData.workerName}`,
      category: 'salaries',
      amount: salaryData.netPaid,
      date: salaryData.paymentDate,
      paymentMethod: salaryData.paymentMethod,
      notes: `أساسي: ${salaryData.baseSalary} | علاوة: ${salaryData.bonus} | خصم: ${salaryData.deductions}`,
      linkedSalaryId: salId,
      history: [expenseAudit]
    };
    setExpenses(prev => [linkedExpense, ...prev]);
  };

  const updateSalaryPayment = (updatedSalary: SalaryPayment, performedBy: string = 'محاسب الورشة', editReason?: string) => {
    const existingSalary = salaryPayments.find(s => s.id === updatedSalary.id);
    const auditEntry = createAuditLog(
      'updated',
      `تعديل سجل راتب شهر ${updatedSalary.monthYear} للموظف (${updatedSalary.workerName}) بمبلغ صافي ${updatedSalary.netPaid} ${settings.currency}${editReason ? ` (السبب: ${editReason})` : ''}`,
      performedBy
    );
    setSalaryPayments(prev => prev.map(sal => sal.id === updatedSalary.id ? {
      ...updatedSalary,
      history: [auditEntry, ...(updatedSalary.history || sal.history || [])]
    } : sal));

    // Keep linked salary expense synchronized
    const syncAudit = createAuditLog(
      'updated',
      `تحديث تلقائي لمصروف الراتب بناءً على تعديل سجل شهر ${updatedSalary.monthYear} (${updatedSalary.workerName})`,
      performedBy
    );
    setExpenses(prev => prev.map(exp => {
      const isDirectLink =
        exp.linkedSalaryId === updatedSalary.id ||
        (updatedSalary.linkedExpenseId && exp.id === updatedSalary.linkedExpenseId);
      const isLegacyMatch =
        !exp.linkedSalaryId &&
        exp.category === 'salaries' &&
        existingSalary &&
        exp.title === `راتب شهر ${existingSalary.monthYear} - ${existingSalary.workerName}` &&
        exp.date === existingSalary.paymentDate &&
        exp.amount === existingSalary.netPaid;

      if (!isDirectLink && !isLegacyMatch) return exp;

      return {
        ...exp,
        title: `راتب شهر ${updatedSalary.monthYear} - ${updatedSalary.workerName}`,
        amount: updatedSalary.netPaid,
        date: updatedSalary.paymentDate,
        paymentMethod: updatedSalary.paymentMethod,
        notes: `أساسي: ${updatedSalary.baseSalary} | علاوة: ${updatedSalary.bonus} | خصم: ${updatedSalary.deductions}`,
        linkedSalaryId: updatedSalary.id,
        history: [syncAudit, ...(exp.history || [])]
      };
    }));
  };

  const deleteSalaryPayment = (salaryId: string) => {
    const targetSalary = salaryPayments.find(sal => sal.id === salaryId);
    setSalaryPayments(prev => prev.filter(sal => sal.id !== salaryId));

    // Remove the linked salary expense so financial reports stay accurate
    setExpenses(prev => prev.filter(exp => {
      const isDirectLink =
        exp.linkedSalaryId === salaryId ||
        (targetSalary?.linkedExpenseId && exp.id === targetSalary.linkedExpenseId);
      const isLegacyMatch =
        !exp.linkedSalaryId &&
        exp.category === 'salaries' &&
        targetSalary &&
        exp.title === `راتب شهر ${targetSalary.monthYear} - ${targetSalary.workerName}` &&
        exp.date === targetSalary.paymentDate &&
        exp.amount === targetSalary.netPaid;

      return !isDirectLink && !isLegacyMatch;
    }));
  };

  const addAttendanceRecord = (recordData: Omit<AttendanceRecord, 'id'>, performedBy: string = 'مسؤول الحضور') => {
    // Check if a record already exists for this worker and date
    const existingIndex = attendanceRecords.findIndex(r => r.workerId === recordData.workerId && r.date === recordData.date);
    const auditEntry = createAuditLog('created', `تسجيل حضور/بصمة للموظف ${recordData.workerName} بتاريخ ${recordData.date} (${recordData.status})`, performedBy);

    if (existingIndex >= 0) {
      const existing = attendanceRecords[existingIndex];
      const updatedRecord: AttendanceRecord = {
        ...existing,
        ...recordData,
        history: [auditEntry, ...(existing.history || [])]
      };
      setAttendanceRecords(prev => prev.map((r, idx) => idx === existingIndex ? updatedRecord : r));
    } else {
      const newRecord: AttendanceRecord = {
        ...recordData,
        id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        history: [auditEntry]
      };
      setAttendanceRecords(prev => [newRecord, ...prev]);
    }
  };

  const updateAttendanceRecord = (updatedRecord: AttendanceRecord, performedBy: string = 'مسؤول الحضور') => {
    const auditEntry = createAuditLog('updated', `تعديل سجل حضور الموظف ${updatedRecord.workerName} بتاريخ ${updatedRecord.date}`, performedBy);
    setAttendanceRecords(prev => prev.map(r => r.id === updatedRecord.id ? { ...updatedRecord, history: [auditEntry, ...(updatedRecord.history || r.history || [])] } : r));
  };

  const deleteAttendanceRecord = (id: string) => {
    setAttendanceRecords(prev => prev.filter(r => r.id !== id));
  };

  const getWorkerMonthlyAttendanceSummary = (workerId: string, monthYear: string): MonthlyAttendanceSummary => {
    const workerRecords = attendanceRecords.filter(
      r => r.workerId === workerId && r.date.startsWith(monthYear)
    );
    const worker = workers.find(w => w.id === workerId);
    const monthlySalary = worker ? worker.monthlySalary : 0;
    const dailyRate = monthlySalary > 0 ? monthlySalary / 30 : 0;
    const hourlyRate = monthlySalary > 0 ? monthlySalary / 240 : 0;

    let presentDays = 0;
    let absentDays = 0;
    let lateDays = 0;
    let leaveDays = 0;
    let totalOvertimeHours = 0;
    let totalDeductions = 0;

    workerRecords.forEach(r => {
      if (r.status === 'present') presentDays++;
      else if (r.status === 'absent') absentDays++;
      else if (r.status === 'late') lateDays++;
      else if (r.status === 'leave') leaveDays++;

      if (r.overtimeHours && r.overtimeHours > 0) {
        totalOvertimeHours += r.overtimeHours;
      }

      if (r.deductionAmount && r.deductionAmount > 0) {
        totalDeductions += r.deductionAmount;
      } else if (r.status === 'absent') {
        totalDeductions += Math.round(dailyRate);
      }
    });

    const estimatedOvertimeBonus = Math.round(totalOvertimeHours * hourlyRate * 1.5);

    return {
      presentDays,
      absentDays,
      lateDays,
      leaveDays,
      totalOvertimeHours: Math.round(totalOvertimeHours * 10) / 10,
      totalDeductions: Math.round(totalDeductions),
      estimatedOvertimeBonus
    };
  };

  const addInventoryItem = (itemData: Omit<InventoryItem, 'id'>) => {
    const newItem: InventoryItem = {
      ...itemData,
      id: `inv-${Date.now()}`
    };
    setInventory(prev => [newItem, ...prev]);
  };

  const updateInventoryItem = (updatedItem: InventoryItem) => {
    setInventory(prev => prev.map(item => item.id === updatedItem.id ? updatedItem : item));
  };

  const deleteInventoryItem = (itemId: string) => {
    setInventory(prev => prev.filter(item => item.id !== itemId));
  };

  const processSale = (saleData: Omit<SalesTransaction, 'id' | 'invoiceNumber'>, performedBy: string = 'محاسب المبيعات'): SalesTransaction => {
    const year = new Date().getFullYear();
    const salePrefix = `POS-${year}-`;
    const nextSeq = getNextSequenceNumber(salesTransactions.map(s => s.invoiceNumber), salePrefix, 101);
    const invoiceNumber = `${salePrefix}${String(nextSeq).padStart(3, '0')}`;
    const auditEntry = createAuditLog('created', `إصدار فاتورة بيع قطع غيار وزيوت برقم ${invoiceNumber} بمبلغ ${saleData.totalAmount} ${settings.currency}`, performedBy);

    const newSale: SalesTransaction = {
      ...saleData,
      id: `sale-${Date.now()}`,
      invoiceNumber,
      history: [auditEntry]
    };

    // Deduct quantity from inventory
    setInventory(prev => prev.map(invItem => {
      const soldItem = saleData.items.find(i => i.itemId === invItem.id);
      if (soldItem) {
        return {
          ...invItem,
          quantity: Math.max(0, invItem.quantity - soldItem.quantity)
        };
      }
      return invItem;
    }));

    setSalesTransactions(prev => [newSale, ...prev]);
    return newSale;
  };

  const updateSaleTransaction = (updated: SalesTransaction, performedBy: string = 'محاسب المبيعات', editReason?: string) => {
    const auditEntry = createAuditLog('updated', `تعديل فاتورة المبيعات (${editReason || 'تعديل البيانات أو الخصم'})`, performedBy);
    setSalesTransactions(prev => prev.map(s => s.id === updated.id ? { ...updated, history: [auditEntry, ...(updated.history || s.history || [])] } : s));
  };

  const deleteSaleTransaction = (saleId: string) => {
    const saleToDelete = salesTransactions.find(s => s.id === saleId);
    if (saleToDelete && Array.isArray(saleToDelete.items) && saleToDelete.items.length > 0) {
      setInventory(prev => prev.map(invItem => {
        const returnedQty = saleToDelete.items
          .filter(soldItem => soldItem.itemId === invItem.id)
          .reduce((sum, soldItem) => sum + soldItem.quantity, 0);
        if (returnedQty > 0) {
          return {
            ...invItem,
            quantity: invItem.quantity + returnedQty
          };
        }
        return invItem;
      }));
    }
    setSalesTransactions(prev => prev.filter(s => s.id !== saleId));
  };

  // Clear ALL records as explicitly requested by user: "اريد حذف جميع السجلات"
  const clearAllRecords = () => {
    setRepairOrders([]);
    setSalesTransactions([]);
    setExpenses([]);
    setWorkers([]);
    setSalaryPayments([]);
    setAttendanceRecords([]);
    setInventory([]);
  };

  // Manual Backup: Export complete local database snapshot as a JSON file
  const exportDatabaseBackup = () => {
    const savedEmployees = readLocalJson<any[] | undefined>(STORAGE_KEYS.EMPLOYEES_LIST, undefined);
    const backupData: WorkshopBackupData = {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      workshopName: settings.workshopName || 'مركز صيانة الورشة المتخصص',
      data: {
        settings,
        repairOrders,
        expenses,
        workers,
        salaryPayments,
        attendanceRecords,
        inventory,
        salesTransactions,
        paymentMethods,
        problemTypes,
        ...(Array.isArray(savedEmployees) ? { employees: savedEmployees } : {})
      }
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    const today = new Date().toISOString().split('T')[0];
    downloadAnchor.setAttribute('href', url);
    downloadAnchor.setAttribute('download', `workshop_local_backup_${today}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Manual Restore: Import JSON backup file to overwrite/restore localStorage database
  const importDatabaseBackup = (backupJson: any): { success: boolean; message: string } => {
    try {
      let parsed = backupJson;
      if (typeof backupJson === 'string') {
        parsed = JSON.parse(backupJson);
      }

      const payload = parsed?.data || parsed;

      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        return { success: false, message: 'ملف النسخة الاحتياطية غير صالح أو تالف.' };
      }

      const hasKnownSection =
        payload.settings ||
        Array.isArray(payload.repairOrders) ||
        Array.isArray(payload.expenses) ||
        Array.isArray(payload.workers) ||
        Array.isArray(payload.salaryPayments) ||
        Array.isArray(payload.attendanceRecords) ||
        Array.isArray(payload.inventory) ||
        Array.isArray(payload.salesTransactions);

      if (!hasKnownSection) {
        return { success: false, message: 'الملف لا يحتوي على بيانات ورشة صالحة للاستعادة.' };
      }

      const restoredCounts: string[] = [];

      if (payload.settings && typeof payload.settings === 'object') {
        setSettings(payload.settings);
        writeLocalJson(STORAGE_KEYS.SETTINGS, payload.settings);
      }
      if (Array.isArray(payload.repairOrders)) {
        setRepairOrders(payload.repairOrders);
        writeLocalJson(STORAGE_KEYS.REPAIRS, payload.repairOrders);
        restoredCounts.push(`${payload.repairOrders.length} أمر إصلاح`);
      }
      if (Array.isArray(payload.salesTransactions)) {
        setSalesTransactions(payload.salesTransactions);
        writeLocalJson(STORAGE_KEYS.SALES, payload.salesTransactions);
        restoredCounts.push(`${payload.salesTransactions.length} عملية بيع`);
      }
      if (Array.isArray(payload.expenses)) {
        setExpenses(payload.expenses);
        writeLocalJson(STORAGE_KEYS.EXPENSES, payload.expenses);
        restoredCounts.push(`${payload.expenses.length} مصروف`);
      }
      if (Array.isArray(payload.workers)) {
        setWorkers(payload.workers);
        writeLocalJson(STORAGE_KEYS.WORKERS, payload.workers);
        restoredCounts.push(`${payload.workers.length} عامل`);
      }
      if (Array.isArray(payload.salaryPayments)) {
        setSalaryPayments(payload.salaryPayments);
        writeLocalJson(STORAGE_KEYS.SALARIES, payload.salaryPayments);
      }
      if (Array.isArray(payload.attendanceRecords)) {
        setAttendanceRecords(payload.attendanceRecords);
        writeLocalJson(STORAGE_KEYS.ATTENDANCE, payload.attendanceRecords);
      }
      if (Array.isArray(payload.inventory)) {
        setInventory(payload.inventory);
        writeLocalJson(STORAGE_KEYS.INVENTORY, payload.inventory);
        restoredCounts.push(`${payload.inventory.length} صنف مخزون`);
      }
      if (Array.isArray(payload.paymentMethods)) {
        const normalized = normalizePaymentMethods(payload.paymentMethods);
        setPaymentMethods(normalized);
        writeLocalJson(STORAGE_KEYS.PAYMENT_METHODS, normalized);
      }
      if (Array.isArray(payload.problemTypes)) {
        setProblemTypes(payload.problemTypes);
        writeLocalJson(STORAGE_KEYS.PROBLEM_TYPES, payload.problemTypes);
      }
      if (Array.isArray(payload.employees) && payload.employees.length > 0) {
        writeLocalJson(STORAGE_KEYS.EMPLOYEES_LIST, payload.employees);
      }

      const summary = restoredCounts.length > 0 ? ` (${restoredCounts.join('، ')})` : '';
      return { success: true, message: `تمت استعادة كافة بيانات الورشة من النسخة الاحتياطية بنجاح!${summary}` };
    } catch (err: any) {
      return { success: false, message: `تعذر استيراد ملف النسخة الاحتياطية: ${err?.message || 'خطأ غير معروف'}` };
    }
  };

  return (
    <WorkshopContext.Provider
      value={{
        settings,
        updateSettings,
        paymentMethods,
        addPaymentMethod,
        problemTypes,
        addProblemType,
        getPaymentMethodLabel,
        repairOrders,
        addRepairOrder,
        addPaymentToOrder,
        updateRepairStatus,
        updateRepairOrder,
        updateOrderSignature,
        clearOrderSignature,
        toggleArchiveOrder,
        deleteRepairOrder,
        expenses,
        addExpense,
        updateExpense,
        deleteExpense,
        workers,
        addWorker,
        updateWorker,
        deleteWorker,
        salaryPayments,
        payWorkerSalary,
        updateSalaryPayment,
        deleteSalaryPayment,
        attendanceRecords,
        addAttendanceRecord,
        updateAttendanceRecord,
        deleteAttendanceRecord,
        getWorkerMonthlyAttendanceSummary,
        inventory,
        addInventoryItem,
        updateInventoryItem,
        deleteInventoryItem,
        salesTransactions,
        processSale,
        updateSaleTransaction,
        deleteSaleTransaction,
        clearAllRecords,
        exportDatabaseBackup,
        importDatabaseBackup,
      }}
    >
      {children}
    </WorkshopContext.Provider>
  );
};

export const useWorkshop = () => {
  const context = useContext(WorkshopContext);
  if (!context) {
    throw new Error('useWorkshop must be used within a WorkshopProvider');
  }
  return context;
};
