import { useState } from 'react';
import { CheckCircle2, Plane, ShieldCheck, X } from 'lucide-react';
import {
  Deal,
  DealReview,
  SourcingRequest,
  TravelerTrip,
  UserProfile,
} from '../types/marketplace';
import { MediaSlot } from './MediaSlot';
import { TrustBadge } from './TrustBadge';
import { computeTrustMetrics } from '../utils/trustScore';

interface DetailOfferModalProps {
  selectedRequest: SourcingRequest | null;
  selectedTrip: TravelerTrip | null;
  userProfile: UserProfile;
  openRequests: SourcingRequest[];
  reviews: DealReview[];
  onClose: () => void;
  onCreateDeal: (deal: Deal) => void;
}

export function DetailOfferModal({
  selectedRequest,
  selectedTrip,
  userProfile,
  openRequests,
  reviews,
  onClose,
  onCreateDeal,
}: DetailOfferModalProps) {
  const [proposedCommission, setProposedCommission] = useState(
    selectedRequest ? String(selectedRequest.travelerCommissionUsd) : '180',
  );
  const [returnDate, setReturnDate] = useState(
    selectedRequest ? selectedRequest.deadlineDate : '2027-01-18',
  );
  const [note, setNote] = useState('');

  // For booking a traveler trip
  const [attachedRequestId, setAttachedRequestId] = useState<string>('custom');
  const [customGoodsTitle, setCustomGoodsTitle] = useState('');
  const [customBudget, setCustomBudget] = useState('800');
  const [customWeight, setCustomWeight] = useState('6');

  if (!selectedRequest && !selectedTrip) return null;

  const handleOfferOnRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;

    const commissionVal = Math.max(20, Number(proposedCommission) || selectedRequest.travelerCommissionUsd);
    const deal: Deal = {
      id: `deal-${Date.now()}`,
      requestId: selectedRequest.id,
      title: selectedRequest.title,
      country: selectedRequest.country,
      targetCity: selectedRequest.targetCity,
      merchantName: selectedRequest.merchantName,
      travelerName: userProfile.name,
      goodsBudgetUsd: selectedRequest.goodsBudgetUsd,
      agreedCommissionUsd: commissionVal,
      estimatedWeightKg: selectedRequest.estimatedWeightKg,
      expectedReturnDate: returnDate,
      stage: 'pending_acceptance',
      createdAt: new Date().toISOString().slice(0, 10),
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderRole: 'traveler',
          senderName: userProfile.name,
          text:
            note.trim() ||
            `مرحباً، أنا متجه إلى ${selectedRequest.targetCity} ويمكنني شراء وفحص "${selectedRequest.title}" وإحضارها بتاريخ ${returnDate} مقابل عمولة $${commissionVal}.`,
          timestamp: 'الآن',
        },
      ],
    };

    onCreateDeal(deal);
    onClose();
  };

  const handleBookTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;

    const linkedReq = openRequests.find((r) => r.id === attachedRequestId);
    const title = linkedReq ? linkedReq.title : customGoodsTitle.trim();
    if (!title) return;

    const budgetVal = linkedReq ? linkedReq.goodsBudgetUsd : Math.max(50, Number(customBudget) || 500);
    const weightVal = linkedReq
      ? linkedReq.estimatedWeightKg
      : Math.max(0.5, Number(customWeight) || 5);
    const commVal = Math.max(
      selectedTrip.minCommissionUsd,
      Math.round((budgetVal * selectedTrip.commissionRatePercent) / 100),
    );

    const deal: Deal = {
      id: `deal-${Date.now()}`,
      requestId: linkedReq?.id,
      tripId: selectedTrip.id,
      title,
      country: selectedTrip.destinationCountry,
      targetCity: selectedTrip.destinationCity,
      merchantName: userProfile.name,
      travelerName: selectedTrip.travelerName,
      goodsBudgetUsd: budgetVal,
      agreedCommissionUsd: commVal,
      estimatedWeightKg: weightVal,
      expectedReturnDate: selectedTrip.returnDate,
      stage: 'pending_acceptance',
      createdAt: new Date().toISOString().slice(0, 10),
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderRole: 'merchant',
          senderName: userProfile.name,
          text:
            note.trim() ||
            `مرحباً ${selectedTrip.travelerName}، أود حجز مساحة ${weightVal} كجم في رحلتك إلى ${selectedTrip.destinationCity} لشراء وجلب "${title}".`,
          timestamp: 'الآن',
        },
      ],
    };

    onCreateDeal(deal);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D3B43]/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl bg-white border border-[#E6DFD1] rounded-2xl shadow-xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DFD1]">
          <h2 className="text-lg font-bold text-[#102A30] truncate">
            {selectedRequest ? 'تفاصيل طلب البضاعة وتقديم عرض' : 'تفاصيل رحلة المسافر وحجز مساحة'}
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

        {selectedRequest && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-5 items-start">
              <div className="sm:col-span-2 aspect-[4/3] rounded-lg overflow-hidden border border-[#E6DFD1] bg-[#FAF8F3]">
                <MediaSlot
                  src={selectedRequest.imageUrl}
                  alt={selectedRequest.title}
                  categoryLabel={selectedRequest.category}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-3 space-y-2.5">
                <div className="text-xs text-[#4A6066] flex flex-wrap items-center gap-1.5">
                  <span>{selectedRequest.country}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedRequest.targetCity}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedRequest.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>الأولوية: {selectedRequest.urgency}</span>
                </div>
                <h3 className="text-lg font-bold text-[#102A30] leading-snug">
                  {selectedRequest.title}
                </h3>
                <p className="text-sm text-[#4A6066] leading-relaxed">
                  {selectedRequest.description}
                </p>
                <div className="text-xs text-[#4A6066] pt-1">
                  السوق المقترح: <span className="font-semibold text-[#102A30]">{selectedRequest.marketHint}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#E6DFD1]">
              <div>
                <div className="text-xs text-[#4A6066]">ميزانية البضاعة</div>
                <div className="text-base font-semibold text-[#102A30] font-mono tabular-nums mt-0.5">
                  ${selectedRequest.goodsBudgetUsd}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#4A6066]">العمولة المقترحة</div>
                <div className="text-base font-semibold text-[#8F6B30] font-mono tabular-nums mt-0.5">
                  ${selectedRequest.travelerCommissionUsd}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#4A6066]">الوزن التقديري</div>
                <div className="text-base font-semibold text-[#102A30] font-mono tabular-nums mt-0.5">
                  {selectedRequest.estimatedWeightKg} كجم
                </div>
              </div>
              <div>
                <div className="text-xs text-[#4A6066]">التاجر</div>
                <div className="text-sm font-semibold text-[#102A30] mt-0.5 truncate">
                  {selectedRequest.merchantName}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#102A30]">سجل موثوقية التاجر:</span>
              <TrustBadge
                metrics={computeTrustMetrics({
                  targetName: selectedRequest.merchantName,
                  targetRole: 'merchant',
                  baseRating: selectedRequest.merchantRating,
                  baseCompletedCount: selectedRequest.merchantDealsCount,
                  verifiedId: true,
                  reviews,
                })}
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-[#102A30]">
              {selectedRequest.requiresVideoInspection && (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#114B55]" />
                  يتطلب فحصاً بالفيديو قبل الشراء
                </span>
              )}
              {selectedRequest.requiresFactoryInvoice && (
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#8F6B30]" />
                  يتطلب فاتورة شراء رسمية
                </span>
              )}
            </div>

            <form onSubmit={handleOfferOnRequest} className="space-y-4 pt-2 border-t border-[#E6DFD1]">
              <div className="text-sm font-semibold text-[#102A30]">
                تقديم عرض توصيل وشراء بصفتك ({userProfile.name})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#102A30] mb-1">
                    العمولة المطلوبة ($)
                  </label>
                  <input
                    type="number"
                    min={20}
                    required
                    value={proposedCommission}
                    onChange={(e) => setProposedCommission(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {[
                      {
                        label: 'مقترح التاجر',
                        value: selectedRequest.travelerCommissionUsd,
                      },
                      {
                        label: '-10% (فرصة قبول أعلى)',
                        value: Math.max(
                          20,
                          Math.round(selectedRequest.travelerCommissionUsd * 0.9),
                        ),
                      },
                      {
                        label: '+10%',
                        value: Math.round(selectedRequest.travelerCommissionUsd * 1.1),
                      },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setProposedCommission(String(preset.value))}
                        className="px-2 py-0.5 text-[11px] font-medium rounded border border-[#E6DFD1] bg-[#FAF8F3] hover:border-[#C7A163] text-[#102A30] transition-colors"
                      >
                        {preset.label} (${preset.value})
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#102A30] mb-1">
                    تاريخ العودة والتسليم المتوقع
                  </label>
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#102A30] mb-1">
                  رسالة للتاجر (خطة الشراء والأسواق التي ستزورها)
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="أخبر التاجر بموعد وصولك للمدينة وخبرتك في فحص هذا النوع من البضائع..."
                  className="w-full px-3.5 py-2 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-[#4A6066] hover:bg-[#F5EFE3] rounded-lg transition-colors"
                >
                  إغلاق
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors"
                >
                  إرسال العرض وفتح صفقة
                </button>
              </div>
            </form>
          </div>
        )}

        {selectedTrip && (
          <div className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E6DFD1]">
              <div>
                <div className="text-xs text-[#4A6066] flex items-center gap-1.5">
                  <span>{selectedTrip.originCity}</span>
                  <Plane className="w-3.5 h-3.5 text-[#C7A163]" />
                  <span>{selectedTrip.destinationCountry} · {selectedTrip.destinationCity}</span>
                </div>
                <h3 className="text-lg font-bold text-[#102A30] mt-1">
                  {selectedTrip.travelerName}
                </h3>
                <div className="mt-1.5">
                  <TrustBadge
                    metrics={computeTrustMetrics({
                      targetName: selectedTrip.travelerName,
                      targetRole: 'traveler',
                      baseRating: selectedTrip.rating,
                      baseCompletedCount: selectedTrip.completedTrips,
                      verifiedId: selectedTrip.verifiedPassport,
                      verifiedTicket: selectedTrip.verifiedTicket,
                      reviews,
                    })}
                  />
                </div>
                <div className="text-xs text-[#4A6066] mt-1">
                  {selectedTrip.completedTrips} رحلة مكتملة · موثق الجواز والتذكرة
                </div>
              </div>
              <div className="text-right sm:text-left">
                <div className="text-xs text-[#4A6066]">الوزن المتاح</div>
                <div className="text-xl font-bold text-[#102A30] font-mono tabular-nums">
                  {selectedTrip.availableWeightKg} كجم
                </div>
              </div>
            </div>

            <p className="text-sm text-[#4A6066] leading-relaxed">{selectedTrip.bio}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-y border-[#E6DFD1] text-sm">
              <div>
                <div className="text-xs text-[#4A6066]">المغادرة</div>
                <div className="font-mono tabular-nums font-medium text-[#102A30] mt-0.5">
                  {selectedTrip.departureDate}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#4A6066]">العودة</div>
                <div className="font-mono tabular-nums font-medium text-[#102A30] mt-0.5">
                  {selectedTrip.returnDate}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#4A6066]">العمولة</div>
                <div className="font-mono tabular-nums font-medium text-[#8F6B30] mt-0.5">
                  {selectedTrip.commissionRatePercent}% (أدنى ${selectedTrip.minCommissionUsd})
                </div>
              </div>
              <div>
                <div className="text-xs text-[#4A6066]">اللغات</div>
                <div className="font-medium text-[#102A30] mt-0.5 truncate">
                  {selectedTrip.languages.join('، ')}
                </div>
              </div>
            </div>

            <form onSubmit={handleBookTrip} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#102A30] mb-1.5">
                  اختر طلباً من طلباتك القائمة أو اكتب طلباً جديداً
                </label>
                <select
                  value={attachedRequestId}
                  onChange={(e) => setAttachedRequestId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                >
                  <option value="custom">كتابة طلب بضاعة مخصص لهذه الرحلة</option>
                  {openRequests.map((req) => (
                    <option key={req.id} value={req.id}>
                      {req.title} ({req.country} · {req.estimatedWeightKg} كجم)
                    </option>
                  ))}
                </select>
              </div>

              {attachedRequestId === 'custom' && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#102A30] mb-1">
                      اسم البضاعة المطلوبة
                    </label>
                    <input
                      type="text"
                      required
                      value={customGoodsTitle}
                      onChange={(e) => setCustomGoodsTitle(e.target.value)}
                      placeholder="مثال: عينات إضاءة LED من غوانجو"
                      className="w-full px-3 py-2 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#102A30] mb-1">
                      الميزانية ($)
                    </label>
                    <input
                      type="number"
                      min={50}
                      value={customBudget}
                      onChange={(e) => setCustomBudget(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#102A30] mb-1">
                      الوزن (كجم)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0.5}
                      max={selectedTrip.availableWeightKg}
                      value={customWeight}
                      onChange={(e) => setCustomWeight(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#102A30] mb-1">
                  ملاحظات للمسافر
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="تفاصيل المورد أو السوق المطلوب زيارته..."
                  className="w-full px-3.5 py-2 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>

              {(() => {
                const linkedReq = openRequests.find((r) => r.id === attachedRequestId);
                const estBudget = linkedReq
                  ? linkedReq.goodsBudgetUsd
                  : Math.max(50, Number(customBudget) || 500);
                const estComm = Math.max(
                  selectedTrip.minCommissionUsd,
                  Math.round((estBudget * selectedTrip.commissionRatePercent) / 100),
                );
                return (
                  <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-[#4A6066]">ملخص التكلفة بالضمان المالي:</span>
                      <div className="font-bold text-[#102A30] font-mono tabular-nums mt-0.5">
                        البضاعة ${estBudget} + عمولة المسافر ${estComm} = الإجمالي ${estBudget + estComm}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#114B55]">
                      تعود مع المسافر يوم {selectedTrip.returnDate}
                    </span>
                  </div>
                );
              })()}

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-[#4A6066] hover:bg-[#F5EFE3] rounded-lg transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors"
                >
                  إرسال الطلب وحجز المساحة
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
