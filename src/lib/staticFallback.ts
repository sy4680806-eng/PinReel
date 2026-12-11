import type {
  AnalyticsData,
  AuthSessionResponse,
  ChatMessage,
  Conversation,
  LoyaltyData,
  NotificationItem,
  Order,
  Product,
  Reel,
  ReelComment,
  Review,
  Shop,
  StoryGroup,
} from '../types';
import { ASSETS } from './assets';

// Client-side static store used automatically when hosted on static servers (e.g., GitHub Pages)
// where the Express /api backend is unavailable.
let currentRole: 'personal' | 'merchant' = 'personal';
let loggedIn = true;

const demoProfiles: Record<'personal' | 'merchant', AuthSessionResponse> = {
  personal: {
    user: { id: 'usr_akash', phone: '+91 98100 11223', email: 'akash@nearby.local', role: 'personal' },
    profile: {
      id: 'usr_akash',
      full_name: 'Akash Sharma',
      handle: 'akash_local',
      bio: 'Exploring hidden neighborhood cafes, electronics deals & kirana gems across Lajpat Nagar.',
      city: 'New Delhi',
      address: 'Lajpat Nagar II, New Delhi',
      avatar_url: ASSETS.logo,
      banner_url: ASSETS.verma,
      sticky_note: 'Pick up 750W Mixer at Verma Electronics before 7 PM · Chai stop at Sharma!',
      theme_mode: 'light',
      language: 'English (India)',
    },
    shops: [],
  },
  merchant: {
    user: { id: 'usr_verma', phone: '+91 98110 42190', email: 'verma@nearby.local', role: 'merchant' },
    profile: {
      id: 'usr_verma',
      full_name: 'Rajesh Verma',
      handle: 'verma_electronics',
      bio: 'Owner at Verma Electronics · Trusted home appliances since 2004.',
      city: 'New Delhi',
      address: 'Shop 14, Central Market, Lajpat Nagar II',
      avatar_url: ASSETS.verma,
      banner_url: ASSETS.verma,
      sticky_note: 'Restock 10 BLDC fans by Friday · Diwali 20% offer live till Sunday.',
      theme_mode: 'light',
      language: 'English (India)',
    },
    shops: [],
  },
};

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
    logo_url: ASSETS.verma,
    cover_url: ASSETS.verma,
    description:
      'Authorized neighborhood home appliances, BLDC ceiling fans, mixer grinders & same-day installation across South Delhi.',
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
    logo_url: ASSETS.chai,
    cover_url: ASSETS.chai,
    description:
      'Freshly brewed cardamom kulhad chai, buttered bun maska, and evening samosas served hot since 1998.',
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
    logo_url: ASSETS.freshMart,
    cover_url: ASSETS.freshMart,
    description:
      'Farm-fresh organic produce, cold-pressed oils, whole spices, and daily household staples with 25-min doorstep delivery.',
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
    logo_url: ASSETS.verma,
    cover_url: ASSETS.verma,
    description: 'Handloom kurtas, festive ethnic wear, and custom tailoring in 24 hours.',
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
    image_url: ASSETS.mixer,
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
    image_url: ASSETS.verma,
  },
  {
    id: 'prod_kulhad_combo',
    business_id: 'biz_sharma_chai',
    title: 'Kulhad Chai + Bun Maska Duo',
    category: 'Food & Chai',
    price_paise: 4000,
    stock_qty: 40,
    is_listed: 1,
    show_price: true,
    image_url: ASSETS.chai,
  },
  {
    id: 'prod_mango_crate',
    business_id: 'biz_fresh_mart',
    title: 'Organic Alphonso & Farm Basket',
    category: 'Kirana',
    price_paise: 34900,
    stock_qty: 15,
    is_listed: 1,
    show_price: true,
    image_url: ASSETS.freshMart,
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
    shop_avatar: ASSETS.chai,
    shop_verified: true,
    shop_locality: 'Lajpat Nagar · 300 m',
    format: 'short',
    category: 'Food & Chai',
    title: 'Morning Kulhad Chai & Bun Maska Pour',
    caption: 'Fresh adrak-elaichi chai pouring live till 11 AM! Tap Reserve for ₹40 morning combo.',
    media_url: ASSETS.chai,
    duration_label: '0:24',
    offer_tag: 'OFFER',
    views_count: 4820,
    likes_count: 392,
    comments_count: 1,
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
    shop_avatar: ASSETS.verma,
    shop_verified: true,
    shop_locality: 'Central Market · 450 m',
    format: 'short',
    category: 'Electronics',
    title: 'BLDC Silent Fan Demo + 20% Diwali Drop',
    caption: 'Watch how 28W BLDC cuts your monthly bill in half. 12 units ready in stock!',
    media_url: ASSETS.verma,
    duration_label: '0:38',
    offer_tag: '20% OFF',
    views_count: 3190,
    likes_count: 215,
    comments_count: 1,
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
    shop_avatar: ASSETS.freshMart,
    shop_verified: true,
    shop_locality: 'Ring Road · 620 m',
    format: 'long',
    category: 'Kirana',
    title: '6 AM Farm-to-Kirana Harvest Unpacking',
    caption:
      'Morning organic mangoes, green veggies, and cold-pressed oils just arrived. Free local delivery above ₹299.',
    media_url: ASSETS.freshMart,
    duration_label: '2:15',
    offer_tag: 'FREE DEL',
    views_count: 2740,
    likes_count: 184,
    comments_count: 0,
    liked: false,
    saved: true,
    product_id: 'prod_mango_crate',
    created_at: '6h ago',
  },
];

const stories: StoryGroup[] = [
  {
    id: 'st_verma',
    business_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    shop_handle: 'verma_electronics',
    avatar_url: ASSETS.verma,
    is_business: true,
    has_offer: true,
    locality: 'Lajpat Nagar',
    distance_label: '450 m away',
    segments: [
      {
        id: 'seg_v1',
        media_url: ASSETS.verma,
        title: '20% Off Diwali Sale',
        caption: 'Fresh stock of BLDC fans & 750W mixer grinders just unboxed!',
        badge_type: 'OFFER',
        valid_till: 'Valid till Sunday 9 PM',
        music_track: 'Kishore Kumar · Roop Tera Mastana',
      },
      {
        id: 'seg_v2',
        media_url: ASSETS.mixer,
        title: 'Live Grinder Demo',
        caption: 'Come test our 750W stainless steel jars in-store or reserve online.',
        badge_type: 'OFFER',
        valid_till: '8 pieces left',
      },
    ],
  },
  {
    id: 'st_chai',
    business_id: 'biz_sharma_chai',
    shop_name: 'Sharma Chai',
    shop_handle: 'sharma_kulhad_chai',
    avatar_url: ASSETS.chai,
    is_business: true,
    has_offer: true,
    locality: 'Block C',
    distance_label: '300 m away',
    segments: [
      {
        id: 'seg_c1',
        media_url: ASSETS.chai,
        title: 'Morning Kulhad Combo',
        caption: 'Hot masala kulhad chai + toasted bun maska for ₹40 till 11 AM!',
        badge_type: 'OFFER',
        valid_till: 'Today till 11:00 AM',
      },
    ],
  },
  {
    id: 'st_fresh',
    business_id: 'biz_fresh_mart',
    shop_name: 'Fresh Mart',
    shop_handle: 'freshmart_lajpat',
    avatar_url: ASSETS.freshMart,
    is_business: true,
    has_offer: true,
    locality: 'Ring Road',
    distance_label: '620 m away',
    segments: [
      {
        id: 'seg_f1',
        media_url: ASSETS.freshMart,
        title: 'Fresh Morning Harvest',
        caption: 'Free 25-min delivery on baskets above ₹299 across Lajpat Nagar.',
        badge_type: 'UPDATE',
        valid_till: 'Open till 10:30 PM',
      },
    ],
  },
];

const commentsMap = new Map<string, ReelComment[]>([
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
]);

const orders: Order[] = [
  {
    id: 'ord_9421',
    business_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    user_id: 'usr_akash',
    customer_name: 'Akash Sharma',
    product_id: 'prod_mixer_750',
    product_title: '750W Heavy Duty Mixer Grinder',
    product_image: ASSETS.mixer,
    quantity: 1,
    unit_price_paise: 329900,
    total_paise: 329900,
    fulfillment_mode: 'hold',
    payment_method: 'pay_at_shop',
    status: 'Confirmed',
    pickup_code: 'NRB-482',
    created_at: '14 mins ago',
  },
];

const loyalty: LoyaltyData = {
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
  ],
  regulars: [
    { id: 'reg_1', name: 'Akash Sharma', visits: 12, last_visit: 'Today' },
    { id: 'reg_2', name: 'Priya Nair', visits: 9, last_visit: '2 days ago' },
  ],
};

const conversations: Conversation[] = [
  {
    id: 'conv_verma',
    business_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    shop_avatar: ASSETS.verma,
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
      image_url: ASSETS.mixer,
    },
  },
];

const messagesMap = new Map<string, ChatMessage[]>([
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
        body: 'Yes! 8 pieces of the 750W mixer are ready at the counter.',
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
];

const analytics: AnalyticsData = {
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
      media_url: ASSETS.verma,
      tag: 'Short Reel',
    },
  ],
};

function currentSessionPayload(): AuthSessionResponse {
  const base = demoProfiles[currentRole];
  return {
    ...base,
    shops: shops.filter((s) => s.owner_id === base.user.id),
  };
}

export function handleStaticFallback<T>(method: string, path: string, body?: unknown): T {
  const [cleanPath, queryStr] = path.split('?');
  const params = new URLSearchParams(queryStr || '');
  const data = (body || {}) as Record<string, unknown>;

  if (cleanPath === '/api/auth/me') {
    if (!loggedIn) throw new Error('Not authenticated');
    return currentSessionPayload() as T;
  }
  if (cleanPath === '/api/auth/demo') {
    currentRole = data.role === 'merchant' ? 'merchant' : 'personal';
    loggedIn = true;
    return currentSessionPayload() as T;
  }
  if (cleanPath === '/api/auth/otp/request') {
    return { ok: true, dev_otp: '123456', message: 'Verification code sent.' } as T;
  }
  if (cleanPath === '/api/auth/otp/verify' || cleanPath === '/api/auth/register' || cleanPath === '/api/auth/login') {
    currentRole = data.role === 'merchant' ? 'merchant' : 'personal';
    loggedIn = true;
    return { ...currentSessionPayload(), isNew: cleanPath !== '/api/auth/login' } as T;
  }
  if (cleanPath === '/api/auth/logout' || (cleanPath === '/api/auth/me' && method === 'DELETE')) {
    loggedIn = false;
    return { ok: true } as T;
  }
  if (cleanPath === '/api/profiles/me' && method === 'PUT') {
    const sess = demoProfiles[currentRole];
    sess.profile = {
      ...sess.profile,
      full_name: typeof data.full_name === 'string' ? data.full_name : sess.profile.full_name,
      handle: typeof data.handle === 'string' ? data.handle : sess.profile.handle,
      bio: typeof data.bio === 'string' ? data.bio : sess.profile.bio,
      address: typeof data.address === 'string' ? data.address : sess.profile.address,
      avatar_url: typeof data.avatar_url === 'string' ? data.avatar_url : sess.profile.avatar_url,
      banner_url: typeof data.banner_url === 'string' ? data.banner_url : sess.profile.banner_url,
      sticky_note: typeof data.sticky_note === 'string' ? data.sticky_note : sess.profile.sticky_note,
    };
    return currentSessionPayload() as T;
  }
  if (cleanPath === '/api/uploads') {
    return { url: String(data.dataUrl || ASSETS.verma) } as T;
  }
  if (cleanPath === '/api/shops' && method === 'GET') {
    const category = params.get('category') || 'All';
    const list = shops.filter((s) => {
      if (category === 'All' || category === 'All Businesses') return true;
      if (category === 'Live Offers Only') return Boolean(s.liveOffer);
      return s.category === category;
    });
    return { shops: list } as T;
  }
  if (cleanPath === '/api/shops' && method === 'POST') {
    const shop: Shop = {
      id: 'biz_' + Date.now(),
      owner_id: demoProfiles[currentRole].user.id,
      shop_name: String(data.shop_name || 'New Local Shop'),
      handle: 'new_local_shop',
      category: String(data.category || 'Electronics'),
      address: String(data.address || 'Lajpat Nagar, Delhi'),
      locality: String(data.locality || 'Lajpat Nagar'),
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.568,
      lng: 77.243,
      pin_x: 52,
      pin_y: 48,
      distanceKm: 0.4,
      opening_hours: '10:00 AM – 9:30 PM',
      weekly_off: 'Open All Days',
      phone: '+91 98100 00000',
      is_open_now: true,
      status: 'OPEN',
      delivery_enabled: true,
      delivery_eta: '30 min',
      is_verified: true,
      avg_rating: 5.0,
      review_count: 1,
      follower_count: 1,
      logo_url: ASSETS.verma,
      cover_url: ASSETS.verma,
      description: 'Newly pinned neighborhood business on Nearby.',
      liveOffer: null,
    };
    shops.unshift(shop);
    return { shop } as T;
  }
  const shopMatch = /^\/api\/shops\/([^/]+)$/.exec(cleanPath);
  if (shopMatch && method === 'GET') {
    const shop = shops.find((s) => s.id === shopMatch[1]) || shops[0];
    return {
      shop,
      products: products.filter((p) => p.business_id === shop.id),
      reviews: reviews.filter((r) => r.business_id === shop.id),
      reels: reels.filter((r) => r.business_id === shop.id),
    } as T;
  }
  if (shopMatch && method === 'PATCH') {
    const shop = shops.find((s) => s.id === shopMatch[1]) || shops[0];
    if (typeof data.status === 'string') {
      shop.status = data.status as Shop['status'];
      shop.is_open_now = shop.status !== 'CLOSED';
    }
    if (typeof data.delivery_enabled === 'boolean') shop.delivery_enabled = data.delivery_enabled;
    return { shop } as T;
  }
  const followMatch = /^\/api\/shops\/([^/]+)\/follow$/.exec(cleanPath);
  if (followMatch) {
    const shop = shops.find((s) => s.id === followMatch[1]) || shops[0];
    shop.following = !shop.following;
    shop.follower_count += shop.following ? 1 : -1;
    return { following: shop.following, follower_count: shop.follower_count } as T;
  }
  const prodAddMatch = /^\/api\/shops\/([^/]+)\/products$/.exec(cleanPath);
  if (prodAddMatch) {
    const p: Product = {
      id: 'prod_' + Date.now(),
      business_id: prodAddMatch[1],
      title: String(data.title || 'New Item'),
      category: 'General',
      price_paise: Number(data.price_paise || 10000),
      stock_qty: Number(data.stock_qty || 10),
      is_listed: 1,
      show_price: true,
      image_url: ASSETS.mixer,
    };
    products.unshift(p);
    return { product: p } as T;
  }
  const prodPatchMatch = /^\/api\/products\/([^/]+)$/.exec(cleanPath);
  if (prodPatchMatch) {
    const p = products.find((x) => x.id === prodPatchMatch[1]) || products[0];
    if (typeof data.is_listed === 'number') p.is_listed = data.is_listed;
    if (typeof data.show_price === 'boolean') p.show_price = data.show_price;
    return { product: p } as T;
  }
  const revAddMatch = /^\/api\/shops\/([^/]+)\/reviews$/.exec(cleanPath);
  if (revAddMatch) {
    const shop = shops.find((s) => s.id === revAddMatch[1]) || shops[0];
    const r: Review = {
      id: 'rev_' + Date.now(),
      business_id: shop.id,
      user_id: 'usr_akash',
      author_name: demoProfiles[currentRole].profile.full_name,
      author_handle: demoProfiles[currentRole].profile.handle,
      rating: Number(data.rating || 5),
      body: String(data.body || ''),
      verified_visit: true,
      created_at: 'Just now',
    };
    reviews.unshift(r);
    shop.review_count += 1;
    return { review: r, shop } as T;
  }
  if (/^\/api\/shops\/[^/]+\/analytics$/.test(cleanPath)) return analytics as T;
  if (/^\/api\/shops\/[^/]+\/boost$/.test(cleanPath)) {
    analytics.boost_active = {
      radius_km: Number(data.radius_km || 5),
      plan_label: String(data.plan_label || '₹199 · 3d'),
      expires_label: `Active across ${Number(data.radius_km || 5)} km radius`,
    };
    return analytics as T;
  }
  if (cleanPath === '/api/reels' && method === 'GET') {
    const cat = params.get('category') || 'All';
    return { reels: cat === 'All' ? reels : reels.filter((r) => r.category === cat) } as T;
  }
  if (cleanPath === '/api/reels' && method === 'POST') {
    const reel: Reel = {
      id: 'reel_' + Date.now(),
      business_id: shops[0].id,
      shop_name: shops[0].shop_name,
      shop_handle: shops[0].handle,
      shop_avatar: shops[0].logo_url,
      shop_verified: true,
      shop_locality: 'Lajpat Nagar · 450 m',
      format: data.format === 'long' ? 'long' : 'short',
      category: shops[0].category,
      title: String(data.title || 'New Neighborhood Reel'),
      caption: String(data.caption || ''),
      media_url: String(data.media_url || ASSETS.verma),
      duration_label: '0:25',
      offer_tag: String(data.offer_tag || 'NEW'),
      views_count: 1,
      likes_count: 0,
      comments_count: 0,
      created_at: 'Just now',
    };
    reels.unshift(reel);
    return { reel } as T;
  }
  const likeMatch = /^\/api\/reels\/([^/]+)\/like$/.exec(cleanPath);
  if (likeMatch) {
    const r = reels.find((x) => x.id === likeMatch[1]) || reels[0];
    r.liked = !r.liked;
    r.likes_count += r.liked ? 1 : -1;
    return { liked: r.liked, likes_count: r.likes_count } as T;
  }
  const saveMatch = /^\/api\/reels\/([^/]+)\/save$/.exec(cleanPath);
  if (saveMatch) {
    const r = reels.find((x) => x.id === saveMatch[1]) || reels[0];
    r.saved = !r.saved;
    return { saved: r.saved } as T;
  }
  const cmtMatch = /^\/api\/reels\/([^/]+)\/comments$/.exec(cleanPath);
  if (cmtMatch && method === 'GET') return { comments: commentsMap.get(cmtMatch[1]) || [] } as T;
  if (cmtMatch && method === 'POST') {
    const c: ReelComment = {
      id: 'cmt_' + Date.now(),
      reel_id: cmtMatch[1],
      author_name: demoProfiles[currentRole].profile.full_name,
      author_handle: demoProfiles[currentRole].profile.handle,
      body: String(data.body || ''),
      created_at: 'Just now',
    };
    const arr = commentsMap.get(cmtMatch[1]) || [];
    arr.unshift(c);
    commentsMap.set(cmtMatch[1], arr);
    return { comment: c, comments_count: arr.length } as T;
  }
  if (cleanPath === '/api/stories' && method === 'GET') return { stories } as T;
  if (cleanPath === '/api/stories' && method === 'POST') {
    stories[0].segments.unshift({
      id: 'seg_' + Date.now(),
      media_url: String(data.media_url || ASSETS.verma),
      title: String(data.title || 'Flash Offer'),
      caption: String(data.caption || ''),
      badge_type: data.badge_type === 'CLOSED' ? 'CLOSED' : 'OFFER',
      valid_till: String(data.valid_till || '24 hours'),
    });
    return { story: stories[0] } as T;
  }
  if (cleanPath === '/api/orders' && method === 'GET') return { orders } as T;
  if (cleanPath === '/api/orders' && method === 'POST') {
    const p = products.find((x) => x.id === data.product_id) || products[0];
    const ord: Order = {
      id: 'ord_' + Math.floor(1000 + Math.random() * 9000),
      business_id: String(data.business_id || p.business_id),
      shop_name: shops[0].shop_name,
      user_id: 'usr_akash',
      customer_name: demoProfiles[currentRole].profile.full_name,
      product_id: p.id,
      product_title: p.title,
      product_image: p.image_url,
      quantity: Number(data.quantity || 1),
      unit_price_paise: p.price_paise,
      total_paise: p.price_paise * Number(data.quantity || 1),
      fulfillment_mode: data.fulfillment_mode === 'delivery' ? 'delivery' : 'hold',
      payment_method: 'pay_at_shop',
      status: 'Confirmed',
      pickup_code: 'NRB-' + Math.floor(100 + Math.random() * 900),
      created_at: 'Just now',
    };
    orders.unshift(ord);
    return { order: ord } as T;
  }
  const ordPatch = /^\/api\/orders\/([^/]+)\/status$/.exec(cleanPath);
  if (ordPatch) {
    const ord = orders.find((o) => o.id === ordPatch[1]) || orders[0];
    ord.status = 'Ready for Pickup';
    return { order: ord } as T;
  }
  if (cleanPath === '/api/loyalty') return loyalty as T;
  const redeemMatch = /^\/api\/loyalty\/redeem\/([^/]+)$/.exec(cleanPath);
  if (redeemMatch) {
    const cpn = loyalty.coupons.find((c) => c.id === redeemMatch[1]) || loyalty.coupons[0];
    cpn.is_used = true;
    return { coupon: cpn, loyalty } as T;
  }
  if (cleanPath === '/api/loyalty/issue') {
    const created = {
      id: 'cpn_' + Date.now(),
      business_id: shops[0].id,
      shop_name: shops[0].shop_name,
      code: 'VIP250',
      title: `${String(data.reward_label || '₹150 Off')} Regular Reward`,
      discount_label: String(data.reward_label || '₹150 OFF').toUpperCase(),
      valid_until: 'Valid 14 days',
      is_used: false,
    };
    loyalty.coupons.unshift(created);
    return { coupon: created, loyalty } as T;
  }
  if (cleanPath === '/api/conversations' && method === 'GET') return { conversations } as T;
  if (cleanPath === '/api/conversations' && method === 'POST') return { conversation: conversations[0] } as T;
  const msgMatch = /^\/api\/conversations\/([^/]+)\/messages$/.exec(cleanPath);
  if (msgMatch && method === 'GET') return { messages: messagesMap.get(msgMatch[1]) || [] } as T;
  if (msgMatch && method === 'POST') {
    const msg: ChatMessage = {
      id: 'msg_' + Date.now(),
      conversation_id: msgMatch[1],
      sender_role: 'customer',
      sender_name: demoProfiles[currentRole].profile.full_name,
      body: String(data.body || ''),
      created_at: 'Just now',
    };
    const reply: ChatMessage = {
      id: 'msg_r_' + Date.now(),
      conversation_id: msgMatch[1],
      sender_role: 'business',
      sender_name: 'Verma Electronics',
      body: 'Thanks for messaging! Yes, it is in stock and ready for 2-hour pickup or 30-min delivery.',
      created_at: 'Just now',
    };
    const arr = messagesMap.get(msgMatch[1]) || [];
    arr.push(msg, reply);
    messagesMap.set(msgMatch[1], arr);
    return { message: msg, reply } as T;
  }
  if (cleanPath === '/api/notifications') return { notifications } as T;
  return { ok: true } as T;
}
