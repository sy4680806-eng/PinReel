import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AnalyticsData,
  Appointment,
  AuthUser,
  BusyLevel,
  ChatMessage,
  Conversation,
  Coupon,
  DetailedShopStatus,
  EventBooking,
  EventItem,
  FlashDeal,
  LocalPost,
  LoyaltyData,
  NotificationItem,
  Offer,
  Order,
  PostComment,
  Product,
  PublicProfile,
  Reel,
  ReelComment,
  Review,
  SecuritySession,
  Shop,
  ShopNote,
  ShopService,
  ShopSmartData,
  ShopUpdate,
  StoryGroup,
  UserPrivacySettings,
  UserProfile,
} from './src/types.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Generated static assets stored in /src/assets/images/
const IMG = {
  logo: '/src/assets/images/nearby_app_logo_1796976884792.jpg',
  verma: '/src/assets/images/shop_verma_electronics_1796976885208.jpg',
  chai: '/src/assets/images/reel_chai_video_1796976886119.jpg',
  freshMart: '/src/assets/images/shop_fresh_mart_1796976886018.jpg',
  mapBg: '/src/assets/images/map_neighborhood_bg_1796976885150.jpg',
  mixer: '/src/assets/images/product_mixer_grinder_1796976886335.jpg',
};

interface StoredUser extends AuthUser {
  passwordHash?: string;
  passwordSalt?: string;
}

interface SessionRecord {
  userId: string;
  expiresAt: number;
}

// ---------- Password Hashing (scrypt + timingSafeEqual) ----------
function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

// ---------- In-Memory Seeded Store ----------
const users = new Map<string, StoredUser>();
const profiles = new Map<string, UserProfile>();
const sessions = new Map<string, SessionRecord>();
const otpCodes = new Map<string, { code: string; expiresAt: number }>();
const uploadedImages = new Map<string, { mime: string; buffer: Buffer }>();

const shops: Shop[] = [
  {
    id: 'biz_verma_electronics',
    owner_id: 'usr_verma',
    shop_name: 'Verma Electronics',
    handle: 'verma_electronics',
    category: 'Electronics',
    address: 'Shop 14, Central Market, Lajpat Nagar II',
    locality: 'Lajpat Nagar',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.5677,
    lng: 77.2433,
    pin_x: 42,
    pin_y: 44,
    distanceKm: 0.45,
    opening_hours: '10:00 AM – 9:30 PM',
    weekly_off: 'Monday Open',
    phone: '+91 98110 42190',
    is_open_now: true,
    status: 'OPEN',
    delivery_enabled: true,
    delivery_eta: '30 min',
    is_verified: true,
    avg_rating: 4.8,
    review_count: 142,
    follower_count: 1840,
    following: false,
    logo_url: IMG.verma,
    cover_url: IMG.verma,
    description: 'Authorized neighborhood home appliances, BLDC ceiling fans, mixer grinders & same-day installation across South Delhi.',
    liveOffer: {
      id: 'off_verma_diwali',
      business_id: 'biz_verma_electronics',
      title: 'Diwali Sale: 20% Off on BLDC Fans & Mixers',
      discount_text: '20% OFF',
      valid_until: '2026-12-31',
      is_active: true,
    },
  },
  {
    id: 'biz_sharma_chai',
    owner_id: 'usr_sharma',
    shop_name: 'Sharma Chai & Snacks',
    handle: 'sharma_kulhad_chai',
    category: 'Food & Chai',
    address: 'Lane 4 Corner, Block C, Lajpat Nagar',
    locality: 'Lajpat Nagar',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.5692,
    lng: 77.2412,
    pin_x: 66,
    pin_y: 34,
    distanceKm: 0.3,
    opening_hours: '6:30 AM – 11:00 PM',
    weekly_off: 'Open All Days',
    phone: '+91 98104 77821',
    is_open_now: true,
    status: 'OPEN',
    delivery_enabled: true,
    delivery_eta: '20 min',
    is_verified: true,
    avg_rating: 4.9,
    review_count: 318,
    follower_count: 3250,
    following: true,
    logo_url: IMG.chai,
    cover_url: IMG.chai,
    description: 'Freshly brewed cardamom kulhad chai, buttered bun maska, and evening samosas served hot since 1998.',
    liveOffer: {
      id: 'off_chai_morning',
      business_id: 'biz_sharma_chai',
      title: 'Morning Kulhad Chai + Bun Maska Combo ₹40',
      discount_text: 'COMBO ₹40',
      valid_until: '2026-12-25',
      is_active: true,
    },
  },
  {
    id: 'biz_fresh_mart',
    owner_id: 'usr_fresh',
    shop_name: 'Fresh Mart Kirana',
    handle: 'freshmart_lajpat',
    category: 'Kirana',
    address: 'Plot 22, Ring Road Side, Lajpat Nagar',
    locality: 'Lajpat Nagar',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.5659,
    lng: 77.2458,
    pin_x: 28,
    pin_y: 66,
    distanceKm: 0.62,
    opening_hours: '7:00 AM – 10:30 PM',
    weekly_off: 'Open All Days',
    phone: '+91 98991 33410',
    is_open_now: true,
    status: 'OPEN',
    delivery_enabled: true,
    delivery_eta: '25 min',
    is_verified: true,
    avg_rating: 4.7,
    review_count: 196,
    follower_count: 1410,
    following: false,
    logo_url: IMG.freshMart,
    cover_url: IMG.freshMart,
    description: 'Farm-fresh organic produce, cold-pressed oils, whole spices, and daily household staples with 25-min doorstep delivery.',
    liveOffer: {
      id: 'off_fresh_free',
      business_id: 'biz_fresh_mart',
      title: 'Free Home Delivery above ₹299 + Fresh Mangoes',
      discount_text: 'FREE DEL',
      valid_until: '2026-12-28',
      is_active: true,
    },
  },
  {
    id: 'biz_khanna_fashion',
    owner_id: 'usr_khanna',
    shop_name: 'Khanna Fashion House',
    handle: 'khanna_ethnic',
    category: 'Clothes',
    address: 'G-12, Main Market Arcade, Lajpat Nagar',
    locality: 'Lajpat Nagar',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.5681,
    lng: 77.2449,
    pin_x: 75,
    pin_y: 64,
    distanceKm: 0.78,
    opening_hours: '11:00 AM – 9:00 PM',
    weekly_off: 'Monday Closed',
    phone: '+91 98119 50214',
    is_open_now: true,
    status: 'BUSY',
    delivery_enabled: false,
    delivery_eta: 'Pickup Only',
    is_verified: true,
    avg_rating: 4.6,
    review_count: 112,
    follower_count: 980,
    following: false,
    logo_url: IMG.verma,
    cover_url: IMG.verma,
    description: 'Handloom kurtas, festive ethnic wear, and custom tailoring in 24 hours.',
    liveOffer: null,
  },
  {
    id: 'biz_apollo_care',
    owner_id: 'usr_apollo',
    shop_name: 'Seva Care Pharmacy',
    handle: 'sevacare_rx',
    category: 'Medical',
    address: 'B-9, Amar Colony Road, Lajpat Nagar IV',
    locality: 'Amar Colony',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.5641,
    lng: 77.2481,
    pin_x: 54,
    pin_y: 78,
    distanceKm: 0.95,
    opening_hours: '24 Hours Open',
    weekly_off: 'Open 24x7',
    phone: '+91 98711 22990',
    is_open_now: true,
    status: 'OPEN',
    delivery_enabled: true,
    delivery_eta: '20 min',
    is_verified: true,
    avg_rating: 4.8,
    review_count: 204,
    follower_count: 890,
    following: false,
    logo_url: IMG.freshMart,
    cover_url: IMG.freshMart,
    description: '24/7 genuine medicines, wellness essentials & free BP check.',
    liveOffer: {
      id: 'off_seva_15',
      business_id: 'biz_apollo_care',
      title: 'Flat 15% Off on All Prescribed Medicines',
      discount_text: '15% OFF',
      valid_until: '2026-12-30',
      is_active: true,
    },
  },
  {
    id: 'biz_lookwell_salon',
    owner_id: 'usr_salon',
    shop_name: 'LookWell Unisex Salon',
    handle: 'lookwell_studio',
    category: 'Salon',
    address: 'First Floor, M-19, Connaught Place',
    locality: 'Connaught Place',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.6315,
    lng: 77.2167,
    pin_x: 24,
    pin_y: 28,
    distanceKm: 4.2,
    opening_hours: '10:00 AM – 8:30 PM',
    weekly_off: 'Tuesday Open',
    phone: '+91 98180 61200',
    is_open_now: true,
    status: 'OPEN',
    delivery_enabled: false,
    delivery_eta: 'Walk-in / Book',
    is_verified: true,
    avg_rating: 4.5,
    review_count: 87,
    follower_count: 640,
    following: false,
    logo_url: IMG.chai,
    cover_url: IMG.chai,
    description: 'Neighborhood grooming, botanical hair spa & Express styling.',
    liveOffer: null,
  },
];

const products: Product[] = [
  {
    id: 'prod_mixer_750',
    business_id: 'biz_verma_electronics',
    title: '750W Heavy Duty Mixer Grinder',
    category: 'Electronics',
    price_paise: 329900,
    original_price_paise: 419900,
    stock_qty: 8,
    is_listed: 1,
    show_price: true,
    image_url: IMG.mixer,
    description: '3 stainless steel jars, copper motor, 2-year doorstep warranty.',
  },
  {
    id: 'prod_bldc_fan',
    business_id: 'biz_verma_electronics',
    title: 'AeroSave BLDC Ceiling Fan',
    category: 'Electronics',
    price_paise: 289000,
    original_price_paise: 360000,
    stock_qty: 12,
    is_listed: 1,
    show_price: true,
    image_url: IMG.verma,
    description: '28W ultra-silent remote-controlled ceiling fan saves 65% power.',
  },
  {
    id: 'prod_kulhad_combo',
    business_id: 'biz_sharma_chai',
    title: 'Kulhad Chai + Bun Maska Duo',
    category: 'Food & Chai',
    price_paise: 4000,
    original_price_paise: 6000,
    stock_qty: 40,
    is_listed: 1,
    show_price: true,
    image_url: IMG.chai,
    description: 'Brewed fresh with crushed green cardamom, ginger, and toasted bun.',
  },
  {
    id: 'prod_mango_crate',
    business_id: 'biz_fresh_mart',
    title: 'Organic Alphonso & Farm Basket',
    category: 'Kirana',
    price_paise: 34900,
    original_price_paise: 42000,
    stock_qty: 15,
    is_listed: 1,
    show_price: true,
    image_url: IMG.freshMart,
    description: 'Hand-picked morning harvest basket delivered within 25 minutes.',
  },
  {
    id: 'prod_induction_cooktop',
    business_id: 'biz_verma_electronics',
    title: '2000W Glass Induction Cooktop',
    category: 'Electronics',
    price_paise: 215000,
    original_price_paise: 279900,
    stock_qty: 5,
    is_listed: 1,
    show_price: false,
    image_url: IMG.verma,
    description: 'Feather-touch crystal panel with Indian menu presets.',
  },
];

const reviews: Review[] = [
  {
    id: 'rev_1',
    business_id: 'biz_verma_electronics',
    user_id: 'usr_akash',
    author_name: 'Akash Sharma',
    author_handle: 'akash_local',
    rating: 5,
    body: 'Picked up the 750W mixer grinder via Quick Reserve — tested live at the counter and saved ₹900 with the Diwali offer!',
    verified_visit: true,
    created_at: '2 days ago',
    owner_reply: 'Thank you Akash! Always happy to demo appliances live before pickup.',
  },
  {
    id: 'rev_2',
    business_id: 'biz_verma_electronics',
    user_id: 'usr_priya',
    author_name: 'Priya Nair',
    author_handle: 'priya_delhi',
    rating: 5,
    body: 'Same-day delivery within 30 mins to Block B. Genuine warranty card stamped right away.',
    verified_visit: true,
    created_at: '5 days ago',
  },
  {
    id: 'rev_3',
    business_id: 'biz_sharma_chai',
    user_id: 'usr_akash',
    author_name: 'Akash Sharma',
    author_handle: 'akash_local',
    rating: 5,
    body: 'Best morning kulhad chai in Lajpat Nagar. Their bun maska comes out piping hot every 10 minutes.',
    verified_visit: true,
    created_at: 'Yesterday',
  },
];

const reels: Reel[] = [
  {
    id: 'reel_1',
    business_id: 'biz_sharma_chai',
    shop_name: 'Sharma Chai & Snacks',
    shop_handle: 'sharma_kulhad_chai',
    shop_avatar: IMG.chai,
    shop_verified: true,
    shop_locality: 'Lajpat Nagar · 300 m',
    format: 'short',
    category: 'Food & Chai',
    title: 'Morning Kulhad Chai & Bun Maska Pour',
    caption: 'Fresh adrak-elaichi chai pouring live till 11 AM! Tap Reserve for ₹40 morning combo.',
    media_url: IMG.chai,
    duration_label: '0:24',
    offer_tag: 'OFFER',
    views_count: 4820,
    likes_count: 392,
    comments_count: 24,
    liked: false,
    saved: false,
    product_id: 'prod_kulhad_combo',
    created_at: '2h ago',
  },
  {
    id: 'reel_2',
    business_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    shop_handle: 'verma_electronics',
    shop_avatar: IMG.verma,
    shop_verified: true,
    shop_locality: 'Central Market · 450 m',
    format: 'short',
    category: 'Electronics',
    title: 'BLDC Silent Fan Demo + 20% Diwali Drop',
    caption: 'Watch how 28W BLDC cuts your monthly bill in half. 12 units ready in stock!',
    media_url: IMG.verma,
    duration_label: '0:38',
    offer_tag: '20% OFF',
    views_count: 3190,
    likes_count: 215,
    comments_count: 19,
    liked: true,
    saved: false,
    product_id: 'prod_bldc_fan',
    created_at: '4h ago',
  },
  {
    id: 'reel_3',
    business_id: 'biz_fresh_mart',
    shop_name: 'Fresh Mart Kirana',
    shop_handle: 'freshmart_lajpat',
    shop_avatar: IMG.freshMart,
    shop_verified: true,
    shop_locality: 'Ring Road · 620 m',
    format: 'long',
    category: 'Kirana',
    title: '6 AM Farm-to-Kirana Harvest Unpacking',
    caption: 'Morning organic mangoes, green veggies, and cold-pressed oils just arrived. Free local delivery above ₹299.',
    media_url: IMG.freshMart,
    duration_label: '2:15',
    offer_tag: 'FREE DEL',
    views_count: 2740,
    likes_count: 184,
    comments_count: 14,
    liked: false,
    saved: true,
    product_id: 'prod_mango_crate',
    created_at: '6h ago',
  },
  {
    id: 'reel_4',
    business_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    shop_handle: 'verma_electronics',
    shop_avatar: IMG.verma,
    shop_verified: true,
    shop_locality: 'Central Market · 450 m',
    format: 'long',
    category: 'Electronics',
    title: '750W Mixer Grinder Torque Test Live',
    caption: 'Full demo grinding turmeric & coconut in 15 seconds. Hold yours for ₹0 advance and pay at pickup!',
    media_url: IMG.mixer,
    duration_label: '1:48',
    offer_tag: 'OFFER',
    views_count: 1960,
    likes_count: 148,
    comments_count: 11,
    liked: false,
    saved: false,
    product_id: 'prod_mixer_750',
    created_at: '1d ago',
  },
];

const reelComments = new Map<string, ReelComment[]>([
  [
    'reel_1',
    [
      {
        id: 'cmt_1',
        reel_id: 'reel_1',
        author_name: 'Riya Kapoor',
        author_handle: 'riya_k',
        body: 'Walking over right now! Save two kulhads please.',
        created_at: '18m ago',
      },
    ],
  ],
  [
    'reel_2',
    [
      {
        id: 'cmt_2',
        reel_id: 'reel_2',
        author_name: 'Karan Mehta',
        author_handle: 'karan_m',
        body: 'Bought two last week, super quiet even at full speed.',
        created_at: '1h ago',
      },
    ],
  ],
]);

const stories: StoryGroup[] = [
  {
    id: 'st_verma',
    business_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    shop_handle: 'verma_electronics',
    avatar_url: IMG.verma,
    is_business: true,
    has_offer: true,
    locality: 'Lajpat Nagar',
    distance_label: '450 m away',
    segments: [
      {
        id: 'seg_v1',
        media_url: IMG.verma,
        title: '20% Off Diwali Sale',
        caption: 'Fresh stock of BLDC fans & 750W mixer grinders just unboxed!',
        badge_type: 'OFFER',
        valid_till: 'Valid till Sunday 9 PM',
        music_track: 'Kishore Kumar · Roop Tera Mastana',
      },
      {
        id: 'seg_v2',
        media_url: IMG.mixer,
        title: 'Live Grinder Demo',
        caption: 'Come test our 750W stainless steel jars in-store or reserve online.',
        badge_type: 'OFFER',
        valid_till: '8 pieces left',
        music_track: 'Kishore Kumar · Mere Sapnon Ki Rani',
      },
    ],
  },
  {
    id: 'st_chai',
    business_id: 'biz_sharma_chai',
    shop_name: 'Sharma Chai',
    shop_handle: 'sharma_kulhad_chai',
    avatar_url: IMG.chai,
    is_business: true,
    has_offer: true,
    locality: 'Block C',
    distance_label: '300 m away',
    segments: [
      {
        id: 'seg_c1',
        media_url: IMG.chai,
        title: 'Morning Kulhad Combo',
        caption: 'Hot masala kulhad chai + toasted bun maska for ₹40 till 11 AM!',
        badge_type: 'OFFER',
        valid_till: 'Today till 11:00 AM',
        music_track: 'Kishore Kumar · Yeh Shaam Mastani',
      },
    ],
  },
  {
    id: 'st_fresh',
    business_id: 'biz_fresh_mart',
    shop_name: 'Fresh Mart',
    shop_handle: 'freshmart_lajpat',
    avatar_url: IMG.freshMart,
    is_business: true,
    has_offer: true,
    locality: 'Ring Road',
    distance_label: '620 m away',
    segments: [
      {
        id: 'seg_f1',
        media_url: IMG.freshMart,
        title: 'Fresh Morning Harvest',
        caption: 'Free 25-min delivery on baskets above ₹299 across Lajpat Nagar.',
        badge_type: 'UPDATE',
        valid_till: 'Open till 10:30 PM',
        music_track: 'Acoustic Market Mornings',
      },
    ],
  },
  {
    id: 'st_khanna',
    business_id: 'biz_khanna_fashion',
    shop_name: 'Khanna Fashion',
    shop_handle: 'khanna_ethnic',
    avatar_url: IMG.verma,
    is_business: true,
    has_offer: false,
    locality: 'Main Arcade',
    distance_label: '780 m away',
    segments: [
      {
        id: 'seg_k1',
        media_url: IMG.verma,
        title: 'Monday Notice',
        caption: 'Reminder: Closed every Monday for restocking. Open Tue–Sun 11 AM–9 PM.',
        badge_type: 'CLOSED',
        valid_till: 'Weekly Schedule',
      },
    ],
  },
];

const orders: Order[] = [
  {
    id: 'ord_9421',
    business_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    user_id: 'usr_akash',
    customer_name: 'Akash Sharma',
    product_id: 'prod_mixer_750',
    product_title: '750W Heavy Duty Mixer Grinder',
    product_image: IMG.mixer,
    quantity: 1,
    unit_price_paise: 329900,
    total_paise: 329900,
    fulfillment_mode: 'hold',
    payment_method: 'pay_at_shop',
    status: 'Confirmed',
    pickup_code: 'NRB-482',
    created_at: '14 mins ago',
  },
  {
    id: 'ord_9418',
    business_id: 'biz_sharma_chai',
    shop_name: 'Sharma Chai & Snacks',
    user_id: 'usr_akash',
    customer_name: 'Akash Sharma',
    product_id: 'prod_kulhad_combo',
    product_title: 'Kulhad Chai + Bun Maska Duo',
    product_image: IMG.chai,
    quantity: 2,
    unit_price_paise: 4000,
    total_paise: 8000,
    fulfillment_mode: 'delivery',
    payment_method: 'upi',
    delivery_address: 'B-42, Lajpat Nagar II, New Delhi',
    status: 'Ready for Pickup',
    pickup_code: 'TEA-109',
    created_at: '1 hour ago',
  },
];

const loyaltyState: LoyaltyData = {
  stamps: 4,
  max_stamps: 5,
  points: 460,
  vip_tier: 'Neighborhood Gold',
  regulars_count: 18,
  coupons: [
    {
      id: 'cpn_1',
      business_id: 'biz_verma_electronics',
      shop_name: 'Verma Electronics',
      code: 'VERMA200',
      title: '₹200 Off Home Appliances',
      discount_label: '₹200 OFF',
      valid_until: 'Valid till 31 Dec',
      is_used: false,
    },
    {
      id: 'cpn_2',
      business_id: 'biz_sharma_chai',
      shop_name: 'Sharma Chai & Snacks',
      code: 'CHAI5FREE',
      title: '1 Free Kulhad Chai on 5th Visit',
      discount_label: 'FREE CHAI',
      valid_until: 'Unlocked · 4/5 stamps',
      is_used: false,
    },
    {
      id: 'cpn_3',
      business_id: 'biz_fresh_mart',
      shop_name: 'Fresh Mart Kirana',
      code: 'FRESH50',
      title: '₹50 Off Organic Produce Basket',
      discount_label: '₹50 OFF',
      valid_until: 'Valid till Sunday',
      is_used: false,
    },
  ],
  regulars: [
    { id: 'reg_1', name: 'Akash Sharma', visits: 12, last_visit: 'Today' },
    { id: 'reg_2', name: 'Priya Nair', visits: 9, last_visit: '2 days ago' },
    { id: 'reg_3', name: 'Rohan Malhotra', visits: 7, last_visit: '4 days ago' },
    { id: 'reg_4', name: 'Meera Joshi', visits: 6, last_visit: 'Last week' },
  ],
};

const conversations: Conversation[] = [
  {
    id: 'conv_verma',
    business_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    shop_avatar: IMG.verma,
    shop_locality: 'Central Market · 450 m',
    shop_phone: '+91 98110 42190',
    is_online: true,
    last_message: 'Yes! 8 pieces of the 750W mixer are ready at the counter.',
    updated_at: '10:42 AM',
    unread_count: 1,
    attached_product: {
      id: 'prod_mixer_750',
      title: '750W Heavy Duty Mixer Grinder',
      price_label: '₹3,299',
      image_url: IMG.mixer,
    },
  },
  {
    id: 'conv_chai',
    business_id: 'biz_sharma_chai',
    shop_name: 'Sharma Chai & Snacks',
    shop_avatar: IMG.chai,
    shop_locality: 'Lane 4 Corner · 300 m',
    shop_phone: '+91 98104 77821',
    is_online: true,
    last_message: 'Fresh batch of kulhad chai just came off the stove!',
    updated_at: 'Yesterday',
    unread_count: 0,
  },
];

const messagesByConv = new Map<string, ChatMessage[]>([
  [
    'conv_verma',
    [
      {
        id: 'msg_1',
        conversation_id: 'conv_verma',
        sender_role: 'customer',
        sender_name: 'Akash Sharma',
        body: 'Hi! Is the 750W mixer grinder in stock right now?',
        created_at: '10:39 AM',
      },
      {
        id: 'msg_2',
        conversation_id: 'conv_verma',
        sender_role: 'business',
        sender_name: 'Verma Electronics',
        body: 'Yes! 8 pieces of the 750W mixer are ready at the counter. You can hold 1 piece for 2 hours or drop by anytime.',
        created_at: '10:42 AM',
        route_card: {
          shop_id: 'biz_verma_electronics',
          shop_name: 'Verma Electronics',
          eta: '4 min walk',
          distance: '450 m',
        },
      },
    ],
  ],
  [
    'conv_chai',
    [
      {
        id: 'msg_3',
        conversation_id: 'conv_chai',
        sender_role: 'business',
        sender_name: 'Sharma Chai & Snacks',
        body: 'Fresh batch of kulhad chai just came off the stove!',
        created_at: 'Yesterday',
      },
    ],
  ],
]);

const notifications: NotificationItem[] = [
  {
    id: 'notif_1',
    business_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    title: '20% Diwali Flash Offer Live',
    body: 'Valid today on BLDC ceiling fans & 750W mixer grinders (450 m away).',
    time_label: '12m ago',
    badge: 'OFFER',
  },
  {
    id: 'notif_2',
    business_id: 'biz_sharma_chai',
    shop_name: 'Sharma Chai & Snacks',
    title: '1 Stamp Away from Free Kulhad Chai',
    body: 'You have 4/5 loyalty stamps at Sharma Chai.',
    time_label: '1h ago',
    badge: 'LOYALTY',
  },
  {
    id: 'notif_3',
    business_id: 'biz_fresh_mart',
    shop_name: 'Fresh Mart Kirana',
    title: 'Morning Organic Harvest Stocked',
    body: 'Free 25-min delivery on orders above ₹299.',
    time_label: '3h ago',
    badge: 'STOCK',
  },
];

const analyticsByShop = new Map<string, AnalyticsData>([
  [
    'biz_verma_electronics',
    {
      business_id: 'biz_verma_electronics',
      reel_views: 14820,
      route_clicks: 642,
      offer_claims: 194,
      dm_inquiries: 87,
      boost_active: null,
      top_content: [
        {
          id: 'reel_2',
          title: 'BLDC Silent Fan Demo + 20% Diwali Drop',
          views: 3190,
          actions: 148,
          media_url: IMG.verma,
          tag: 'Short Reel',
        },
        {
          id: 'reel_4',
          title: '750W Mixer Grinder Torque Test Live',
          views: 1960,
          actions: 92,
          media_url: IMG.mixer,
          tag: 'Long Video',
        },
      ],
    },
  ],
]);

function seedUsers() {
  users.set('usr_akash', {
    id: 'usr_akash',
    phone: '+91 98100 11223',
    email: 'akash@nearby.local',
    role: 'personal',
  });
  profiles.set('usr_akash', {
    id: 'usr_akash',
    full_name: 'Akash Sharma',
    handle: 'akash_local',
    bio: 'Exploring hidden neighborhood cafes, electronics deals & kirana gems across Lajpat Nagar.',
    city: 'New Delhi',
    address: 'Lajpat Nagar II, New Delhi',
    avatar_url: IMG.logo,
    banner_url: IMG.verma,
    sticky_note: 'Pick up 750W Mixer at Verma Electronics before 7 PM · Chai stop at Sharma!',
    theme_mode: 'light',
    language: 'English (India)',
  });

  users.set('usr_verma', {
    id: 'usr_verma',
    phone: '+91 98110 42190',
    email: 'verma@nearby.local',
    role: 'merchant',
  });
  profiles.set('usr_verma', {
    id: 'usr_verma',
    full_name: 'Rajesh Verma',
    handle: 'verma_electronics',
    bio: 'Owner at Verma Electronics · Trusted home appliances since 2004.',
    city: 'New Delhi',
    address: 'Shop 14, Central Market, Lajpat Nagar II',
    avatar_url: IMG.verma,
    banner_url: IMG.verma,
    sticky_note: 'Restock 10 BLDC fans by Friday · Diwali 20% offer live till Sunday.',
    theme_mode: 'light',
    language: 'English (India)',
  });
}

seedUsers();

// ---------- Events, Flash Deals, Posts, Public Profiles & Smart Shop Data ----------
const nowMs = Date.now();
const eventsStore: EventItem[] = [
  {
    id: 'evt_lajpat_fest',
    title: 'Lajpat Night Food & Indie Music Fair',
    category: 'Music & Food',
    description:
      'Live acoustic bands, 18 neighborhood street food stalls, handmade crafts, and midnight kulhad chai counters at Central Market Plaza.',
    banner_url: IMG.chai,
    organizer_id: 'usr_sharma',
    organizer_name: 'Sharma Chai & Cultural Collective',
    organizer_verified: true,
    shop_id: 'biz_sharma_chai',
    city: 'New Delhi',
    district: 'South Delhi',
    state: 'Delhi',
    country: 'India',
    locality: 'Lajpat Nagar',
    venue_address: 'Central Market Fountain Lawn, Lajpat Nagar II',
    distance_km: 0.4,
    starts_at: new Date(nowMs + 1000 * 60 * 60 * 5).toISOString(),
    ends_at: new Date(nowMs + 1000 * 60 * 60 * 11).toISOString(),
    is_free: false,
    status: 'upcoming',
    interested_count: 284,
    is_interested: false,
    capacity: 300,
    ticket_types: [
      {
        id: 'tt_lajpat_ga',
        name: 'General Entry + ₹100 Chai Voucher',
        price_paise: 14900,
        total_qty: 200,
        available_qty: 68,
        description: 'Includes entry band & 1 kulhad chai + bun maska coupon',
      },
      {
        id: 'tt_lajpat_vip',
        name: 'VIP Lounge Tasting Pass',
        price_paise: 49900,
        total_qty: 60,
        available_qty: 14,
        description: 'Front stage seating & 4 tasting platters',
      },
    ],
  },
  {
    id: 'evt_smart_home_expo',
    title: 'BLDC Energy Saver Live Demo & Workshop',
    category: 'Tech & Home',
    description:
      'Hands-on comparison of inverter appliances, smart plugs, and kitchen motor efficiency. Free doorstep installation booking for attendees.',
    banner_url: IMG.verma,
    organizer_id: 'usr_verma',
    organizer_name: 'Verma Electronics',
    organizer_verified: true,
    shop_id: 'biz_verma_electronics',
    city: 'New Delhi',
    district: 'South Delhi',
    state: 'Delhi',
    country: 'India',
    locality: 'Lajpat Nagar',
    venue_address: 'Shop 14 Courtyard, Central Market',
    distance_km: 0.45,
    starts_at: new Date(nowMs + 1000 * 60 * 60 * 24).toISOString(),
    ends_at: new Date(nowMs + 1000 * 60 * 60 * 30).toISOString(),
    is_free: true,
    status: 'upcoming',
    interested_count: 146,
    is_interested: true,
    capacity: 120,
    ticket_types: [
      {
        id: 'tt_tech_free',
        name: 'Free RSVP Pass',
        price_paise: 0,
        total_qty: 120,
        available_qty: 47,
        description: 'Free demo access + ₹250 appliance coupon',
      },
    ],
  },
  {
    id: 'evt_organic_farmers',
    title: 'Sunday Morning Farmers & Craft Market',
    category: 'Market & Pop-up',
    description:
      'Direct-from-farm seasonal greens, cold-pressed mustard oil tasting, and terrace gardening starter kits.',
    banner_url: IMG.freshMart,
    organizer_id: 'usr_fresh',
    organizer_name: 'Fresh Mart Kirana',
    organizer_verified: true,
    shop_id: 'biz_fresh_mart',
    city: 'New Delhi',
    district: 'South Delhi',
    state: 'Delhi',
    country: 'India',
    locality: 'Lajpat Nagar',
    venue_address: 'Plot 22 Parking Square, Ring Road Side',
    distance_km: 0.62,
    starts_at: new Date(nowMs + 1000 * 60 * 60 * 48).toISOString(),
    ends_at: new Date(nowMs + 1000 * 60 * 60 * 54).toISOString(),
    is_free: true,
    status: 'upcoming',
    interested_count: 192,
    is_interested: false,
    capacity: 250,
    ticket_types: [
      {
        id: 'tt_farm_free',
        name: 'Free Entry Token',
        price_paise: 0,
        total_qty: 250,
        available_qty: 112,
        description: 'Includes complimentary cotton shopping tote while stocks last',
      },
    ],
  },
  {
    id: 'evt_handloom_trunk',
    title: 'Festive Handloom & Tailoring Trunk Show',
    category: 'Fashion & Lifestyle',
    description:
      'Meet master weavers, explore summer linen kurtas, and get instant express measurements taken on-site.',
    banner_url: IMG.mixer,
    organizer_id: 'usr_khanna',
    organizer_name: 'Khanna Fashion House',
    organizer_verified: true,
    shop_id: 'biz_khanna_fashion',
    city: 'New Delhi',
    district: 'South Delhi',
    state: 'Delhi',
    country: 'India',
    locality: 'Lajpat Nagar',
    venue_address: 'G-12 Main Market Arcade',
    distance_km: 0.78,
    starts_at: new Date(nowMs + 1000 * 60 * 90).toISOString(),
    ends_at: new Date(nowMs + 1000 * 60 * 60 * 8).toISOString(),
    is_free: false,
    status: 'live',
    interested_count: 118,
    is_interested: false,
    capacity: 80,
    ticket_types: [
      {
        id: 'tt_trunk_entry',
        name: 'Priority Styling Pass',
        price_paise: 19900,
        total_qty: 80,
        available_qty: 22,
        description: 'Redeemable against any tailored purchase',
      },
    ],
  },
];

const eventBookingsStore: EventBooking[] = [
  {
    id: 'bkg_seed_1',
    event_id: 'evt_lajpat_fest',
    event_title: 'Lajpat Night Food & Indie Music Fair',
    event_starts_at: eventsStore[0].starts_at,
    event_venue: eventsStore[0].venue_address,
    event_city: eventsStore[0].city,
    banner_url: IMG.chai,
    ticket_type_id: 'tt_lajpat_ga',
    ticket_type_name: 'General Entry + ₹100 Chai Voucher',
    quantity: 1,
    unit_price_paise: 14900,
    total_paise: 14900,
    payment_method: 'upi',
    status: 'confirmed',
    created_at: '2 hours ago',
    tickets: [
      {
        ticket_code: 'NBY-482910',
        qr_token: 'qr_nby_482910_seed',
        attendee_name: 'Akash Sharma',
        checked_in: false,
      },
    ],
  },
];

const flashDealsStore: FlashDeal[] = [
  {
    id: 'deal_verma_bldc',
    shop_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    shop_avatar: IMG.verma,
    title: 'Flash Drop: 750W Copper Mixer Grinder',
    category: 'Electronics',
    description: '2-hour pickup & free same-day installation across South Delhi.',
    discount_percent: 34,
    original_price_paise: 499900,
    deal_price_paise: 329900,
    promo_code: 'VERMAFLASH34',
    channel: 'all',
    starts_at: new Date(nowMs - 1000 * 60 * 45).toISOString(),
    ends_at: new Date(nowMs + 1000 * 60 * 60 * 4).toISOString(),
    distance_km: 0.45,
    saved: true,
    banner_url: IMG.mixer,
  },
  {
    id: 'deal_chai_evening',
    shop_id: 'biz_sharma_chai',
    shop_name: 'Sharma Chai & Snacks',
    shop_avatar: IMG.chai,
    title: '2 Kulhad Chai + 2 Bun Maska Happy Hour',
    category: 'Food & Chai',
    description: 'Fresh saffron cardamom batch served hot with buttered pav.',
    discount_percent: 40,
    original_price_paise: 12000,
    deal_price_paise: 7200,
    promo_code: 'CHAI40',
    channel: 'in_store',
    starts_at: new Date(nowMs - 1000 * 60 * 15).toISOString(),
    ends_at: new Date(nowMs + 1000 * 60 * 95).toISOString(),
    distance_km: 0.3,
    saved: false,
    banner_url: IMG.chai,
  },
  {
    id: 'deal_fresh_basket',
    shop_id: 'biz_fresh_mart',
    shop_name: 'Fresh Mart Kirana',
    shop_avatar: IMG.freshMart,
    title: '5kg Organic Atta + Cold Pressed Oil Bundle',
    category: 'Kirana',
    description: '25-minute bicycle doorstep delivery within 3 km radius.',
    discount_percent: 28,
    original_price_paise: 68000,
    deal_price_paise: 48900,
    promo_code: 'FRESH28',
    channel: 'delivery',
    starts_at: new Date(nowMs + 1000 * 60 * 60 * 2).toISOString(),
    ends_at: new Date(nowMs + 1000 * 60 * 60 * 14).toISOString(),
    distance_km: 0.62,
    saved: false,
    banner_url: IMG.freshMart,
  },
];

const localPostsStore: LocalPost[] = [
  {
    id: 'post_1',
    author_id: 'usr_verma',
    author_name: 'Rajesh Verma',
    author_handle: 'verma_electronics',
    author_avatar: IMG.verma,
    author_verified: true,
    shop_id: 'biz_verma_electronics',
    locality: 'Lajpat Nagar',
    post_type: 'shop_update',
    category: 'Electronics',
    title: 'Fresh BLDC Ceiling Fan Shipment Just Unloaded!',
    body: 'We just restocked 40 matte-black and ivory silent BLDC fans with remote timers. Drop by Central Market or tap Reserve for 2-hour counter hold.',
    media_url: IMG.verma,
    tags: ['#LajpatNagar', '#BLDC', '#LocalStock'],
    likes_count: 94,
    comments_count: 2,
    reposts_count: 11,
    liked: false,
    saved: false,
    reposted: false,
    created_at: '24 mins ago',
  },
  {
    id: 'post_2',
    author_id: 'usr_anita',
    author_name: 'Anita Sharma',
    author_handle: 'anita_lajpat',
    author_avatar: IMG.chai,
    author_verified: false,
    locality: 'Lajpat Nagar II',
    post_type: 'poll',
    category: 'Community',
    title: 'Best spot for late-evening snacks around Central Market?',
    body: 'Friends are visiting from Gurgaon tonight around 8 PM. Where should we grab quick bites near Lane 4?',
    tags: ['#Poll', '#StreetFood', '#SouthDelhi'],
    likes_count: 68,
    comments_count: 1,
    reposts_count: 6,
    liked: true,
    saved: false,
    reposted: false,
    poll_options: [
      { id: 'opt_1', label: 'Sharma Kulhad Chai & Bun Maska', votes: 42, percentage: 54 },
      { id: 'opt_2', label: 'Central Market Chaat Corner', votes: 24, percentage: 31 },
      { id: 'opt_3', label: 'Amar Colony Momos Lane', votes: 12, percentage: 15 },
    ],
    voted_option_id: null,
    created_at: '1 hour ago',
  },
  {
    id: 'post_3',
    author_id: 'usr_akash',
    author_name: 'Akash Sharma',
    author_handle: 'akash_local',
    author_avatar: IMG.freshMart,
    author_verified: false,
    locality: 'Amar Colony',
    post_type: 'community',
    category: 'Neighborhood',
    title: 'Tip: Fresh Mart morning produce arrives before 7:30 AM',
    body: 'Got crisp spinach, Alfonso mangoes, and wood-pressed mustard oil delivered in 18 minutes via their cycle runner.',
    media_url: IMG.freshMart,
    tags: ['#KiranaGem', '#FreshProduce'],
    likes_count: 51,
    comments_count: 0,
    reposts_count: 4,
    liked: false,
    saved: true,
    reposted: false,
    created_at: '3 hours ago',
  },
];

const postCommentsMap = new Map<string, PostComment[]>([
  [
    'post_1',
    [
      {
        id: 'pcmt_1',
        post_id: 'post_1',
        author_name: 'Akash Sharma',
        author_handle: 'akash_local',
        body: 'Do you also provide same-day electrician installation for ₹199?',
        created_at: '18 mins ago',
      },
      {
        id: 'pcmt_2',
        post_id: 'post_1',
        author_name: 'Rajesh Verma',
        author_handle: 'verma_electronics',
        body: 'Yes! Same-day certified technician visit is available until 7:30 PM.',
        created_at: '10 mins ago',
      },
    ],
  ],
  [
    'post_2',
    [
      {
        id: 'pcmt_3',
        post_id: 'post_2',
        author_name: 'Vikram Sethi',
        author_handle: 'vikram_reads',
        body: 'Definitely Sharma Chai after 8 PM — the freshly baked bun maska batch hits at 8:15!',
        created_at: '45 mins ago',
      },
    ],
  ],
]);

const publicProfilesStore: PublicProfile[] = [
  {
    id: 'usr_verma',
    full_name: 'Rajesh Verma',
    handle: 'verma_electronics',
    bio: 'Second-generation appliance specialist in Central Market. Sharing live stock demos, wattage tests & honest repair tips.',
    city: 'New Delhi',
    locality: 'Lajpat Nagar II',
    avatar_url: IMG.verma,
    banner_url: IMG.verma,
    is_verified: true,
    is_online: true,
    is_private: false,
    badge_label: 'Verified Merchant',
    posts_count: 42,
    followers_count: 1840,
    following_count: 112,
    following: false,
    muted: false,
    restricted: false,
    blocked: false,
    favorited: false,
    alerts_enabled: false,
    reels: reels.filter((r) => r.business_id === 'biz_verma_electronics'),
    reviews: reviews.filter((r) => r.business_id === 'biz_verma_electronics'),
    collections: [
      { id: 'col_v1', title: 'Top Kitchen Mixers', count: 8, cover_url: IMG.mixer },
      { id: 'col_v2', title: 'BLDC Summer Picks', count: 5, cover_url: IMG.verma },
    ],
  },
  {
    id: 'usr_anita',
    full_name: 'Anita Sharma',
    handle: 'anita_lajpat',
    bio: 'Neighborhood foodie, weekend organic market regular & trusted South Delhi shop reviewer.',
    city: 'New Delhi',
    locality: 'Lajpat Nagar II',
    avatar_url: IMG.chai,
    banner_url: IMG.freshMart,
    is_verified: true,
    is_online: true,
    is_private: false,
    badge_label: 'Top Local Guide',
    posts_count: 64,
    followers_count: 920,
    following_count: 248,
    following: true,
    muted: false,
    restricted: false,
    blocked: false,
    favorited: true,
    alerts_enabled: true,
    reels: reels.slice(0, 2),
    reviews: reviews.slice(0, 2),
    collections: [
      { id: 'col_a1', title: 'Best Chai Stops', count: 11, cover_url: IMG.chai },
      { id: 'col_a2', title: 'Zero-Wait Kiranas', count: 7, cover_url: IMG.freshMart },
    ],
  },
  {
    id: 'usr_kabir',
    full_name: 'Kabir Malhotra',
    handle: 'kabir_frames',
    bio: 'Private neighborhood creator · Curating hidden tailors, vintage bookshops & quiet coffee corners.',
    city: 'New Delhi',
    locality: 'Amar Colony',
    avatar_url: IMG.mapBg,
    banner_url: IMG.chai,
    is_verified: false,
    is_online: false,
    is_private: true,
    badge_label: 'Neighbor',
    posts_count: 19,
    followers_count: 310,
    following_count: 175,
    following: false,
    follow_requested: false,
    muted: false,
    restricted: false,
    blocked: false,
    favorited: false,
    alerts_enabled: false,
    reels: reels.slice(1, 3),
    reviews: [],
    collections: [{ id: 'col_k1', title: 'Tailors & Boutiques', count: 4, cover_url: IMG.verma }],
  },
];

const shopSmartMap = new Map<string, ShopSmartData>();

function getOrCreateShopSmart(shopId: string): ShopSmartData {
  const existing = shopSmartMap.get(shopId);
  if (existing) return existing;
  const shop = shops.find((s) => s.id === shopId);
  const created: ShopSmartData = {
    shop_id: shopId,
    manual_status: shop?.status === 'BUSY' ? 'busy_right_now' : shop?.is_open_now ? 'open_now' : 'closed',
    reopen_at: '10:00 AM',
    busy_level: shop?.status === 'BUSY' ? 'very_busy' : 'less_busy',
    wait_mins: shop?.status === 'BUSY' ? 18 : 5,
    saved: false,
    notification_prefs: {
      offers: true,
      updates: true,
      live_status: false,
    },
    daily_info: {
      lunch_break: '2:00 PM – 2:45 PM',
      delivery_area: 'Up to 3 km around Lajpat Nagar & Amar Colony',
      pickup_eta: '15–20 mins counter hold',
      payments: 'UPI, Cash, RuPay / Visa Cards',
      parking: '2-wheeler bay & Central Market paid parking 50m away',
      return_policy: '7-day unopened box exchange with bill',
      appointments_note: 'Walk-ins welcome · Priority counter slots via booking',
      holidays: shop?.weekly_off || 'Open All Days',
    },
    entrance_info: {
      wheelchair_accessible: true,
      building: 'Central Market Arcade',
      shop_no: shopId === 'biz_verma_electronics' ? 'Shop 14, Ground Floor' : 'Ground Corner Unit',
      floor_landmark: 'Ground Floor · Opposite HDFC ATM & Banyan Tree',
      entrance_note: 'Step-free ramp on right side of main gate',
      exchange_policy: 'Instant replacement within 7 days on manufacturing defects',
      website: 'https://nearby.local/shop/' + (shop?.handle || shopId),
      instagram: '@' + (shop?.handle || 'nearby_shop'),
    },
    notes: [
      {
        id: 'sn_' + shopId + '_1',
        shop_id: shopId,
        emoji: '⚡',
        text:
          shopId === 'biz_verma_electronics'
            ? 'Today Note: 750W Mixers & BLDC Fans in fresh stock! Ask for free cord check at counter.'
            : 'Fresh evening batch ready — zero queue right now!',
        pinned: true,
        expires_hours: 24,
        created_at: 'Today, 10:15 AM',
      },
    ],
    updates: [
      {
        id: 'su_' + shopId + '_1',
        shop_id: shopId,
        title: 'Afternoon Stock Restock Complete',
        body: 'All popular items are freshly replenished and available for pickup or 25-min doorstep drop.',
        badge: 'LIVE STOCK',
        media_url: shop?.cover_url || IMG.verma,
        likes_count: 24,
        liked: false,
        created_at: '1h ago',
      },
    ],
    services: [
      {
        id: 'srv_' + shopId + '_1',
        shop_id: shopId,
        name:
          shopId === 'biz_verma_electronics'
            ? 'Home Appliance Checkup & Demo'
            : shopId === 'biz_khanna_fashion'
              ? 'Express Custom Alteration Fit'
              : 'Priority Pickup & Counter Consult',
        duration_label: '20 mins',
        price_paise: shopId === 'biz_verma_electronics' ? 19900 : 0,
        booking_available: true,
      },
      {
        id: 'srv_' + shopId + '_2',
        shop_id: shopId,
        name:
          shopId === 'biz_verma_electronics'
            ? 'Same-Day Ceiling Fan Installation'
            : 'Personal Shopping Slot',
        duration_label: '45 mins',
        price_paise: shopId === 'biz_verma_electronics' ? 34900 : 9900,
        booking_available: true,
      },
    ],
    photos: [shop?.cover_url || IMG.verma, IMG.mixer, IMG.freshMart, IMG.chai],
  };
  shopSmartMap.set(shopId, created);
  return created;
}

const appointmentsStore: Appointment[] = [
  {
    id: 'apt_101',
    shop_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    service_id: 'srv_biz_verma_electronics_1',
    service_name: 'Home Appliance Checkup & Demo',
    customer_name: 'Priya Nair',
    customer_phone: '+91 98112 34509',
    date_label: 'Today',
    time_slot: '5:30 PM',
    notes: 'Want to compare 2 BLDC fan models',
    status: 'pending',
    created_at: '30 mins ago',
  },
];

const privacySettingsByUser = new Map<string, UserPrivacySettings>();
function getPrivacySettings(userId: string): UserPrivacySettings {
  const existing = privacySettingsByUser.get(userId);
  if (existing) return existing;
  const defaults: UserPrivacySettings = {
    show_phone: false,
    show_email: false,
    show_city: true,
    show_online_status: true,
    allow_profile_search: true,
    show_saved_collections: true,
    notif_orders: true,
    notif_offers: true,
    notif_events: true,
    notif_chat: true,
  };
  privacySettingsByUser.set(userId, defaults);
  return defaults;
}

const securitySessionsStore: SecuritySession[] = [
  {
    id: 'sess_current',
    device: 'Chrome Mobile / Nearby PWA',
    location: 'New Delhi, IN',
    last_active: 'Active now',
    current: true,
  },
  {
    id: 'sess_laptop',
    device: 'Desktop Browser · Windows',
    location: 'South Delhi, IN',
    last_active: 'Yesterday, 8:40 PM',
    current: false,
  },
];


// ---------- Cookie & Auth Helpers ----------
function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  });
  return out;
}

function issueSession(res: Response, req: Request, userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    userId,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = ['HttpOnly', 'Path=/', `Max-Age=${60 * 60 * 24 * 7}`];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', `nearby_session=${encodeURIComponent(token)}; ${attrs.join('; ')}`);
  return token;
}

function clearSessionCookie(res: Response, req: Request) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = ['HttpOnly', 'Path=/', 'Max-Age=0'];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', `nearby_session=; ${attrs.join('; ')}`);
}

function getAuthenticatedUser(req: Request): StoredUser | null {
  const authHeader = req.headers.authorization;
  let token = '';
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }
  if (!token) {
    const cookies = parseCookies(req.headers.cookie);
    token = cookies.nearby_session || '';
  }
  if (!token) return null;
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return users.get(session.userId) || null;
}

function sanitizeUserPayload(user: StoredUser) {
  const profile = profiles.get(user.id) || {
    id: user.id,
    full_name: 'Nearby Explorer',
    handle: 'nearby_user',
    bio: '',
    city: 'New Delhi',
    address: 'Lajpat Nagar',
    avatar_url: IMG.logo,
  };
  const ownedShops = shops.filter((s) => s.owner_id === user.id);
  return {
    user: {
      id: user.id,
      phone: user.phone,
      email: user.email,
      role: user.role,
    },
    profile,
    shops: ownedShops,
  };
}

function requireCsrfOnMutation(req: Request, res: Response, next: NextFunction) {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const hasCustomHeader = req.headers['x-requested-with'] === 'Nearby-SPA';
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    let sameOrigin = false;
    if (origin && host) {
      try {
        sameOrigin = new URL(origin).host === host;
      } catch {
        sameOrigin = false;
      }
    }
    if (!hasCustomHeader && !hasBearer && !sameOrigin) {
      res.status(403).json({ error: 'Invalid request origin' });
      return;
    }
  }
  next();
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  (req as Request & { authUser?: StoredUser }).authUser = user;
  next();
}

function safeImageUrl(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/api/uploads/') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed;
  }
  return fallback;
}

// ---------- App Bootstrap ----------
async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));
  app.use('/api', requireCsrfOnMutation);

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // ---- Auth Routes ----
  app.get('/api/auth/me', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    res.json(sanitizeUserPayload(user));
  });

  app.post('/api/auth/demo', (req, res) => {
    const role = req.body?.role === 'merchant' ? 'merchant' : 'personal';
    const targetId = role === 'merchant' ? 'usr_verma' : 'usr_akash';
    const user = users.get(targetId);
    if (!user) {
      res.status(404).json({ error: 'Demo user unavailable' });
      return;
    }
    const token = issueSession(res, req, user.id);
    res.json({ token, ...sanitizeUserPayload(user) });
  });

  app.post('/api/auth/otp/request', (req, res) => {
    const identifier = String(req.body?.identifier || '').trim();
    if (!identifier || identifier.length < 6) {
      res.status(400).json({ error: 'Enter a valid mobile number or email.' });
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    otpCodes.set(identifier, { code, expiresAt: Date.now() + 1000 * 60 * 5 });
    res.json({ ok: true, dev_otp: code, message: 'Verification code sent.' });
  });

  app.post('/api/auth/otp/verify', (req, res) => {
    const identifier = String(req.body?.identifier || '').trim();
    const code = String(req.body?.code || '').trim();
    const role: 'personal' | 'merchant' = req.body?.role === 'merchant' ? 'merchant' : 'personal';
    const record = otpCodes.get(identifier);
    if (!record || record.expiresAt < Date.now() || record.code !== code) {
      res.status(400).json({ error: 'Invalid or expired OTP code.' });
      return;
    }
    otpCodes.delete(identifier);

    let existing = Array.from(users.values()).find(
      (u) => u.phone === identifier || u.email === identifier,
    );
    let isNew = false;
    if (!existing) {
      isNew = true;
      const newId = 'usr_' + crypto.randomBytes(6).toString('hex');
      existing = {
        id: newId,
        phone: identifier.includes('@') ? undefined : identifier,
        email: identifier.includes('@') ? identifier : undefined,
        role,
      };
      users.set(newId, existing);
      profiles.set(newId, {
        id: newId,
        full_name: role === 'merchant' ? 'New Local Business' : 'Nearby Neighbor',
        handle: 'neighbor_' + newId.slice(-4),
        bio: 'Joined Nearby to discover and support neighborhood shops.',
        city: 'New Delhi',
        address: 'Lajpat Nagar, New Delhi',
        avatar_url: IMG.logo,
      });
    } else if (req.body?.role) {
      existing.role = role;
    }

    const token = issueSession(res, req, existing.id);
    res.json({ token, isNew, ...sanitizeUserPayload(existing) });
  });

  app.post('/api/auth/register', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const fullName = String(req.body?.full_name || 'Nearby Member').trim();
    const role: 'personal' | 'merchant' = req.body?.role === 'merchant' ? 'merchant' : 'personal';

    if (!email || password.length < 6) {
      res.status(400).json({ error: 'Provide a valid email/username and password (6+ chars).' });
      return;
    }
    const dupe = Array.from(users.values()).find((u) => u.email === email);
    if (dupe) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const id = 'usr_' + crypto.randomBytes(6).toString('hex');
    const { hash, salt } = hashPassword(password);
    const created: StoredUser = {
      id,
      email,
      role,
      passwordHash: hash,
      passwordSalt: salt,
    };
    users.set(id, created);
    const handle = fullName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'nearby_member';
    profiles.set(id, {
      id,
      full_name: fullName,
      handle,
      bio: 'Local explorer on Nearby.',
      city: 'New Delhi',
      address: 'Lajpat Nagar, New Delhi',
      avatar_url: IMG.logo,
    });
    const token = issueSession(res, req, id);
    res.status(201).json({ token, isNew: true, ...sanitizeUserPayload(created) });
  });

  app.post('/api/auth/login', (req, res) => {
    const identifier = String(req.body?.identifier || req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const user = Array.from(users.values()).find(
      (u) => u.email?.toLowerCase() === identifier || u.phone === identifier,
    );
    if (!user || !user.passwordHash || !user.passwordSalt || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }
    const token = issueSession(res, req, user.id);
    res.json({ token, ...sanitizeUserPayload(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      sessions.delete(authHeader.slice(7).trim());
    }
    const cookies = parseCookies(req.headers.cookie);
    if (cookies.nearby_session) {
      sessions.delete(cookies.nearby_session);
    }
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  app.delete('/api/auth/me', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    users.delete(user.id);
    profiles.delete(user.id);
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  // ---- Profiles ----
  app.put('/api/profiles/me', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const current = profiles.get(user.id)!;
    const nextRole = req.body?.role === 'merchant' ? 'merchant' : req.body?.role === 'personal' ? 'personal' : user.role;
    user.role = nextRole;

    if (typeof req.body?.password === 'string' && req.body.password.length >= 6) {
      const { hash, salt } = hashPassword(req.body.password);
      user.passwordHash = hash;
      user.passwordSalt = salt;
    }

    const updated: UserProfile = {
      ...current,
      full_name: typeof req.body?.full_name === 'string' && req.body.full_name.trim() ? req.body.full_name.trim() : current.full_name,
      handle: typeof req.body?.handle === 'string' && req.body.handle.trim() ? req.body.handle.trim().replace(/^@/, '') : current.handle,
      bio: typeof req.body?.bio === 'string' ? req.body.bio.trim() : current.bio,
      city: typeof req.body?.city === 'string' ? req.body.city.trim() : current.city,
      address: typeof req.body?.address === 'string' ? req.body.address.trim() : current.address,
      avatar_url: safeImageUrl(req.body?.avatar_url, current.avatar_url),
      banner_url: safeImageUrl(req.body?.banner_url, current.banner_url || IMG.verma),
      sticky_note: typeof req.body?.sticky_note === 'string' ? req.body.sticky_note.trim() : current.sticky_note,
      theme_mode: req.body?.theme_mode || current.theme_mode,
      language: typeof req.body?.language === 'string' ? req.body.language : current.language,
    };
    profiles.set(user.id, updated);
    res.json(sanitizeUserPayload(user));
  });

  // ---- Uploads ----
  app.post('/api/uploads', requireAuth, (req, res) => {
    const dataUrl = String(req.body?.dataUrl || '');
    const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, WEBP, or GIF image uploads are supported.' });
      return;
    }
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length > 2 * 1024 * 1024) {
      res.status(413).json({ error: 'Image must be smaller than 2 MB.' });
      return;
    }
    const id = crypto.randomBytes(8).toString('hex');
    uploadedImages.set(id, { mime: match[1], buffer: buf });
    res.status(201).json({ url: `/api/uploads/${id}` });
  });

  app.get('/api/uploads/:id', (req, res) => {
    const item = uploadedImages.get(req.params.id);
    if (!item) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', item.mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(item.buffer);
  });

  // ---- Shops ----
  app.get('/api/shops', (req, res) => {
    const radiusRaw = String(req.query.radiusKm || '25');
    const category = String(req.query.category || 'All');
    const q = String(req.query.q || '').trim().toLowerCase();
    const list = shops.filter((s) => {
      if (radiusRaw !== 'global') {
        const maxKm = Number(radiusRaw);
        if (!Number.isNaN(maxKm) && s.distanceKm > maxKm) return false;
      }
      if (category !== 'All' && category !== 'All Businesses') {
        if (category === 'Live Offers Only' || category === 'Live Offers') {
          if (!s.liveOffer) return false;
        } else if (s.category !== category) {
          return false;
        }
      }
      if (q) {
        const hay = `${s.shop_name} ${s.category} ${s.locality} ${s.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    res.json({ shops: list });
  });

  app.get('/api/shops/:id', (req, res) => {
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }
    const shopProducts = products.filter((p) => p.business_id === shop.id);
    const shopReviews = reviews.filter((r) => r.business_id === shop.id);
    const shopReels = reels.filter((r) => r.business_id === shop.id);
    res.json({ shop, products: shopProducts, reviews: shopReviews, reels: shopReels });
  });

  app.post('/api/shops', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const shopName = String(req.body?.shop_name || '').trim();
    if (!shopName) {
      res.status(400).json({ error: 'Business name is required.' });
      return;
    }
    const handle = shopName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'local_shop';
    const newShop: Shop = {
      id: 'biz_' + crypto.randomBytes(5).toString('hex'),
      owner_id: user.id,
      shop_name: shopName,
      handle,
      category: String(req.body?.category || 'Electronics'),
      address: String(req.body?.address || 'Central Market, Lajpat Nagar'),
      locality: String(req.body?.locality || 'Lajpat Nagar'),
      city: String(req.body?.city || 'New Delhi'),
      state: 'Delhi',
      country: 'India',
      lat: Number(req.body?.lat || 28.568),
      lng: Number(req.body?.lng || 77.243),
      pin_x: Math.floor(25 + Math.random() * 50),
      pin_y: Math.floor(25 + Math.random() * 50),
      distanceKm: 0.35,
      opening_hours: String(req.body?.opening_hours || '10:00 AM – 9:30 PM'),
      weekly_off: 'Open All Days',
      phone: user.phone || '+91 98100 00000',
      is_open_now: true,
      status: 'OPEN',
      delivery_enabled: true,
      delivery_eta: '30 min',
      is_verified: true,
      avg_rating: 5.0,
      review_count: 1,
      follower_count: 1,
      following: false,
      logo_url: safeImageUrl(req.body?.logo_url, IMG.verma),
      cover_url: safeImageUrl(req.body?.cover_url, IMG.verma),
      description: String(req.body?.description || `${shopName} — newly pinned neighborhood business on Nearby.`),
      liveOffer: null,
    };
    shops.unshift(newShop);
    user.role = 'merchant';
    analyticsByShop.set(newShop.id, {
      business_id: newShop.id,
      reel_views: 120,
      route_clicks: 14,
      offer_claims: 4,
      dm_inquiries: 3,
      boost_active: null,
      top_content: [],
    });
    res.status(201).json({ shop: newShop });
  });

  app.patch('/api/shops/:id', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }
    if (shop.owner_id !== user.id) {
      res.status(403).json({ error: 'Only the business owner can update shop settings.' });
      return;
    }
    if (typeof req.body?.status === 'string' && ['OPEN', 'BUSY', 'CLOSED'].includes(req.body.status)) {
      shop.status = req.body.status;
      shop.is_open_now = shop.status !== 'CLOSED';
    } else if (typeof req.body?.is_open_now === 'boolean') {
      shop.is_open_now = req.body.is_open_now;
      shop.status = req.body.is_open_now ? 'OPEN' : 'CLOSED';
    }
    if (typeof req.body?.delivery_enabled === 'boolean') {
      shop.delivery_enabled = req.body.delivery_enabled;
    }
    res.json({ shop });
  });

  app.post('/api/shops/:id/follow', requireAuth, (req, res) => {
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }
    shop.following = !shop.following;
    shop.follower_count += shop.following ? 1 : -1;
    res.json({ following: shop.following, follower_count: shop.follower_count });
  });

  app.post('/api/shops/:id/products', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }
    if (shop.owner_id !== user.id) {
      res.status(403).json({ error: 'Only the shop owner can add catalog items.' });
      return;
    }
    const title = String(req.body?.title || '').trim();
    const pricePaise = Math.max(100, Number(req.body?.price_paise || 10000));
    const stockQty = Math.max(0, Number(req.body?.stock_qty ?? 10));
    if (!title) {
      res.status(400).json({ error: 'Product name is required.' });
      return;
    }
    const item: Product = {
      id: 'prod_' + crypto.randomBytes(5).toString('hex'),
      business_id: shop.id,
      title,
      category: shop.category,
      price_paise: pricePaise,
      stock_qty: stockQty,
      is_listed: 1,
      show_price: req.body?.show_price !== false,
      image_url: safeImageUrl(req.body?.image_url, shop.logo_url || IMG.mixer),
      description: String(req.body?.description || 'Available for in-store pickup or local delivery.'),
    };
    products.unshift(item);
    res.status(201).json({ product: item });
  });

  app.patch('/api/products/:id', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const product = products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const shop = shops.find((s) => s.id === product.business_id);
    if (!shop || shop.owner_id !== user.id) {
      res.status(403).json({ error: 'Only the shop owner can modify this product.' });
      return;
    }
    if (typeof req.body?.is_listed === 'number') product.is_listed = req.body.is_listed;
    if (typeof req.body?.show_price === 'boolean') product.show_price = req.body.show_price;
    if (typeof req.body?.stock_qty === 'number') product.stock_qty = Math.max(0, req.body.stock_qty);
    if (typeof req.body?.price_paise === 'number') product.price_paise = Math.max(100, req.body.price_paise);
    res.json({ product });
  });

  app.get('/api/shops/:id/reviews', (req, res) => {
    res.json({ reviews: reviews.filter((r) => r.business_id === req.params.id) });
  });

  app.post('/api/shops/:id/reviews', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }
    const profile = profiles.get(user.id);
    const rating = Math.min(5, Math.max(1, Number(req.body?.rating || 5)));
    const body = String(req.body?.body || '').trim();
    if (!body) {
      res.status(400).json({ error: 'Please write a short review.' });
      return;
    }
    const review: Review = {
      id: 'rev_' + crypto.randomBytes(4).toString('hex'),
      business_id: shop.id,
      user_id: user.id,
      author_name: profile?.full_name || 'Verified Visitor',
      author_handle: profile?.handle || 'neighbor',
      rating,
      body,
      verified_visit: true,
      created_at: 'Just now',
    };
    reviews.unshift(review);
    const shopReviews = reviews.filter((r) => r.business_id === shop.id);
    shop.review_count += 1;
    shop.avg_rating = Number(
      (shopReviews.reduce((acc, r) => acc + r.rating, 0) / shopReviews.length).toFixed(1),
    );
    res.status(201).json({ review, shop });
  });

  app.get('/api/shops/:id/analytics', (req, res) => {
    const data = analyticsByShop.get(req.params.id) || {
      business_id: req.params.id,
      reel_views: 1240,
      route_clicks: 98,
      offer_claims: 31,
      dm_inquiries: 19,
      boost_active: null,
      top_content: reels.filter((r) => r.business_id === req.params.id).map((r) => ({
        id: r.id,
        title: r.title,
        views: r.views_count,
        actions: r.likes_count,
        media_url: r.media_url,
        tag: r.format === 'short' ? 'Short Reel' : 'Long Video',
      })),
    };
    res.json(data);
  });

  app.post('/api/shops/:id/boost', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop || shop.owner_id !== user.id) {
      res.status(403).json({ error: 'Only the shop owner can boost this business.' });
      return;
    }
    const radiusKm = Number(req.body?.radius_km || 5);
    const planLabel = String(req.body?.plan_label || '₹199 · 3d');
    const existing = analyticsByShop.get(shop.id) || {
      business_id: shop.id,
      reel_views: 1240,
      route_clicks: 98,
      offer_claims: 31,
      dm_inquiries: 19,
      boost_active: null,
      top_content: [],
    };
    existing.boost_active = {
      radius_km: radiusKm,
      plan_label: planLabel,
      expires_label: `Active across ${radiusKm} km radius`,
    };
    analyticsByShop.set(shop.id, existing);
    res.json(existing);
  });

  // ---- Reels ----
  app.get('/api/reels', (req, res) => {
    const category = String(req.query.category || 'All');
    const filtered =
      category === 'All'
        ? reels
        : reels.filter((r) => r.category === category);
    res.json({ reels: filtered });
  });

  app.post('/api/reels', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const ownedShop = shops.find((s) => s.owner_id === user.id) || shops[0];
    const title = String(req.body?.title || '').trim();
    if (!title) {
      res.status(400).json({ error: 'Title is required.' });
      return;
    }
    const created: Reel = {
      id: 'reel_' + crypto.randomBytes(4).toString('hex'),
      business_id: ownedShop.id,
      shop_name: ownedShop.shop_name,
      shop_handle: ownedShop.handle,
      shop_avatar: ownedShop.logo_url,
      shop_verified: ownedShop.is_verified,
      shop_locality: `${ownedShop.locality} · ${ownedShop.distanceKm} km`,
      format: req.body?.format === 'long' ? 'long' : 'short',
      category: String(req.body?.category || ownedShop.category),
      title,
      caption: String(req.body?.caption || title),
      media_url: safeImageUrl(req.body?.media_url, ownedShop.logo_url),
      duration_label: req.body?.format === 'long' ? '1:30' : '0:25',
      offer_tag: req.body?.offer_tag ? String(req.body.offer_tag) : 'NEW',
      views_count: 1,
      likes_count: 0,
      comments_count: 0,
      liked: false,
      saved: false,
      product_id: req.body?.product_id ? String(req.body.product_id) : undefined,
      created_at: 'Just now',
    };
    reels.unshift(created);
    res.status(201).json({ reel: created });
  });

  app.post('/api/reels/:id/like', requireAuth, (req, res) => {
    const reel = reels.find((r) => r.id === req.params.id);
    if (!reel) {
      res.status(404).json({ error: 'Reel not found' });
      return;
    }
    reel.liked = !reel.liked;
    reel.likes_count += reel.liked ? 1 : -1;
    res.json({ liked: reel.liked, likes_count: reel.likes_count });
  });

  app.post('/api/reels/:id/save', requireAuth, (req, res) => {
    const reel = reels.find((r) => r.id === req.params.id);
    if (!reel) {
      res.status(404).json({ error: 'Reel not found' });
      return;
    }
    reel.saved = !reel.saved;
    res.json({ saved: reel.saved });
  });

  app.get('/api/reels/:id/comments', (req, res) => {
    res.json({ comments: reelComments.get(req.params.id) || [] });
  });

  app.post('/api/reels/:id/comments', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const profile = profiles.get(user.id);
    const reel = reels.find((r) => r.id === req.params.id);
    if (!reel) {
      res.status(404).json({ error: 'Reel not found' });
      return;
    }
    const body = String(req.body?.body || '').trim();
    if (!body) {
      res.status(400).json({ error: 'Comment cannot be empty.' });
      return;
    }
    const cmt: ReelComment = {
      id: 'cmt_' + crypto.randomBytes(4).toString('hex'),
      reel_id: reel.id,
      author_name: profile?.full_name || 'Neighbor',
      author_handle: profile?.handle || 'neighbor',
      body,
      created_at: 'Just now',
    };
    const arr = reelComments.get(reel.id) || [];
    arr.unshift(cmt);
    reelComments.set(reel.id, arr);
    reel.comments_count += 1;
    res.status(201).json({ comment: cmt, comments_count: reel.comments_count });
  });

  // ---- Stories ----
  app.get('/api/stories', (_req, res) => {
    res.json({ stories });
  });

  app.post('/api/stories', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const ownedShop = shops.find((s) => s.owner_id === user.id) || shops[0];
    const title = String(req.body?.title || '').trim();
    if (!title) {
      res.status(400).json({ error: 'Story title is required.' });
      return;
    }
    const validTill = String(req.body?.valid_till || '24 hours');
    const newSeg = {
      id: 'seg_' + crypto.randomBytes(4).toString('hex'),
      media_url: safeImageUrl(req.body?.media_url, ownedShop.logo_url),
      title,
      caption: String(req.body?.caption || title),
      badge_type: (req.body?.badge_type === 'CLOSED' ? 'CLOSED' : 'OFFER') as 'OFFER' | 'CLOSED',
      valid_till: validTill,
    };
    let group = stories.find((st) => st.business_id === ownedShop.id);
    if (!group) {
      group = {
        id: 'st_' + ownedShop.id,
        business_id: ownedShop.id,
        shop_name: ownedShop.shop_name,
        shop_handle: ownedShop.handle,
        avatar_url: ownedShop.logo_url,
        is_business: true,
        has_offer: true,
        locality: ownedShop.locality,
        distance_label: `${ownedShop.distanceKm} km away`,
        segments: [newSeg],
      };
      stories.unshift(group);
    } else {
      group.segments.unshift(newSeg);
    }
    if (newSeg.badge_type === 'OFFER') {
      const offer: Offer = {
        id: 'off_' + crypto.randomBytes(4).toString('hex'),
        business_id: ownedShop.id,
        title,
        discount_text: 'LIVE OFFER',
        valid_until: validTill,
        is_active: true,
      };
      ownedShop.liveOffer = offer;
    }
    res.status(201).json({ story: group });
  });

  // ---- Orders ----
  app.get('/api/orders', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const scope = String(req.query.scope || 'customer');
    if (scope === 'merchant') {
      const ownedIds = new Set(shops.filter((s) => s.owner_id === user.id).map((s) => s.id));
      res.json({ orders: orders.filter((o) => ownedIds.has(o.business_id)) });
      return;
    }
    res.json({ orders: orders.filter((o) => o.user_id === user.id) });
  });

  app.post('/api/orders', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const profile = profiles.get(user.id);
    const product = products.find((p) => p.id === req.body?.product_id) || products[0];
    const shop = shops.find((s) => s.id === (req.body?.business_id || product.business_id));
    if (!shop || !product) {
      res.status(404).json({ error: 'Shop or product not found.' });
      return;
    }
    const qty = Math.min(10, Math.max(1, Number(req.body?.quantity || 1)));
    const mode = req.body?.fulfillment_mode === 'delivery' ? 'delivery' : 'hold';
    const payment = req.body?.payment_method === 'upi' ? 'upi' : req.body?.payment_method === 'cod' ? 'cod' : 'pay_at_shop';
    const order: Order = {
      id: 'ord_' + Math.floor(1000 + Math.random() * 9000),
      business_id: shop.id,
      shop_name: shop.shop_name,
      user_id: user.id,
      customer_name: profile?.full_name || 'Customer',
      product_id: product.id,
      product_title: product.title,
      product_image: product.image_url,
      quantity: qty,
      unit_price_paise: product.price_paise,
      total_paise: product.price_paise * qty,
      fulfillment_mode: mode,
      payment_method: payment,
      delivery_address: mode === 'delivery' ? String(req.body?.delivery_address || profile?.address || '') : undefined,
      status: 'Confirmed',
      pickup_code: 'NRB-' + Math.floor(100 + Math.random() * 900),
      created_at: 'Just now',
    };
    orders.unshift(order);
    product.stock_qty = Math.max(0, product.stock_qty - qty);
    loyaltyState.points += 40;
    loyaltyState.stamps = Math.min(loyaltyState.max_stamps, loyaltyState.stamps + 1);
    res.status(201).json({ order });
  });

  app.patch('/api/orders/:id/status', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const order = orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    const shop = shops.find((s) => s.id === order.business_id);
    if (!shop || shop.owner_id !== user.id) {
      res.status(403).json({ error: 'Only the shop owner can update order status.' });
      return;
    }
    const next = String(req.body?.status || 'Ready for Pickup');
    if (['Confirmed', 'Ready for Pickup', 'Out for Delivery', 'Completed'].includes(next)) {
      order.status = next as Order['status'];
    }
    res.json({ order });
  });

  // ---- Loyalty ----
  app.get('/api/loyalty', (_req, res) => {
    res.json(loyaltyState);
  });

  app.post('/api/loyalty/redeem/:couponId', requireAuth, (req, res) => {
    const cpn = loyaltyState.coupons.find((c) => c.id === req.params.couponId);
    if (!cpn) {
      res.status(404).json({ error: 'Coupon not found' });
      return;
    }
    cpn.is_used = true;
    res.json({ coupon: cpn, loyalty: loyaltyState });
  });

  app.post('/api/loyalty/issue', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const ownedShop = shops.find((s) => s.owner_id === user.id);
    if (!ownedShop) {
      res.status(403).json({ error: 'Only a business owner can issue regular coupons.' });
      return;
    }
    const rewardLabel = String(req.body?.reward_label || '₹150 Off');
    const regularId = String(req.body?.regular_id || '');
    const reg = loyaltyState.regulars.find((r) => r.id === regularId);
    if (reg) reg.reward_sent = rewardLabel;
    const created: Coupon = {
      id: 'cpn_' + crypto.randomBytes(3).toString('hex'),
      business_id: ownedShop.id,
      shop_name: ownedShop.shop_name,
      code: 'VIP' + Math.floor(100 + Math.random() * 899),
      title: `${rewardLabel} Regular Reward`,
      discount_label: rewardLabel.toUpperCase(),
      valid_until: 'Valid 14 days',
      is_used: false,
    };
    loyaltyState.coupons.unshift(created);
    res.status(201).json({ coupon: created, loyalty: loyaltyState });
  });

  // ---- Conversations & Notifications ----
  app.get('/api/conversations', (_req, res) => {
    res.json({ conversations });
  });

  app.post('/api/conversations', requireAuth, (req, res) => {
    const businessId = String(req.body?.business_id || '');
    let conv = conversations.find((c) => c.business_id === businessId);
    if (!conv) {
      const shop = shops.find((s) => s.id === businessId);
      if (!shop) {
        res.status(404).json({ error: 'Shop not found' });
        return;
      }
      conv = {
        id: 'conv_' + crypto.randomBytes(4).toString('hex'),
        business_id: shop.id,
        shop_name: shop.shop_name,
        shop_avatar: shop.logo_url,
        shop_locality: `${shop.locality} · ${shop.distanceKm} km`,
        shop_phone: shop.phone,
        is_online: shop.is_open_now,
        last_message: 'Start a quick inquiry about stock or delivery',
        updated_at: 'Just now',
        unread_count: 0,
      };
      conversations.unshift(conv);
      messagesByConv.set(conv.id, []);
    }
    res.json({ conversation: conv });
  });

  app.get('/api/conversations/:id/messages', (req, res) => {
    res.json({ messages: messagesByConv.get(req.params.id) || [] });
  });

  app.post('/api/conversations/:id/messages', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const profile = profiles.get(user.id);
    const conv = conversations.find((c) => c.id === req.params.id);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    const body = String(req.body?.body || '').trim();
    if (!body) {
      res.status(400).json({ error: 'Message cannot be empty' });
      return;
    }
    const msg: ChatMessage = {
      id: 'msg_' + crypto.randomBytes(4).toString('hex'),
      conversation_id: conv.id,
      sender_role: 'customer',
      sender_name: profile?.full_name || 'Customer',
      body,
      created_at: 'Just now',
    };
    const arr = messagesByConv.get(conv.id) || [];
    arr.push(msg);
    conv.last_message = body;
    conv.updated_at = 'Just now';

    // Helpful automatic shop reply for instant real-time inquiry feedback
    const shop = shops.find((s) => s.id === conv.business_id);
    const reply: ChatMessage = {
      id: 'msg_' + crypto.randomBytes(4).toString('hex'),
      conversation_id: conv.id,
      sender_role: 'business',
      sender_name: conv.shop_name,
      body: shop?.delivery_enabled
        ? `Thanks for reaching out! We're open (${shop.opening_hours}) and can hold this item or deliver in ${shop.delivery_eta}.`
        : `Thanks for messaging ${conv.shop_name}! Visit us anytime during ${shop?.opening_hours || 'shop hours'}.`,
      created_at: 'Just now',
      route_card: shop
        ? {
            shop_id: shop.id,
            shop_name: shop.shop_name,
            eta: `${Math.max(2, Math.round(shop.distanceKm * 6))} min walk`,
            distance: `${shop.distanceKm} km`,
          }
        : undefined,
    };
    arr.push(reply);
    messagesByConv.set(conv.id, arr);
    res.status(201).json({ message: msg, reply });
  });

  app.get('/api/notifications', (_req, res) => {
    res.json({ notifications });
  });

  app.post('/api/analytics/event', (req, res) => {
    const bizId = String(req.body?.business_id || '');
    const eventType = String(req.body?.event_type || '');
    const stats = analyticsByShop.get(bizId);
    if (stats) {
      if (eventType === 'reel_view') stats.reel_views += 1;
      if (eventType === 'route_click') stats.route_clicks += 1;
      if (eventType === 'offer_claim') stats.offer_claims += 1;
      if (eventType === 'dm_inquiry') stats.dm_inquiries += 1;
    }
    res.json({ ok: true });
  });

  // ---- Events, Bookings & QR Check-in ----
  app.get('/api/events', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const city = String(req.query.city || '').trim().toLowerCase();
    const district = String(req.query.district || '').trim().toLowerCase();
    const state = String(req.query.state || '').trim().toLowerCase();
    const radiusKm = Number(req.query.radius_km || 0);
    const timeFilter = String(req.query.time_filter || '');
    const priceFilter = String(req.query.price_filter || '');
    const organizerOnly = req.query.organizer_only === '1' || req.query.organizer_only === 'true';
    const currentUser = getAuthenticatedUser(req);

    const now = Date.now();
    const filtered = eventsStore.filter((ev) => {
      if (organizerOnly && currentUser && ev.organizer_id !== currentUser.id && !shops.some((s) => s.id === ev.shop_id && s.owner_id === currentUser.id)) {
        return false;
      }
      if (category && category !== 'All' && ev.category.toLowerCase() !== category.toLowerCase()) {
        return false;
      }
      if (city && !ev.city.toLowerCase().includes(city) && !ev.locality.toLowerCase().includes(city)) {
        return false;
      }
      if (district && !ev.district.toLowerCase().includes(district)) {
        return false;
      }
      if (state && !ev.state.toLowerCase().includes(state)) {
        return false;
      }
      if (radiusKm > 0 && ev.distance_km > radiusKm) {
        return false;
      }
      if (priceFilter === 'free' && !ev.is_free) return false;
      if (priceFilter === 'paid' && ev.is_free) return false;
      const startMs = new Date(ev.starts_at).getTime();
      if (timeFilter === 'today' && startMs - now > 1000 * 60 * 60 * 24) return false;
      if (timeFilter === 'tomorrow' && (startMs - now < 1000 * 60 * 60 * 12 || startMs - now > 1000 * 60 * 60 * 48)) return false;
      if (timeFilter === 'weekend' && startMs - now > 1000 * 60 * 60 * 72) return false;
      if (timeFilter === 'closing_soon' && startMs - now > 1000 * 60 * 60 * 8) return false;
      if (q) {
        const hay = `${ev.title} ${ev.category} ${ev.locality} ${ev.city} ${ev.organizer_name} ${ev.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    res.json({ server_now_ms: Date.now(), events: filtered });
  });

  // Note: /api/events/my-tickets MUST stay before /api/events/:id
  app.get('/api/events/my-tickets', requireAuth, (req, res) => {
    const tab = String(req.query.tab || 'upcoming');
    const now = Date.now();
    const list = eventBookingsStore.filter((b) => {
      if (tab === 'cancelled') return b.status === 'cancelled';
      if (b.status === 'cancelled') return false;
      const startMs = new Date(b.event_starts_at).getTime();
      if (tab === 'past') return startMs < now - 1000 * 60 * 60 * 6;
      return true;
    });
    res.json({ bookings: list });
  });

  app.get('/api/events/:id', (req, res) => {
    const ev = eventsStore.find((e) => e.id === req.params.id);
    if (!ev) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    res.json({ server_now_ms: Date.now(), event: ev });
  });

  app.post('/api/events', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const profile = profiles.get(user.id);
    const title = String(req.body?.title || '').trim();
    const category = String(req.body?.category || 'Community').trim();
    const venueAddress = String(req.body?.venue_address || 'Central Market, Lajpat Nagar').trim();
    if (!title || title.length < 3) {
      res.status(400).json({ error: 'Event title must be at least 3 characters.' });
      return;
    }
    const priceRupees = Math.max(0, Math.min(50000, Number(req.body?.price_rupees || 0)));
    const totalQty = Math.max(5, Math.min(5000, Number(req.body?.capacity || 100)));
    const hoursFromNow = Math.max(1, Math.min(720, Number(req.body?.starts_in_hours || 6)));
    const startsAt = new Date(Date.now() + hoursFromNow * 3600 * 1000).toISOString();
    const endsAt = new Date(Date.now() + (hoursFromNow + 4) * 3600 * 1000).toISOString();
    const ownedShop = shops.find((s) => s.owner_id === user.id);

    const created: EventItem = {
      id: 'evt_' + crypto.randomBytes(4).toString('hex'),
      title: title.slice(0, 120),
      category,
      description: String(req.body?.description || 'Neighborhood hosted local experience.').slice(0, 500),
      banner_url: safeImageUrl(req.body?.banner_url, ownedShop?.cover_url || IMG.chai),
      organizer_id: user.id,
      organizer_name: ownedShop?.shop_name || profile?.full_name || 'Local Host',
      organizer_verified: Boolean(ownedShop?.is_verified),
      shop_id: ownedShop?.id,
      city: String(req.body?.city || 'New Delhi'),
      district: String(req.body?.district || 'South Delhi'),
      state: String(req.body?.state || 'Delhi'),
      country: 'India',
      locality: String(req.body?.locality || ownedShop?.locality || 'Lajpat Nagar'),
      venue_address: venueAddress,
      distance_km: 0.4,
      starts_at: startsAt,
      ends_at: endsAt,
      is_free: priceRupees === 0,
      status: 'upcoming',
      interested_count: 1,
      is_interested: true,
      capacity: totalQty,
      ticket_types: [
        {
          id: 'tt_' + crypto.randomBytes(3).toString('hex'),
          name: priceRupees === 0 ? 'Free Community RSVP' : 'Standard Entry Pass',
          price_paise: Math.round(priceRupees * 100),
          total_qty: totalQty,
          available_qty: totalQty,
          description: priceRupees === 0 ? 'Complimentary QR pass' : 'Instant confirmed QR pass',
        },
      ],
    };
    eventsStore.unshift(created);
    res.status(201).json({ event: created });
  });

  app.patch('/api/events/:id', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const ev = eventsStore.find((e) => e.id === req.params.id);
    if (!ev) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    const isOwner =
      ev.organizer_id === user.id ||
      shops.some((s) => s.id === ev.shop_id && s.owner_id === user.id);
    if (!isOwner && user.role !== 'merchant') {
      res.status(403).json({ error: 'Only the event organizer can manage this event.' });
      return;
    }
    const allowedStatuses = ['upcoming', 'live', 'paused', 'sales_closed', 'cancelled', 'ended'] as const;
    if (req.body?.status && allowedStatuses.includes(req.body.status)) {
      ev.status = req.body.status;
    }
    res.json({ event: ev });
  });

  app.post('/api/events/:id/rsvp', requireAuth, (req, res) => {
    const ev = eventsStore.find((e) => e.id === req.params.id);
    if (!ev) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    ev.is_interested = !ev.is_interested;
    ev.interested_count += ev.is_interested ? 1 : -1;
    res.json({ is_interested: ev.is_interested, interested_count: ev.interested_count });
  });

  app.post('/api/events/:id/remind', (req, res) => {
    const ev = eventsStore.find((e) => e.id === req.params.id);
    if (!ev) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    notifications.unshift({
      id: 'notif_' + crypto.randomBytes(4).toString('hex'),
      business_id: ev.shop_id || 'biz_verma_electronics',
      shop_name: ev.organizer_name,
      title: `Reminder set: ${ev.title}`,
      body: `We will ping you 30 mins before doors open at ${ev.venue_address}.`,
      time_label: 'Just now',
      badge: 'EVENT',
    });
    res.json({ ok: true, message: 'Event reminder saved.' });
  });

  app.post('/api/events/:id/report', (req, res) => {
    res.json({ ok: true, message: 'Report submitted for safety review.' });
  });

  app.post('/api/events/:id/book', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const profile = profiles.get(user.id);
    const ev = eventsStore.find((e) => e.id === req.params.id);
    if (!ev) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    if (ev.status === 'paused' || ev.status === 'sales_closed' || ev.status === 'cancelled') {
      res.status(400).json({ error: `Ticket booking is unavailable (${ev.status}).` });
      return;
    }
    const simulateFail = Boolean(req.body?.simulate_fail) || String(req.body?.attendee_name || '').trim().toUpperCase() === 'FAIL';
    if (simulateFail) {
      res.status(402).json({ error: 'Payment declined by bank simulator (402). Try UPI or another card.' });
      return;
    }
    const ticketTypeId = String(req.body?.ticket_type_id || ev.ticket_types[0]?.id || '');
    const tier = ev.ticket_types.find((t) => t.id === ticketTypeId) || ev.ticket_types[0];
    if (!tier) {
      res.status(400).json({ error: 'Invalid ticket tier.' });
      return;
    }
    const qty = Math.max(1, Math.min(10, Math.floor(Number(req.body?.quantity || 1))));
    if (tier.available_qty < qty) {
      res.status(400).json({ error: `Only ${tier.available_qty} tickets left in this tier.` });
      return;
    }
    tier.available_qty -= qty;
    const attendee = String(req.body?.attendee_name || profile?.full_name || 'Guest').trim() || 'Guest';
    const tickets = Array.from({ length: qty }, () => {
      const code = 'NBY-' + Math.floor(100000 + Math.random() * 899999);
      return {
        ticket_code: code,
        qr_token: 'qr_' + crypto.randomBytes(6).toString('hex'),
        attendee_name: attendee,
        checked_in: false,
      };
    });
    const booking: EventBooking = {
      id: 'bkg_' + crypto.randomBytes(4).toString('hex'),
      event_id: ev.id,
      event_title: ev.title,
      event_starts_at: ev.starts_at,
      event_venue: ev.venue_address,
      event_city: ev.city,
      banner_url: ev.banner_url,
      ticket_type_id: tier.id,
      ticket_type_name: tier.name,
      quantity: qty,
      unit_price_paise: tier.price_paise,
      total_paise: tier.price_paise * qty,
      payment_method: tier.price_paise === 0 ? 'free' : req.body?.payment_method === 'card' ? 'card' : 'upi',
      status: 'confirmed',
      created_at: 'Just now',
      tickets,
    };
    eventBookingsStore.unshift(booking);
    res.status(201).json({ booking, event: ev });
  });

  app.post('/api/bookings/:id/cancel', requireAuth, (req, res) => {
    const bkg = eventBookingsStore.find((b) => b.id === req.params.id);
    if (!bkg) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    if (bkg.status !== 'cancelled') {
      bkg.status = 'cancelled';
      const ev = eventsStore.find((e) => e.id === bkg.event_id);
      const tier = ev?.ticket_types.find((t) => t.id === bkg.ticket_type_id);
      if (tier) {
        tier.available_qty = Math.min(tier.total_qty, tier.available_qty + bkg.quantity);
      }
    }
    res.json({ booking: bkg });
  });

  app.post('/api/events/:id/scan-qr', requireAuth, (req, res) => {
    const token = String(req.body?.qr_token || '').trim();
    if (!token) {
      res.status(400).json({ error: 'Enter a Ticket Code or QR Token.' });
      return;
    }
    for (const bkg of eventBookingsStore) {
      if (bkg.event_id !== req.params.id || bkg.status === 'cancelled') continue;
      const ticket = bkg.tickets.find(
        (t) =>
          t.qr_token.toLowerCase() === token.toLowerCase() ||
          t.ticket_code.toLowerCase() === token.toLowerCase(),
      );
      if (ticket) {
        if (ticket.checked_in) {
          res.status(409).json({ error: `${ticket.ticket_code} was already checked in (${ticket.checked_in_at || 'earlier'}).` });
          return;
        }
        ticket.checked_in = true;
        ticket.checked_in_at = new Date().toLocaleTimeString();
        res.json({ ok: true, ticket, booking: bkg });
        return;
      }
    }
    res.status(404).json({ error: 'Invalid or cancelled ticket for this event.' });
  });

  // ---- Flash Deals / Big Sales ----
  app.get('/api/deals', (req, res) => {
    const category = String(req.query.category || '').trim();
    const filter = String(req.query.filter || '');
    const q = String(req.query.q || '').trim().toLowerCase();
    const now = Date.now();
    let list = [...flashDealsStore];
    if (category && category !== 'All') {
      list = list.filter((d) => d.category.toLowerCase() === category.toLowerCase());
    }
    if (q) {
      list = list.filter((d) =>
        `${d.title} ${d.shop_name} ${d.category} ${d.description}`.toLowerCase().includes(q),
      );
    }
    if (filter === 'ending_soon') {
      list = list
        .filter((d) => new Date(d.starts_at).getTime() <= now && new Date(d.ends_at).getTime() > now)
        .sort((a, b) => new Date(a.ends_at).getTime() - new Date(b.ends_at).getTime());
    } else if (filter === 'starting_soon') {
      list = list.filter((d) => new Date(d.starts_at).getTime() > now);
    } else if (filter === 'biggest_discount') {
      list = list.sort((a, b) => b.discount_percent - a.discount_percent);
    } else if (filter === 'nearby') {
      list = list.sort((a, b) => a.distance_km - b.distance_km);
    } else if (filter === 'online' || filter === 'in_store' || filter === 'delivery') {
      list = list.filter((d) => d.channel === filter || d.channel === 'all');
    }
    res.json({ server_now_ms: Date.now(), deals: list });
  });

  app.post('/api/deals', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const ownedShop = shops.find((s) => s.owner_id === user.id) || shops[0];
    const title = String(req.body?.title || '').trim();
    if (!title) {
      res.status(400).json({ error: 'Deal title is required.' });
      return;
    }
    const orig = Math.max(10, Number(req.body?.original_price_rupees || 500));
    const deal = Math.max(1, Math.min(orig, Number(req.body?.deal_price_rupees || 350)));
    const discountPct = Math.max(5, Math.min(95, Math.round(((orig - deal) / orig) * 100)));
    const durationHrs = Math.max(1, Math.min(168, Number(req.body?.duration_hours || 6)));

    const created: FlashDeal = {
      id: 'deal_' + crypto.randomBytes(4).toString('hex'),
      shop_id: ownedShop.id,
      shop_name: ownedShop.shop_name,
      shop_avatar: ownedShop.logo_url,
      title: title.slice(0, 120),
      category: String(req.body?.category || ownedShop.category || 'Offers'),
      description: String(req.body?.description || 'Limited neighborhood flash offer.').slice(0, 300),
      discount_percent: discountPct,
      original_price_paise: Math.round(orig * 100),
      deal_price_paise: Math.round(deal * 100),
      promo_code: String(req.body?.promo_code || 'NEARBY' + discountPct).toUpperCase().slice(0, 18),
      channel: req.body?.channel === 'delivery' || req.body?.channel === 'in_store' || req.body?.channel === 'online' ? req.body.channel : 'all',
      starts_at: new Date().toISOString(),
      ends_at: new Date(Date.now() + durationHrs * 3600 * 1000).toISOString(),
      distance_km: ownedShop.distanceKm,
      saved: false,
      banner_url: ownedShop.cover_url,
    };
    flashDealsStore.unshift(created);
    res.status(201).json({ deal: created });
  });

  app.post('/api/deals/:id/save', requireAuth, (req, res) => {
    const deal = flashDealsStore.find((d) => d.id === req.params.id);
    if (!deal) {
      res.status(404).json({ error: 'Deal not found' });
      return;
    }
    deal.saved = !deal.saved;
    res.json({ saved: deal.saved });
  });

  app.post('/api/deals/:id/remind', (req, res) => {
    const deal = flashDealsStore.find((d) => d.id === req.params.id);
    if (!deal) {
      res.status(404).json({ error: 'Deal not found' });
      return;
    }
    notifications.unshift({
      id: 'notif_' + crypto.randomBytes(4).toString('hex'),
      business_id: deal.shop_id,
      shop_name: deal.shop_name,
      title: `Flash Deal Alert: ${deal.discount_percent}% Off`,
      body: `${deal.title} at ${deal.shop_name}`,
      time_label: 'Just now',
      badge: 'SALE',
    });
    res.json({ ok: true });
  });

  // ---- Community Posts, Polls & Threaded Comments ----
  app.get('/api/posts', (req, res) => {
    const feedType = String(req.query.feedType || '').trim();
    const category = String(req.query.category || '').trim();
    let list = [...localPostsStore];
    if (feedType === 'posts') {
      list = list.filter((p) => p.post_type === 'shop_update');
    } else if (feedType === 'community') {
      list = list.filter((p) => p.post_type === 'community' || p.post_type === 'poll');
    }
    if (category && category !== 'All') {
      list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    res.json({ posts: list });
  });

  app.post('/api/posts', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const profile = profiles.get(user.id);
    const ownedShop = shops.find((s) => s.owner_id === user.id);
    const title = String(req.body?.title || '').trim();
    const body = String(req.body?.body || '').trim();
    if (!title && !body) {
      res.status(400).json({ error: 'Write a post headline or update message.' });
      return;
    }
    const postType: LocalPost['post_type'] =
      req.body?.post_type === 'poll'
        ? 'poll'
        : req.body?.post_type === 'shop_update'
          ? 'shop_update'
          : 'community';
    const rawOpts = Array.isArray(req.body?.poll_options) ? req.body.poll_options : [];
    const pollOptions =
      postType === 'poll'
        ? rawOpts
            .map((o: unknown) => String(o || '').trim())
            .filter(Boolean)
            .slice(0, 4)
            .map((label: string, idx: number) => ({
              id: 'opt_' + Date.now() + '_' + idx,
              label,
              votes: 0,
              percentage: 0,
            }))
        : undefined;
    if (postType === 'poll' && (!pollOptions || pollOptions.length < 2)) {
      res.status(400).json({ error: 'Polls require at least 2 options.' });
      return;
    }

    const rawTags = Array.isArray(req.body?.tags)
      ? req.body.tags
      : String(req.body?.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

    const created: LocalPost = {
      id: 'post_' + crypto.randomBytes(4).toString('hex'),
      author_id: user.id,
      author_name: ownedShop?.shop_name || profile?.full_name || 'Nearby Member',
      author_handle: ownedShop?.handle || profile?.handle || 'nearby_user',
      author_avatar: ownedShop?.logo_url || profile?.avatar_url || IMG.logo,
      author_verified: Boolean(ownedShop?.is_verified),
      shop_id: ownedShop?.id,
      locality: ownedShop?.locality || profile?.city || 'Lajpat Nagar',
      post_type: postType,
      category: String(req.body?.category || 'Community'),
      title: (title || body.slice(0, 60)).slice(0, 140),
      body: (body || title).slice(0, 800),
      media_url: req.body?.media_url ? safeImageUrl(req.body.media_url, IMG.verma) : undefined,
      tags: rawTags.slice(0, 5).map((t: string) => (t.startsWith('#') ? t : `#${t}`)),
      likes_count: 0,
      comments_count: 0,
      reposts_count: 0,
      liked: false,
      saved: false,
      reposted: false,
      poll_options: pollOptions,
      voted_option_id: null,
      created_at: 'Just now',
    };
    localPostsStore.unshift(created);
    res.status(201).json({ post: created });
  });

  app.post('/api/posts/:id/like', requireAuth, (req, res) => {
    const post = localPostsStore.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    post.liked = !post.liked;
    post.likes_count += post.liked ? 1 : -1;
    res.json({ liked: post.liked, likes_count: post.likes_count });
  });

  app.post('/api/posts/:id/repost', requireAuth, (req, res) => {
    const post = localPostsStore.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    post.reposted = !post.reposted;
    post.reposts_count += post.reposted ? 1 : -1;
    res.json({ reposted: post.reposted, reposts_count: post.reposts_count });
  });

  app.post('/api/posts/:id/save', requireAuth, (req, res) => {
    const post = localPostsStore.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    post.saved = !post.saved;
    res.json({ saved: post.saved });
  });

  app.post('/api/posts/:id/vote', requireAuth, (req, res) => {
    const post = localPostsStore.find((p) => p.id === req.params.id);
    if (!post || !post.poll_options) {
      res.status(404).json({ error: 'Poll not found' });
      return;
    }
    const optionId = String(req.body?.option_id || '');
    const targetOpt = post.poll_options.find((o) => o.id === optionId);
    if (!targetOpt) {
      res.status(400).json({ error: 'Invalid poll option' });
      return;
    }
    if (post.voted_option_id) {
      const prev = post.poll_options.find((o) => o.id === post.voted_option_id);
      if (prev && prev.votes > 0) prev.votes -= 1;
    }
    targetOpt.votes += 1;
    post.voted_option_id = targetOpt.id;
    const total = post.poll_options.reduce((sum, o) => sum + o.votes, 0) || 1;
    post.poll_options.forEach((o) => {
      o.percentage = Math.round((o.votes / total) * 100);
    });
    res.json({ post });
  });

  app.get('/api/posts/:id/comments', (req, res) => {
    res.json({ comments: postCommentsMap.get(req.params.id) || [] });
  });

  app.post('/api/posts/:id/comments', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const profile = profiles.get(user.id);
    const post = localPostsStore.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    const body = String(req.body?.body || '').trim();
    if (!body) {
      res.status(400).json({ error: 'Comment cannot be empty' });
      return;
    }
    const c: PostComment = {
      id: 'pcmt_' + crypto.randomBytes(4).toString('hex'),
      post_id: post.id,
      author_name: profile?.full_name || 'Neighbor',
      author_handle: profile?.handle || 'nearby_user',
      body: body.slice(0, 400),
      created_at: 'Just now',
    };
    const arr = postCommentsMap.get(post.id) || [];
    arr.unshift(c);
    postCommentsMap.set(post.id, arr);
    post.comments_count = arr.length;
    res.status(201).json({ comment: c, comments_count: post.comments_count });
  });

  // ---- Discoverable Public Profiles & Safety Moderation ----
  app.get('/api/profiles', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const list = publicProfilesStore.filter((p) => {
      if (!q) return true;
      return `${p.full_name} ${p.handle} ${p.locality} ${p.badge_label}`.toLowerCase().includes(q);
    });
    res.json({ profiles: list });
  });

  app.get('/api/profiles/:id', (req, res) => {
    const prof = publicProfilesStore.find((p) => p.id === req.params.id) || publicProfilesStore[0];
    res.json({ profile: prof });
  });

  app.post('/api/profiles/:id/follow', requireAuth, (req, res) => {
    const prof = publicProfilesStore.find((p) => p.id === req.params.id);
    if (!prof) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    if (prof.blocked) {
      res.status(400).json({ error: 'Unblock account before following.' });
      return;
    }
    if (prof.is_private && !prof.following) {
      prof.follow_requested = !prof.follow_requested;
    } else {
      prof.following = !prof.following;
      prof.follow_requested = false;
      prof.followers_count += prof.following ? 1 : -1;
    }
    res.json({ profile: prof });
  });

  app.post('/api/profiles/:id/safety', requireAuth, (req, res) => {
    const prof = publicProfilesStore.find((p) => p.id === req.params.id);
    if (!prof) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const action = String(req.body?.action || '');
    if (action === 'mute') prof.muted = !prof.muted;
    else if (action === 'restrict') prof.restricted = !prof.restricted;
    else if (action === 'block') {
      prof.blocked = !prof.blocked;
      if (prof.blocked) {
        prof.following = false;
        prof.follow_requested = false;
      }
    } else if (action === 'favorite') prof.favorited = !prof.favorited;
    else if (action === 'alerts') prof.alerts_enabled = !prof.alerts_enabled;
    res.json({ profile: prof, message: `Updated ${action} setting.` });
  });

  // ---- Smart Business Shop Details, Live Crowd, Notes, Services & Appointments ----
  app.get('/api/shops/:id/smart', (req, res) => {
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }
    const smart = getOrCreateShopSmart(shop.id);
    const shopAppointments = appointmentsStore.filter((a) => a.shop_id === shop.id);
    res.json({ smart, appointments: shopAppointments });
  });

  app.put('/api/shops/:id/status', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop || (shop.owner_id !== user.id && user.role !== 'merchant')) {
      res.status(403).json({ error: 'Not authorized to update shop live status.' });
      return;
    }
    const smart = getOrCreateShopSmart(shop.id);
    const validStatuses: DetailedShopStatus[] = [
      'auto',
      'open_now',
      'closed',
      'closed_today',
      'temporarily_closed',
      'opening_late',
      'closing_early',
      'lunch_break',
      'busy_right_now',
      'less_busy',
      'fully_booked',
      'holiday',
    ];
    if (req.body?.manual_status && validStatuses.includes(req.body.manual_status)) {
      smart.manual_status = req.body.manual_status;
      if (['closed', 'closed_today', 'temporarily_closed', 'holiday'].includes(smart.manual_status)) {
        shop.status = 'CLOSED';
        shop.is_open_now = false;
      } else if (['busy_right_now', 'fully_booked', 'lunch_break'].includes(smart.manual_status)) {
        shop.status = 'BUSY';
        shop.is_open_now = true;
      } else {
        shop.status = 'OPEN';
        shop.is_open_now = true;
      }
    }
    const validBusy: BusyLevel[] = ['not_busy', 'less_busy', 'moderate_rush', 'very_busy', 'fully_booked'];
    if (req.body?.busy_level && validBusy.includes(req.body.busy_level)) {
      smart.busy_level = req.body.busy_level;
    }
    if (req.body?.reopen_at !== undefined) {
      smart.reopen_at = String(req.body.reopen_at).slice(0, 40);
    }
    if (req.body?.wait_mins !== undefined) {
      smart.wait_mins = Math.max(0, Math.min(180, Number(req.body.wait_mins) || 0));
    }
    res.json({ shop, smart });
  });

  app.put('/api/shops/:id/daily-info', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop || (shop.owner_id !== user.id && user.role !== 'merchant')) {
      res.status(403).json({ error: 'Not authorized to edit daily info.' });
      return;
    }
    const smart = getOrCreateShopSmart(shop.id);
    Object.assign(smart.daily_info, {
      lunch_break: String(req.body?.lunch_break ?? smart.daily_info.lunch_break).slice(0, 80),
      delivery_area: String(req.body?.delivery_area ?? smart.daily_info.delivery_area).slice(0, 120),
      pickup_eta: String(req.body?.pickup_eta ?? smart.daily_info.pickup_eta).slice(0, 80),
      payments: String(req.body?.payments ?? smart.daily_info.payments).slice(0, 120),
      parking: String(req.body?.parking ?? smart.daily_info.parking).slice(0, 120),
      return_policy: String(req.body?.return_policy ?? smart.daily_info.return_policy).slice(0, 120),
      appointments_note: String(req.body?.appointments_note ?? smart.daily_info.appointments_note).slice(0, 120),
      holidays: String(req.body?.holidays ?? smart.daily_info.holidays).slice(0, 80),
    });
    res.json({ smart });
  });

  app.put('/api/shops/:id/entrance', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop || (shop.owner_id !== user.id && user.role !== 'merchant')) {
      res.status(403).json({ error: 'Not authorized to edit entrance details.' });
      return;
    }
    const smart = getOrCreateShopSmart(shop.id);
    Object.assign(smart.entrance_info, {
      wheelchair_accessible:
        req.body?.wheelchair_accessible !== undefined
          ? Boolean(req.body.wheelchair_accessible)
          : smart.entrance_info.wheelchair_accessible,
      building: String(req.body?.building ?? smart.entrance_info.building).slice(0, 80),
      shop_no: String(req.body?.shop_no ?? smart.entrance_info.shop_no).slice(0, 60),
      floor_landmark: String(req.body?.floor_landmark ?? smart.entrance_info.floor_landmark).slice(0, 120),
      entrance_note: String(req.body?.entrance_note ?? smart.entrance_info.entrance_note).slice(0, 160),
      exchange_policy: String(req.body?.exchange_policy ?? smart.entrance_info.exchange_policy).slice(0, 160),
      website: String(req.body?.website ?? smart.entrance_info.website).slice(0, 160),
      instagram: String(req.body?.instagram ?? smart.entrance_info.instagram).slice(0, 60),
    });
    res.json({ smart });
  });

  app.post('/api/shops/:id/save', requireAuth, (req, res) => {
    const smart = getOrCreateShopSmart(req.params.id);
    smart.saved = !smart.saved;
    res.json({ saved: smart.saved });
  });

  app.put('/api/shops/:id/notification-prefs', requireAuth, (req, res) => {
    const smart = getOrCreateShopSmart(req.params.id);
    smart.notification_prefs = {
      offers: req.body?.offers !== undefined ? Boolean(req.body.offers) : smart.notification_prefs.offers,
      updates: req.body?.updates !== undefined ? Boolean(req.body.updates) : smart.notification_prefs.updates,
      live_status:
        req.body?.live_status !== undefined ? Boolean(req.body.live_status) : smart.notification_prefs.live_status,
    };
    res.json({ notification_prefs: smart.notification_prefs });
  });

  app.post('/api/shops/:id/notes', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop || (shop.owner_id !== user.id && user.role !== 'merchant')) {
      res.status(403).json({ error: 'Only the shop owner can publish shop notes.' });
      return;
    }
    const text = String(req.body?.text || '').trim();
    if (!text) {
      res.status(400).json({ error: 'Shop note text is required.' });
      return;
    }
    const smart = getOrCreateShopSmart(shop.id);
    const note: ShopNote = {
      id: 'sn_' + crypto.randomBytes(4).toString('hex'),
      shop_id: shop.id,
      emoji: String(req.body?.emoji || '📢').slice(0, 8),
      text: text.slice(0, 240),
      pinned: Boolean(req.body?.pinned ?? true),
      expires_hours: Math.max(4, Math.min(72, Number(req.body?.expires_hours || 24))),
      created_at: 'Just now',
    };
    smart.notes.unshift(note);
    res.status(201).json({ note, notes: smart.notes });
  });

  app.delete('/api/shops/:id/notes/:noteId', requireAuth, (req, res) => {
    const smart = getOrCreateShopSmart(req.params.id);
    smart.notes = smart.notes.filter((n) => n.id !== req.params.noteId);
    res.json({ notes: smart.notes });
  });

  app.post('/api/shops/:id/updates', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop || (shop.owner_id !== user.id && user.role !== 'merchant')) {
      res.status(403).json({ error: 'Only the shop owner can post live updates.' });
      return;
    }
    const title = String(req.body?.title || '').trim();
    const body = String(req.body?.body || '').trim();
    if (!title && !body) {
      res.status(400).json({ error: 'Update headline or body is required.' });
      return;
    }
    const smart = getOrCreateShopSmart(shop.id);
    const upd: ShopUpdate = {
      id: 'su_' + crypto.randomBytes(4).toString('hex'),
      shop_id: shop.id,
      title: (title || 'Shop Update').slice(0, 100),
      body: (body || title).slice(0, 400),
      badge: String(req.body?.badge || 'UPDATE').toUpperCase().slice(0, 16),
      media_url: req.body?.media_url ? safeImageUrl(req.body.media_url, shop.cover_url) : undefined,
      likes_count: 0,
      liked: false,
      created_at: 'Just now',
    };
    smart.updates.unshift(upd);
    res.status(201).json({ update: upd, updates: smart.updates });
  });

  app.post('/api/shop-updates/:id/like', requireAuth, (req, res) => {
    for (const smart of shopSmartMap.values()) {
      const upd = smart.updates.find((u) => u.id === req.params.id);
      if (upd) {
        upd.liked = !upd.liked;
        upd.likes_count += upd.liked ? 1 : -1;
        res.json({ liked: upd.liked, likes_count: upd.likes_count });
        return;
      }
    }
    res.status(404).json({ error: 'Update not found' });
  });

  app.post('/api/shops/:id/services', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop || (shop.owner_id !== user.id && user.role !== 'merchant')) {
      res.status(403).json({ error: 'Not authorized to add services.' });
      return;
    }
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Service name is required.' });
      return;
    }
    const smart = getOrCreateShopSmart(shop.id);
    const srv: ShopService = {
      id: 'srv_' + crypto.randomBytes(4).toString('hex'),
      shop_id: shop.id,
      name: name.slice(0, 100),
      duration_label: String(req.body?.duration_label || '30 mins').slice(0, 30),
      price_paise: Math.max(0, Math.round(Number(req.body?.price_rupees || 0) * 100)),
      booking_available: true,
    };
    smart.services.push(srv);
    res.status(201).json({ service: srv, services: smart.services });
  });

  app.get('/api/shops/:id/appointments', (req, res) => {
    const list = appointmentsStore.filter((a) => a.shop_id === req.params.id);
    res.json({ appointments: list });
  });

  app.post('/api/shops/:id/appointments', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const profile = profiles.get(user.id);
    const shop = shops.find((s) => s.id === req.params.id);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }
    const serviceName = String(req.body?.service_name || 'Shop Visit & Consultation').trim();
    const dateLabel = String(req.body?.date_label || 'Today').trim();
    const timeSlot = String(req.body?.time_slot || '5:00 PM').trim();
    const apt: Appointment = {
      id: 'apt_' + crypto.randomBytes(4).toString('hex'),
      shop_id: shop.id,
      shop_name: shop.shop_name,
      service_id: req.body?.service_id ? String(req.body.service_id) : undefined,
      service_name: serviceName,
      customer_name: String(req.body?.customer_name || profile?.full_name || 'Customer').slice(0, 80),
      customer_phone: String(req.body?.customer_phone || user.phone || '+91 98100 11223').slice(0, 24),
      date_label: dateLabel,
      time_slot: timeSlot,
      notes: String(req.body?.notes || '').slice(0, 240),
      status: 'pending',
      created_at: 'Just now',
    };
    appointmentsStore.unshift(apt);
    res.status(201).json({ appointment: apt });
  });

  app.patch('/api/appointments/:id', requireAuth, (req, res) => {
    const apt = appointmentsStore.find((a) => a.id === req.params.id);
    if (!apt) {
      res.status(404).json({ error: 'Appointment not found' });
      return;
    }
    const allowed: Appointment['status'][] = ['pending', 'approved', 'completed', 'cancelled'];
    if (req.body?.status && allowed.includes(req.body.status)) {
      apt.status = req.body.status;
    }
    res.json({ appointment: apt });
  });

  app.get('/api/shops/:id/delivery-check', (req, res) => {
    const pincode = String(req.query.pincode || '').trim();
    const shop = shops.find((s) => s.id === req.params.id);
    if (!/^\d{6}$/.test(pincode)) {
      res.status(400).json({ error: 'Enter a valid 6-digit PIN code.' });
      return;
    }
    const serviceablePins = ['110024', '110048', '110001', '110003', '110014', '110017', '110049'];
    const ok = serviceablePins.includes(pincode) || pincode.startsWith('1100');
    res.json({
      pincode,
      serviceable: ok,
      eta: ok ? shop?.delivery_eta || '30 min' : 'Pickup Only',
      message: ok
        ? `Express ${shop?.delivery_eta || '30 min'} delivery available to ${pincode}.`
        : `PIN ${pincode} is outside local delivery zone — 2-hour counter pickup available!`,
    });
  });

  // ---- Privacy Settings, Security Sessions & Data Export ----
  app.get('/api/settings', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    res.json({ settings: getPrivacySettings(user.id) });
  });

  app.put('/api/settings', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const current = getPrivacySettings(user.id);
    for (const key of Object.keys(current) as (keyof UserPrivacySettings)[]) {
      if (typeof req.body?.[key] === 'boolean') {
        current[key] = req.body[key];
      }
    }
    res.json({ settings: current });
  });

  app.get('/api/security/sessions', requireAuth, (_req, res) => {
    res.json({ sessions: securitySessionsStore });
  });

  app.post('/api/security/logout-all', requireAuth, (_req, res) => {
    for (let i = securitySessionsStore.length - 1; i >= 0; i--) {
      if (!securitySessionsStore[i].current) {
        securitySessionsStore.splice(i, 1);
      }
    }
    res.json({ ok: true, sessions: securitySessionsStore });
  });

  app.post('/api/security/change-password', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    const newPassword = String(req.body?.new_password || '');
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    const { hash, salt } = hashPassword(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  app.get('/api/data/export', requireAuth, (req, res) => {
    const user = (req as Request & { authUser: StoredUser }).authUser;
    res.json({
      exported_at: new Date().toISOString(),
      account: sanitizeUserPayload(user),
      privacy_settings: getPrivacySettings(user.id),
      orders: orders.filter((o) => o.user_id === user.id),
      event_bookings: eventBookingsStore,
      loyalty: loyaltyState,
    });
  });

  const httpServer = http.createServer(app);

  // ---- Vite Dev Middleware / Static Prod ----
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (result?.code) {
          const cleanCode = result.code.replace(
            /let\s+wsTransport\s*=\s*createWebSocketModuleRunnerTransport\s*\(\s*\{[\s\S]*?\}\s*\)\s*;/,
            'let wsTransport = { async connect({ onMessage }) { onMessage({ type: "custom", event: "vite:ws:connect", data: {} }); }, disconnect() {}, send() {} };',
          );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.send(cleanCode);
          return;
        }
      } catch {
        // fallback to Vite middleware
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (indexFile.startsWith(distDir + path.sep) && fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).end();
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Nearby server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Nearby server:', err);
  process.exit(1);
});
