import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Globe2,
  HelpCircle,
  IdCard,
  LogOut,
  MessageSquare,
  PackageSearch,
  Plane,
  Radar,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  COUNTRIES,
  DEAL_STAGES,
  INITIAL_ACCOUNTS,
  INITIAL_DEALS,
  INITIAL_FEED_POSTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REQUESTS,
  INITIAL_REVIEWS,
  INITIAL_SAVED_SEARCHES,
  INITIAL_TRIPS,
  INITIAL_USER_PROFILE,
  LOGO_PATH,
} from './data/seedData';
import {
  AiSourcingDraft,
  AppNotification,
  Deal,
  DealReview,
  DealStage,
  DealTrackingInfo,
  FeedPost,
  RegisteredAccount,
  SavedSearchPreset,
  SourcingRequest,
  TravelerTrip,
  UserProfile,
  UserRole,
} from './types/marketplace';
import { MediaSlot } from './components/MediaSlot';
import { PublishModal } from './components/PublishModal';
import { DetailOfferModal } from './components/DetailOfferModal';
import { DealsWorkspace } from './components/DealsWorkspace';
import { AuthView } from './components/AuthView';
import { ProfileAccountModal } from './components/ProfileAccountModal';
import {
  NotificationBell,
  NotificationToastStack,
} from './components/NotificationCenter';
import { TripCalculator } from './components/TripCalculator';
import { CustomsTaxCalculator } from './components/CustomsTaxCalculator';
import { SavedSearchesBar } from './components/SavedSearchesBar';
import { TrustBadge } from './components/TrustBadge';
import { SourcingAssistantModal } from './components/SourcingAssistantModal';
import { OffersFeedWorkspace } from './components/OffersFeedWorkspace';
import { AvailableTripsWorkspace } from './components/AvailableTripsWorkspace';
import {
  FeatureActionKey,
  FeatureShowcaseHub,
} from './components/FeatureShowcaseHub';
import { AnimatedBlueBackground } from './components/AnimatedBlueBackground';
import { MasarMapsProvider } from './components/MasarMapsProvider';
import { TradeCorridorsMap } from './components/TradeCorridorsMap';
import { QuickAuthModal } from './components/QuickAuthModal';
import { ContactsWorkspace } from './components/ContactsWorkspace';
import { computeTrustMetrics } from './utils/trustScore';
import {
  buildDefaultDealTracking,
  getStatusForDealStage,
  TRACKING_STATUS_META,
} from './utils/dealTracking';

type WorkspaceTab = 'requests' | 'trips' | 'map' | 'feed' | 'deals' | 'contacts' | 'tools';
type SortOption = 'latest' | 'commission_desc' | 'weight_desc';

const STORAGE_KEYS = {
  requests: 'masar_requests_v1',
  trips: 'masar_trips_v1',
  deals: 'masar_deals_v1',
  feedPosts: 'masar_feed_posts_v1',
  accounts: 'masar_accounts_v1',
  currentUserId: 'masar_current_user_id_v1',
  notifications: 'masar_notifications_v1',
  savedSearches: 'masar_saved_searches_v1',
  reviews: 'masar_reviews_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [requests, setRequests] = useState<SourcingRequest[]>(() => {
    const stored = loadFromStorage(STORAGE_KEYS.requests, INITIAL_REQUESTS);
    const seedById = new Map(INITIAL_REQUESTS.map((r) => [r.id, r]));
    const updatedStored = stored.map((item) => {
      const latestSeed = seedById.get(item.id);
      return latestSeed ? { ...item, imageUrl: latestSeed.imageUrl } : item;
    });
    const existingIds = new Set(updatedStored.map((r) => r.id));
    const missingSeeded = INITIAL_REQUESTS.filter((r) => !existingIds.has(r.id));
    return missingSeeded.length > 0 ? [...updatedStored, ...missingSeeded] : updatedStored;
  });
  const [trips, setTrips] = useState<TravelerTrip[]>(() => {
    const stored = loadFromStorage(STORAGE_KEYS.trips, INITIAL_TRIPS);
    const existingIds = new Set(stored.map((t) => t.id));
    const missingSeeded = INITIAL_TRIPS.filter((t) => !existingIds.has(t.id));
    return missingSeeded.length > 0 ? [...stored, ...missingSeeded] : stored;
  });
  const [deals, setDeals] = useState<Deal[]>(() =>
    loadFromStorage(STORAGE_KEYS.deals, INITIAL_DEALS),
  );
  const [accounts, setAccounts] = useState<RegisteredAccount[]>(() =>
    loadFromStorage(STORAGE_KEYS.accounts, INITIAL_ACCOUNTS),
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadFromStorage(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS),
  );
  const [savedSearches, setSavedSearches] = useState<SavedSearchPreset[]>(() =>
    loadFromStorage(STORAGE_KEYS.savedSearches, INITIAL_SAVED_SEARCHES),
  );
  const [reviews, setReviews] = useState<DealReview[]>(() =>
    loadFromStorage(STORAGE_KEYS.reviews, INITIAL_REVIEWS),
  );
  const [feedPosts, setFeedPosts] = useState<FeedPost[]>(() =>
    loadFromStorage(STORAGE_KEYS.feedPosts, INITIAL_FEED_POSTS),
  );
  const [toasts, setToasts] = useState<AppNotification[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    loadFromStorage<string | null>(STORAGE_KEYS.currentUserId, null),
  );
  const [guestPreview, setGuestPreview] = useState(false);

  const currentAccount = useMemo(
    () => accounts.find((a) => a.id === currentUserId) || null,
    [accounts, currentUserId],
  );
  const userProfile: UserProfile = currentAccount || INITIAL_USER_PROFILE;

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('requests');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<string>('الكل');
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [sortBy, setSortBy] = useState<SortOption>('latest');

  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [publishMode, setPublishMode] = useState<'request' | 'trip'>('request');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [aiDraftForPublish, setAiDraftForPublish] = useState<AiSourcingDraft | null>(null);

  const [inspectedRequest, setInspectedRequest] = useState<SourcingRequest | null>(null);
  const [inspectedTrip, setInspectedTrip] = useState<TravelerTrip | null>(null);
  const [activeDealId, setActiveDealId] = useState<string | null>(
    INITIAL_DEALS[0]?.id ?? null,
  );
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [quickAuthOpen, setQuickAuthOpen] = useState(false);
  const [showQuickGuide, setShowQuickGuide] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.requests, JSON.stringify(requests));
    } catch {
      // ignore storage quota issues
    }
  }, [requests]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.trips, JSON.stringify(trips));
    } catch {
      // ignore storage quota issues
    }
  }, [trips]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.deals, JSON.stringify(deals));
    } catch {
      // ignore storage quota issues
    }
  }, [deals]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
    } catch {
      // ignore storage quota issues
    }
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.currentUserId, JSON.stringify(currentUserId));
    } catch {
      // ignore storage quota issues
    }
  }, [currentUserId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
    } catch {
      // ignore storage quota issues
    }
  }, [notifications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.savedSearches, JSON.stringify(savedSearches));
    } catch {
      // ignore storage quota issues
    }
  }, [savedSearches]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(reviews));
    } catch {
      // ignore storage quota issues
    }
  }, [reviews]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.feedPosts, JSON.stringify(feedPosts));
    } catch {
      // ignore storage quota issues
    }
  }, [feedPosts]);

  const handleSubmitReview = (reviewInput: Omit<DealReview, 'id' | 'createdAt'>) => {
    const newReview: DealReview = {
      ...reviewInput,
      id: `rev-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setReviews((prev) => [newReview, ...prev]);
    pushNotification({
      type: 'deal_stage',
      title: `تقييم جديد: +${newReview.trustPointsAwarded} نقطة ثقة لـ ${newReview.targetName}`,
      message: `منح ${newReview.reviewerName} تقييم ${newReview.rating}/5: "${newReview.comment}"`,
      targetRole: newReview.targetRole,
      dealId: newReview.dealId,
    });
  };

  const handleApplySavedSearch = (preset: SavedSearchPreset) => {
    setActiveTab(preset.tab);
    setSearchQuery(preset.searchQuery);
    setSelectedCountry(preset.selectedCountry);
    setSelectedCategory(preset.selectedCategory);
    setSortBy(preset.sortBy);
  };

  const handleSaveCurrentSearch = (label: string) => {
    if (activeTab !== 'requests' && activeTab !== 'trips') return;
    const newPreset: SavedSearchPreset = {
      id: `saved-${Date.now()}`,
      label,
      tab: activeTab,
      searchQuery: searchQuery.trim(),
      selectedCountry,
      selectedCategory: activeTab === 'trips' ? 'الكل' : selectedCategory,
      sortBy,
      roleHint: userProfile.activeRole,
    };
    setSavedSearches((prev) => [newPreset, ...prev]);
  };

  const handleDeleteSavedSearch = (id: string) => {
    setSavedSearches((prev) => prev.filter((item) => item.id !== id));
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCountry('الكل');
    setSelectedCategory('الكل');
    setSortBy('latest');
  };

  const pushNotification = (
    payload: Omit<AppNotification, 'id' | 'createdAtLabel' | 'read'>,
  ) => {
    const newNotif: AppNotification = {
      ...payload,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAtLabel: 'الآن',
      read: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
    setToasts((prev) => [newNotif, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== newNotif.id));
    }, 5500);
  };

  const handleSelectNotification = (notif: AppNotification) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)),
    );
    if (notif.dealId) {
      setActiveDealId(notif.dealId);
      setActiveTab('deals');
      const el = document.getElementById('marketplace-workspace');
      el?.scrollIntoView({ behavior: 'smooth' });
    } else if (notif.requestId) {
      setActiveTab('requests');
      const el = document.getElementById('marketplace-workspace');
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleClearNotifications = () => {
    setNotifications([]);
  };

  const corridorStats = useMemo(() => {
    const corridors = [
      {
        label: 'الصين (غوانجو · إيوو · شينزين)',
        filterCountry: 'الصين',
        reqCount: requests.filter((r) => r.country === 'الصين').length,
        tripCount: trips.filter((t) => t.destinationCountry === 'الصين').length,
      },
      {
        label: 'تركيا (إسطنبول · مرتر)',
        filterCountry: 'تركيا',
        reqCount: requests.filter((r) => r.country === 'تركيا').length,
        tripCount: trips.filter((t) => t.destinationCountry === 'تركيا').length,
      },
      {
        label: 'الإمارات (دبي · جبل علي)',
        filterCountry: 'الإمارات',
        reqCount: requests.filter((r) => r.country === 'الإمارات').length,
        tripCount: trips.filter((t) => t.destinationCountry === 'الإمارات').length,
      },
      {
        label: 'أوروبا (إيطاليا · ألمانيا)',
        filterCountry: 'إيطاليا',
        reqCount: requests.filter(
          (r) => r.country === 'إيطاليا' || r.country === 'ألمانيا',
        ).length,
        tripCount: trips.filter(
          (t) => t.destinationCountry === 'إيطاليا' || t.destinationCountry === 'ألمانيا',
        ).length,
      },
    ];
    return corridors;
  }, [requests, trips]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = requests.filter((req) => {
      if (selectedCountry !== 'الكل' && req.country !== selectedCountry) return false;
      if (selectedCategory !== 'الكل' && req.category !== selectedCategory) return false;
      if (q) {
        const hay = `${req.title} ${req.targetCity} ${req.country} ${req.marketHint} ${req.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'commission_desc') {
      return [...list].sort((a, b) => b.travelerCommissionUsd - a.travelerCommissionUsd);
    }
    if (sortBy === 'weight_desc') {
      return [...list].sort((a, b) => b.estimatedWeightKg - a.estimatedWeightKg);
    }
    return list;
  }, [requests, selectedCountry, selectedCategory, searchQuery, sortBy]);

  const filteredTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = trips.filter((trip) => {
      if (selectedCountry !== 'الكل' && trip.destinationCountry !== selectedCountry) {
        return false;
      }
      if (q) {
        const hay = `${trip.travelerName} ${trip.destinationCity} ${trip.destinationCountry} ${trip.marketsVisiting.join(' ')} ${trip.bio}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'weight_desc') {
      return [...list].sort((a, b) => b.availableWeightKg - a.availableWeightKg);
    }
    return list;
  }, [trips, selectedCountry, searchQuery, sortBy]);

  const requireAuth = () => {
    if (!currentAccount) {
      setQuickAuthOpen(true);
      return false;
    }
    return true;
  };

  const handleOpenPublish = (mode: 'request' | 'trip') => {
    if (!requireAuth()) return;
    setAiDraftForPublish(null);
    setPublishMode(mode);
    setPublishModalOpen(true);
  };

  const handleUseAiDraft = (draft: AiSourcingDraft) => {
    setAssistantOpen(false);
    if (!requireAuth()) return;
    setAiDraftForPublish(draft);
    setPublishMode('request');
    setPublishModalOpen(true);
  };

  const handleCreateRequest = (newReq: SourcingRequest) => {
    setRequests((prev) => [newReq, ...prev]);
    setActiveTab('requests');
    setSelectedCountry('الكل');
    setSelectedCategory('الكل');
    pushNotification({
      type: 'new_offer',
      title: `طلب شراء جديد في ${newReq.targetCity} (${newReq.country})`,
      message: `نشر التاجر ${newReq.merchantName} طلباً لـ "${newReq.title}" بعمولة $${newReq.travelerCommissionUsd}.`,
      targetRole: 'traveler',
      requestId: newReq.id,
    });
  };

  const handleCreateTrip = (newTrip: TravelerTrip) => {
    setTrips((prev) => [newTrip, ...prev]);
    setActiveTab('trips');
    setSelectedCountry('الكل');
    pushNotification({
      type: 'trip_booking',
      title: `رحلة جديدة متجهة إلى ${newTrip.destinationCity}`,
      message: `أعلن المسافر ${newTrip.travelerName} عن توفر ${newTrip.availableWeightKg} كجم للشراء والتوصيل من ${newTrip.destinationCountry}.`,
      targetRole: 'merchant',
    });
  };

  const handleCreateDeal = (newDeal: Deal) => {
    setDeals((prev) => [newDeal, ...prev]);
    if (newDeal.requestId) {
      setRequests((prev) =>
        prev.map((r) =>
          r.id === newDeal.requestId ? { ...r, offersCount: r.offersCount + 1 } : r,
        ),
      );
    }
    setActiveDealId(newDeal.id);
    setActiveTab('deals');

    if (newDeal.tripId) {
      pushNotification({
        type: 'trip_booking',
        title: `طلب حجز رحلة جديد: ${newDeal.title}`,
        message: `أرسل التاجر ${newDeal.merchantName} طلب شراء وتوصيل إلى ${newDeal.targetCity} بعمولة $${newDeal.agreedCommissionUsd}.`,
        targetRole: 'traveler',
        dealId: newDeal.id,
      });
    } else {
      pushNotification({
        type: 'new_offer',
        title: `عرض توصيل جديد على "${newDeal.title}"`,
        message: `قدّم المسافر ${newDeal.travelerName} عرضاً للشراء من ${newDeal.targetCity} مقابل عمولة $${newDeal.agreedCommissionUsd}.`,
        targetRole: 'merchant',
        dealId: newDeal.id,
        requestId: newDeal.requestId,
      });
    }
  };

  const handleAdvanceDealStage = (
    dealId: string,
    nextStage: DealStage,
    inspectionNote?: string,
  ) => {
    const targetDeal = deals.find((d) => d.id === dealId);
    const stageMeta = DEAL_STAGES.find((s) => s.key === nextStage);

    setDeals((prev) =>
      prev.map((d) => {
        if (d.id !== dealId) return d;
        const baseTracking = buildDefaultDealTracking(d);
        const mappedStatus = getStatusForDealStage(nextStage);
        const statusMeta = TRACKING_STATUS_META[mappedStatus];
        const updatedTracking: DealTrackingInfo = {
          ...baseTracking,
          currentStatus: mappedStatus,
          progressPercent: statusMeta.progressPercent,
          lastUpdatedAt: new Date().toLocaleTimeString('ar-SA', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          lastLocation:
            nextStage === 'delivered'
              ? `مستودع التاجر ${d.merchantName} — تم التسليم`
              : nextStage === 'in_transit'
                ? `في الأجواء (${baseTracking.trackingCode}) ➔ ${baseTracking.destinationHub}`
                : baseTracking.lastLocation,
        };
        return {
          ...d,
          stage: nextStage,
          inspectionNote: inspectionNote || d.inspectionNote,
          tracking: updatedTracking,
        };
      }),
    );

    if (targetDeal && stageMeta) {
      pushNotification({
        type: 'deal_stage',
        title: `تحديث مرحلة الصفقة: ${stageMeta.label}`,
        message: inspectionNote
          ? `${targetDeal.title} — ${inspectionNote}`
          : `تم نقل صفقة "${targetDeal.title}" إلى مرحلة ${stageMeta.shortLabel}.`,
        targetRole: 'both',
        dealId: targetDeal.id,
      });
    }
  };

  const handleUpdateDealTracking = (
    dealId: string,
    tracking: DealTrackingInfo,
    notifyUser = false,
  ) => {
    const targetDeal = deals.find((d) => d.id === dealId);
    setDeals((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, tracking } : d)),
    );

    if (notifyUser && targetDeal) {
      pushNotification({
        type: 'deal_stage',
        title: `تحديث تتبع الرحلة (${tracking.trackingCode}): ${TRACKING_STATUS_META[tracking.currentStatus].label}`,
        message: `${targetDeal.title} — الموقع الحالي: ${tracking.lastLocation}`,
        targetRole: 'merchant',
        dealId: targetDeal.id,
      });
    }
  };

  const handleSendMessage = (dealId: string, text: string) => {
    const targetDeal = deals.find((d) => d.id === dealId);
    const nowLabel = new Date().toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setDeals((prev) =>
      prev.map((d) => {
        if (d.id !== dealId) return d;
        return {
          ...d,
          messages: [
            ...d.messages,
            {
              id: `msg-${Date.now()}`,
              senderRole: userProfile.activeRole,
              senderName: userProfile.name,
              text,
              timestamp: nowLabel,
            },
          ],
        };
      }),
    );

    if (targetDeal) {
      pushNotification({
        type: 'new_message',
        title: `رسالة جديدة في صفقة "${targetDeal.title}"`,
        message: `${userProfile.name}: ${text}`,
        targetRole: userProfile.activeRole === 'merchant' ? 'traveler' : 'merchant',
        dealId: targetDeal.id,
      });
    }
  };

  const handleSwitchRole = (role: UserRole) => {
    if (!requireAuth()) return;
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === currentAccount?.id ? { ...acc, activeRole: role } : acc,
      ),
    );
  };

  const handleUpdateProfile = (updated: UserProfile) => {
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === updated.id ? { ...acc, ...updated } : acc,
      ),
    );
  };

  const handleSignOut = () => {
    setCurrentUserId(null);
    setGuestPreview(false);
  };

  const scrollToSection = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    const el = document.getElementById('marketplace-workspace');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCreateFeedPost = (
    postInput: Omit<
      FeedPost,
      'id' | 'likesCount' | 'repostsCount' | 'createdAtLabel' | 'replies'
    >,
  ) => {
    const newPost: FeedPost = {
      ...postInput,
      id: `post-${Date.now()}`,
      likesCount: 0,
      repostsCount: 0,
      createdAtLabel: 'الآن',
      replies: [],
    };
    setFeedPosts((prev) => [newPost, ...prev]);
    pushNotification({
      type: 'new_offer',
      title: `تغريدة جديدة في السوق من ${newPost.authorName}`,
      message: newPost.content.slice(0, 110),
      targetRole: 'both',
    });
  };

  const handleToggleFeedLike = (postId: string) => {
    setFeedPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextLiked = !post.likedByMe;
        return {
          ...post,
          likedByMe: nextLiked,
          likesCount: Math.max(0, post.likesCount + (nextLiked ? 1 : -1)),
        };
      }),
    );
  };

  const handleToggleFeedRepost = (postId: string) => {
    setFeedPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextReposted = !post.repostedByMe;
        return {
          ...post,
          repostedByMe: nextReposted,
          repostsCount: Math.max(0, post.repostsCount + (nextReposted ? 1 : -1)),
        };
      }),
    );
  };

  const handleToggleFeedBookmark = (postId: string) => {
    setFeedPosts((prev) =>
      prev.map((post) =>
        post.id === postId ? { ...post, savedByMe: !post.savedByMe } : post,
      ),
    );
  };

  const handleAddFeedReply = (postId: string, text: string) => {
    const target = feedPosts.find((p) => p.id === postId);
    setFeedPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          replies: [
            ...post.replies,
            {
              id: `rep-${Date.now()}`,
              authorName: userProfile.name,
              authorRole: userProfile.activeRole,
              text,
              createdAtLabel: 'الآن',
            },
          ],
        };
      }),
    );
    if (target) {
      pushNotification({
        type: 'new_message',
        title: `رد جديد على تغريدة ${target.authorName}`,
        message: `${userProfile.name}: ${text}`,
        targetRole: 'both',
      });
    }
  };

  const handleDeleteFeedPost = (postId: string) => {
    setFeedPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const handleTriggerFeature = (action: FeatureActionKey) => {
    if (action === 'assistant') {
      setAssistantOpen(true);
      return;
    }
    scrollToSection(action);
  };

  const quotaBanner = quotaExceeded ? (
    <div
      dir="ltr"
      className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
    >
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (!currentAccount && !guestPreview) {
    return (
      <MasarMapsProvider>
        {quotaBanner}
        <AuthView
          accounts={accounts}
          onLoginSuccess={(account) => {
            setCurrentUserId(account.id);
            setGuestPreview(false);
          }}
          onRegisterSuccess={(newAccount) => {
            setAccounts((prev) => [newAccount, ...prev]);
            setCurrentUserId(newAccount.id);
            setGuestPreview(false);
          }}
          onContinueAsGuest={() => setGuestPreview(true)}
        />
      </MasarMapsProvider>
    );
  }

  return (
    <MasarMapsProvider>
    {quotaBanner}
    <div className="relative min-h-screen text-[#102A30] flex flex-col">
      <AnimatedBlueBackground />
      <div className="relative z-10 flex-1 flex flex-col">
      {/* Top Bar: Strictly 3 zones with gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-white/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single Brand Wordmark & Emblem */}
          <a
            href="#top"
            className="shrink-0 flex items-center gap-2.5 whitespace-nowrap"
            aria-label="مَسار"
          >
            <img
              src={LOGO_PATH}
              alt="شعار مسار"
              className="h-9 w-9 object-contain rounded-lg"
            />
            <span className="font-display text-xl font-bold tracking-tight text-[#102A30]">
              مَسار
            </span>
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-[#4A6066]">
            {(
              [
                { key: 'requests', label: 'طلبات التجار' },
                { key: 'trips', label: 'الرحلات المتاحة' },
                { key: 'map', label: 'خريطة الأسواق' },
                { key: 'feed', label: 'العروض والتغريدات' },
                { key: 'contacts', label: 'جهات الاتصال' },
                { key: 'tools', label: 'الأدوات' },
              ] as Array<{ key: WorkspaceTab; label: string }>
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => scrollToSection(item.key)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === item.key
                    ? 'text-[#114B55] font-semibold border-[#114B55]'
                    : 'border-transparent hover:text-[#114B55]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            {currentAccount ? (
              <button
                type="button"
                onClick={() =>
                  handleOpenPublish(userProfile.activeRole === 'merchant' ? 'request' : 'trip')
                }
                className="px-4 py-2 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                إضافة طلب أو رحلة
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setGuestPreview(false)}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                تسجيل الدخول
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section */}
        <section className="bg-transparent border-b border-white/15">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="text-xs font-semibold text-[#E5C891]">
                    التجارة المباشرة · الصين · تركيا · الإمارات · أوروبا
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-bold text-white leading-[1.22] text-balance max-w-2xl">
                    نصل التُجّار بالمسافرين لشراء وجلب البضائع من الصين والعالم
                  </h1>
                  <p className="text-[15px] sm:text-base text-sky-100/90 leading-relaxed max-w-xl">
                    انشر مواصفات البضاعة أو العينات التي تبحث عنها في غوانجو وإيوو وشينزين أو أي سوق دولي، وتواصل مع مسافرين موثقين متجهين لتلك المدن لشرائها وفحصها ميدانياً وإحضارها معهم مقابل عمولة متفق عليها.
                  </p>
                </div>

                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => handleOpenPublish('request')}
                      className="px-6 py-3 text-sm font-bold text-[#0A2540] bg-[#E5C891] hover:bg-[#D4B072] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      نشر طلب شراء بضاعة
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenPublish('trip')}
                      className="px-5 py-3 text-sm font-semibold text-white bg-white/12 border border-white/30 hover:bg-white/20 backdrop-blur-xs rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      أعلن عن رحلة سفرك
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssistantOpen(true)}
                      className="inline-flex items-center gap-1.5 px-2 py-2 text-xs sm:text-sm font-semibold text-sky-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-4 h-4 text-[#E5C891]" />
                      <span>مساعد المواصفات الذكي</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-sky-100/90 pt-3 border-t border-white/15">
                    <span className="inline-flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-[#E5C891]" />
                      توثيق الهوية وتذكرة السفر
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-sky-300" />
                      فحص فيديو مباشر من المصنع
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#E5C891]" />
                      ضمان مالي حتى التسليم
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="h-full rounded-2xl overflow-hidden border border-white/25 bg-white/95 backdrop-blur-sm flex flex-col justify-between shadow-sm">
                  <div className="p-6 space-y-5">
                    <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E6DFD1]">
                      <div>
                        <div className="text-xs font-semibold text-[#8F6B30]">
                          غرفة التوريد والتنسيق السريع
                        </div>
                        <div className="text-base font-bold text-[#102A30] mt-0.5">
                          أقرب مسارات الرحلات النشطة
                        </div>
                      </div>
                      <img
                        src={LOGO_PATH}
                        alt="شعار مسار"
                        className="w-14 h-14 object-contain shrink-0"
                      />
                    </div>

                    <div className="divide-y divide-[#E6DFD1] text-xs">
                      <div className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-bold text-[#102A30]">شينزين ➔ الرياض</div>
                          <div className="text-[#4A6066] mt-0.5">إلكترونيات وقطع غيار · سوق SEG</div>
                        </div>
                        <div className="text-left font-mono tabular-nums">
                          <div className="font-bold text-[#114B55]">4 – 6 أيام</div>
                          <div className="text-[#8F6B30]">فحص مباشر</div>
                        </div>
                      </div>
                      <div className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-bold text-[#102A30]">إيوو ➔ جدة</div>
                          <div className="text-[#4A6066] mt-0.5">عينات وتغليف · سوق الفوتيان</div>
                        </div>
                        <div className="text-left font-mono tabular-nums">
                          <div className="font-bold text-[#114B55]">5 – 7 أيام</div>
                          <div className="text-[#8F6B30]">تأمين فاتورة</div>
                        </div>
                      </div>
                      <div className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-bold text-[#102A30]">إسطنبول ➔ الدمام</div>
                          <div className="text-[#4A6066] mt-0.5">أزياء ومنسوجات · مرتر</div>
                        </div>
                        <div className="text-left font-mono tabular-nums">
                          <div className="font-bold text-[#114B55]">3 – 5 أيام</div>
                          <div className="text-[#8F6B30]">توصيل يدوي</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#0B354D] px-6 py-4 text-white">
                    <div className="text-xs text-[#E5C891]">
                      ممر التوريد السريع · شينزين وغوانجو وإسطنبول
                    </div>
                    <div className="text-sm font-semibold mt-0.5 leading-snug">
                      توريد العينات والقطع العاجلة في أيام بدل انتظار الشحن البحري لأسابيع
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-width 4-column Trade Corridors Strip directly below Hero Split */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-8 border-t border-white/15">
              {corridorStats.map((corridor) => (
                <button
                  key={corridor.label}
                  type="button"
                  onClick={() => {
                    setSelectedCountry(corridor.filterCountry);
                    scrollToSection('requests');
                  }}
                  className="text-right p-4 rounded-xl border border-white/25 bg-white/95 backdrop-blur-sm hover:bg-white hover:border-[#E5C891] transition-colors"
                >
                  <div className="text-sm font-bold text-[#102A30]">{corridor.label}</div>
                  <div className="text-xs text-[#8F6B30] mt-1.5 flex items-center gap-2 font-mono tabular-nums font-medium">
                    <span>{corridor.reqCount} طلب مفتوح</span>
                    <span aria-hidden="true">·</span>
                    <span>{corridor.tripCount} مسافر قادم</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Unified Feature Showcase & Quick-Jump Hub */}
        <FeatureShowcaseHub
          requestsCount={requests.length}
          tripsCount={trips.length}
          feedCount={feedPosts.length}
          dealsCount={deals.length}
          activeTab={activeTab}
          onTriggerFeature={handleTriggerFeature}
        />

        {/* Main Marketplace Workspace */}
        <section id="marketplace-workspace" className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          {/* Workspace Toolbar: View Switcher + Role Context + Filters */}
          <div className="bg-white border border-[#E6DFD1] rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Functional Segmented Tab Controls */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F5EFE3] rounded-xl self-start">
                <button
                  type="button"
                  onClick={() => setActiveTab('requests')}
                  className={`px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'requests'
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  طلبات التجار ({requests.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('trips')}
                  className={`px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'trips'
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  رحلات المسافرين المتاحة ({trips.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className={`px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'map'
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  خريطة الأسواق والمسارات
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('feed')}
                  className={`px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'feed'
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  العروض والتغريدات ({feedPosts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('deals')}
                  className={`px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'deals'
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  صفقاتي والتتبع ({deals.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('contacts')}
                  className={`px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'contacts'
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  جهات الاتصال والموردين
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('tools')}
                  className={`px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'tools'
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  مركز الأدوات
                </button>
              </div>

              {/* Active Role & Verified Account Bar */}
              <div className="flex flex-wrap items-center gap-3">
                {currentAccount ? (
                  <>
                    <div className="flex items-center gap-1 p-1 bg-[#F5EFE3] rounded-lg">
                      <button
                        type="button"
                        onClick={() => handleSwitchRole('merchant')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                          userProfile.activeRole === 'merchant'
                            ? 'bg-[#114B55] text-white'
                            : 'text-[#4A6066] hover:text-[#114B55]'
                        }`}
                      >
                        تاجر
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchRole('traveler')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                          userProfile.activeRole === 'traveler'
                            ? 'bg-[#114B55] text-white'
                            : 'text-[#4A6066] hover:text-[#114B55]'
                        }`}
                      >
                        مسافر
                      </button>
                    </div>

                    <NotificationBell
                      notifications={notifications}
                      activeRole={userProfile.activeRole}
                      onSelectNotification={handleSelectNotification}
                      onMarkAllRead={handleMarkAllNotificationsRead}
                      onClearAll={handleClearNotifications}
                    />

                    <button
                      type="button"
                      onClick={() => setProfileModalOpen(true)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#102A30] hover:text-[#114B55] bg-[#FAF8F3] border border-[#E6DFD1] hover:border-[#C7A163] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <IdCard className="w-4 h-4 text-[#114B55] shrink-0" />
                      <span>
                        {userProfile.name} · هوية {userProfile.nationalIdNumber}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      aria-label="تسجيل الخروج"
                      title="تسجيل الخروج"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#4A6066] hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>خروج</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setQuickAuthOpen(true)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#114B55] bg-[#F5EFE3] hover:bg-[#EDE3D0] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <IdCard className="w-4 h-4" />
                    <span>دخول سريع بنقرة واحدة للمشاركة</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowQuickGuide((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    showQuickGuide
                      ? 'bg-[#114B55] text-white border-[#114B55]'
                      : 'bg-white text-[#114B55] border-[#D8CFC0] hover:border-[#C7A163]'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>كيف تستخدم المنصة؟</span>
                </button>
              </div>
            </div>

            {/* Role-Guided Quick Action Strip ("What do you want to do next?") */}
            <div className="pt-3 border-t border-[#F0EAE0] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#102A30]">
                  {userProfile.activeRole === 'merchant'
                    ? 'اختصارات التاجر السريعة:'
                    : 'اختصارات المسافر السريعة:'}
                </span>
                {userProfile.activeRole === 'merchant' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleOpenPublish('request')}
                      className="px-2.5 py-1 font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-md transition-colors whitespace-nowrap"
                    >
                      1. اطلب بضاعة الآن
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('trips')}
                      className="px-2.5 py-1 font-semibold text-[#102A30] bg-[#FAF8F3] hover:bg-[#F5EFE3] border border-[#E6DFD1] rounded-md transition-colors whitespace-nowrap"
                    >
                      2. اختر مسافراً متاحاً
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('tools')}
                      className="px-2.5 py-1 font-semibold text-[#8F6B30] bg-[#FAF5EB] hover:bg-[#F5EFE3] border border-[#E5C891] rounded-md transition-colors whitespace-nowrap"
                    >
                      3. احسب الجمارك والضريبة
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleOpenPublish('trip')}
                      className="px-2.5 py-1 font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-md transition-colors whitespace-nowrap"
                    >
                      1. أعلن عن رحلتك ووزنك
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('requests')}
                      className="px-2.5 py-1 font-semibold text-[#102A30] bg-[#FAF8F3] hover:bg-[#F5EFE3] border border-[#E6DFD1] rounded-md transition-colors whitespace-nowrap"
                    >
                      2. قدّم عرضاً على الطلبات
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('tools')}
                      className="px-2.5 py-1 font-semibold text-[#8F6B30] bg-[#FAF5EB] hover:bg-[#F5EFE3] border border-[#E5C891] rounded-md transition-colors whitespace-nowrap"
                    >
                      3. احسب أرباح الحقيبة
                    </button>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('contacts')}
                  className="text-xs font-semibold text-[#8F6B30] hover:underline self-start sm:self-auto whitespace-nowrap"
                >
                  دفتر الموردين عبر Google Contacts ➔
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className="text-xs font-semibold text-[#114B55] hover:underline self-start sm:self-auto whitespace-nowrap"
                >
                  استكشف المدن على خريطة Google ➔
                </button>
              </div>
            </div>

            {showQuickGuide && (
              <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#C7A163] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#102A30]">
                    دليل الاستخدام السريع في 3 خطوات بسيطة
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQuickGuide(false)}
                    aria-label="إغلاق الدليل"
                    className="p-1 text-[#4A6066] hover:text-[#102A30] rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-white border border-[#E6DFD1] space-y-1">
                    <div className="font-bold text-[#114B55]">1. اختر أو انشر طلبك</div>
                    <p className="text-[#4A6066] leading-relaxed">
                      كتاجر، انشر مواصفات البضاعة أو استخدم القوالب الجاهزة؛ وكمسافر، أعلن عن رحلتك والوزن الفارغ.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-white border border-[#E6DFD1] space-y-1">
                    <div className="font-bold text-[#114B55]">2. تفاوض واحجز بأمان</div>
                    <p className="text-[#4A6066] leading-relaxed">
                      تقدّم بعرض على الطلب أو احجز مساحة مع المسافر مباشرة، ويتم حفظ المبلغ بالضمان المالي حتى التسليم.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-white border border-[#E6DFD1] space-y-1">
                    <div className="font-bold text-[#114B55]">3. تابع الشحنة لحظياً</div>
                    <p className="text-[#4A6066] leading-relaxed">
                      تواصل داخل الصفقة وتابع الفحص بالفيديو ومسار الرحلة على الخريطة حتى الاستلام النهائي.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {(activeTab === 'requests' || activeTab === 'trips') && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-3 border-t border-[#F0EAE0]">
                  <div className="lg:col-span-5 relative">
                    <Search className="w-4 h-4 text-[#4A6066] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        activeTab === 'requests'
                          ? 'ابحث عن منتج، مدينة صينية، أو سوق (غوانجو، إيوو...)'
                          : 'ابحث عن مسافر، مدينة، أو سوق تجاري...'
                      }
                      className="w-full pr-10 pl-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <select
                      aria-label="تصفية حسب الدولة"
                      value={selectedCountry}
                      onChange={(e) => setSelectedCountry(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                    >
                      {COUNTRIES.map((country) => (
                        <option key={country} value={country}>
                          الدولة: {country}
                        </option>
                      ))}
                    </select>
                  </div>

                  {activeTab === 'requests' && (
                    <div className="lg:col-span-2">
                      <select
                        aria-label="تصفية حسب التصنيف"
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            التصنيف: {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className={activeTab === 'requests' ? 'lg:col-span-2' : 'lg:col-span-4'}>
                    <select
                      aria-label="ترتيب النتائج"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                    >
                      <option value="latest">الترتيب: الأحدث</option>
                      {activeTab === 'requests' && (
                        <option value="commission_desc">الترتيب: أعلى عمولة</option>
                      )}
                      <option value="weight_desc">الترتيب: أكبر وزن</option>
                    </select>
                  </div>
                </div>

                <SavedSearchesBar
                  savedSearches={savedSearches}
                  activeTab={activeTab}
                  searchQuery={searchQuery}
                  selectedCountry={selectedCountry}
                  selectedCategory={selectedCategory}
                  sortBy={sortBy}
                  onApplyPreset={handleApplySavedSearch}
                  onSaveCurrent={handleSaveCurrentSearch}
                  onDeletePreset={handleDeleteSavedSearch}
                  onResetFilters={handleResetFilters}
                />
              </>
            )}
          </div>

          {/* Tab 1: Merchant Sourcing Requests */}
          {activeTab === 'requests' && (
            <div className="space-y-5">
              {/* 1-Click Quick Country Filter Bar for Requests */}
              <div className="bg-white/95 backdrop-blur-sm border border-white/25 rounded-xl px-4 py-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COUNTRIES.map((country) => (
                      <button
                        key={`req-quick-${country}`}
                        type="button"
                        onClick={() => setSelectedCountry(country)}
                        className={`px-3 py-1 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                          selectedCountry === country
                            ? 'bg-[#114B55] text-white border-[#114B55]'
                            : 'bg-[#FAF8F3] text-[#4A6066] border-[#E6DFD1] hover:border-[#C7A163] hover:text-[#102A30]'
                        }`}
                      >
                        {country === 'الكل' ? 'كل الدول' : country}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-[#4A6066] font-mono tabular-nums">
                      عرض {filteredRequests.length} من {requests.length} طلب
                    </span>
                    {(selectedCountry !== 'الكل' ||
                      selectedCategory !== 'الكل' ||
                      searchQuery.trim() !== '') && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="text-[#114B55] font-semibold hover:underline whitespace-nowrap"
                      >
                        مسح التصفية
                      </button>
                    )}
                  </div>
                </div>

                {/* 1-Click All Product Categories Browser Strip */}
                <div className="pt-2 border-t border-[#F0EAE0] flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {CATEGORIES.map((category) => {
                    const count =
                      category === 'الكل'
                        ? requests.length
                        : requests.filter((r) => r.category === category).length;
                    const active = selectedCategory === category;
                    return (
                      <button
                        key={`cat-quick-${category}`}
                        type="button"
                        onClick={() => setSelectedCategory(category)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 font-mono tabular-nums ${
                          active
                            ? 'bg-[#0B354D] text-[#E5C891] border-[#0B354D]'
                            : 'bg-white text-[#4A6066] border-[#E6DFD1] hover:border-[#114B55] hover:text-[#102A30]'
                        }`}
                      >
                        <span className="font-sans">
                          {category === 'الكل' ? 'جميع المنتجات' : category}
                        </span>{' '}
                        <span className="opacity-75">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <CustomsTaxCalculator
                requests={requests}
                defaultExpanded={false}
                onFilterMatchingRequests={(country, category) => {
                  setSelectedCountry(country);
                  setSelectedCategory(category);
                }}
              />

              {filteredRequests.length === 0 ? (
                <div className="bg-white border border-[#E6DFD1] rounded-2xl p-12 text-center">
                  <h3 className="text-base font-bold text-[#102A30]">
                    لا توجد طلبات مطابقة لخيارات البحث الحالية
                  </h3>
                  <p className="text-sm text-[#4A6066] mt-1.5">
                    جرّب تغيير الدولة أو إزالة كلمة البحث لعرض جميع الطلبات المفتوحة.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCountry('الكل');
                      setSelectedCategory('الكل');
                    }}
                    className="mt-4 px-4 py-2 text-sm font-semibold text-[#114B55] bg-[#F5EFE3] hover:bg-[#EDE3D0] rounded-lg transition-colors"
                  >
                    إعادة ضبط التصفية
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredRequests.map((req) => {
                    const merchantTrust = computeTrustMetrics({
                      targetName: req.merchantName,
                      targetRole: 'merchant',
                      baseRating: req.merchantRating,
                      baseCompletedCount: req.merchantDealsCount,
                      verifiedId: true,
                      reviews,
                    });
                    return (
                    <article
                      key={req.id}
                      className="bg-white border border-[#E6DFD1] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors duration-150 hover:border-[#C7A163]"
                    >
                      <div>
                        <div className="aspect-[4/3] bg-[#FAF8F3] border-b border-[#E6DFD1] overflow-hidden">
                          <MediaSlot
                            src={req.imageUrl}
                            alt={req.title}
                            categoryLabel={req.category}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="p-5 space-y-3">
                          <div className="text-xs text-[#4A6066] flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#8F6B30]">{req.country}</span>
                            <span aria-hidden="true">·</span>
                            <span>{req.targetCity}</span>
                            <span aria-hidden="true">·</span>
                            <span>{req.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{req.createdAtLabel}</span>
                          </div>

                          <h3 className="text-base font-bold text-[#102A30] leading-snug line-clamp-2">
                            {req.title}
                          </h3>

                          <p className="text-sm text-[#4A6066] leading-relaxed line-clamp-2">
                            {req.description}
                          </p>

                          <div className="space-y-1.5 pt-1">
                            <div className="text-xs text-[#4A6066] truncate">
                              التاجر: {req.merchantName} ({req.merchantCity}) · {req.offersCount} عروض
                            </div>
                            <TrustBadge metrics={merchantTrust} />
                          </div>
                        </div>
                      </div>

                      <div className="px-5 pb-5 pt-3 border-t border-[#F0EAE0] space-y-4">
                        <div className="grid grid-cols-3 gap-2 text-right">
                          <div>
                            <div className="text-[11px] text-[#4A6066]">قيمة البضاعة</div>
                            <div className="text-sm font-semibold text-[#102A30] font-mono tabular-nums">
                              ${req.goodsBudgetUsd}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[#4A6066]">عمولة المسافر</div>
                            <div className="text-sm font-bold text-[#8F6B30] font-mono tabular-nums">
                              ${req.travelerCommissionUsd}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[#4A6066]">الوزن</div>
                            <div className="text-sm font-semibold text-[#102A30] font-mono tabular-nums">
                              {req.estimatedWeightKg} كجم
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (requireAuth()) setInspectedRequest(req);
                          }}
                          className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap"
                        >
                          تقديم عرض وتنفيذ الطلب
                        </button>
                      </div>
                    </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Available Traveler Trips Page */}
          {activeTab === 'trips' && (
            <AvailableTripsWorkspace
              trips={filteredTrips}
              allTrips={trips}
              deals={deals}
              reviews={reviews}
              selectedCountry={selectedCountry}
              searchQuery={searchQuery}
              onSelectCountry={(country) => setSelectedCountry(country)}
              onResetGlobalFilters={handleResetFilters}
              onBookTrip={(trip) => {
                if (requireAuth()) setInspectedTrip(trip);
              }}
              onPublishTrip={() => handleOpenPublish('trip')}
            />
          )}

          {/* Interactive Google Maps Trade Corridors & Market Explorer */}
          {activeTab === 'map' && (
            <TradeCorridorsMap
              requests={requests.filter((r) => r.status === 'open')}
              trips={trips}
              initialLayer="all"
              selectedCountry={selectedCountry}
              onSelectRequest={(req) => {
                if (requireAuth()) setInspectedRequest(req);
              }}
              onSelectTrip={(trip) => {
                if (requireAuth()) setInspectedTrip(trip);
              }}
              onFilterByCountry={(country, targetTab) => {
                setSelectedCountry(country);
                setActiveTab(targetTab);
              }}
            />
          )}

          {/* Tab 3: Offers & Tweets Feed */}
          {activeTab === 'feed' && (
            <OffersFeedWorkspace
              posts={feedPosts}
              userProfile={userProfile}
              isAuthenticated={Boolean(currentAccount)}
              onRequireAuth={requireAuth}
              onCreatePost={handleCreateFeedPost}
              onDeletePost={handleDeleteFeedPost}
              onToggleLike={handleToggleFeedLike}
              onToggleRepost={handleToggleFeedRepost}
              onToggleBookmark={handleToggleFeedBookmark}
              onAddReply={handleAddFeedReply}
              onInspectLinkedRequest={(reqId) => {
                const match = requests.find((r) => r.id === reqId);
                if (match) setInspectedRequest(match);
                else setActiveTab('requests');
              }}
              onInspectLinkedTrip={(tripId) => {
                const match = trips.find((t) => t.id === tripId);
                if (match) setInspectedTrip(match);
                else setActiveTab('trips');
              }}
              onOpenMarketTab={(tab) => setActiveTab(tab)}
            />
          )}

          {/* Tab 4: Deals & Messaging Workspace */}
          {activeTab === 'deals' && (
            <DealsWorkspace
              deals={deals}
              reviews={reviews}
              activeDealId={activeDealId}
              userProfile={userProfile}
              onSelectDeal={(id) => setActiveDealId(id)}
              onAdvanceStage={handleAdvanceDealStage}
              onUpdateTracking={handleUpdateDealTracking}
              onSendMessage={handleSendMessage}
              onSubmitReview={handleSubmitReview}
              onBrowseMarketplace={() => setActiveTab('requests')}
            />
          )}

          {/* Tab 5: Google Contacts & Suppliers Directory */}
          {activeTab === 'contacts' && (
            <ContactsWorkspace
              onCreateRequestFromContact={handleUseAiDraft}
            />
          )}

          {/* Tab 6: Smart Tools & Calculators Hub */}
          {activeTab === 'tools' && (
            <div className="space-y-6">
              <div className="bg-[#114B55] text-white border border-[#114B55] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="text-xs font-semibold text-[#E5C891]">
                    مساعد المواصفات الذكي · مدعوم بـ Gemini
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold">
                    صياغة مواصفات التوريد وفحص قيود السفر بالذكاء الاصطناعي
                  </h3>
                  <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                    حوّل فكرة البضاعة إلى وصف فني معتمد، قائمة فحص بالفيديو للمسافر، ومراجعة أبعاد وبطاريات الطيران، ثم انشرها كطلب رسمي بنقرة واحدة.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAssistantOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#102A30] bg-[#E5C891] hover:bg-[#C7A163] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>تشغيل مساعد المواصفات</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenPublish('request')}
                    className="px-4 py-3 text-sm font-semibold text-white bg-[#0D3B43] hover:bg-[#092C32] border border-white/20 rounded-lg transition-colors whitespace-nowrap"
                  >
                    إنشاء طلب جديد
                  </button>
                </div>
              </div>

              <div id="tools-customs-card" className="scroll-mt-24">
                <CustomsTaxCalculator
                  requests={requests}
                  defaultExpanded={true}
                  onFilterMatchingRequests={(country, category) => {
                    setSelectedCountry(country);
                    setSelectedCategory(category);
                    scrollToSection('requests');
                  }}
                />
              </div>

              <div id="tools-commission-card" className="scroll-mt-24">
                <TripCalculator
                  trips={trips}
                  defaultExpanded={true}
                  onBookSelectedTrip={(trip) => {
                    if (requireAuth()) setInspectedTrip(trip);
                  }}
                />
              </div>
            </div>
          )}
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="bg-[#071A33]/65 backdrop-blur-md border-t border-white/15 mt-10 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
                كيف تتم عملية الشراء والتوصيل بأمان بين التاجر والمسافر
              </h2>
              <p className="text-sm sm:text-base text-sky-100/85 mt-2 leading-relaxed">
                منظومة واضحة تضمن للتاجر الحصول على البضاعة المطابقة للمواصفات وتضمن للمسافر استلام عمولته فور التسليم.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="pt-4 border-t border-white/20 space-y-2">
                <div className="text-xs font-mono font-semibold text-[#E5C891]">01.</div>
                <h3 className="text-base font-bold text-white">تحديد البضاعة أو الرحلة</h3>
                <p className="text-sm text-sky-100/80 leading-relaxed">
                  ينشر التاجر مواصفات السلعة والسوق الصيني أو الدولي المطلوب، أو يعلن المسافر عن خط سيره والوزن المتاح في حقائبه.
                </p>
              </div>
              <div className="pt-4 border-t border-white/20 space-y-2">
                <div className="text-xs font-mono font-semibold text-[#E5C891]">02.</div>
                <h3 className="text-base font-bold text-white">الاتفاق والضمان المالي</h3>
                <p className="text-sm text-sky-100/80 leading-relaxed">
                  يتفق الطرفان على تكلفة البضاعة وعمولة المسافر وتاريخ العودة، ويُحفظ المبلغ في حساب الضمان لحماية الطرفين.
                </p>
              </div>
              <div className="pt-4 border-t border-white/20 space-y-2">
                <div className="text-xs font-mono font-semibold text-[#E5C891]">03.</div>
                <h3 className="text-base font-bold text-white">الشراء والفحص بالفيديو</h3>
                <p className="text-sm text-sky-100/80 leading-relaxed">
                  يزور المسافر المصنع أو سوق الجملة، يرسل فيديو فحص حي وفاتورة الشراء للتاجر لاعتماد الجودة قبل المغادرة.
                </p>
              </div>
              <div className="pt-4 border-t border-white/20 space-y-2">
                <div className="text-xs font-mono font-semibold text-[#E5C891]">04.</div>
                <h3 className="text-base font-bold text-white">التسليم وتحرير العمولة</h3>
                <p className="text-sm text-sky-100/80 leading-relaxed">
                  عند وصول المسافر وتسليم البضاعة للتاجر يداً بيد ومطابقة الفاتورة، يتم تحرير العمولة وتقييم الصفقة.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Deep Oceanic Blue Footer */}
      <footer className="bg-[#051326]/95 text-sky-100 border-t border-white/15 pb-16 md:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <img
              src={LOGO_PATH}
              alt="مسار"
              className="h-8 w-8 object-contain rounded bg-[#FAF8F3] p-0.5"
            />
            <span>
              مسار — منصة وصل التجار بالمسافرين لشراء وجلب البضائع من الأسواق العالمية
            </span>
          </div>
          <div className="flex items-center gap-6 text-[#E5C891]">
            <button
              type="button"
              onClick={() => scrollToSection('requests')}
              className="hover:text-white transition-colors"
            >
              طلبات التجار
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('trips')}
              className="hover:text-white transition-colors"
            >
              رحلات المسافرين المتاحة
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('map')}
              className="hover:text-white transition-colors"
            >
              خريطة الأسواق
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('feed')}
              className="hover:text-white transition-colors"
            >
              العروض والتغريدات
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('deals')}
              className="hover:text-white transition-colors"
            >
              صفقاتي والتتبع
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contacts')}
              className="hover:text-white transition-colors"
            >
              جهات الاتصال
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('tools')}
              className="hover:text-white transition-colors"
            >
              الأدوات والحاسبات
            </button>
          </div>
        </div>
      </footer>

      <PublishModal
        key={`${publishMode}-${String(publishModalOpen)}-${aiDraftForPublish?.title || 'blank'}`}
        isOpen={publishModalOpen}
        initialMode={publishMode}
        initialDraft={aiDraftForPublish}
        userProfile={userProfile}
        onClose={() => {
          setPublishModalOpen(false);
          setAiDraftForPublish(null);
        }}
        onCreateRequest={handleCreateRequest}
        onCreateTrip={handleCreateTrip}
      />

      <SourcingAssistantModal
        isOpen={assistantOpen}
        selectedCountry={selectedCountry}
        selectedCategory={selectedCategory}
        activeRole={userProfile.activeRole}
        onClose={() => setAssistantOpen(false)}
        onUseDraft={handleUseAiDraft}
      />

      <DetailOfferModal
        key={(inspectedRequest?.id || inspectedTrip?.id || 'closed')}
        selectedRequest={inspectedRequest}
        selectedTrip={inspectedTrip}
        userProfile={userProfile}
        openRequests={requests.filter((r) => r.status === 'open')}
        reviews={reviews}
        onClose={() => {
          setInspectedRequest(null);
          setInspectedTrip(null);
        }}
        onCreateDeal={handleCreateDeal}
      />

      {currentAccount && (
        <ProfileAccountModal
          key={`${currentAccount.id}-${String(profileModalOpen)}`}
          isOpen={profileModalOpen}
          userProfile={currentAccount}
          reviews={reviews}
          completedDealsCount={
            deals.filter(
              (d) =>
                d.stage === 'delivered' &&
                (d.merchantName === currentAccount.name ||
                  d.travelerName === currentAccount.name),
            ).length
          }
          onClose={() => setProfileModalOpen(false)}
          onUpdateProfile={handleUpdateProfile}
          onSignOut={handleSignOut}
        />
      )}

      {currentAccount && (
        <NotificationToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
          onOpenDeal={(notif) => {
            setToasts((prev) => prev.filter((t) => t.id !== notif.id));
            handleSelectNotification(notif);
          }}
        />
      )}

      <QuickAuthModal
        isOpen={quickAuthOpen}
        accounts={accounts}
        onClose={() => setQuickAuthOpen(false)}
        onQuickLogin={(account) => {
          setCurrentUserId(account.id);
          setGuestPreview(false);
        }}
        onOpenFullAuth={() => setGuestPreview(false)}
      />

      {/* Mobile Bottom Thumb Navigation Bar (under 15% height cap) */}
      <nav
        aria-label="التنقل السريع"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-[#E6DFD1] grid grid-cols-5"
      >
        {(
          [
            { key: 'requests', label: 'الطلبات', Icon: PackageSearch },
            { key: 'trips', label: 'الرحلات', Icon: Plane },
            { key: 'map', label: 'الخريطة', Icon: Globe2 },
            { key: 'feed', label: 'العروض', Icon: MessageSquare },
            { key: 'deals', label: 'صفقاتي', Icon: Radar },
          ] as Array<{ key: WorkspaceTab; label: string; Icon: typeof PackageSearch }>
        ).map(({ key, label, Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={`mob-nav-${key}`}
              type="button"
              onClick={() => scrollToSection(key)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                active ? 'text-[#114B55]' : 'text-[#4A6066]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#114B55]' : 'text-[#4A6066]'}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
      </div>
    </div>
    </MasarMapsProvider>
  );
}
