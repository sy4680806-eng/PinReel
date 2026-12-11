import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AnalyticsData,
  AuthUser,
  ChatMessage,
  Conversation,
  Coupon,
  LoyaltyData,
  NotificationItem,
  Offer,
  Order,
  Product,
  Reel,
  ReelComment,
  Review,
  Shop,
  StoryGroup,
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

  const httpServer = http.createServer(app);

  // ---- Vite Dev Middleware / Static Prod ----
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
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
