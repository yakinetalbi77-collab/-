import { useState } from 'react';
import { Award, Check, Send, ShieldCheck, Star } from 'lucide-react';
import {
  Deal,
  DealReview,
  DealStage,
  DealTrackingInfo,
  UserProfile,
} from '../types/marketplace';
import { DEAL_STAGES } from '../data/seedData';
import { DealTrackingWidget } from './DealTrackingWidget';

interface DealsWorkspaceProps {
  deals: Deal[];
  reviews: DealReview[];
  activeDealId: string | null;
  userProfile: UserProfile;
  onSelectDeal: (dealId: string) => void;
  onAdvanceStage: (dealId: string, nextStage: DealStage, inspectionNote?: string) => void;
  onUpdateTracking: (dealId: string, tracking: DealTrackingInfo, notifyUser?: boolean) => void;
  onSendMessage: (dealId: string, text: string) => void;
  onSubmitReview: (review: Omit<DealReview, 'id' | 'createdAt'>) => void;
  onBrowseMarketplace: () => void;
}

const STAGE_ORDER: DealStage[] = [
  'pending_acceptance',
  'escrow_funded',
  'purchased_inspected',
  'in_transit',
  'delivered',
];

const NEXT_ACTION_LABELS: Record<DealStage, string | null> = {
  pending_acceptance: 'الموافقة وتأمين المبلغ بالضمان',
  escrow_funded: 'تأكيد الشراء والفحص في بلد المنشأ',
  purchased_inspected: 'تأكيد المغادرة ونقل البضاعة',
  in_transit: 'تأكيد الاستلام وتحرير العمولة',
  delivered: null,
};

const MERCHANT_REVIEW_HIGHLIGHTS = [
  'دقة الفحص والتصوير',
  'الالتزام بالموعد',
  'وضوح الفواتير',
  'تعاون ممتاز',
];

const TRAVELER_REVIEW_HIGHLIGHTS = [
  'وضوح المواصفات',
  'سرعة تأمين الضمان',
  'استلام منظم',
  'تواصل سريع',
];

export function DealsWorkspace({
  deals,
  reviews,
  activeDealId,
  userProfile,
  onSelectDeal,
  onAdvanceStage,
  onUpdateTracking,
  onSendMessage,
  onSubmitReview,
  onBrowseMarketplace,
}: DealsWorkspaceProps) {
  const [messageInput, setMessageInput] = useState('');
  const [inspectionInput, setInspectionInput] = useState('');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [selectedHighlights, setSelectedHighlights] = useState<string[]>([]);

  const selectedDeal = deals.find((d) => d.id === activeDealId) || deals[0] || null;

  if (!selectedDeal) {
    return (
      <div className="bg-white border border-[#E6DFD1] rounded-2xl p-12 text-center">
        <h3 className="text-lg font-bold text-[#102A30]">لا توجد صفقات نشطة بعد</h3>
        <p className="text-sm text-[#4A6066] mt-2 max-w-md mx-auto">
          يمكنك تصفح طلبات التجار لتقديم عرض توصيل، أو اختيار مسافر متجه إلى الصين وتقديم طلب شراء.
        </p>
        <button
          type="button"
          onClick={onBrowseMarketplace}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors"
        >
          تصفح السوق الآن
        </button>
      </div>
    );
  }

  const currentStageIndex = STAGE_ORDER.indexOf(selectedDeal.stage);
  const nextStage =
    currentStageIndex >= 0 && currentStageIndex < STAGE_ORDER.length - 1
      ? STAGE_ORDER[currentStageIndex + 1]
      : null;
  const nextActionLabel = NEXT_ACTION_LABELS[selectedDeal.stage];
  const stageMeta = DEAL_STAGES.find((s) => s.key === selectedDeal.stage);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    onSendMessage(selectedDeal.id, messageInput.trim());
    setMessageInput('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Deals Sidebar List */}
      <div className="lg:col-span-4 bg-white border border-[#E6DFD1] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6DFD1] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#102A30]">الصفقات والطلبات الجارية</h3>
          <span className="text-xs font-mono tabular-nums font-semibold text-[#8F6B30]">
            {deals.length} صفقة
          </span>
        </div>
        <div className="divide-y divide-[#F0EAE0]">
          {deals.map((deal) => {
            const meta = DEAL_STAGES.find((s) => s.key === deal.stage);
            const isActive = deal.id === selectedDeal.id;
            return (
              <button
                key={deal.id}
                type="button"
                onClick={() => onSelectDeal(deal.id)}
                className={`w-full text-right p-4 transition-colors ${
                  isActive ? 'bg-[#FAF5EB]' : 'hover:bg-[#FAF8F3]'
                }`}
              >
                <div className="text-xs text-[#4A6066] flex items-center gap-1.5">
                  <span>{deal.country}</span>
                  <span aria-hidden="true">·</span>
                  <span>{deal.targetCity}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#8F6B30] font-semibold">{meta?.shortLabel}</span>
                </div>
                <div className="text-sm font-semibold text-[#102A30] mt-1 line-clamp-1">
                  {deal.title}
                </div>
                <div className="flex items-center justify-between text-xs text-[#4A6066] mt-2">
                  <span>
                    {deal.merchantName} / {deal.travelerName}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#102A30]">
                    ${deal.goodsBudgetUsd + deal.agreedCommissionUsd}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Deal Workspace */}
      <div className="lg:col-span-8 bg-white border border-[#E6DFD1] rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-[#E6DFD1] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="text-xs text-[#4A6066] flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-[#114B55]">{selectedDeal.country}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedDeal.targetCity}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">العودة: {selectedDeal.expectedReturnDate}</span>
              </div>
              <h3 className="text-xl font-bold text-[#102A30] mt-1">
                {selectedDeal.title}
              </h3>
              <div className="text-xs text-[#4A6066] mt-1.5">
                التاجر: <span className="font-medium text-[#102A30]">{selectedDeal.merchantName}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                المسافر: <span className="font-medium text-[#102A30]">{selectedDeal.travelerName}</span>
              </div>
            </div>

            <div className="flex items-center gap-6 shrink-0">
              <div>
                <div className="text-xs text-[#4A6066]">قيمة البضاعة</div>
                <div className="text-base font-bold text-[#102A30] font-mono tabular-nums">
                  ${selectedDeal.goodsBudgetUsd}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#4A6066]">عمولة المسافر</div>
                <div className="text-base font-bold text-[#8F6B30] font-mono tabular-nums">
                  ${selectedDeal.agreedCommissionUsd}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#4A6066]">الوزن</div>
                <div className="text-base font-bold text-[#102A30] font-mono tabular-nums">
                  {selectedDeal.estimatedWeightKg} كجم
                </div>
              </div>
            </div>
          </div>

          {/* 5-Stage Progress Stepper */}
          <div className="pt-2">
            <div className="grid grid-cols-5 gap-2">
              {DEAL_STAGES.map((stage, idx) => {
                const isDone = idx <= currentStageIndex;
                const isCurrent = idx === currentStageIndex;
                return (
                  <div key={stage.key} className="space-y-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        isDone ? 'bg-[#114B55]' : 'bg-[#E6DFD1]'
                      }`}
                    />
                    <div
                      className={`text-xs leading-tight flex items-center gap-1 ${
                        isCurrent
                          ? 'font-bold text-[#114B55]'
                          : isDone
                            ? 'font-medium text-[#102A30]'
                            : 'text-[#4A6066]/60'
                      }`}
                    >
                      {isDone && <Check className="w-3 h-3 shrink-0 text-[#8F6B30]" />}
                      <span className="truncate">{stage.shortLabel}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 p-4 bg-[#FAF8F3] border border-[#E6DFD1] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#102A30] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#114B55] shrink-0" />
                  <span>{stageMeta?.label}</span>
                </div>
                <p className="text-xs text-[#4A6066] mt-1">{stageMeta?.description}</p>
                {selectedDeal.inspectionNote && (
                  <p className="text-xs text-[#114B55] font-medium mt-2">
                    توثيق الفحص: {selectedDeal.inspectionNote}
                  </p>
                )}
              </div>

              {nextStage && nextActionLabel && (
                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  {nextStage === 'purchased_inspected' && (
                    <input
                      type="text"
                      value={inspectionInput}
                      onChange={(e) => setInspectionInput(e.target.value)}
                      placeholder="رقم الفاتورة أو ملاحظة الفحص..."
                      className="w-full sm:w-64 px-3 py-1.5 text-xs border border-[#D8CFC0] rounded-md bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onAdvanceStage(selectedDeal.id, nextStage, inspectionInput.trim() || undefined);
                      setInspectionInput('');
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap"
                  >
                    {nextActionLabel}
                  </button>
                </div>
              )}
            </div>

            <DealTrackingWidget
              key={selectedDeal.id}
              deal={selectedDeal}
              onUpdateTracking={onUpdateTracking}
            />

            {/* Post-Deal Rating & Trust Score Panel */}
            {selectedDeal.stage === 'delivered' && (() => {
              const dealReviews = reviews.filter((r) => r.dealId === selectedDeal.id);
              const myReview = dealReviews.find(
                (r) => r.reviewerRole === userProfile.activeRole,
              );
              const targetRole =
                userProfile.activeRole === 'merchant' ? 'traveler' : 'merchant';
              const targetName =
                userProfile.activeRole === 'merchant'
                  ? selectedDeal.travelerName
                  : selectedDeal.merchantName;
              const highlightChoices =
                userProfile.activeRole === 'merchant'
                  ? MERCHANT_REVIEW_HIGHLIGHTS
                  : TRAVELER_REVIEW_HIGHLIGHTS;

              const toggleHighlight = (tag: string) => {
                setSelectedHighlights((prev) =>
                  prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
                );
              };

              const handleReviewSubmit = (e: React.FormEvent) => {
                e.preventDefault();
                const pointsAwarded = reviewRating * 3;
                onSubmitReview({
                  dealId: selectedDeal.id,
                  reviewerRole: userProfile.activeRole,
                  reviewerName: userProfile.name,
                  targetRole,
                  targetName,
                  rating: reviewRating,
                  trustPointsAwarded: pointsAwarded,
                  highlights: selectedHighlights,
                  comment:
                    reviewComment.trim() ||
                    'صفقة مكتملة بنجاح والتزام تام بالشروط المتفق عليها.',
                });
                setReviewComment('');
                setSelectedHighlights([]);
                setReviewRating(5);
              };

              return (
                <div className="mt-4 p-5 rounded-xl border border-[#C7A163] bg-[#FAF5EB] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-[#8F6B30] shrink-0" />
                      <div>
                        <h4 className="text-sm font-bold text-[#102A30]">
                          تقييم الصفقة ونقاط الثقة
                        </h4>
                        <p className="text-xs text-[#4A6066]">
                          تقييم الطرفين يعزز نقاط الثقة وشارات الموثوقية في المنصة
                        </p>
                      </div>
                    </div>
                    {!myReview && (
                      <span className="text-xs font-mono tabular-nums font-semibold text-[#114B55]">
                        +{reviewRating * 3} نقطة ثقة لـ {targetName}
                      </span>
                    )}
                  </div>

                  {!myReview ? (
                    <form onSubmit={handleReviewSubmit} className="space-y-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-xs font-semibold text-[#102A30]">
                          تقييمك لـ {targetName}:
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((starValue) => (
                            <button
                              key={starValue}
                              type="button"
                              onClick={() => setReviewRating(starValue)}
                              aria-label={`${starValue} نجوم`}
                              className="p-1 transition-transform hover:scale-110"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  starValue <= reviewRating
                                    ? 'text-[#C7A163] fill-[#C7A163]'
                                    : 'text-[#D8CFC0]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {highlightChoices.map((tag) => {
                          const active = selectedHighlights.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleHighlight(tag)}
                              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                                active
                                  ? 'bg-[#114B55] text-white border-[#114B55]'
                                  : 'bg-white text-[#102A30] border-[#D8CFC0] hover:border-[#C7A163]'
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          type="text"
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder={`اكتب تقييمك المختصر لتجربة التعامل مع ${targetName}...`}
                          className="flex-1 px-3.5 py-2 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          إرسال التقييم ومنح النقاط
                        </button>
                      </div>
                    </form>
                  ) : null}

                  {dealReviews.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      {dealReviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="bg-white border border-[#E6DFD1] rounded-lg p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#102A30]">
                              تقييم {rev.reviewerRole === 'merchant' ? 'التاجر' : 'المسافر'}:{' '}
                              {rev.reviewerName}
                            </span>
                            <span className="font-mono tabular-nums font-semibold text-[#8F6B30] inline-flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 text-[#C7A163] fill-[#C7A163]" />
                              {rev.rating}.0 (+{rev.trustPointsAwarded} نقطة)
                            </span>
                          </div>
                          {rev.highlights.length > 0 && (
                            <div className="text-[11px] text-[#114B55] font-medium">
                              {rev.highlights.join(' · ')}
                            </div>
                          )}
                          <p className="text-xs text-[#4A6066] leading-relaxed">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Deal Chat Thread */}
        <div className="p-6 space-y-4">
          <div className="text-xs font-semibold text-[#102A30]">
            سجل المحادثة والتنسيق ({userProfile.activeRole === 'merchant' ? 'تراسل بصفتك تاجر' : 'تراسل بصفتك مسافر'})
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto pl-1">
            {selectedDeal.messages.map((msg) => {
              const isMine = msg.senderRole === userProfile.activeRole;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm border ${
                      isMine
                        ? 'bg-[#114B55] text-white border-[#114B55]'
                        : 'bg-[#FAF8F3] text-[#102A30] border-[#E6DFD1]'
                    }`}
                  >
                    <div
                      className={`text-xs mb-1 flex items-center gap-2 ${
                        isMine ? 'text-[#E5C891]' : 'text-[#4A6066]'
                      }`}
                    >
                      <span className="font-medium">{msg.senderName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{msg.senderRole === 'merchant' ? 'تاجر' : 'مسافر'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{msg.timestamp}</span>
                    </div>
                    <p className="leading-relaxed">{msg.text}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSend} className="flex items-center gap-3 pt-2 border-t border-[#E6DFD1]">
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="اكتب رسالة حول المواصفات، عنوان السوق، أو موعد التسليم..."
              className="flex-1 px-4 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors shrink-0"
            >
              <span>إرسال</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
