import { useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import {
  AiSourcingDraft,
  CategoryOption,
  CountryOption,
  RequestUrgency,
  SourcingRequest,
  TravelerTrip,
  UserProfile,
} from '../types/marketplace';
import { CATEGORIES, CATEGORY_IMAGES, COUNTRIES } from '../data/seedData';
import { getRecommendedDimensionsForWeight } from '../utils/luggageCapacity';

interface PublishModalProps {
  isOpen: boolean;
  initialMode: 'request' | 'trip';
  initialDraft?: AiSourcingDraft | null;
  userProfile: UserProfile;
  onClose: () => void;
  onCreateRequest: (req: SourcingRequest) => void;
  onCreateTrip: (trip: TravelerTrip) => void;
}

const COUNTRY_LIST = COUNTRIES.filter((c): c is CountryOption => c !== 'الكل');
const CATEGORY_LIST = CATEGORIES.filter((c): c is CategoryOption => c !== 'الكل');

const REQUEST_QUICK_TEMPLATES: Array<{
  label: string;
  title: string;
  country: CountryOption;
  city: string;
  market: string;
  category: CategoryOption;
  quantity: string;
  budget: string;
  commission: string;
  weight: string;
  desc: string;
}> = [
  {
    label: 'إلكترونيات شينزين',
    title: 'شواحن GaN 65W وسماعات لاسلكية (عينات)',
    country: 'الصين',
    city: 'شينزين',
    market: 'سوق هواكيانغبي للإلكترونيات (SEG)',
    category: 'إلكترونيات',
    quantity: '30 قطعة مختارة',
    budget: '1200',
    commission: '220',
    weight: '7',
    desc: 'فحص الشواحن والسماعات بالفيديو من الموزع المعتمد في مبنى SEG والتأكد من مطابقة الكابلات وفاتورة الشراء.',
  },
  {
    label: 'ملابس إسطنبول',
    title: 'عينات أزياء وملابس قطنية من مرتر',
    country: 'تركيا',
    city: 'إسطنبول',
    market: 'منطقة مرتر وعثمان بيه',
    category: 'ملابس ومنسوجات',
    quantity: '35 قطعة مقاسات متنوعة',
    budget: '950',
    commission: '170',
    weight: '12',
    desc: 'استلام طلبية العينات الجاهزة من المصنع في مرتر، فحص الخياطة وجودة القماش قبل السفر والعودة بها مباشرة.',
  },
  {
    label: 'تغليف وعينات إيوو',
    title: 'علب تغليف مطبوعة وهدايا من سوق إيوو',
    country: 'الصين',
    city: 'إيوو',
    market: 'سوق الفوتيان التجاري — المنطقة الرابعة',
    category: 'تغليف وعينات',
    quantity: '50 عينة تغليف مسطحة',
    budget: '650',
    commission: '160',
    weight: '10',
    desc: 'مطابقة جودة الطباعة ووزن الورق من موردين محددين في سوق الفوتيان وإحضار العينات مسطحة في الحقيبة.',
  },
  {
    label: 'عطور دبي',
    title: 'عطور عود فاخرة وسيرومات عناية بالبشرة',
    country: 'الإمارات',
    city: 'دبي',
    market: 'سوق العطور بديرة — دبي',
    category: 'عطور ومستحضرات تجميل',
    quantity: '20 عبوة مغلفة للشحن',
    budget: '1400',
    commission: '180',
    weight: '7',
    desc: 'استلام العطور ومستحضرات العناية من الموزع المعتمد في دبي مع التحقق من التغليف الواقي والفاتورة.',
  },
  {
    label: 'ساعات ونظارات غوانجو',
    title: 'ساعات ميكانيكية ونظارات شمسية أسيتات',
    country: 'الصين',
    city: 'غوانجو',
    market: 'سوق الساعات والنظارات — شارع زانشي',
    category: 'ساعات وإكسسوارات',
    quantity: '25 قطعة مختارة',
    budget: '1800',
    commission: '250',
    weight: '6',
    desc: 'فحص جودة الحركة والمعدن ومفاصل النظارات الشمسية بالفيديو المباشر قبل الشراء.',
  },
];

const TRIP_QUICK_TEMPLATES: Array<{
  label: string;
  country: CountryOption;
  city: string;
  markets: string;
  weight: string;
  minComm: string;
  percent: string;
  bio: string;
}> = [
  {
    label: 'رحلة غوانجو وشينزين',
    country: 'الصين',
    city: 'غوانجو وشينزين',
    markets: 'سوق هواكيانغبي، سوق تشونغدا، معرض كانتون',
    weight: '20',
    minComm: '150',
    percent: '11',
    bio: 'رحلة شراء وفحص ميداني في أسواق غوانجو وشينزين مع توثيق فيديو مباشر وفواتير رسمية.',
  },
  {
    label: 'رحلة إسطنبول الأسبوعية',
    country: 'تركيا',
    city: 'إسطنبول',
    markets: 'مرتر للملابس، عثمان بيه، غراند بازار',
    weight: '25',
    minComm: '100',
    percent: '9',
    bio: 'زيارة منتظمة لأسواق الجملة في إسطنبول مع إتقان اللغة التركية والتفاوض واستلام الطلبيات.',
  },
  {
    label: 'رحلة دبي السريعة',
    country: 'الإمارات',
    city: 'دبي — جبل علي',
    markets: 'سوق التنين، سوق نايف، جبل علي',
    weight: '30',
    minComm: '80',
    percent: '8',
    bio: 'استلام وتسليم سريع خلال 48 ساعة من أسواق دبي ومستودعات جبل علي إلى مستودع التاجر.',
  },
];

const QUICK_CITY_BY_COUNTRY: Record<CountryOption, string[]> = {
  الصين: ['شينزين', 'غوانجو', 'إيوو'],
  تركيا: ['إسطنبول', 'بورصة'],
  الإمارات: ['دبي', 'جبل علي'],
  إيطاليا: ['ميلانو', 'روما'],
  ألمانيا: ['ميونخ', 'فرانكفورت'],
};

function formatDraftDescription(draft: AiSourcingDraft): string {
  const parts = [draft.description.trim()];
  if (draft.inspectionChecklist?.length > 0) {
    parts.push(
      `بنود الفحص المطلوبة:\n${draft.inspectionChecklist.map((i) => `- ${i}`).join('\n')}`,
    );
  }
  if (draft.airTravelWarning) {
    parts.push(`ملاحظة النقل الجوي: ${draft.airTravelWarning}`);
  }
  return parts.filter(Boolean).join('\n\n');
}

export function PublishModal({
  isOpen,
  initialMode,
  initialDraft,
  userProfile,
  onClose,
  onCreateRequest,
  onCreateTrip,
}: PublishModalProps) {
  const [mode, setMode] = useState<'request' | 'trip'>(
    initialDraft ? 'request' : initialMode,
  );

  // Request fields
  const [reqTitle, setReqTitle] = useState(initialDraft?.title || '');
  const [reqCountry, setReqCountry] = useState<CountryOption>(
    initialDraft?.country && COUNTRY_LIST.includes(initialDraft.country)
      ? initialDraft.country
      : 'الصين',
  );
  const [reqCity, setReqCity] = useState(initialDraft?.targetCity || 'غوانجو');
  const [reqMarket, setReqMarket] = useState(initialDraft?.marketHint || '');
  const [reqCategory, setReqCategory] = useState<CategoryOption>(
    initialDraft?.category && CATEGORY_LIST.includes(initialDraft.category)
      ? initialDraft.category
      : 'إلكترونيات',
  );
  const [reqQuantity, setReqQuantity] = useState(initialDraft?.quantityText || '');
  const [reqWeight, setReqWeight] = useState(
    initialDraft?.estimatedWeightKg ? String(initialDraft.estimatedWeightKg) : '8',
  );
  const [reqBudget, setReqBudget] = useState(
    initialDraft?.suggestedBudgetUsd ? String(initialDraft.suggestedBudgetUsd) : '900',
  );
  const [reqCommission, setReqCommission] = useState(
    initialDraft?.suggestedCommissionUsd
      ? String(initialDraft.suggestedCommissionUsd)
      : '180',
  );
  const [reqDeadline, setReqDeadline] = useState('2027-01-25');
  const [reqUrgency, setReqUrgency] = useState<RequestUrgency>('قياسي');
  const [reqVideo, setReqVideo] = useState(
    initialDraft ? initialDraft.requiresVideoInspection : true,
  );
  const [reqInvoice, setReqInvoice] = useState(
    initialDraft ? initialDraft.requiresFactoryInvoice : true,
  );
  const [reqDesc, setReqDesc] = useState(
    initialDraft ? formatDraftDescription(initialDraft) : '',
  );
  const [aiRefining, setAiRefining] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Trip fields
  const [tripOrigin, setTripOrigin] = useState(userProfile.city || 'الرياض');
  const [tripCountry, setTripCountry] = useState<CountryOption>('الصين');
  const [tripCity, setTripCity] = useState('غوانجو وشينزين');
  const [tripDeparture, setTripDeparture] = useState('2027-01-10');
  const [tripReturn, setTripReturn] = useState('2027-01-20');
  const [tripWeight, setTripWeight] = useState('20');
  const [tripMinComm, setTripMinComm] = useState('140');
  const [tripPercent, setTripPercent] = useState('10');
  const [tripMarkets, setTripMarkets] = useState('سوق هواكيانغبي، سوق تشونغدا');
  const [tripLanguages, setTripLanguages] = useState('العربية، الإنجليزية');
  const [tripDimensions, setTripDimensions] = useState('45 × 34 × 20 سم');
  const [tripBio, setTripBio] = useState('');

  if (!isOpen) return null;

  const handleRefineWithGemini = async () => {
    if (!reqTitle.trim() && !reqDesc.trim()) {
      setAiError('اكتب عنوان البضاعة أو ملاحظات مبدئية أولاً ليقوم Gemini بصياغة المواصفات.');
      return;
    }

    setAiError(null);
    setAiRefining(true);
    try {
      const prompt = [
        `العنوان: ${reqTitle || 'غير محدد'}`,
        `الدولة: ${reqCountry}، المدينة: ${reqCity}، التصنيف: ${reqCategory}`,
        reqQuantity ? `الكمية: ${reqQuantity}` : '',
        reqMarket ? `السوق: ${reqMarket}` : '',
        reqDesc ? `ملاحظات التاجر الحالية: ${reqDesc}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await fetch('/api/ai/sourcing-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      const data = (await response.json()) as {
        draft?: AiSourcingDraft;
        error?: string;
      };
      if (!response.ok || !data.draft) {
        throw new Error(data.error || 'تعذر تحسين المواصفات عبر Gemini.');
      }

      const refined = data.draft;
      if (!reqTitle.trim() && refined.title) setReqTitle(refined.title);
      if (!reqMarket.trim() && refined.marketHint) setReqMarket(refined.marketHint);
      if (!reqQuantity.trim() && refined.quantityText) setReqQuantity(refined.quantityText);
      setReqDesc(formatDraftDescription(refined));
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'تعذر الاتصال بمساعد Gemini حالياً.',
      );
    } finally {
      setAiRefining(false);
    }
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim() || !reqCity.trim()) return;

    const newReq: SourcingRequest = {
      id: `req-${Date.now()}`,
      title: reqTitle.trim(),
      merchantName: userProfile.name,
      merchantCity: userProfile.city,
      merchantRating: 5.0,
      merchantDealsCount: 1,
      country: reqCountry,
      targetCity: reqCity.trim(),
      marketHint: reqMarket.trim() || `أسواق الجملة في ${reqCity.trim()}`,
      category: reqCategory,
      quantityText: reqQuantity.trim() || 'دفعة عينات تجارية',
      estimatedWeightKg: Math.max(0.5, Number(reqWeight) || 5),
      goodsBudgetUsd: Math.max(50, Number(reqBudget) || 500),
      travelerCommissionUsd: Math.max(20, Number(reqCommission) || 120),
      deadlineDate: reqDeadline,
      urgency: reqUrgency,
      requiresVideoInspection: reqVideo,
      requiresFactoryInvoice: reqInvoice,
      description:
        reqDesc.trim() ||
        'مطلوب فحص المنتج ومطابقة الجودة في السوق المحلي قبل الشراء وإحضاره في رحلة العودة.',
      imageUrl: CATEGORY_IMAGES[reqCategory],
      createdAtLabel: 'الآن',
      offersCount: 0,
      status: 'open',
    };

    onCreateRequest(newReq);
    onClose();
  };

  const handleTripSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tripOrigin.trim() || !tripCity.trim()) return;

    const parsedWeight = Math.max(1, Number(tripWeight) || 15);
    const defaultDims = getRecommendedDimensionsForWeight(parsedWeight).dimensionsCm;

    const newTrip: TravelerTrip = {
      id: `trip-${Date.now()}`,
      travelerName: userProfile.name,
      originCity: tripOrigin.trim(),
      destinationCountry: tripCountry,
      destinationCity: tripCity.trim(),
      departureDate: tripDeparture,
      returnDate: tripReturn,
      availableWeightKg: parsedWeight,
      reservedWeightKg: 0,
      recommendedDimensionsCm: tripDimensions.trim() || defaultDims,
      minCommissionUsd: Math.max(30, Number(tripMinComm) || 100),
      commissionRatePercent: Math.max(3, Number(tripPercent) || 10),
      marketsVisiting: tripMarkets
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean),
      languages: tripLanguages
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean),
      completedTrips: 1,
      rating: 5.0,
      verifiedPassport: true,
      verifiedTicket: true,
      bio:
        tripBio.trim() ||
        'متجه في رحلة عمل مع إمكانية شراء وفحص البضائع والعينات التجارية وتوصيلها بأمان.',
      status: 'upcoming',
    };

    onCreateTrip(newTrip);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D3B43]/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-modal-title"
    >
      <div className="w-full max-w-2xl bg-white border border-[#E6DFD1] rounded-2xl shadow-xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DFD1]">
          <h2 id="publish-modal-title" className="text-lg font-bold text-[#102A30]">
            إضافة إعلان جديد في المنصة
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

        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#F5EFE3] rounded-xl">
            <button
              type="button"
              onClick={() => setMode('request')}
              className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'request'
                  ? 'bg-white text-[#114B55] shadow-xs'
                  : 'text-[#4A6066] hover:text-[#114B55]'
              }`}
            >
              طلب بضاعة (أنا تاجر)
            </button>
            <button
              type="button"
              onClick={() => setMode('trip')}
              className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'trip'
                  ? 'bg-white text-[#114B55] shadow-xs'
                  : 'text-[#4A6066] hover:text-[#114B55]'
              }`}
            >
              إعلان رحلة سفر (أنا مسافر)
            </button>
          </div>
        </div>

        {mode === 'request' ? (
          <form onSubmit={handleRequestSubmit} className="p-6 space-y-4">
            {!initialDraft && (
              <div className="p-3 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] space-y-2">
                <div className="text-xs font-semibold text-[#102A30]">
                  تعبئة سريعة بنقرة واحدة (قوالب جاهزة):
                </div>
                <div className="flex flex-wrap gap-2">
                  {REQUEST_QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => {
                        setReqTitle(tpl.title);
                        setReqCountry(tpl.country);
                        setReqCity(tpl.city);
                        setReqMarket(tpl.market);
                        setReqCategory(tpl.category);
                        setReqQuantity(tpl.quantity);
                        setReqBudget(tpl.budget);
                        setReqCommission(tpl.commission);
                        setReqWeight(tpl.weight);
                        setReqDesc(tpl.desc);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-[#114B55] bg-white hover:bg-[#FAF5EB] border border-[#D8CFC0] hover:border-[#C7A163] rounded-lg transition-colors whitespace-nowrap"
                    >
                      + {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {initialDraft && (
              <div className="flex items-center gap-2 px-3.5 py-2.5 bg-[#FAF5EB] border border-[#E5C891] rounded-lg text-xs text-[#102A30]">
                <Sparkles className="w-4 h-4 text-[#8F6B30] shrink-0" />
                <span>
                  تم تعبئة الحقول تلقائياً من مساعد المواصفات الذكي — راجع التفاصيل وعدّلها كما يناسبك قبل النشر.
                </span>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                عنوان البضاعة أو العينة المطلوبة
              </label>
              <input
                type="text"
                required
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                placeholder="مثال: 40 ساعة ذكية أو قطع غيار ماكينات من سوق شينزين"
                className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  دولة الشراء
                </label>
                <select
                  value={reqCountry}
                  onChange={(e) => setReqCountry(e.target.value as CountryOption)}
                  className="w-full px-3 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                >
                  {COUNTRY_LIST.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  المدينة المستهدفة
                </label>
                <input
                  type="text"
                  required
                  value={reqCity}
                  onChange={(e) => setReqCity(e.target.value)}
                  placeholder="غوانجو، إيوو، إسطنبول..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {(QUICK_CITY_BY_COUNTRY[reqCountry] || []).map((cityOpt) => (
                    <button
                      key={cityOpt}
                      type="button"
                      onClick={() => setReqCity(cityOpt)}
                      className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors ${
                        reqCity === cityOpt
                          ? 'bg-[#114B55] text-white border-[#114B55]'
                          : 'bg-[#FAF8F3] text-[#4A6066] border-[#E6DFD1] hover:border-[#C7A163]'
                      }`}
                    >
                      {cityOpt}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  التصنيف
                </label>
                <select
                  value={reqCategory}
                  onChange={(e) => setReqCategory(e.target.value as CategoryOption)}
                  className="w-full px-3 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                >
                  {CATEGORY_LIST.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  السوق أو اسم المصنع (إن وجد)
                </label>
                <input
                  type="text"
                  value={reqMarket}
                  onChange={(e) => setReqMarket(e.target.value)}
                  placeholder="مثال: سوق هواكيانغبي أو الفوتيان"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  الكمية والوصف المختصر
                </label>
                <input
                  type="text"
                  value={reqQuantity}
                  onChange={(e) => setReqQuantity(e.target.value)}
                  placeholder="مثال: 30 قطعة / 5 كتالوجات"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  ميزانية البضاعة ($)
                </label>
                <input
                  type="number"
                  min={50}
                  value={reqBudget}
                  onChange={(e) => setReqBudget(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  عمولة المسافر ($)
                </label>
                <input
                  type="number"
                  min={20}
                  value={reqCommission}
                  onChange={(e) => setReqCommission(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  الوزن التقديري (كجم)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  value={reqWeight}
                  onChange={(e) => setReqWeight(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  الأولوية
                </label>
                <select
                  value={reqUrgency}
                  onChange={(e) => setReqUrgency(e.target.value as RequestUrgency)}
                  className="w-full px-3 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                >
                  <option value="عاجل">عاجل</option>
                  <option value="قياسي">قياسي</option>
                  <option value="مرن">مرن</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  آخر موعد مطلوب للتسليم
                </label>
                <input
                  type="date"
                  value={reqDeadline}
                  onChange={(e) => setReqDeadline(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div className="flex flex-col gap-2 pt-4 sm:pt-5">
                <label className="inline-flex items-center gap-2 text-sm text-[#102A30] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reqVideo}
                    onChange={(e) => setReqVideo(e.target.checked)}
                    className="rounded border-[#D8CFC0] text-[#114B55] focus:ring-[#114B55]"
                  />
                  مطلوب فحص فيديو مباشر قبل الدفع
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#102A30] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reqInvoice}
                    onChange={(e) => setReqInvoice(e.target.checked)}
                    className="rounded border-[#D8CFC0] text-[#114B55] focus:ring-[#114B55]"
                  />
                  مطلوب فاتورة شراء أصلية
                </label>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-sm font-medium text-[#102A30]">
                  المواصفات الدقيقة وتعليمات الفحص
                </label>
                <button
                  type="button"
                  disabled={aiRefining}
                  onClick={() => void handleRefineWithGemini()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-[#114B55] bg-[#FAF5EB] hover:bg-[#F5EFE3] border border-[#C7A163] rounded-lg transition-colors disabled:opacity-60"
                >
                  {aiRefining ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-[#8F6B30]" />
                  )}
                  <span>
                    {aiRefining
                      ? 'جاري صياغة المواصفات...'
                      : 'تحسين المواصفات وفحصها بـ Gemini'}
                  </span>
                </button>
              </div>
              {aiError && (
                <div className="mb-2 px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {aiError}
                </div>
              )}
              <textarea
                rows={4}
                value={reqDesc}
                onChange={(e) => setReqDesc(e.target.value)}
                placeholder="اشرح المواصفات الفنية أو أرقام الموديلات أو روابط الموردين..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E6DFD1]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-[#4A6066] hover:bg-[#F5EFE3] rounded-lg transition-colors"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors"
              >
                نشر طلب البضاعة
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleTripSubmit} className="p-6 space-y-4">
            <div className="p-3 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] space-y-2">
              <div className="text-xs font-semibold text-[#102A30]">
                تعبئة سريعة لمسار الرحلة:
              </div>
              <div className="flex flex-wrap gap-2">
                {TRIP_QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setTripCountry(tpl.country);
                      setTripCity(tpl.city);
                      setTripMarkets(tpl.markets);
                      setTripWeight(tpl.weight);
                      setTripMinComm(tpl.minComm);
                      setTripPercent(tpl.percent);
                      setTripDimensions(
                        getRecommendedDimensionsForWeight(Number(tpl.weight)).dimensionsCm,
                      );
                      setTripBio(tpl.bio);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-[#114B55] bg-white hover:bg-[#FAF5EB] border border-[#D8CFC0] hover:border-[#C7A163] rounded-lg transition-colors whitespace-nowrap"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  مدينة الانطلاق والعودة
                </label>
                <input
                  type="text"
                  required
                  value={tripOrigin}
                  onChange={(e) => setTripOrigin(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  دولة الوجهة
                </label>
                <select
                  value={tripCountry}
                  onChange={(e) => setTripCountry(e.target.value as CountryOption)}
                  className="w-full px-3 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                >
                  {COUNTRY_LIST.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  المدن التي ستزورها
                </label>
                <input
                  type="text"
                  required
                  value={tripCity}
                  onChange={(e) => setTripCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  تاريخ السفر
                </label>
                <input
                  type="date"
                  value={tripDeparture}
                  onChange={(e) => setTripDeparture(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  تاريخ العودة
                </label>
                <input
                  type="date"
                  value={tripReturn}
                  onChange={(e) => setTripReturn(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  الوزن المتاح (كجم)
                </label>
                <input
                  type="number"
                  min={1}
                  value={tripWeight}
                  onChange={(e) => setTripWeight(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  الحد الأدنى للعمولة ($)
                </label>
                <input
                  type="number"
                  min={30}
                  value={tripMinComm}
                  onChange={(e) => setTripMinComm(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  الأسواق التجارية التي ستزورها (مفصولة بفاصلة)
                </label>
                <input
                  type="text"
                  value={tripMarkets}
                  onChange={(e) => setTripMarkets(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  نسبة العمولة التقديرية (%)
                </label>
                <input
                  type="number"
                  min={3}
                  max={30}
                  value={tripPercent}
                  onChange={(e) => setTripPercent(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  اللغات المتقنة (مفصولة بفاصلة)
                </label>
                <input
                  type="text"
                  value={tripLanguages}
                  onChange={(e) => setTripLanguages(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                  الأبعاد الموصى بها للشحنة (سم)
                </label>
                <input
                  type="text"
                  value={tripDimensions}
                  onChange={(e) => setTripDimensions(e.target.value)}
                  placeholder="مثال: 45 × 34 × 20 سم"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#102A30] mb-1.5">
                نبذة عن خبرتك في الشراء والفحص
              </label>
              <textarea
                rows={3}
                value={tripBio}
                onChange={(e) => setTripBio(e.target.value)}
                placeholder="اذكر مجال خبرتك (إلكترونيات، ملابس، قطع غيار) وقدرتك على الفحص والتفاوض..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E6DFD1]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-[#4A6066] hover:bg-[#F5EFE3] rounded-lg transition-colors"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors"
              >
                نشر رحلة السفر
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
