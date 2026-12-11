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
  | 'create-profile';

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
