import React, { createContext, useContext, useState, useEffect } from 'react';
import { WorkshopUser, UserRole, UserPermissions } from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: 'مالك / مدير عام الورشة',
  manager: 'مدير الورشة',
  receptionist: 'موظف الاستقبال والكاشير',
  technician: 'مهندس / فني جيرات',
  accountant: 'محاسب مالي'
};

export const ROLE_DEFAULT_PERMISSIONS: Record<UserRole, UserPermissions> = {
  owner: {
    manageEmployees: true,
    viewFinancials: true,
    createRepairOrder: true,
    editRepairOrder: true,
    deleteRepairOrder: true,
    processPayment: true,
    manageExpenses: true,
    manageInventory: true,
    manageSettings: true
  },
  manager: {
    manageEmployees: true,
    viewFinancials: true,
    createRepairOrder: true,
    editRepairOrder: true,
    deleteRepairOrder: true,
    processPayment: true,
    manageExpenses: true,
    manageInventory: true,
    manageSettings: true
  },
  receptionist: {
    manageEmployees: false,
    viewFinancials: false,
    createRepairOrder: true,
    editRepairOrder: true,
    deleteRepairOrder: false,
    processPayment: true,
    manageExpenses: false,
    manageInventory: true,
    manageSettings: false
  },
  technician: {
    manageEmployees: false,
    viewFinancials: false,
    createRepairOrder: false,
    editRepairOrder: false,
    deleteRepairOrder: false,
    processPayment: false,
    manageExpenses: false,
    manageInventory: false,
    manageSettings: false
  },
  accountant: {
    manageEmployees: false,
    viewFinancials: true,
    createRepairOrder: true,
    editRepairOrder: true,
    deleteRepairOrder: false,
    processPayment: true,
    manageExpenses: true,
    manageInventory: true,
    manageSettings: false
  }
};

/**
 * Compact synchronous pure-JS SHA-256 helper so local password hashing works
 * identically across offline browsers, HTTP, HTTPS, and Capacitor WebViews.
 */
function sha256Hex(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
      const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map(n => n.toString(16).padStart(8, '0'))
    .join('');
}

const HASH_SALT = 'workshop_offline_salt_v1::';
export const hashLocalPassword = (password: string): string => sha256Hex(`${HASH_SALT}${password}`);

const INITIAL_EMPLOYEES: WorkshopUser[] = [
  {
    uid: 'emp-admin-001',
    username: 'admin',
    email: 'admin@workshop.local',
    displayName: 'مدير الورشة (admin)',
    role: 'owner',
    phone: '773070100',
    active: true,
    permissions: ROLE_DEFAULT_PERMISSIONS.owner,
    passwordHash: hashLocalPassword('admin123'),
    createdAt: new Date().toISOString()
  }
];

const DEMO_EMPLOYEE_UIDS = new Set([
  'emp-owner-001',
  'emp-reception-002',
  'emp-tech-003',
  'emp-acc-004'
]);
const DEMO_EMPLOYEE_EMAILS = new Set([
  'owner@workshop.com',
  'reception@workshop.com',
  'tech@workshop.com',
  'accountant@workshop.com',
  'reception@workshop.local',
  'tech@workshop.local',
  'accountant@workshop.local'
]);
const DEMO_STAFF_PURGE_KEY = 'workshop_demo_staff_purged_v2';

const isDemoEmployee = (emp?: Partial<WorkshopUser> | null): boolean => {
  if (!emp) return false;
  if (emp.uid && DEMO_EMPLOYEE_UIDS.has(emp.uid)) return true;
  if (emp.email && DEMO_EMPLOYEE_EMAILS.has(emp.email.toLowerCase())) return true;
  const name = (emp.displayName || '').trim();
  if (name.includes('أبو أحمد') || name.includes('ابو احمد')) return true;
  return false;
};

const STORAGE_KEYS = {
  CURRENT_USER: 'workshop_current_user_v1',
  EMPLOYEES_LIST: 'workshop_employees_list_v1'
};

interface AuthContextType {
  currentUser: WorkshopUser | null;
  employees: WorkshopUser[];
  loading: boolean;
  loginWithCredentials: (identifier: string, password: string) => { success: boolean; message?: string };
  quickSwitchUser: (user: WorkshopUser, pin?: string) => { success: boolean; message?: string };
  changePassword: (currentPassword: string, newPassword: string, targetUid?: string) => { success: boolean; message: string };
  logout: () => void;
  createEmployee: (data: Omit<WorkshopUser, 'uid' | 'createdAt' | 'passwordHash'> & { password?: string }) => { success: boolean; message: string };
  updateEmployee: (user: WorkshopUser, newPassword?: string) => void;
  deleteEmployee: (uid: string) => { success: boolean; message?: string };
  hasPermission: (perm: keyof UserPermissions) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const normalizeEmployees = (list: WorkshopUser[]): WorkshopUser[] => {
  const hasOwner = list.some(e => e.role === 'owner' || e.username === 'admin');
  const normalized = list.map(emp => {
    const fallbackUsername =
      emp.username ||
      (emp.role === 'owner' ? 'admin' : emp.email?.split('@')[0] || emp.uid);
    const passwordHash =
      emp.passwordHash ||
      (emp.role === 'owner' || fallbackUsername === 'admin' ? hashLocalPassword('admin123') : undefined);
    return {
      ...emp,
      username: fallbackUsername,
      passwordHash,
    };
  });

  if (!hasOwner) {
    return [INITIAL_EMPLOYEES[0], ...normalized];
  }
  return normalized;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading] = useState(false);

  const [employees, setEmployees] = useState<WorkshopUser[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.EMPLOYEES_LIST);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const alreadyPurged = localStorage.getItem(DEMO_STAFF_PURGE_KEY) === '1';
          const filtered = alreadyPurged
            ? parsed
            : parsed.filter((emp: WorkshopUser) => !isDemoEmployee(emp));
          if (!alreadyPurged) {
            localStorage.setItem(DEMO_STAFF_PURGE_KEY, '1');
          }
          return normalizeEmployees(filtered);
        }
      }
      localStorage.setItem(DEMO_STAFF_PURGE_KEY, '1');
    } catch {
      // Fallback to default admin account
    }
    return INITIAL_EMPLOYEES;
  });

  const [currentUser, setCurrentUser] = useState<WorkshopUser | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.uid && !isDemoEmployee(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to default admin account
    }
    return INITIAL_EMPLOYEES[0];
  });

  // Keep local storage synchronized
  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.EMPLOYEES_LIST, JSON.stringify(employees));
    } catch {
      // Ignore storage quota errors
    }
  }, [employees]);

  const loginWithCredentials = (identifier: string, password: string): { success: boolean; message?: string } => {
    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId || !password) {
      return { success: false, message: 'يرجى إدخال اسم المستخدم وكلمة المرور.' };
    }

    const matched = employees.find(
      e =>
        (e.username && e.username.toLowerCase() === cleanId) ||
        e.email.toLowerCase() === cleanId
    );

    if (!matched) {
      return { success: false, message: 'اسم المستخدم أو البريد الإلكتروني غير موجود.' };
    }

    if (!matched.active) {
      return { success: false, message: 'حساب الموظف معطل. يرجى التواصل مع مدير الورشة.' };
    }

    if (matched.passwordHash) {
      const candidateHash = hashLocalPassword(password);
      if (candidateHash !== matched.passwordHash) {
        return { success: false, message: 'كلمة المرور غير صحيحة.' };
      }
    } else if (matched.pin) {
      if (password !== matched.pin) {
        return { success: false, message: 'رمز PIN / كلمة المرور غير صحيحة.' };
      }
    } else {
      return { success: false, message: 'لم يتم تعيين كلمة مرور لهذا الحساب. يمكنك الدخول عبر التبديل السريع أو تعيين كلمة مرور من إدارة الموظفين.' };
    }

    setCurrentUser(matched);
    return { success: true };
  };

  const quickSwitchUser = (user: WorkshopUser, pin?: string): { success: boolean; message?: string } => {
    if (!user.active) {
      return { success: false, message: 'هذا الحساب معطل حالياً.' };
    }
    if (user.pin && user.pin.trim().length > 0 && user.pin.trim() !== (pin || '').trim()) {
      return { success: false, message: 'رمز PIN غير صحيح. يرجى المحاولة مرة أخرى.' };
    }
    setCurrentUser(user);
    return { success: true };
  };

  const changePassword = (
    currentPassword: string,
    newPassword: string,
    targetUid?: string
  ): { success: boolean; message: string } => {
    const uid = targetUid || currentUser?.uid || employees.find(e => e.role === 'owner' || e.username === 'admin')?.uid;
    if (!uid) {
      return { success: false, message: 'لم يتم العثور على الحساب المطلوب.' };
    }
    const target = employees.find(e => e.uid === uid);
    if (!target) {
      return { success: false, message: 'لم يتم العثور على الحساب المطلوب.' };
    }

    if (newPassword.trim().length < 4) {
      return { success: false, message: 'يجب أن تتكون كلمة المرور الجديدة من 4 أحرف/أرقام على الأقل.' };
    }

    if (target.passwordHash) {
      if (hashLocalPassword(currentPassword) !== target.passwordHash) {
        return { success: false, message: 'كلمة المرور الحالية غير صحيحة.' };
      }
    }

    const updated: WorkshopUser = {
      ...target,
      passwordHash: hashLocalPassword(newPassword.trim())
    };
    setEmployees(prev => prev.map(e => e.uid === uid ? updated : e));
    if (currentUser && currentUser.uid === uid) {
      setCurrentUser(updated);
    }

    return { success: true, message: `تم تغيير كلمة المرور لحساب (${target.username || target.displayName}) بنجاح وحفظها محلياً!` };
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const createEmployee = (
    data: Omit<WorkshopUser, 'uid' | 'createdAt' | 'passwordHash'> & { password?: string }
  ): { success: boolean; message: string } => {
    const cleanUsername = (data.username || data.email.split('@')[0] || '').trim().toLowerCase();
    const existing = employees.find(
      e =>
        e.email.toLowerCase() === data.email.toLowerCase() ||
        (cleanUsername && e.username?.toLowerCase() === cleanUsername)
    );
    if (existing) {
      return { success: false, message: 'اسم المستخدم أو البريد الإلكتروني مستخدم بالفعل لموظف آخر!' };
    }

    const newEmp: WorkshopUser = {
      uid: `emp-${Date.now()}`,
      username: cleanUsername || `user-${Date.now()}`,
      email: data.email,
      displayName: data.displayName,
      role: data.role,
      phone: data.phone,
      active: data.active,
      pin: data.pin?.trim() || undefined,
      passwordHash: data.password && data.password.trim().length > 0 ? hashLocalPassword(data.password.trim()) : undefined,
      permissions: data.permissions || ROLE_DEFAULT_PERMISSIONS[data.role],
      createdAt: new Date().toISOString()
    };

    setEmployees(prev => [...prev, newEmp]);
    return { success: true, message: 'تم إضافة الموظف الجديد وحفظ حسابه محلياً بنجاح!' };
  };

  const updateEmployee = (updated: WorkshopUser, newPassword?: string) => {
    const finalUser: WorkshopUser = {
      ...updated,
      passwordHash:
        newPassword && newPassword.trim().length > 0
          ? hashLocalPassword(newPassword.trim())
          : updated.passwordHash
    };
    setEmployees(prev => prev.map(e => e.uid === finalUser.uid ? finalUser : e));
    if (currentUser && currentUser.uid === finalUser.uid) {
      setCurrentUser(finalUser);
    }
  };

  const deleteEmployee = (uid: string): { success: boolean; message?: string } => {
    if (employees.length <= 1) {
      return { success: false, message: 'لا يمكن حذف الموظف الأخير في الورشة!' };
    }
    const remaining = employees.filter(e => e.uid !== uid);
    setEmployees(remaining);
    if (currentUser && currentUser.uid === uid) {
      setCurrentUser(remaining[0] || null);
    }
    return { success: true };
  };

  const hasPermission = (perm: keyof UserPermissions): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === 'owner') return true;
    return Boolean(currentUser.permissions[perm]);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        employees,
        loading,
        loginWithCredentials,
        quickSwitchUser,
        changePassword,
        logout,
        createEmployee,
        updateEmployee,
        deleteEmployee,
        hasPermission
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
