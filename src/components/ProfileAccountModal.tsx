import { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  IdCard,
  LogOut,
  Plane,
  Store,
  Upload,
  X,
} from 'lucide-react';
import {
  DealReview,
  NationalIdAttachment,
  UserProfile,
  UserRole,
} from '../types/marketplace';
import { processNationalIdFile } from '../utils/idCardHelper';
import { TrustBadge } from './TrustBadge';
import { computeTrustMetrics } from '../utils/trustScore';

interface ProfileAccountModalProps {
  isOpen: boolean;
  userProfile: UserProfile;
  reviews: DealReview[];
  completedDealsCount: number;
  onClose: () => void;
  onUpdateProfile: (updated: UserProfile) => void;
  onSignOut: () => void;
}

export function ProfileAccountModal({
  isOpen,
  userProfile,
  reviews,
  completedDealsCount,
  onClose,
  onUpdateProfile,
  onSignOut,
}: ProfileAccountModalProps) {
  const [name, setName] = useState(userProfile.name);
  const [phone, setPhone] = useState(userProfile.phone);
  const [city, setCity] = useState(userProfile.city);
  const [country, setCountry] = useState(userProfile.country);
  const [activeRole, setActiveRole] = useState<UserRole>(userProfile.activeRole);
  const [nationalIdNumber, setNationalIdNumber] = useState(
    userProfile.nationalIdNumber,
  );
  const [nationalIdCard, setNationalIdCard] = useState<NationalIdAttachment | undefined>(
    userProfile.nationalIdCard,
  );
  const [note, setNote] = useState(userProfile.businessOrTravelNote || '');

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const processed = await processNationalIdFile(file);
    setNationalIdCard(processed);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...userProfile,
      name: name.trim() || userProfile.name,
      phone: phone.trim() || userProfile.phone,
      city: city.trim() || userProfile.city,
      country: country.trim() || userProfile.country,
      activeRole,
      nationalIdNumber: nationalIdNumber.trim() || userProfile.nationalIdNumber,
      nationalIdVerified: Boolean(nationalIdNumber.trim()),
      nationalIdCard,
      businessOrTravelNote: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D3B43]/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full max-w-xl bg-white border border-[#E6DFD1] rounded-2xl shadow-xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DFD1]">
          <h2 id="profile-modal-title" className="text-lg font-bold text-[#102A30]">
            الملف الشخصي وتوثيق الهوية الوطنية
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 text-[#4A6066] hover:text-[#114B55] rounded-lg hover:bg-[#F5EFE3] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Account Trust Summary */}
          {(() => {
            const myTrust = computeTrustMetrics({
              targetName: userProfile.name,
              targetRole: activeRole,
              baseRating: 4.9,
              baseCompletedCount: Math.max(completedDealsCount, 1),
              verifiedId: userProfile.nationalIdVerified,
              verifiedTicket: activeRole === 'traveler',
              reviews,
            });
            return (
              <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#102A30]">
                  رصيد الثقة والموثوقية ({myTrust.trustPoints} نقطة مكتسبة)
                </div>
                <TrustBadge metrics={myTrust} />
              </div>
            );
          })()}

          {/* Role Switch */}
          <div>
            <label className="block text-xs font-medium text-[#102A30] mb-2">
              صفة الحساب الحالية
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setActiveRole('merchant')}
                className={`p-3 rounded-xl border text-right flex items-center gap-2.5 transition-colors ${
                  activeRole === 'merchant'
                    ? 'border-[#114B55] bg-[#FAF5EB] text-[#102A30]'
                    : 'border-[#E6DFD1] text-[#4A6066] hover:bg-[#FAF8F3]'
                }`}
              >
                <Store className="w-4 h-4 text-[#114B55] shrink-0" />
                <span className="text-sm font-semibold">تاجر</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveRole('traveler')}
                className={`p-3 rounded-xl border text-right flex items-center gap-2.5 transition-colors ${
                  activeRole === 'traveler'
                    ? 'border-[#114B55] bg-[#FAF5EB] text-[#102A30]'
                    : 'border-[#E6DFD1] text-[#4A6066] hover:bg-[#FAF8F3]'
                }`}
              >
                <Plane className="w-4 h-4 text-[#8F6B30] shrink-0" />
                <span className="text-sm font-semibold">مسافر</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#102A30] mb-1">
                الاسم الكامل
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#102A30] mb-1">
                رقم الهاتف
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#102A30] mb-1">
                الدولة
              </label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#102A30] mb-1">
                المدينة
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#102A30] mb-1">
                رقم بطاقة التعريف
              </label>
              <input
                type="text"
                required
                value={nationalIdNumber}
                onChange={(e) => setNationalIdNumber(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#102A30] mb-1">
              ملاحظات النشاط التجاري أو مسار السفر
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
            />
          </div>

          {/* Attached National ID Card */}
          <div className="p-4 rounded-xl border border-[#E6DFD1] bg-[#FAF8F3] space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[#102A30] flex items-center gap-1.5">
                <IdCard className="w-4 h-4 text-[#114B55]" />
                <span>بطاقة التعريف الوطنية المرفقة</span>
              </div>
              {userProfile.nationalIdVerified && (
                <span className="text-xs font-medium text-[#8F6B30] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#114B55]" />
                  موثق
                </span>
              )}
            </div>

            {nationalIdCard ? (
              <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-lg border border-[#E6DFD1]">
                <div className="flex items-center gap-3 min-w-0">
                  {nationalIdCard.previewDataUrl ? (
                    <img
                      src={nationalIdCard.previewDataUrl}
                      alt="بطاقة التعريف الوطنية"
                      className="w-20 h-14 object-cover rounded border border-[#E6DFD1] shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-12 rounded border border-[#E6DFD1] bg-[#FAF8F3] flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 text-[#114B55]" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#102A30] truncate">
                      {nationalIdCard.fileName}
                    </div>
                    <div className="text-[11px] text-[#4A6066] font-mono tabular-nums mt-0.5">
                      {nationalIdCard.fileSizeKb} KB · {nationalIdCard.uploadedAt}
                    </div>
                  </div>
                </div>
                <label className="text-xs font-semibold text-[#114B55] hover:underline cursor-pointer shrink-0">
                  تحديث الصورة
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            ) : (
              <label className="flex items-center justify-between gap-3 bg-white p-3 rounded-lg border border-dashed border-[#C7A163] cursor-pointer hover:bg-[#FAF5EB] transition-colors">
                <div className="flex items-center gap-2 text-xs text-[#4A6066]">
                  <Upload className="w-4 h-4 text-[#114B55]" />
                  <span>إرفاق أو تحديث صورة بطاقة التعريف الوطنية</span>
                </div>
                <span className="text-xs font-semibold text-[#8F6B30]">اختيار ملف</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#E6DFD1]">
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#4A6066] hover:bg-[#F5EFE3] rounded-lg transition-colors"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors"
              >
                حفظ التغييرات
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
