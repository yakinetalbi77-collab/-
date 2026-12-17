export type UserRole = 'merchant' | 'traveler';

export type CountryOption =
  | 'الصين'
  | 'تركيا'
  | 'الإمارات'
  | 'إيطاليا'
  | 'ألمانيا';

export type CategoryOption =
  | 'إلكترونيات'
  | 'ملابس ومنسوجات'
  | 'أجهزة ومقاهي'
  | 'قطع غيار ومعدات'
  | 'تغليف وعينات'
  | 'عطور ومستحضرات تجميل'
  | 'ساعات وإكسسوارات'
  | 'مستلزمات المنزل والديكور'
  | 'مستلزمات طبية وتقنية'
  | 'منتجات رياضية وألعاب';

export type RequestUrgency = 'عاجل' | 'قياسي' | 'مرن';

export type DealStage =
  | 'pending_acceptance'
  | 'escrow_funded'
  | 'purchased_inspected'
  | 'in_transit'
  | 'delivered';

export interface SourcingRequest {
  id: string;
  title: string;
  merchantName: string;
  merchantCity: string;
  merchantRating: number;
  merchantDealsCount: number;
  country: CountryOption;
  targetCity: string;
  marketHint: string;
  category: CategoryOption;
  quantityText: string;
  estimatedWeightKg: number;
  goodsBudgetUsd: number;
  travelerCommissionUsd: number;
  deadlineDate: string;
  urgency: RequestUrgency;
  requiresVideoInspection: boolean;
  requiresFactoryInvoice: boolean;
  description: string;
  imageUrl?: string;
  createdAtLabel: string;
  offersCount: number;
  status: 'open' | 'matched' | 'completed';
}

export interface TravelerTrip {
  id: string;
  travelerName: string;
  originCity: string;
  destinationCountry: CountryOption;
  destinationCity: string;
  departureDate: string;
  returnDate: string;
  availableWeightKg: number;
  reservedWeightKg?: number;
  recommendedDimensionsCm?: string;
  minCommissionUsd: number;
  commissionRatePercent: number;
  marketsVisiting: string[];
  languages: string[];
  completedTrips: number;
  rating: number;
  verifiedPassport: boolean;
  verifiedTicket: boolean;
  bio: string;
  status: 'upcoming' | 'in_origin' | 'returning';
}

export interface DealMessage {
  id: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  timestamp: string;
}

export type TransportMode = 'air_luggage' | 'domestic_courier' | 'combined';

export type TrackingStatus =
  | 'awaiting_dispatch'
  | 'checked_in_baggage'
  | 'in_flight'
  | 'customs_clearance'
  | 'out_for_courier_delivery'
  | 'handed_over';

export interface TrackingCheckpoint {
  id: string;
  label: string;
  location: string;
  timestamp: string;
  completed: boolean;
}

export interface DealTrackingInfo {
  transportMode: TransportMode;
  carrierName: string;
  trackingCode: string;
  courierName?: string;
  courierTrackingCode?: string;
  originHub: string;
  destinationHub: string;
  currentStatus: TrackingStatus;
  progressPercent: number;
  estimatedArrivalLabel: string;
  lastLocation: string;
  lastUpdatedAt: string;
  checkpoints: TrackingCheckpoint[];
}

export interface Deal {
  id: string;
  requestId?: string;
  tripId?: string;
  title: string;
  country: CountryOption;
  targetCity: string;
  merchantName: string;
  travelerName: string;
  goodsBudgetUsd: number;
  agreedCommissionUsd: number;
  estimatedWeightKg: number;
  expectedReturnDate: string;
  stage: DealStage;
  inspectionNote?: string;
  tracking?: DealTrackingInfo;
  createdAt: string;
  messages: DealMessage[];
}

export interface NationalIdAttachment {
  fileName: string;
  fileSizeKb: number;
  previewDataUrl: string;
  uploadedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  activeRole: UserRole;
  nationalIdNumber: string;
  nationalIdVerified: boolean;
  nationalIdCard?: NationalIdAttachment;
  businessOrTravelNote?: string;
  createdAt: string;
}

export interface RegisteredAccount extends UserProfile {
  password: string;
}

export type NotificationType = 'deal_stage' | 'new_offer' | 'new_message' | 'trip_booking';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  targetRole: UserRole | 'both';
  dealId?: string;
  requestId?: string;
  createdAtLabel: string;
  read: boolean;
}

export interface SavedSearchPreset {
  id: string;
  label: string;
  tab: 'requests' | 'trips';
  searchQuery: string;
  selectedCountry: string;
  selectedCategory: string;
  sortBy: 'latest' | 'commission_desc' | 'weight_desc';
  roleHint: UserRole | 'both';
}

export interface DealReview {
  id: string;
  dealId: string;
  reviewerRole: UserRole;
  reviewerName: string;
  targetRole: UserRole;
  targetName: string;
  rating: number;
  trustPointsAwarded: number;
  highlights: string[];
  comment: string;
  createdAt: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export interface AiSourcingDraft {
  title: string;
  country: CountryOption;
  targetCity: string;
  marketHint: string;
  category: CategoryOption;
  quantityText: string;
  estimatedWeightKg: number;
  suggestedBudgetUsd: number;
  suggestedCommissionUsd: number;
  requiresVideoInspection: boolean;
  requiresFactoryInvoice: boolean;
  description: string;
  inspectionChecklist: string[];
  airTravelWarning: string;
}

export type FeedPostType =
  | 'traveler_offer'
  | 'merchant_urgent'
  | 'market_pulse'
  | 'flash_discount';

export interface FeedReply {
  id: string;
  authorName: string;
  authorRole: UserRole;
  text: string;
  createdAtLabel: string;
}

export interface FeedPost {
  id: string;
  type: FeedPostType;
  authorName: string;
  authorRole: UserRole;
  authorVerified: boolean;
  country: CountryOption;
  city: string;
  content: string;
  offerHighlight?: string;
  hashtags: string[];
  likesCount: number;
  likedByMe?: boolean;
  repostsCount: number;
  repostedByMe?: boolean;
  savedByMe?: boolean;
  createdAtLabel: string;
  linkedRequestId?: string;
  linkedTripId?: string;
  replies: FeedReply[];
}





