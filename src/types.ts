export type ScreenId =
  | 'home'
  | 'explore'
  | 'create'
  | 'profile'
  | 'shop'
  | 'story'
  | 'top-rated'
  | 'route'
  | 'reserve'
  | 'loyalty'
  | 'chat'
  | 'shop-manager'
  | 'analytics'
  | 'settings'
  | 'login'
  | 'create-profile'
  | 'events'
  | 'user-profile';

export type ThemeMode = 'light' | 'dark' | 'custom';
export type AccountRole = 'personal' | 'merchant';
export type ShopStatus = 'OPEN' | 'BUSY' | 'CLOSED';

export interface UserProfile {
  id: string;
  full_name: string;
  handle: string;
  bio: string;
  city: string;
  address: string;
  avatar_url: string;
  banner_url?: string;
  sticky_note?: string;
  theme_mode?: ThemeMode;
  language?: string;
}

export interface AuthUser {
  id: string;
  phone?: string;
  email?: string;
  role: AccountRole;
}

export interface Product {
  id: string;
  business_id: string;
  title: string;
  category: string;
  price_paise: number;
  original_price_paise?: number;
  stock_qty: number;
  is_listed: number;
  show_price: boolean;
  image_url: string;
  description?: string;
}

export interface Offer {
  id: string;
  business_id: string;
  title: string;
  discount_text: string;
  valid_until: string;
  is_active: boolean;
}

export interface Shop {
  id: string;
  owner_id: string;
  shop_name: string;
  handle: string;
  category: string;
  address: string;
  locality: string;
  city: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  pin_x: number; // % coordinate on custom neighborhood map (10-90)
  pin_y: number; // % coordinate on custom neighborhood map (15-85)
  distanceKm: number;
  opening_hours: string;
  weekly_off: string;
  phone: string;
  is_open_now: boolean;
  status: ShopStatus;
  delivery_enabled: boolean;
  delivery_eta: string;
  is_verified: boolean;
  avg_rating: number;
  review_count: number;
  follower_count: number;
  following?: boolean;
  logo_url: string;
  cover_url: string;
  description: string;
  liveOffer?: Offer | null;
}

export interface Review {
  id: string;
  business_id: string;
  user_id: string;
  author_name: string;
  author_handle: string;
  rating: number;
  body: string;
  verified_visit: boolean;
  created_at: string;
  owner_reply?: string;
}

export interface Reel {
  id: string;
  business_id: string;
  shop_name: string;
  shop_handle: string;
  shop_avatar: string;
  shop_verified: boolean;
  shop_locality: string;
  format: 'short' | 'long';
  category: string;
  title: string;
  caption: string;
  media_url: string;
  duration_label: string;
  offer_tag?: string;
  views_count: number;
  likes_count: number;
  comments_count: number;
  liked?: boolean;
  saved?: boolean;
  product_id?: string;
  created_at: string;
}

export interface ReelComment {
  id: string;
  reel_id: string;
  author_name: string;
  author_handle: string;
  body: string;
  created_at: string;
}

export interface StorySegment {
  id: string;
  media_url: string;
  title: string;
  caption: string;
  badge_type: 'OFFER' | 'CLOSED' | 'UPDATE';
  valid_till: string;
  music_track?: string;
}

export interface StoryGroup {
  id: string;
  business_id: string;
  shop_name: string;
  shop_handle: string;
  avatar_url: string;
  is_business: boolean;
  has_offer: boolean;
  locality: string;
  distance_label: string;
  segments: StorySegment[];
}

export interface Order {
  id: string;
  business_id: string;
  shop_name: string;
  user_id: string;
  customer_name: string;
  product_id: string;
  product_title: string;
  product_image: string;
  quantity: number;
  unit_price_paise: number;
  total_paise: number;
  fulfillment_mode: 'hold' | 'delivery';
  payment_method: 'upi' | 'cod' | 'pay_at_shop';
  delivery_address?: string;
  status: 'Confirmed' | 'Ready for Pickup' | 'Out for Delivery' | 'Completed';
  pickup_code: string;
  created_at: string;
}

export interface Coupon {
  id: string;
  business_id: string;
  shop_name: string;
  code: string;
  title: string;
  discount_label: string;
  valid_until: string;
  is_used: boolean;
}

export interface LoyaltyData {
  stamps: number;
  max_stamps: number;
  points: number;
  vip_tier: string;
  regulars_count: number;
  coupons: Coupon[];
  regulars: {
    id: string;
    name: string;
    visits: number;
    last_visit: string;
    reward_sent?: string;
  }[];
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_role: 'customer' | 'business';
  sender_name: string;
  body: string;
  created_at: string;
  route_card?: {
    shop_id: string;
    shop_name: string;
    eta: string;
    distance: string;
  };
}

export interface Conversation {
  id: string;
  business_id: string;
  shop_name: string;
  shop_avatar: string;
  shop_locality: string;
  shop_phone: string;
  is_online: boolean;
  last_message: string;
  updated_at: string;
  unread_count: number;
  attached_product?: {
    id: string;
    title: string;
    price_label: string;
    image_url: string;
  };
}

export interface NotificationItem {
  id: string;
  business_id: string;
  shop_name: string;
  title: string;
  body: string;
  time_label: string;
  badge: string;
}

export interface AnalyticsData {
  business_id: string;
  reel_views: number;
  route_clicks: number;
  offer_claims: number;
  dm_inquiries: number;
  boost_active?: {
    radius_km: number;
    plan_label: string;
    expires_label: string;
  } | null;
  top_content: {
    id: string;
    title: string;
    views: number;
    actions: number;
    media_url: string;
    tag: string;
  }[];
}

export interface AuthSessionResponse {
  token?: string;
  user: AuthUser;
  profile: UserProfile;
  shops: Shop[];
}

export interface EventTicketType {
  id: string;
  name: string;
  price_paise: number;
  total_qty: number;
  available_qty: number;
  description?: string;
}

export interface EventItem {
  id: string;
  title: string;
  category: string;
  description: string;
  banner_url: string;
  organizer_id: string;
  organizer_name: string;
  organizer_verified: boolean;
  shop_id?: string;
  city: string;
  district: string;
  state: string;
  country: string;
  locality: string;
  venue_address: string;
  distance_km: number;
  starts_at: string;
  ends_at: string;
  is_free: boolean;
  status: 'upcoming' | 'live' | 'paused' | 'sales_closed' | 'cancelled' | 'ended';
  interested_count: number;
  is_interested?: boolean;
  capacity: number;
  ticket_types: EventTicketType[];
}

export interface EventTicketInstance {
  ticket_code: string;
  qr_token: string;
  attendee_name: string;
  checked_in: boolean;
  checked_in_at?: string;
}

export interface EventBooking {
  id: string;
  event_id: string;
  event_title: string;
  event_starts_at: string;
  event_venue: string;
  event_city: string;
  banner_url: string;
  ticket_type_id: string;
  ticket_type_name: string;
  quantity: number;
  unit_price_paise: number;
  total_paise: number;
  payment_method: 'upi' | 'card' | 'free';
  status: 'confirmed' | 'cancelled';
  created_at: string;
  tickets: EventTicketInstance[];
}

export interface FlashDeal {
  id: string;
  shop_id: string;
  shop_name: string;
  shop_avatar: string;
  title: string;
  category: string;
  description: string;
  discount_percent: number;
  original_price_paise: number;
  deal_price_paise: number;
  promo_code?: string;
  channel: 'in_store' | 'online' | 'delivery' | 'all';
  starts_at: string;
  ends_at: string;
  distance_km: number;
  saved?: boolean;
  banner_url: string;
}

export interface PostPollOption {
  id: string;
  label: string;
  votes: number;
  percentage?: number;
}

export interface LocalPost {
  id: string;
  author_id: string;
  author_name: string;
  author_handle: string;
  author_avatar: string;
  author_verified: boolean;
  shop_id?: string;
  locality: string;
  post_type: 'shop_update' | 'community' | 'poll';
  category: string;
  title: string;
  body: string;
  media_url?: string;
  tags: string[];
  likes_count: number;
  comments_count: number;
  reposts_count: number;
  liked?: boolean;
  saved?: boolean;
  reposted?: boolean;
  poll_options?: PostPollOption[];
  voted_option_id?: string | null;
  created_at: string;
}

export interface PostComment {
  id: string;
  post_id: string;
  author_name: string;
  author_handle: string;
  body: string;
  created_at: string;
}

export interface PublicProfile {
  id: string;
  full_name: string;
  handle: string;
  bio: string;
  city: string;
  locality: string;
  avatar_url: string;
  banner_url: string;
  is_verified: boolean;
  is_online: boolean;
  is_private: boolean;
  badge_label: string;
  posts_count: number;
  followers_count: number;
  following_count: number;
  following?: boolean;
  follow_requested?: boolean;
  muted?: boolean;
  restricted?: boolean;
  blocked?: boolean;
  favorited?: boolean;
  alerts_enabled?: boolean;
  reels: Reel[];
  reviews: Review[];
  collections: {
    id: string;
    title: string;
    count: number;
    cover_url: string;
  }[];
}

export type DetailedShopStatus =
  | 'auto'
  | 'open_now'
  | 'closed'
  | 'closed_today'
  | 'temporarily_closed'
  | 'opening_late'
  | 'closing_early'
  | 'lunch_break'
  | 'busy_right_now'
  | 'less_busy'
  | 'fully_booked'
  | 'holiday';

export type BusyLevel =
  | 'not_busy'
  | 'less_busy'
  | 'moderate_rush'
  | 'very_busy'
  | 'fully_booked';

export interface ShopNote {
  id: string;
  shop_id: string;
  emoji: string;
  text: string;
  pinned: boolean;
  expires_hours: number;
  created_at: string;
}

export interface ShopUpdate {
  id: string;
  shop_id: string;
  title: string;
  body: string;
  badge: string;
  media_url?: string;
  likes_count: number;
  liked?: boolean;
  created_at: string;
}

export interface ShopService {
  id: string;
  shop_id: string;
  name: string;
  duration_label: string;
  price_paise: number;
  booking_available: boolean;
}

export interface Appointment {
  id: string;
  shop_id: string;
  shop_name: string;
  service_id?: string;
  service_name: string;
  customer_name: string;
  customer_phone: string;
  date_label: string;
  time_slot: string;
  notes?: string;
  status: 'pending' | 'approved' | 'completed' | 'cancelled';
  created_at: string;
}

export interface ShopDailyInfo {
  lunch_break: string;
  delivery_area: string;
  pickup_eta: string;
  payments: string;
  parking: string;
  return_policy: string;
  appointments_note: string;
  holidays: string;
}

export interface ShopEntranceInfo {
  wheelchair_accessible: boolean;
  building: string;
  shop_no: string;
  floor_landmark: string;
  entrance_note: string;
  exchange_policy: string;
  website: string;
  instagram: string;
}

export interface ShopSmartData {
  shop_id: string;
  manual_status: DetailedShopStatus;
  reopen_at: string;
  busy_level: BusyLevel;
  wait_mins: number;
  saved: boolean;
  notification_prefs: {
    offers: boolean;
    updates: boolean;
    live_status: boolean;
  };
  daily_info: ShopDailyInfo;
  entrance_info: ShopEntranceInfo;
  notes: ShopNote[];
  updates: ShopUpdate[];
  services: ShopService[];
  photos: string[];
}

export interface UserPrivacySettings {
  show_phone: boolean;
  show_email: boolean;
  show_city: boolean;
  show_online_status: boolean;
  allow_profile_search: boolean;
  show_saved_collections: boolean;
  notif_orders: boolean;
  notif_offers: boolean;
  notif_events: boolean;
  notif_chat: boolean;
}

export interface SecuritySession {
  id: string;
  device: string;
  location: string;
  last_active: string;
  current: boolean;
}

