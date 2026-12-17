import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  Globe,
  Hash,
  Heart,
  MapPin,
  MessageSquare,
  PenSquare,
  Repeat2,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  CountryOption,
  FeedPost,
  FeedPostType,
  UserProfile,
} from '../types/marketplace';
import { COUNTRIES } from '../data/seedData';

interface OffersFeedWorkspaceProps {
  posts: FeedPost[];
  userProfile: UserProfile;
  isAuthenticated: boolean;
  onRequireAuth: () => boolean;
  onCreatePost: (
    post: Omit<
      FeedPost,
      'id' | 'likesCount' | 'repostsCount' | 'createdAtLabel' | 'replies'
    >,
  ) => void;
  onDeletePost?: (postId: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleRepost: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onAddReply: (postId: string, text: string) => void;
  onInspectLinkedRequest?: (requestId: string) => void;
  onInspectLinkedTrip?: (tripId: string) => void;
  onOpenMarketTab: (tab: 'requests' | 'trips') => void;
}

const COUNTRY_LIST = COUNTRIES.filter((c): c is CountryOption => c !== 'الكل');

const POST_TYPE_LABELS: Record<FeedPostType, string> = {
  traveler_offer: 'عرض مسافر متاح',
  merchant_urgent: 'طلب عاجل من تاجر',
  flash_discount: 'خصم عمولة خاص',
  market_pulse: 'تحديث مباشر من السوق',
};

const QUICK_TEMPLATES: Array<{
  label: string;
  type: FeedPostType;
  country: CountryOption;
  city: string;
  offerHighlight: string;
  hashtags: string;
  content: string;
}> = [
  {
    label: 'قالب عرض وزن متبقي',
    type: 'traveler_offer',
    country: 'الصين',
    city: 'غوانجو',
    offerHighlight: 'متاح 6 كجم · عمولة 10%',
    hashtags: '#غوانجو #وزن_متاح #عروض_المسافرين',
    content:
      'متواجد حالياً في أسواق غوانجو وتتوفر لدي مساحة 6 كجم في حقيبة العودة يوم الجمعة، مع فحص فيديو مباشر وفاتورة المصنع.',
  },
  {
    label: 'قالب طلب عاجل',
    type: 'merchant_urgent',
    country: 'تركيا',
    city: 'إسطنبول',
    offerHighlight: 'عمولة عاجلة $180 · 4 كجم',
    hashtags: '#إسطنبول #مرتر #طلب_عاجل',
    content:
      'مطلوب مسافر متجه إلى إسطنبول (منطقة مرتر) خلال هذا الأسبوع لشراء 12 عينة منسوجات بوزن إجمالي 4 كجم وتسليمها بالرياض.',
  },
  {
    label: 'قالب خصم عمولة',
    type: 'flash_discount',
    country: 'الإمارات',
    city: 'دبي',
    offerHighlight: 'عمولة مخفضة 7% لمدة 48 ساعة',
    hashtags: '#دبي #سوق_التنين #خصم_عمولة',
    content:
      'عرض خاص لتجار الإلكترونيات والإكسسوارات: رحلة سريعة إلى دبي خلال 48 ساعة بعمولة مخفضة 7% للطلبات الجاهزة للاستلام.',
  },
];

type FeedFilterKey = 'all' | FeedPostType | 'saved';
type FeedSortKey = 'latest' | 'engagement';

export function OffersFeedWorkspace({
  posts,
  userProfile,
  isAuthenticated,
  onRequireAuth,
  onCreatePost,
  onDeletePost,
  onToggleLike,
  onToggleRepost,
  onToggleBookmark,
  onAddReply,
  onInspectLinkedRequest,
  onInspectLinkedTrip,
  onOpenMarketTab,
}: OffersFeedWorkspaceProps) {
  const [filterType, setFilterType] = useState<FeedFilterKey>('all');
  const [selectedCountry, setSelectedCountry] = useState<string>('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<FeedSortKey>('latest');
  const [activeHashtag, setActiveHashtag] = useState<string>('');
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);

  // Composer state
  const [postType, setPostType] = useState<FeedPostType>(
    userProfile.activeRole === 'traveler' ? 'traveler_offer' : 'merchant_urgent',
  );
  const [country, setCountry] = useState<CountryOption>('الصين');
  const [city, setCity] = useState('شينزين');
  const [offerHighlight, setOfferHighlight] = useState('');
  const [hashtagsInput, setHashtagsInput] = useState('#شينزين #عروض_مسار');
  const [content, setContent] = useState('');

  // Reply thread state
  const [openRepliesPostId, setOpenRepliesPostId] = useState<string | null>(
    posts[0]?.id ?? null,
  );
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});

  const stats = useMemo(
    () => ({
      total: posts.length,
      travelerOffers: posts.filter(
        (p) => p.type === 'traveler_offer' || p.type === 'flash_discount',
      ).length,
      urgentRequests: posts.filter((p) => p.type === 'merchant_urgent').length,
      savedCount: posts.filter((p) => p.savedByMe).length,
    }),
    [posts],
  );

  const countryBreakdown = useMemo(() => {
    const counts = new Map<CountryOption, number>();
    posts.forEach((p) => {
      counts.set(p.country, (counts.get(p.country) || 0) + 1);
    });
    return COUNTRY_LIST.map((c) => ({
      country: c,
      count: counts.get(c) || 0,
    })).filter((row) => row.count > 0);
  }, [posts]);

  const trendingHashtags = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach((p) => {
      p.hashtags.forEach((tag) => {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = posts.filter((post) => {
      if (filterType === 'saved' && !post.savedByMe) return false;
      if (
        filterType !== 'all' &&
        filterType !== 'saved' &&
        post.type !== filterType
      ) {
        return false;
      }
      if (selectedCountry !== 'الكل' && post.country !== selectedCountry) {
        return false;
      }
      if (activeHashtag && !post.hashtags.includes(activeHashtag)) {
        return false;
      }
      if (q) {
        const hay = `${post.authorName} ${post.content} ${post.city} ${post.country} ${post.offerHighlight || ''} ${post.hashtags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'engagement') {
      return [...list].sort(
        (a, b) =>
          b.likesCount + b.repostsCount + b.replies.length -
          (a.likesCount + a.repostsCount + a.replies.length),
      );
    }
    return list;
  }, [posts, filterType, selectedCountry, activeHashtag, searchQuery, sortBy]);

  const flashOffers = useMemo(
    () => posts.filter((p) => Boolean(p.offerHighlight)).slice(0, 4),
    [posts],
  );

  const handleApplyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setPostType(tpl.type);
    setCountry(tpl.country);
    setCity(tpl.city);
    setOfferHighlight(tpl.offerHighlight);
    setHashtagsInput(tpl.hashtags);
    setContent(tpl.content);
    setComposerExpanded(true);
  };

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRequireAuth()) return;
    if (!content.trim()) return;

    const parsedTags = hashtagsInput
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`))
      .slice(0, 4);

    onCreatePost({
      type: postType,
      authorName: userProfile.name,
      authorRole: userProfile.activeRole,
      authorVerified: userProfile.nationalIdVerified,
      country,
      city: city.trim() || country,
      content: content.trim(),
      offerHighlight: offerHighlight.trim() || undefined,
      hashtags: parsedTags.length > 0 ? parsedTags : [`#${country}`],
    });

    setContent('');
    setOfferHighlight('');
    setComposerExpanded(false);
  };

  const handleSubmitReply = (postId: string) => {
    if (!onRequireAuth()) return;
    const text = (replyInputs[postId] || '').trim();
    if (!text) return;
    onAddReply(postId, text);
    setReplyInputs((prev) => ({ ...prev, [postId]: '' }));
    setOpenRepliesPostId(postId);
  };

  const handleCopyShare = async (post: FeedPost) => {
    const shareText = `${post.authorName} (${post.city} - ${post.country}): ${post.content}${post.offerHighlight ? ` | ${post.offerHighlight}` : ''}`;
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      // clipboard fallback ignored in restricted frames
    }
    setCopiedPostId(post.id);
    window.setTimeout(() => {
      setCopiedPostId((prev) => (prev === post.id ? null : prev));
    }, 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Feed Column */}
      <div className="lg:col-span-8 space-y-5">
        {/* Executive Feed Header & Compact Composer Container */}
        <div className="bg-white border border-[#E6DFD1] rounded-2xl overflow-hidden">
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F0EAE0]">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4A6066] font-mono tabular-nums">
                <span className="font-semibold text-[#8F6B30] font-sans">
                  غرفة العروض والتغريدات
                </span>
                <span aria-hidden="true">·</span>
                <span>{stats.total} منشور نشط</span>
                <span aria-hidden="true">·</span>
                <span>{stats.travelerOffers} عرض مسافر</span>
                <span aria-hidden="true">·</span>
                <span>{stats.urgentRequests} طلب عاجل</span>
              </div>
              <h3 className="text-lg font-bold text-[#102A30]">
                نبض الأسواق العالمية وعروض المسافرين المباشرة
              </h3>
            </div>

            <button
              type="button"
              onClick={() => setComposerExpanded((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <PenSquare className="w-4 h-4" />
              <span>{composerExpanded ? 'إغلاق المحرر' : 'نشر عرض أو تغريدة'}</span>
              {composerExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Quick Prompt Bar when collapsed */}
          {!composerExpanded && (
            <div className="px-5 py-3.5 bg-[#FAF8F3] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setComposerExpanded(true)}
                className="flex-1 min-w-[220px] text-right px-4 py-2 text-xs sm:text-sm text-[#4A6066] bg-white border border-[#D8CFC0] hover:border-[#C7A163] rounded-lg transition-colors truncate"
              >
                شارك مساحة حقيبة متبقية، خصم عمولة، أو طلباً عاجلاً من الأسواق العالمية...
              </button>
              <div className="flex flex-wrap items-center gap-2">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className="px-3 py-1.5 text-xs font-medium text-[#114B55] bg-white border border-[#E6DFD1] hover:border-[#C7A163] rounded-lg transition-colors whitespace-nowrap"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Expanded Structured Composer */}
          {composerExpanded && (
            <form onSubmit={handlePublishPost} className="p-5 bg-[#FAF8F3] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EDE7DB] rounded-lg">
                  {(Object.keys(POST_TYPE_LABELS) as FeedPostType[]).map((typeKey) => (
                    <button
                      key={typeKey}
                      type="button"
                      onClick={() => setPostType(typeKey)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        postType === typeKey
                          ? 'bg-white text-[#114B55] shadow-xs'
                          : 'text-[#4A6066] hover:text-[#114B55]'
                      }`}
                    >
                      {POST_TYPE_LABELS[typeKey]}
                    </button>
                  ))}
                </div>

                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="text-xs font-semibold text-[#114B55] hover:underline"
                  >
                    سجّل الدخول للنشر والتفاعل
                  </button>
                )}
              </div>

              <textarea
                rows={3}
                maxLength={400}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="اكتب تغريدتك التجارية أو تفاصيل العرض السريع هنا... مثال: متواجد اليوم في سوق غوانجو وتتوفر لدي مساحة 5 كجم لعودة الجمعة بعمولة مخفضة."
                className="w-full px-4 py-3 text-sm border border-[#D8CFC0] rounded-xl bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4A6066] mb-1">
                    الدولة
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value as CountryOption)}
                    className="w-full px-3 py-2 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                  >
                    {COUNTRY_LIST.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#4A6066] mb-1">
                    المدينة / السوق
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="شينزين، غوانجو، إسطنبول"
                    className="w-full px-3 py-2 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#4A6066] mb-1">
                    ملخص العرض (اختياري)
                  </label>
                  <input
                    type="text"
                    value={offerHighlight}
                    onChange={(e) => setOfferHighlight(e.target.value)}
                    placeholder="مثال: عمولة 9% · متبقي 5 كجم"
                    className="w-full px-3 py-2 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#4A6066] mb-1">
                    الوسوم (Hashtags)
                  </label>
                  <input
                    type="text"
                    value={hashtagsInput}
                    onChange={(e) => setHashtagsInput(e.target.value)}
                    placeholder="#شينزين #عروض"
                    className="w-full px-3 py-2 text-xs border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6DFD1]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-[#4A6066] font-mono tabular-nums">
                    {content.length} / 400 حرف
                  </span>
                  <span aria-hidden="true" className="text-[#D8CFC0]">·</span>
                  <span className="text-[11px] text-[#4A6066]">
                    تعبئة سريعة:
                  </span>
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => handleApplyTemplate(tpl)}
                      className="text-[11px] font-semibold text-[#114B55] hover:underline whitespace-nowrap"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={!content.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  <span>نشر في البث المباشر</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Feed Search, Country & Category Filter Bar */}
        <div className="bg-white border border-[#E6DFD1] rounded-2xl p-4 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 text-[#4A6066] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في التغريدات، المدن، الأسواق، أو أسماء الأعضاء..."
                className="w-full pr-10 pl-3.5 py-2 text-xs sm:text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                aria-label="تصفية التغريدات حسب الدولة"
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    الدولة: {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <select
                aria-label="ترتيب التغريدات"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as FeedSortKey)}
                className="w-full px-3 py-2 text-xs sm:text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
              >
                <option value="latest">الترتيب: الأحدث نشراً</option>
                <option value="engagement">الترتيب: الأكثر تفاعلاً</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[#F0EAE0]">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F5EFE3] rounded-lg">
              {(
                [
                  { key: 'all', label: `الكل (${posts.length})` },
                  { key: 'traveler_offer', label: 'عروض المسافرين' },
                  { key: 'merchant_urgent', label: 'طلبات عاجلة' },
                  { key: 'flash_discount', label: 'خصومات العمولة' },
                  { key: 'market_pulse', label: 'تحديثات الأسواق' },
                  { key: 'saved', label: `المحفوظات (${stats.savedCount})` },
                ] as Array<{ key: FeedFilterKey; label: string }>
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterType(tab.key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    filterType === tab.key
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {(activeHashtag || selectedCountry !== 'الكل' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setActiveHashtag('');
                  setSelectedCountry('الكل');
                  setSearchQuery('');
                  setFilterType('all');
                }}
                className="text-xs font-semibold text-[#8F6B30] hover:underline whitespace-nowrap"
              >
                إعادة ضبط التصفية {activeHashtag ? `(${activeHashtag})` : ''}
              </button>
            )}
          </div>
        </div>

        {/* Hairline-Divided Feed Stream (Zero nested bordered boxes) */}
        {filteredPosts.length === 0 ? (
          <div className="bg-white border border-[#E6DFD1] rounded-2xl p-10 text-center space-y-2.5">
            <h4 className="text-base font-bold text-[#102A30]">
              لا توجد تغريدات أو عروض مطابقة للتصفية الحالية
            </h4>
            <p className="text-xs sm:text-sm text-[#4A6066]">
              جرّب تغيير الدولة أو إزالة كلمة البحث أو اختيار جميع التصنيفات.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterType('all');
                setSelectedCountry('الكل');
                setSearchQuery('');
                setActiveHashtag('');
              }}
              className="mt-1 px-4 py-2 text-xs font-semibold text-[#114B55] bg-[#F5EFE3] hover:bg-[#EDE3D0] rounded-lg transition-colors"
            >
              عرض كل العروض والتغريدات
            </button>
          </div>
        ) : (
          <div className="bg-white border border-[#E6DFD1] rounded-2xl divide-y divide-[#EDE7DB] overflow-hidden">
            {filteredPosts.map((post) => {
              const repliesOpen = openRepliesPostId === post.id;
              const authorInitial = post.authorName.trim().slice(0, 2);
              const isMine =
                isAuthenticated && post.authorName === userProfile.name;

              return (
                <article
                  key={post.id}
                  className="p-5 sm:p-6 space-y-3.5 transition-colors duration-150 hover:bg-[#FCFBF8]"
                >
                  {/* Author & Metadata Header (Zero-pill discipline) */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-[#114B55] text-[#E5C891] font-bold text-sm flex items-center justify-center shrink-0">
                        {authorInitial}
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
                          <span className="font-bold text-[#102A30]">
                            {post.authorName}
                          </span>
                          {post.authorVerified && (
                            <ShieldCheck
                              className="w-4 h-4 text-[#114B55] shrink-0"
                              aria-label="حساب موثق بالهوية الوطنية"
                            />
                          )}
                          <span aria-hidden="true" className="text-[#D8CFC0]">·</span>
                          <span className="text-xs text-[#4A6066]">
                            {post.authorRole === 'traveler' ? 'مسافر موثق' : 'تاجر موثق'}
                          </span>
                          <span aria-hidden="true" className="text-[#D8CFC0]">·</span>
                          <span className="text-xs text-[#4A6066] font-mono tabular-nums">
                            {post.createdAtLabel}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4A6066]">
                          <span className="font-semibold text-[#8F6B30]">
                            {POST_TYPE_LABELS[post.type]}
                          </span>
                          <span aria-hidden="true" className="text-[#D8CFC0]">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#114B55]" />
                            {post.country} — {post.city}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isMine && onDeletePost && (
                        <button
                          type="button"
                          onClick={() => onDeletePost(post.id)}
                          aria-label="حذف التغريدة"
                          title="حذف التغريدة"
                          className="p-2 rounded-lg text-[#4A6066] hover:text-red-700 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(post.id)}
                        aria-label="حفظ التغريدة"
                        title="حفظ في المحفوظات"
                        className={`p-2 rounded-lg transition-colors ${
                          post.savedByMe
                            ? 'bg-[#FAF5EB] text-[#8F6B30]'
                            : 'text-[#4A6066] hover:text-[#114B55] hover:bg-[#F5EFE3]'
                        }`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${post.savedByMe ? 'fill-[#8F6B30]' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Post Content */}
                  <p className="text-[15px] text-[#102A30] leading-relaxed whitespace-pre-line max-w-[68ch]">
                    {post.content}
                  </p>

                  {/* Offer Highlight Band (Subtle surface contrast without nested box border) */}
                  {post.offerHighlight && (
                    <div className="px-4 py-2.5 rounded-xl bg-[#FAF8F3] flex flex-wrap items-center justify-between gap-2.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#102A30]">
                        <Tag className="w-3.5 h-3.5 text-[#8F6B30] shrink-0" />
                        <span>{post.offerHighlight}</span>
                      </span>

                      {post.linkedTripId && onInspectLinkedTrip ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (onRequireAuth()) onInspectLinkedTrip(post.linkedTripId!);
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-[#114B55] hover:underline whitespace-nowrap"
                        >
                          <span>حجز مساحة في الرحلة</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                      ) : post.linkedRequestId && onInspectLinkedRequest ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (onRequireAuth()) onInspectLinkedRequest(post.linkedRequestId!);
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-[#114B55] hover:underline whitespace-nowrap"
                        >
                          <span>تقديم عرض على الطلب</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenMarketTab(
                              post.authorRole === 'traveler' ? 'trips' : 'requests',
                            )
                          }
                          className="inline-flex items-center gap-1 font-semibold text-[#114B55] hover:underline whitespace-nowrap"
                        >
                          <span>
                            {post.authorRole === 'traveler'
                              ? 'استعراض رحلات المسافرين'
                              : 'استعراض طلبات التجار'}
                          </span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Clickable Hashtags */}
                  {post.hashtags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs">
                      {post.hashtags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() =>
                            setActiveHashtag((prev) => (prev === tag ? '' : tag))
                          }
                          className={`font-medium transition-colors hover:underline ${
                            activeHashtag === tag
                              ? 'text-[#8F6B30] font-bold'
                              : 'text-[#114B55]'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Interaction Footer */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-5 text-xs">
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        className={`inline-flex items-center gap-1.5 font-mono tabular-nums transition-colors ${
                          post.likedByMe
                            ? 'text-red-600 font-bold'
                            : 'text-[#4A6066] hover:text-red-600'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${post.likedByMe ? 'fill-red-600' : ''}`}
                        />
                        <span>{post.likesCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenRepliesPostId((prev) =>
                            prev === post.id ? null : post.id,
                          )
                        }
                        className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#4A6066] hover:text-[#114B55] transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>{post.replies.length}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleRepost(post.id)}
                        className={`inline-flex items-center gap-1.5 font-mono tabular-nums transition-colors ${
                          post.repostedByMe
                            ? 'text-[#114B55] font-bold'
                            : 'text-[#4A6066] hover:text-[#114B55]'
                        }`}
                      >
                        <Repeat2 className="w-4 h-4" />
                        <span>{post.repostsCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyShare(post)}
                        className="inline-flex items-center gap-1 text-[#4A6066] hover:text-[#114B55] transition-colors"
                      >
                        {copiedPostId === post.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                            <span className="text-emerald-700 font-semibold">تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5" />
                            <span>مشاركة</span>
                          </>
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenRepliesPostId((prev) =>
                          prev === post.id ? null : post.id,
                        )
                      }
                      className="text-xs font-semibold text-[#114B55] hover:underline whitespace-nowrap"
                    >
                      {repliesOpen
                        ? 'إخفاء الردود'
                        : `الردود والاستفسارات (${post.replies.length})`}
                    </button>
                  </div>

                  {/* Expandable Hairline Thread Replies */}
                  {repliesOpen && (
                    <div className="pt-3 pr-4 border-r border-[#E6DFD1] space-y-3">
                      {post.replies.length > 0 && (
                        <div className="divide-y divide-[#F0EAE0]">
                          {post.replies.map((reply) => (
                            <div
                              key={reply.id}
                              className="py-2.5 first:pt-0 last:pb-0 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-[#102A30]">
                                  {reply.authorName}{' '}
                                  <span className="font-normal text-[#4A6066]">
                                    · {reply.authorRole === 'traveler' ? 'مسافر' : 'تاجر'}
                                  </span>
                                </span>
                                <span className="text-[11px] text-[#4A6066] font-mono tabular-nums">
                                  {reply.createdAtLabel}
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm text-[#102A30] leading-relaxed">
                                {reply.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={replyInputs[post.id] || ''}
                          onChange={(e) =>
                            setReplyInputs((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSubmitReply(post.id);
                            }
                          }}
                          placeholder="اكتب رداً أو استفساراً سريعاً لصاحب العرض..."
                          className="flex-1 px-3.5 py-2 text-xs sm:text-sm border border-[#D8CFC0] rounded-lg bg-[#FAF8F3] focus:bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                        />
                        <button
                          type="button"
                          onClick={() => handleSubmitReply(post.id)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap"
                        >
                          إرسال الرد
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Executive Sidebar */}
      <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
        {/* Trending Hashtags */}
        <div className="bg-white border border-[#E6DFD1] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F0EAE0]">
            <div className="flex items-center gap-2">
              <Hash className="w-4 h-4 text-[#8F6B30]" />
              <h4 className="text-sm font-bold text-[#102A30]">
                الوسوم النشطة في الأسواق
              </h4>
            </div>
            {activeHashtag && (
              <button
                type="button"
                onClick={() => setActiveHashtag('')}
                className="text-[11px] font-semibold text-[#8F6B30] hover:underline"
              >
                إلغاء
              </button>
            )}
          </div>

          <div className="divide-y divide-[#F5EFE3]">
            {trendingHashtags.map(([tag, count]) => {
              const isSelected = activeHashtag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setActiveHashtag((prev) => (prev === tag ? '' : tag))
                  }
                  className={`w-full flex items-center justify-between py-2.5 px-2 text-xs rounded-md transition-colors ${
                    isSelected
                      ? 'bg-[#114B55] text-white font-semibold'
                      : 'text-[#102A30] hover:bg-[#FAF8F3]'
                  }`}
                >
                  <span className="font-semibold">{tag}</span>
                  <span
                    className={`font-mono tabular-nums ${
                      isSelected ? 'text-[#E5C891]' : 'text-[#4A6066]'
                    }`}
                  >
                    {count} منشور
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Market Corridors Breakdown */}
        <div className="bg-white border border-[#E6DFD1] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[#F0EAE0]">
            <Globe className="w-4 h-4 text-[#114B55]" />
            <h4 className="text-sm font-bold text-[#102A30]">
              التغطية الجغرافية للتغريدات
            </h4>
          </div>
          <div className="divide-y divide-[#F5EFE3]">
            {countryBreakdown.map((item) => {
              const active = selectedCountry === item.country;
              return (
                <button
                  key={item.country}
                  type="button"
                  onClick={() =>
                    setSelectedCountry((prev) =>
                      prev === item.country ? 'الكل' : item.country,
                    )
                  }
                  className={`w-full flex items-center justify-between py-2.5 px-2 text-xs rounded-md transition-colors ${
                    active
                      ? 'bg-[#FAF5EB] text-[#8F6B30] font-bold'
                      : 'text-[#102A30] hover:bg-[#FAF8F3]'
                  }`}
                >
                  <span>{item.country}</span>
                  <span className="font-mono tabular-nums text-[#4A6066]">
                    {item.count} تحديث
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Flash Offers */}
        <div className="bg-white border border-[#E6DFD1] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[#F0EAE0]">
            <Flame className="w-4 h-4 text-[#8F6B30]" />
            <h4 className="text-sm font-bold text-[#102A30]">
              أبرز العروض السريعة اليوم
            </h4>
          </div>
          <div className="divide-y divide-[#F0EAE0]">
            {flashOffers.map((offer) => (
              <div key={offer.id} className="py-3 first:pt-1 last:pb-0 space-y-1.5">
                <div className="text-xs font-bold text-[#114B55]">
                  {offer.offerHighlight}
                </div>
                <p className="text-xs text-[#4A6066] line-clamp-2 leading-relaxed">
                  {offer.content}
                </p>
                <div className="flex items-center justify-between text-[11px] text-[#4A6066] pt-0.5">
                  <span>
                    {offer.authorName} · {offer.city}
                  </span>
                  {offer.linkedTripId && onInspectLinkedTrip ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (onRequireAuth()) onInspectLinkedTrip(offer.linkedTripId!);
                      }}
                      className="font-semibold text-[#8F6B30] hover:underline whitespace-nowrap"
                    >
                      تفاصيل الرحلة
                    </button>
                  ) : offer.linkedRequestId && onInspectLinkedRequest ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (onRequireAuth()) {
                          onInspectLinkedRequest(offer.linkedRequestId!);
                        }
                      }}
                      className="font-semibold text-[#8F6B30] hover:underline whitespace-nowrap"
                    >
                      تفاصيل الطلب
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
