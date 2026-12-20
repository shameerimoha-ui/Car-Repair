import React, { useState } from 'react';
import { useAuth, ROLE_LABELS } from '../context/AuthContext';
import { Wrench, Lock, User, KeyRound, AlertCircle, Sparkles, X } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const { loginWithCredentials, quickSwitchUser, employees, currentUser } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pinTargetUid, setPinTargetUid] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');

  if (!isOpen) return null;

  const pinTargetEmployee = pinTargetUid ? employees.find(e => e.uid === pinTargetUid) || null : null;

  const handleQuickSwitchClick = (emp: typeof employees[number]) => {
    setError(null);
    if (!emp.active) {
      setError('هذا الحساب معطل حالياً.');
      return;
    }
    if (emp.pin && emp.pin.trim().length > 0 && currentUser?.uid !== emp.uid) {
      setPinTargetUid(emp.uid);
      setPinInput('');
      return;
    }
    const res = quickSwitchUser(emp);
    if (res.success) {
      setPinTargetUid(null);
      setPinInput('');
      onClose();
    } else if (res.message) {
      setError(res.message);
    }
  };

  const handlePinVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinTargetEmployee) return;
    setError(null);
    const res = quickSwitchUser(pinTargetEmployee, pinInput);
    if (res.success) {
      setPinTargetUid(null);
      setPinInput('');
      onClose();
    } else {
      setError(res.message || 'رمز PIN غير صحيح.');
      setPinInput('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const result = loginWithCredentials(identifier, password);
    if (result.success) {
      setIdentifier('');
      setPassword('');
      onClose();
    } else {
      setError(result.message || 'اسم المستخدم أو كلمة المرور غير صحيحة');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 text-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-800 animate-in fade-in zoom-in duration-200">
        
        {/* Top Banner */}
        <div className="p-6 text-center bg-gradient-to-b from-slate-800 to-slate-900 border-b border-slate-800 relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute left-4 top-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-16 h-16 bg-amber-500 text-slate-950 rounded-2xl mx-auto flex items-center justify-center font-black shadow-lg shadow-amber-500/20 mb-3">
            <Wrench className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-white">تبديل الحساب / تسجيل الدخول المحلي</h2>
          <p className="text-xs text-slate-400 mt-1">يعمل بالكامل محلياً بدون إنترنت مع دعم رمز PIN الاختياري</p>
        </div>

        <div className="p-6 space-y-6">

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick Staff Switcher */}
          <div className="bg-slate-800/60 rounded-2xl p-4 border border-slate-700/60">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="text-xs font-black text-amber-400 uppercase tracking-wider">
                الدخول السريع بحسابات كادر الورشة
              </h3>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              اختر حساب الموظف للتبديل الفوري داخل الورشة:
            </p>

            <div className="grid grid-cols-2 gap-2">
              {employees.map(emp => {
                const isCurrent = currentUser?.uid === emp.uid;
                const hasPin = Boolean(emp.pin && emp.pin.trim().length > 0);

                return (
                  <button
                    key={emp.uid}
                    type="button"
                    onClick={() => handleQuickSwitchClick(emp)}
                    className={`p-2.5 rounded-xl border text-right transition flex items-center gap-2.5 cursor-pointer ${
                      isCurrent
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : pinTargetUid === emp.uid
                        ? 'bg-slate-800 border-amber-400 text-white'
                        : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-amber-500/50 hover:bg-slate-800'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                      emp.role === 'owner' ? 'bg-amber-500 text-slate-950' :
                      emp.role === 'accountant' ? 'bg-emerald-600 text-white' :
                      emp.role === 'receptionist' ? 'bg-purple-600 text-white' : 'bg-blue-600 text-white'
                    }`}>
                      {emp.displayName.substring(0, 1)}
                    </div>
                    <div className="overflow-hidden flex-1 min-w-0">
                      <span className="font-bold text-xs flex items-center gap-1 truncate">
                        <span className="truncate">{emp.displayName}</span>
                        {hasPin && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                      </span>
                      <span className="text-[10px] text-slate-400 block truncate">{ROLE_LABELS[emp.role]}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {pinTargetEmployee && (
              <form onSubmit={handlePinVerify} className="mt-3 pt-3 border-t border-slate-700/80 flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    placeholder={`أدخل رمز PIN لـ ${pinTargetEmployee.displayName}`}
                    value={pinInput}
                    onChange={e => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full pr-9 pl-3 py-2 bg-slate-950 border border-amber-500/60 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-amber-400 dir-ltr text-center tracking-widest"
                  />
                  <Lock className="w-3.5 h-3.5 text-amber-400 absolute right-3 top-2.5" />
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition cursor-pointer shrink-0"
                >
                  تأكيد
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPinTargetUid(null);
                    setPinInput('');
                    setError(null);
                  }}
                  className="px-2.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-bold transition cursor-pointer shrink-0"
                >
                  إلغاء
                </button>
              </form>
            )}
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-800"></div>
            <span className="flex-shrink mx-4 text-[10px] font-bold text-slate-500 uppercase">أو الدخول باسم المستخدم وكلمة المرور</span>
            <div className="flex-grow border-t border-slate-800"></div>
          </div>

          {/* Local Credentials Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-slate-400 text-xs font-bold mb-1">اسم المستخدم أو البريد الإلكتروني</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="admin"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  className="w-full pl-3 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl font-bold text-xs text-white focus:border-amber-500 dir-ltr"
                />
                <User className="w-4 h-4 text-slate-500 absolute right-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 text-xs font-bold mb-1">كلمة المرور</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-3 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl font-bold text-xs text-white focus:border-amber-500 dir-ltr"
                />
                <KeyRound className="w-4 h-4 text-slate-500 absolute right-3 top-3" />
              </div>
              <p className="text-[10px] text-slate-500 mt-1.5">
                حساب المدير الافتراضي: <span className="font-mono text-amber-400 dir-ltr inline-block">admin / admin123</span> (يمكن تغييره من الإعدادات)
              </p>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition shadow-lg shadow-amber-500/10 cursor-pointer"
            >
              تسجيل الدخول
            </button>
          </form>

        </div>
      </div>
    </div>
  );
};
