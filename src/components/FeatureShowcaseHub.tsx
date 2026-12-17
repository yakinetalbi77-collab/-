import {
  ArrowUpLeft,
  Calculator,
  Globe2,
  MessageSquare,
  PackageSearch,
  Plane,
  Radar,
  Sparkles,
  Users,
} from 'lucide-react';

export type FeatureActionKey =
  | 'requests'
  | 'trips'
  | 'map'
  | 'feed'
  | 'deals'
  | 'contacts'
  | 'assistant'
  | 'tools';

interface FeatureShowcaseHubProps {
  requestsCount: number;
  tripsCount: number;
  feedCount: number;
  dealsCount: number;
  activeTab: 'requests' | 'trips' | 'map' | 'feed' | 'deals' | 'contacts' | 'tools';
  onTriggerFeature: (action: FeatureActionKey) => void;
}

export function FeatureShowcaseHub({
  requestsCount,
  tripsCount,
  feedCount,
  dealsCount,
  activeTab,
  onTriggerFeature,
}: FeatureShowcaseHubProps) {
  const features: Array<{
    key: FeatureActionKey;
    indexLabel: string;
    title: string;
    metric: string;
    description: string;
    ctaLabel: string;
    icon: typeof PackageSearch;
    isPrimaryTool?: boolean;
  }> = [
    {
      key: 'requests',
      indexLabel: '01.',
      title: 'طلبات التجار والبحث المحفوظ',
      metric: `${requestsCount} طلب مفتوح`,
      description:
        'استعرض طلبات البضائع والعينات من الصين وتركيا وأوروبا مع فلاتر الدول والتصنيف وحفظ عمليات البحث المتكررة.',
      ctaLabel: 'تصفح الطلبات',
      icon: PackageSearch,
    },
    {
      key: 'trips',
      indexLabel: '02.',
      title: 'صفحة رحلات المسافرين المتاحة',
      metric: `${tripsCount} رحلة متاحة`,
      description:
        'تصفح المسافرين الموثقين المتاحين للحجز الآن مع شريط الوزن الفارغ، الأبعاد الموصى بها، وجدول مقارنة الرحلات.',
      ctaLabel: 'فتح صفحة الرحلات المتاحة',
      icon: Plane,
    },
    {
      key: 'feed',
      indexLabel: '03.',
      title: 'صفحة العروض والتغريدات الحية',
      metric: `${feedCount} تغريدة وعرض`,
      description:
        'تابع التغريدات المباشرة من الأسواق العالمية، عروض المسافرين السريعة، خصومات العمولة، والردود بالوسوم.',
      ctaLabel: 'فتح العروض والتغريدات',
      icon: MessageSquare,
    },
    {
      key: 'assistant',
      indexLabel: '04.',
      title: 'مساعد المواصفات الذكي',
      metric: 'صياغة وفحص فوري',
      description:
        'حوّل وصف البضاعة إلى مواصفات فنية دقيقة مع قائمة فحص بالفيديو للمسافر ومراجعة قيود الوزن والبطاريات.',
      ctaLabel: 'تشغيل المساعد',
      icon: Sparkles,
      isPrimaryTool: true,
    },
    {
      key: 'deals',
      indexLabel: '05.',
      title: 'التتبع الحي للرحلات والصفقات',
      metric: `${dealsCount} صفقة نشطة`,
      description:
        'تابع حالة الشحنة لحظياً عبر رقم الرحلة الجوية وبوليصة التوصيل المحلي، مع مراحل الضمان والمحادثة والتقييمات.',
      ctaLabel: 'متابعة الصفقات',
      icon: Radar,
    },
    {
      key: 'tools',
      indexLabel: '06.',
      title: 'حاسبات الجمارك والعمولة',
      metric: 'تقدير الضرائب والوزن',
      description:
        'احسب الرسوم الجمركية وضريبة الاستيراد حسب الفئة والمنشأ، وقارن عائد المسافر لكل كجم وسعة الحقيبة.',
      ctaLabel: 'فتح الحاسبات الذكية',
      icon: Calculator,
    },
  ];

  return (
    <section
      id="features-overview"
      aria-label="منظومة مميزات وأدوات منصة مسار"
      className="bg-transparent border-b border-white/15"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#E5C891]">
              منظومة عمل متكاملة للتاجر والمسافر
            </div>
            <h2 className="font-display text-2xl sm:text-[1.75rem] font-bold text-white text-balance">
              أدوات التوريد، العروض الحية، والحاسبات في مكان واحد
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-sky-100/85 max-w-md leading-relaxed">
            انتقل مباشرة إلى أي قسم أو أداة تشغيلية لإدارة طلبات الشراء، الرحلات، والتغريدات التجارية.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((feat) => {
            const Icon = feat.icon;
            const isActive = feat.key === activeTab;
            const isHighlighted = feat.isPrimaryTool;

            return (
              <button
                key={feat.key}
                type="button"
                onClick={() => onTriggerFeature(feat.key)}
                className={`group text-right p-5 rounded-2xl border transition-colors duration-150 flex flex-col justify-between space-y-4 ${
                  isHighlighted
                    ? 'bg-[#092942]/90 backdrop-blur-sm text-white border-sky-300/35 hover:bg-[#0D395B]'
                    : isActive
                      ? 'bg-white text-[#102A30] border-[#E5C891]'
                      : 'bg-white/95 backdrop-blur-sm text-[#102A30] border-white/25 hover:bg-white hover:border-[#C7A163]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`inline-flex items-center gap-2 text-xs font-mono tabular-nums font-semibold ${
                        isHighlighted ? 'text-[#E5C891]' : 'text-[#8F6B30]'
                      }`}
                    >
                      <span>{feat.indexLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{feat.metric}</span>
                    </div>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isHighlighted
                          ? 'text-[#E5C891]'
                          : isActive
                            ? 'text-[#114B55]'
                            : 'text-[#4A6066] group-hover:text-[#114B55]'
                      }`}
                    />
                  </div>

                  <div>
                    <h3
                      className={`text-base font-bold leading-snug ${
                        isHighlighted ? 'text-white' : 'text-[#102A30]'
                      }`}
                    >
                      {feat.title}
                    </h3>
                    <p
                      className={`text-xs sm:text-sm mt-1.5 leading-relaxed ${
                        isHighlighted ? 'text-white/85' : 'text-[#4A6066]'
                      }`}
                    >
                      {feat.description}
                    </p>
                  </div>
                </div>

                <div
                  className={`pt-3 border-t flex items-center justify-between text-xs font-semibold ${
                    isHighlighted
                      ? 'border-white/15 text-[#E5C891]'
                      : isActive
                        ? 'border-[#E6DFD1] text-[#114B55]'
                        : 'border-[#F0EAE0] text-[#114B55] group-hover:text-[#8F6B30]'
                  }`}
                >
                  <span>{isActive ? 'القسم النشط حالياً' : feat.ctaLabel}</span>
                  <ArrowUpLeft className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Dedicated Google Integrations Row: Interactive Maps & Google Contacts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onTriggerFeature('map')}
            className={`w-full text-right p-5 rounded-2xl border transition-colors duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              activeTab === 'map'
                ? 'bg-white text-[#102A30] border-[#E5C891]'
                : 'bg-[#092942]/90 backdrop-blur-sm text-white border-sky-300/30 hover:bg-[#0D395B]'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  activeTab === 'map'
                    ? 'bg-[#114B55] text-[#E5C891]'
                    : 'bg-white/10 text-[#E5C891] border border-white/15'
                }`}
              >
                <Globe2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div
                  className={`text-xs font-mono font-semibold ${
                    activeTab === 'map' ? 'text-[#8F6B30]' : 'text-[#E5C891]'
                  }`}
                >
                  07. · خرائط Google التفاعلية
                </div>
                <h3
                  className={`text-base font-bold ${
                    activeTab === 'map' ? 'text-[#102A30]' : 'text-white'
                  }`}
                >
                  خريطة المسارات وأسواق الجملة
                </h3>
                <p
                  className={`text-xs leading-relaxed ${
                    activeTab === 'map' ? 'text-[#4A6066]' : 'text-sky-100/85'
                  }`}
                >
                  استعرض توزّع الرحلات والطلبات وابحث عن الأسواق العالمية عبر Google Maps.
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg whitespace-nowrap shrink-0 self-start sm:self-center ${
                activeTab === 'map'
                  ? 'bg-[#114B55] text-white'
                  : 'bg-[#E5C891] text-[#0A2540]'
              }`}
            >
              <span>{activeTab === 'map' ? 'نشط حالياً' : 'فتح الخريطة'}</span>
              <ArrowUpLeft className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTriggerFeature('contacts')}
            className={`w-full text-right p-5 rounded-2xl border transition-colors duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              activeTab === 'contacts'
                ? 'bg-white text-[#102A30] border-[#E5C891]'
                : 'bg-[#092942]/90 backdrop-blur-sm text-white border-sky-300/30 hover:bg-[#0D395B]'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  activeTab === 'contacts'
                    ? 'bg-[#114B55] text-[#E5C891]'
                    : 'bg-white/10 text-[#E5C891] border border-white/15'
                }`}
              >
                <Users className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div
                  className={`text-xs font-mono font-semibold ${
                    activeTab === 'contacts' ? 'text-[#8F6B30]' : 'text-[#E5C891]'
                  }`}
                >
                  08. · Google Contacts
                </div>
                <h3
                  className={`text-base font-bold ${
                    activeTab === 'contacts' ? 'text-[#102A30]' : 'text-white'
                  }`}
                >
                  دفتر الموردين وجهات الاتصال
                </h3>
                <p
                  className={`text-xs leading-relaxed ${
                    activeTab === 'contacts' ? 'text-[#4A6066]' : 'text-sky-100/85'
                  }`}
                >
                  اربط جهات اتصالك الفعلية على Google لإدارة الموردين وتحويلهم إلى طلبات شراء.
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg whitespace-nowrap shrink-0 self-start sm:self-center ${
                activeTab === 'contacts'
                  ? 'bg-[#114B55] text-white'
                  : 'bg-[#E5C891] text-[#0A2540]'
              }`}
            >
              <span>{activeTab === 'contacts' ? 'نشط حالياً' : 'فتح جهات الاتصال'}</span>
              <ArrowUpLeft className="w-4 h-4" />
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
