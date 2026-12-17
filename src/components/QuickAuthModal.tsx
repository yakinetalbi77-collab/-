import { ArrowLeft, IdCard, Plane, Store, X } from 'lucide-react';
import { RegisteredAccount } from '../types/marketplace';

interface QuickAuthModalProps {
  isOpen: boolean;
  accounts: RegisteredAccount[];
  onClose: () => void;
  onQuickLogin: (account: RegisteredAccount) => void;
  onOpenFullAuth: () => void;
}

export function QuickAuthModal({
  isOpen,
  accounts,
  onClose,
  onQuickLogin,
  onOpenFullAuth,
}: QuickAuthModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D3B43]/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-auth-title"
    >
      <div className="w-full max-w-lg bg-white border border-[#E6DFD1] rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E6DFD1]">
          <div>
            <h2 id="quick-auth-title" className="text-base font-bold text-[#102A30]">
              فعّل حسابك لإتمام العملية في ثوانٍ
            </h2>
            <p className="text-xs text-[#4A6066] mt-0.5">
              اختر حساباً تجريبياً للدخول الفوري بنقرة واحدة أو سجّل بهويتك الوطنية.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 text-[#4A6066] hover:text-[#114B55] rounded-lg hover:bg-[#F5EFE3] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {accounts.slice(0, 2).map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => {
                  onQuickLogin(acc);
                  onClose();
                }}
                className="text-right p-4 rounded-xl border border-[#D8CFC0] bg-[#FAF8F3] hover:bg-white hover:border-[#114B55] transition-colors group flex items-start justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#114B55]">
                    {acc.activeRole === 'merchant' ? (
                      <Store className="w-4 h-4 shrink-0" />
                    ) : (
                      <Plane className="w-4 h-4 text-[#8F6B30] shrink-0" />
                    )}
                    <span>
                      {acc.activeRole === 'merchant'
                        ? 'دخول فوري كتاجر'
                        : 'دخول فوري كمسافر'}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#102A30] mt-1 truncate">
                    {acc.name}
                  </div>
                  <div className="text-[11px] text-[#4A6066] mt-0.5">
                    موثق · {acc.city}
                  </div>
                </div>
                <ArrowLeft className="w-4 h-4 text-[#4A6066] group-hover:text-[#114B55] shrink-0 mt-1" />
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-[#F0EAE0] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullAuth();
              }}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#114B55] hover:underline"
            >
              <IdCard className="w-4 h-4" />
              <span>تسجيل الدخول بالبريد أو إنشاء حساب جديد بالهوية</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-[#4A6066] hover:bg-[#F5EFE3] rounded-lg transition-colors"
            >
              متابعة التصفح كزائر
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
