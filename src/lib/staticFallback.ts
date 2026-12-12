import type {
  AnalyticsData,
  Appointment,
  AuthSessionResponse,
  BusyLevel,
  ChatMessage,
  Conversation,
  DetailedShopStatus,
  EventBooking,
  EventItem,
  FlashDeal,
  LocalPost,
  LoyaltyData,
  NotificationItem,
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

const nowMs = Date.now();
const eventsStore: EventItem[] = [
  {
    id: 'evt_lajpat_fest',
    title: 'Lajpat Night Food & Indie Music Fair',
    category: 'Music & Food',
    description:
      'Live acoustic bands, 18 neighborhood street food stalls, handmade crafts, and midnight kulhad chai counters at Central Market Plaza.',
    banner_url: ASSETS.chai,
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
    banner_url: ASSETS.verma,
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
    description: 'Direct-from-farm seasonal greens, cold-pressed mustard oil tasting & terrace gardening starter kits.',
    banner_url: ASSETS.freshMart,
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
];

const eventBookingsStore: EventBooking[] = [
  {
    id: 'bkg_seed_1',
    event_id: 'evt_lajpat_fest',
    event_title: 'Lajpat Night Food & Indie Music Fair',
    event_starts_at: eventsStore[0].starts_at,
    event_venue: eventsStore[0].venue_address,
    event_city: eventsStore[0].city,
    banner_url: ASSETS.chai,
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
    shop_avatar: ASSETS.verma,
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
    banner_url: ASSETS.mixer,
  },
  {
    id: 'deal_chai_evening',
    shop_id: 'biz_sharma_chai',
    shop_name: 'Sharma Chai & Snacks',
    shop_avatar: ASSETS.chai,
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
    banner_url: ASSETS.chai,
  },
];

const localPostsStore: LocalPost[] = [
  {
    id: 'post_1',
    author_id: 'usr_verma',
    author_name: 'Rajesh Verma',
    author_handle: 'verma_electronics',
    author_avatar: ASSETS.verma,
    author_verified: true,
    shop_id: 'biz_verma_electronics',
    locality: 'Lajpat Nagar',
    post_type: 'shop_update',
    category: 'Electronics',
    title: 'Fresh BLDC Ceiling Fan Shipment Just Unloaded!',
    body: 'We just restocked 40 matte-black and ivory silent BLDC fans with remote timers. Drop by Central Market or tap Reserve.',
    media_url: ASSETS.verma,
    tags: ['#LajpatNagar', '#BLDC', '#LocalStock'],
    likes_count: 94,
    comments_count: 1,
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
    author_avatar: ASSETS.chai,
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
        body: 'Do you also provide same-day electrician installation?',
        created_at: '18 mins ago',
      },
    ],
  ],
]);

const publicProfilesStore: PublicProfile[] = [
  {
    id: 'usr_verma',
    full_name: 'Rajesh Verma',
    handle: 'verma_electronics',
    bio: 'Second-generation appliance specialist in Central Market. Sharing live stock demos & repair tips.',
    city: 'New Delhi',
    locality: 'Lajpat Nagar II',
    avatar_url: ASSETS.verma,
    banner_url: ASSETS.verma,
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
    reels: reels.slice(0, 2),
    reviews: reviews.slice(0, 1),
    collections: [{ id: 'col_v1', title: 'Top Kitchen Mixers', count: 8, cover_url: ASSETS.mixer }],
  },
  {
    id: 'usr_anita',
    full_name: 'Anita Sharma',
    handle: 'anita_lajpat',
    bio: 'Neighborhood foodie, weekend organic market regular & trusted South Delhi shop reviewer.',
    city: 'New Delhi',
    locality: 'Lajpat Nagar II',
    avatar_url: ASSETS.chai,
    banner_url: ASSETS.freshMart,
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
    reviews: reviews.slice(0, 1),
    collections: [{ id: 'col_a1', title: 'Best Chai Stops', count: 11, cover_url: ASSETS.chai }],
  },
  {
    id: 'usr_kabir',
    full_name: 'Kabir Malhotra',
    handle: 'kabir_frames',
    bio: 'Private neighborhood creator curating hidden tailors & quiet coffee corners.',
    city: 'New Delhi',
    locality: 'Amar Colony',
    avatar_url: ASSETS.mapBg,
    banner_url: ASSETS.chai,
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
    reels: [],
    reviews: [],
    collections: [{ id: 'col_k1', title: 'Tailors & Boutiques', count: 4, cover_url: ASSETS.verma }],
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
    notification_prefs: { offers: true, updates: true, live_status: false },
    daily_info: {
      lunch_break: '2:00 PM – 2:45 PM',
      delivery_area: 'Up to 3 km around Lajpat Nagar & Amar Colony',
      pickup_eta: '15–20 mins counter hold',
      payments: 'UPI, Cash, RuPay / Visa Cards',
      parking: '2-wheeler bay & Central Market parking 50m away',
      return_policy: '7-day unopened box exchange with bill',
      appointments_note: 'Walk-ins welcome · Priority counter slots via booking',
      holidays: shop?.weekly_off || 'Open All Days',
    },
    entrance_info: {
      wheelchair_accessible: true,
      building: 'Central Market Arcade',
      shop_no: 'Shop 14, Ground Floor',
      floor_landmark: 'Ground Floor · Opposite HDFC ATM',
      entrance_note: 'Step-free ramp on right side of main gate',
      exchange_policy: 'Instant replacement within 7 days on defects',
      website: 'https://nearby.local/shop/' + (shop?.handle || shopId),
      instagram: '@' + (shop?.handle || 'nearby_shop'),
    },
    notes: [
      {
        id: 'sn_' + shopId + '_1',
        shop_id: shopId,
        emoji: '⚡',
        text: 'Today Note: Fresh stock available for 2-hour pickup or 30-min local delivery!',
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
        body: 'Popular items freshly replenished for pickup or local delivery.',
        badge: 'LIVE STOCK',
        media_url: shop?.cover_url || ASSETS.verma,
        likes_count: 24,
        liked: false,
        created_at: '1h ago',
      },
    ],
    services: [
      {
        id: 'srv_' + shopId + '_1',
        shop_id: shopId,
        name: 'Priority Counter Consult & Demo',
        duration_label: '20 mins',
        price_paise: 19900,
        booking_available: true,
      },
    ],
    photos: [shop?.cover_url || ASSETS.verma, ASSETS.mixer, ASSETS.freshMart, ASSETS.chai],
  };
  shopSmartMap.set(shopId, created);
  return created;
}

const appointmentsStore: Appointment[] = [
  {
    id: 'apt_101',
    shop_id: 'biz_verma_electronics',
    shop_name: 'Verma Electronics',
    service_name: 'Priority Counter Consult & Demo',
    customer_name: 'Priya Nair',
    customer_phone: '+91 98112 34509',
    date_label: 'Today',
    time_slot: '5:30 PM',
    status: 'pending',
    created_at: '30 mins ago',
  },
];

const privacySettings: UserPrivacySettings = {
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

const securitySessions: SecuritySession[] = [
  { id: 'sess_current', device: 'Chrome Mobile / Nearby PWA', location: 'New Delhi, IN', last_active: 'Active now', current: true },
  { id: 'sess_laptop', device: 'Desktop Browser · Windows', location: 'South Delhi, IN', last_active: 'Yesterday, 8:40 PM', current: false },
];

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

  // ---- Events & Tickets ----
  if (cleanPath === '/api/events/my-tickets' && method === 'GET') {
    const tab = params.get('tab') || 'upcoming';
    const list = eventBookingsStore.filter((b) => {
      if (tab === 'cancelled') return b.status === 'cancelled';
      if (b.status === 'cancelled') return false;
      if (tab === 'past') return new Date(b.event_starts_at).getTime() < Date.now() - 6 * 3600 * 1000;
      return true;
    });
    return { bookings: list } as T;
  }
  if (cleanPath === '/api/events' && method === 'GET') {
    const q = (params.get('q') || '').trim().toLowerCase();
    const cat = params.get('category') || '';
    const radius = Number(params.get('radius_km') || 0);
    const price = params.get('price_filter') || '';
    const list = eventsStore.filter((ev) => {
      if (cat && cat !== 'All' && ev.category.toLowerCase() !== cat.toLowerCase()) return false;
      if (radius > 0 && ev.distance_km > radius) return false;
      if (price === 'free' && !ev.is_free) return false;
      if (price === 'paid' && ev.is_free) return false;
      if (q && !`${ev.title} ${ev.category} ${ev.locality} ${ev.organizer_name}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return { server_now_ms: Date.now(), events: list } as T;
  }
  if (cleanPath === '/api/events' && method === 'POST') {
    const ev: EventItem = {
      id: 'evt_' + Date.now(),
      title: String(data.title || 'Community Meetup'),
      category: String(data.category || 'Community'),
      description: String(data.description || 'Neighborhood local experience.'),
      banner_url: String(data.banner_url || ASSETS.chai),
      organizer_id: demoProfiles[currentRole].user.id,
      organizer_name: demoProfiles[currentRole].profile.full_name,
      organizer_verified: currentRole === 'merchant',
      shop_id: currentRole === 'merchant' ? 'biz_verma_electronics' : undefined,
      city: String(data.city || 'New Delhi'),
      district: String(data.district || 'South Delhi'),
      state: String(data.state || 'Delhi'),
      country: 'India',
      locality: String(data.locality || 'Lajpat Nagar'),
      venue_address: String(data.venue_address || 'Central Market Plaza'),
      distance_km: 0.4,
      starts_at: new Date(Date.now() + Number(data.starts_in_hours || 6) * 3600 * 1000).toISOString(),
      ends_at: new Date(Date.now() + (Number(data.starts_in_hours || 6) + 4) * 3600 * 1000).toISOString(),
      is_free: Number(data.price_rupees || 0) === 0,
      status: 'upcoming',
      interested_count: 1,
      is_interested: true,
      capacity: Number(data.capacity || 100),
      ticket_types: [
        {
          id: 'tt_' + Date.now(),
          name: Number(data.price_rupees || 0) === 0 ? 'Free Community RSVP' : 'Standard Entry Pass',
          price_paise: Math.round(Number(data.price_rupees || 0) * 100),
          total_qty: Number(data.capacity || 100),
          available_qty: Number(data.capacity || 100),
        },
      ],
    };
    eventsStore.unshift(ev);
    return { event: ev } as T;
  }
  const evtPatchMatch = /^\/api\/events\/([^/]+)$/.exec(cleanPath);
  if (evtPatchMatch && method === 'PATCH') {
    const ev = eventsStore.find((e) => e.id === evtPatchMatch[1]) || eventsStore[0];
    if (data.status) ev.status = data.status as EventItem['status'];
    return { event: ev } as T;
  }
  const evtRsvpMatch = /^\/api\/events\/([^/]+)\/rsvp$/.exec(cleanPath);
  if (evtRsvpMatch) {
    const ev = eventsStore.find((e) => e.id === evtRsvpMatch[1]) || eventsStore[0];
    ev.is_interested = !ev.is_interested;
    ev.interested_count += ev.is_interested ? 1 : -1;
    return { is_interested: ev.is_interested, interested_count: ev.interested_count } as T;
  }
  const evtBookMatch = /^\/api\/events\/([^/]+)\/book$/.exec(cleanPath);
  if (evtBookMatch) {
    const ev = eventsStore.find((e) => e.id === evtBookMatch[1]) || eventsStore[0];
    if (String(data.attendee_name || '').trim().toUpperCase() === 'FAIL') {
      throw new Error('Payment declined by bank simulator (402).');
    }
    const tier = ev.ticket_types.find((t) => t.id === data.ticket_type_id) || ev.ticket_types[0];
    const qty = Math.max(1, Number(data.quantity || 1));
    tier.available_qty = Math.max(0, tier.available_qty - qty);
    const booking: EventBooking = {
      id: 'bkg_' + Date.now(),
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
      payment_method: tier.price_paise === 0 ? 'free' : 'upi',
      status: 'confirmed',
      created_at: 'Just now',
      tickets: Array.from({ length: qty }, () => ({
        ticket_code: 'NBY-' + Math.floor(100000 + Math.random() * 899999),
        qr_token: 'qr_' + Math.random().toString(36).slice(2, 10),
        attendee_name: String(data.attendee_name || 'Guest'),
        checked_in: false,
      })),
    };
    eventBookingsStore.unshift(booking);
    return { booking, event: ev } as T;
  }
  const bkgCancelMatch = /^\/api\/bookings\/([^/]+)\/cancel$/.exec(cleanPath);
  if (bkgCancelMatch) {
    const bkg = eventBookingsStore.find((b) => b.id === bkgCancelMatch[1]) || eventBookingsStore[0];
    bkg.status = 'cancelled';
    return { booking: bkg } as T;
  }
  const qrMatch = /^\/api\/events\/([^/]+)\/scan-qr$/.exec(cleanPath);
  if (qrMatch) {
    const token = String(data.qr_token || '').trim().toLowerCase();
    for (const bkg of eventBookingsStore) {
      if (bkg.event_id !== qrMatch[1] || bkg.status === 'cancelled') continue;
      const t = bkg.tickets.find((x) => x.qr_token.toLowerCase() === token || x.ticket_code.toLowerCase() === token);
      if (t) {
        t.checked_in = true;
        t.checked_in_at = new Date().toLocaleTimeString();
        return { ok: true, ticket: t, booking: bkg } as T;
      }
    }
    throw new Error('Ticket code not found for this event.');
  }

  // ---- Deals ----
  if (cleanPath === '/api/deals' && method === 'GET') {
    return { server_now_ms: Date.now(), deals: flashDealsStore } as T;
  }
  if (cleanPath === '/api/deals' && method === 'POST') {
    const orig = Number(data.original_price_rupees || 500);
    const deal = Number(data.deal_price_rupees || 350);
    const created: FlashDeal = {
      id: 'deal_' + Date.now(),
      shop_id: 'biz_verma_electronics',
      shop_name: 'Verma Electronics',
      shop_avatar: ASSETS.verma,
      title: String(data.title || 'Flash Deal'),
      category: String(data.category || 'Electronics'),
      description: String(data.description || 'Neighborhood flash discount.'),
      discount_percent: Math.max(5, Math.round(((orig - deal) / orig) * 100)),
      original_price_paise: Math.round(orig * 100),
      deal_price_paise: Math.round(deal * 100),
      promo_code: String(data.promo_code || 'FLASH20').toUpperCase(),
      channel: 'all',
      starts_at: new Date().toISOString(),
      ends_at: new Date(Date.now() + Number(data.duration_hours || 6) * 3600 * 1000).toISOString(),
      distance_km: 0.45,
      saved: false,
      banner_url: ASSETS.verma,
    };
    flashDealsStore.unshift(created);
    return { deal: created } as T;
  }
  const dealSaveMatch = /^\/api\/deals\/([^/]+)\/save$/.exec(cleanPath);
  if (dealSaveMatch) {
    const d = flashDealsStore.find((x) => x.id === dealSaveMatch[1]) || flashDealsStore[0];
    d.saved = !d.saved;
    return { saved: d.saved } as T;
  }

  // ---- Posts & Polls ----
  if (cleanPath === '/api/posts' && method === 'GET') {
    const ft = params.get('feedType') || '';
    let list = [...localPostsStore];
    if (ft === 'posts') list = list.filter((p) => p.post_type === 'shop_update');
    if (ft === 'community') list = list.filter((p) => p.post_type === 'community' || p.post_type === 'poll');
    return { posts: list } as T;
  }
  if (cleanPath === '/api/posts' && method === 'POST') {
    const postType = (data.post_type as LocalPost['post_type']) || 'community';
    const rawOpts = Array.isArray(data.poll_options) ? data.poll_options : [];
    const created: LocalPost = {
      id: 'post_' + Date.now(),
      author_id: demoProfiles[currentRole].user.id,
      author_name: demoProfiles[currentRole].profile.full_name,
      author_handle: demoProfiles[currentRole].profile.handle,
      author_avatar: demoProfiles[currentRole].profile.avatar_url,
      author_verified: currentRole === 'merchant',
      locality: 'Lajpat Nagar',
      post_type: postType,
      category: String(data.category || 'Community'),
      title: String(data.title || 'Community Post'),
      body: String(data.body || ''),
      tags: Array.isArray(data.tags) ? (data.tags as string[]) : ['#Nearby'],
      likes_count: 0,
      comments_count: 0,
      reposts_count: 0,
      poll_options:
        postType === 'poll'
          ? rawOpts.filter(Boolean).map((lbl, i) => ({ id: 'opt_' + i, label: String(lbl), votes: 0, percentage: 0 }))
          : undefined,
      voted_option_id: null,
      created_at: 'Just now',
    };
    localPostsStore.unshift(created);
    return { post: created } as T;
  }
  const postLikeMatch = /^\/api\/posts\/([^/]+)\/like$/.exec(cleanPath);
  if (postLikeMatch) {
    const p = localPostsStore.find((x) => x.id === postLikeMatch[1]) || localPostsStore[0];
    p.liked = !p.liked;
    p.likes_count += p.liked ? 1 : -1;
    return { liked: p.liked, likes_count: p.likes_count } as T;
  }
  const postRepostMatch = /^\/api\/posts\/([^/]+)\/repost$/.exec(cleanPath);
  if (postRepostMatch) {
    const p = localPostsStore.find((x) => x.id === postRepostMatch[1]) || localPostsStore[0];
    p.reposted = !p.reposted;
    p.reposts_count += p.reposted ? 1 : -1;
    return { reposted: p.reposted, reposts_count: p.reposts_count } as T;
  }
  const postSaveMatch = /^\/api\/posts\/([^/]+)\/save$/.exec(cleanPath);
  if (postSaveMatch) {
    const p = localPostsStore.find((x) => x.id === postSaveMatch[1]) || localPostsStore[0];
    p.saved = !p.saved;
    return { saved: p.saved } as T;
  }
  const postVoteMatch = /^\/api\/posts\/([^/]+)\/vote$/.exec(cleanPath);
  if (postVoteMatch) {
    const p = localPostsStore.find((x) => x.id === postVoteMatch[1]) || localPostsStore[0];
    if (p.poll_options) {
      const target = p.poll_options.find((o) => o.id === data.option_id);
      if (target) {
        if (p.voted_option_id) {
          const prev = p.poll_options.find((o) => o.id === p.voted_option_id);
          if (prev && prev.votes > 0) prev.votes -= 1;
        }
        target.votes += 1;
        p.voted_option_id = target.id;
        const tot = p.poll_options.reduce((s, o) => s + o.votes, 0) || 1;
        p.poll_options.forEach((o) => {
          o.percentage = Math.round((o.votes / tot) * 100);
        });
      }
    }
    return { post: p } as T;
  }
  const postCmtMatch = /^\/api\/posts\/([^/]+)\/comments$/.exec(cleanPath);
  if (postCmtMatch && method === 'GET') return { comments: postCommentsMap.get(postCmtMatch[1]) || [] } as T;
  if (postCmtMatch && method === 'POST') {
    const p = localPostsStore.find((x) => x.id === postCmtMatch[1]) || localPostsStore[0];
    const c: PostComment = {
      id: 'pcmt_' + Date.now(),
      post_id: p.id,
      author_name: demoProfiles[currentRole].profile.full_name,
      author_handle: demoProfiles[currentRole].profile.handle,
      body: String(data.body || ''),
      created_at: 'Just now',
    };
    const arr = postCommentsMap.get(p.id) || [];
    arr.unshift(c);
    postCommentsMap.set(p.id, arr);
    p.comments_count = arr.length;
    return { comment: c, comments_count: p.comments_count } as T;
  }

  // ---- Public Profiles ----
  if (cleanPath === '/api/profiles' && method === 'GET') {
    const q = (params.get('q') || '').trim().toLowerCase();
    const list = publicProfilesStore.filter((p) => !q || `${p.full_name} ${p.handle} ${p.locality}`.toLowerCase().includes(q));
    return { profiles: list } as T;
  }
  const pubProfMatch = /^\/api\/profiles\/([^/]+)$/.exec(cleanPath);
  if (pubProfMatch && method === 'GET') {
    const prof = publicProfilesStore.find((p) => p.id === pubProfMatch[1]) || publicProfilesStore[0];
    return { profile: prof } as T;
  }
  const pubFollowMatch = /^\/api\/profiles\/([^/]+)\/follow$/.exec(cleanPath);
  if (pubFollowMatch) {
    const prof = publicProfilesStore.find((p) => p.id === pubFollowMatch[1]) || publicProfilesStore[0];
    if (prof.is_private && !prof.following) {
      prof.follow_requested = !prof.follow_requested;
    } else {
      prof.following = !prof.following;
      prof.followers_count += prof.following ? 1 : -1;
    }
    return { profile: prof } as T;
  }
  const pubSafetyMatch = /^\/api\/profiles\/([^/]+)\/safety$/.exec(cleanPath);
  if (pubSafetyMatch) {
    const prof = publicProfilesStore.find((p) => p.id === pubSafetyMatch[1]) || publicProfilesStore[0];
    const act = String(data.action || '');
    if (act === 'mute') prof.muted = !prof.muted;
    if (act === 'restrict') prof.restricted = !prof.restricted;
    if (act === 'block') prof.blocked = !prof.blocked;
    if (act === 'favorite') prof.favorited = !prof.favorited;
    if (act === 'alerts') prof.alerts_enabled = !prof.alerts_enabled;
    return { profile: prof } as T;
  }

  // ---- Smart Shop Data & Appointments ----
  const shopSmartMatch = /^\/api\/shops\/([^/]+)\/smart$/.exec(cleanPath);
  if (shopSmartMatch) {
    const smart = getOrCreateShopSmart(shopSmartMatch[1]);
    return { smart, appointments: appointmentsStore.filter((a) => a.shop_id === shopSmartMatch[1]) } as T;
  }
  const shopStatusMatch = /^\/api\/shops\/([^/]+)\/status$/.exec(cleanPath);
  if (shopStatusMatch) {
    const smart = getOrCreateShopSmart(shopStatusMatch[1]);
    const shop = shops.find((s) => s.id === shopStatusMatch[1]) || shops[0];
    if (data.manual_status) smart.manual_status = data.manual_status as DetailedShopStatus;
    if (data.busy_level) smart.busy_level = data.busy_level as BusyLevel;
    if (data.reopen_at !== undefined) smart.reopen_at = String(data.reopen_at);
    if (data.wait_mins !== undefined) smart.wait_mins = Number(data.wait_mins);
    return { shop, smart } as T;
  }
  const shopDailyMatch = /^\/api\/shops\/([^/]+)\/daily-info$/.exec(cleanPath);
  if (shopDailyMatch) {
    const smart = getOrCreateShopSmart(shopDailyMatch[1]);
    Object.assign(smart.daily_info, data);
    return { smart } as T;
  }
  const shopEntMatch = /^\/api\/shops\/([^/]+)\/entrance$/.exec(cleanPath);
  if (shopEntMatch) {
    const smart = getOrCreateShopSmart(shopEntMatch[1]);
    Object.assign(smart.entrance_info, data);
    return { smart } as T;
  }
  const shopSaveMatch = /^\/api\/shops\/([^/]+)\/save$/.exec(cleanPath);
  if (shopSaveMatch) {
    const smart = getOrCreateShopSmart(shopSaveMatch[1]);
    smart.saved = !smart.saved;
    return { saved: smart.saved } as T;
  }
  const shopPrefsMatch = /^\/api\/shops\/([^/]+)\/notification-prefs$/.exec(cleanPath);
  if (shopPrefsMatch) {
    const smart = getOrCreateShopSmart(shopPrefsMatch[1]);
    Object.assign(smart.notification_prefs, data);
    return { notification_prefs: smart.notification_prefs } as T;
  }
  const shopNotesPost = /^\/api\/shops\/([^/]+)\/notes$/.exec(cleanPath);
  if (shopNotesPost && method === 'POST') {
    const smart = getOrCreateShopSmart(shopNotesPost[1]);
    const note: ShopNote = {
      id: 'sn_' + Date.now(),
      shop_id: shopNotesPost[1],
      emoji: String(data.emoji || '📢'),
      text: String(data.text || ''),
      pinned: Boolean(data.pinned ?? true),
      expires_hours: Number(data.expires_hours || 24),
      created_at: 'Just now',
    };
    smart.notes.unshift(note);
    return { note, notes: smart.notes } as T;
  }
  const shopNotesDel = /^\/api\/shops\/([^/]+)\/notes\/([^/]+)$/.exec(cleanPath);
  if (shopNotesDel && method === 'DELETE') {
    const smart = getOrCreateShopSmart(shopNotesDel[1]);
    smart.notes = smart.notes.filter((n) => n.id !== shopNotesDel[2]);
    return { notes: smart.notes } as T;
  }
  const shopUpdPost = /^\/api\/shops\/([^/]+)\/updates$/.exec(cleanPath);
  if (shopUpdPost) {
    const smart = getOrCreateShopSmart(shopUpdPost[1]);
    const upd: ShopUpdate = {
      id: 'su_' + Date.now(),
      shop_id: shopUpdPost[1],
      title: String(data.title || 'Live Update'),
      body: String(data.body || ''),
      badge: String(data.badge || 'UPDATE'),
      likes_count: 0,
      created_at: 'Just now',
    };
    smart.updates.unshift(upd);
    return { update: upd, updates: smart.updates } as T;
  }
  const shopSrvPost = /^\/api\/shops\/([^/]+)\/services$/.exec(cleanPath);
  if (shopSrvPost) {
    const smart = getOrCreateShopSmart(shopSrvPost[1]);
    const srv: ShopService = {
      id: 'srv_' + Date.now(),
      shop_id: shopSrvPost[1],
      name: String(data.name || 'Service'),
      duration_label: String(data.duration_label || '30 mins'),
      price_paise: Math.round(Number(data.price_rupees || 0) * 100),
      booking_available: true,
    };
    smart.services.push(srv);
    return { service: srv, services: smart.services } as T;
  }
  const shopAptMatch = /^\/api\/shops\/([^/]+)\/appointments$/.exec(cleanPath);
  if (shopAptMatch && method === 'GET') {
    return { appointments: appointmentsStore.filter((a) => a.shop_id === shopAptMatch[1]) } as T;
  }
  if (shopAptMatch && method === 'POST') {
    const shop = shops.find((s) => s.id === shopAptMatch[1]) || shops[0];
    const apt: Appointment = {
      id: 'apt_' + Date.now(),
      shop_id: shop.id,
      shop_name: shop.shop_name,
      service_name: String(data.service_name || 'Shop Visit'),
      customer_name: String(data.customer_name || demoProfiles[currentRole].profile.full_name),
      customer_phone: String(data.customer_phone || '+91 98100 11223'),
      date_label: String(data.date_label || 'Today'),
      time_slot: String(data.time_slot || '5:00 PM'),
      notes: String(data.notes || ''),
      status: 'pending',
      created_at: 'Just now',
    };
    appointmentsStore.unshift(apt);
    return { appointment: apt } as T;
  }
  const aptPatchMatch = /^\/api\/appointments\/([^/]+)$/.exec(cleanPath);
  if (aptPatchMatch) {
    const apt = appointmentsStore.find((a) => a.id === aptPatchMatch[1]) || appointmentsStore[0];
    if (data.status) apt.status = data.status as Appointment['status'];
    return { appointment: apt } as T;
  }
  const delCheckMatch = /^\/api\/shops\/([^/]+)\/delivery-check$/.exec(cleanPath);
  if (delCheckMatch) {
    const pin = params.get('pincode') || '';
    const ok = pin.startsWith('1100');
    return {
      pincode: pin,
      serviceable: ok,
      eta: ok ? '30 min' : 'Pickup Only',
      message: ok
        ? `Express 30 min delivery available to ${pin}.`
        : `PIN ${pin} is outside local delivery zone — 2-hour counter pickup available!`,
    } as T;
  }

  // ---- Privacy & Security ----
  if (cleanPath === '/api/settings' && method === 'GET') return { settings: privacySettings } as T;
  if (cleanPath === '/api/settings' && method === 'PUT') {
    Object.assign(privacySettings, data);
    return { settings: privacySettings } as T;
  }
  if (cleanPath === '/api/security/sessions') return { sessions: securitySessions } as T;
  if (cleanPath === '/api/security/logout-all') {
    return { ok: true, sessions: securitySessions.filter((s) => s.current) } as T;
  }
  if (cleanPath === '/api/security/change-password') return { ok: true, message: 'Password updated successfully.' } as T;
  if (cleanPath === '/api/data/export') {
    return {
      exported_at: new Date().toISOString(),
      account: currentSessionPayload(),
      privacy_settings: privacySettings,
      orders,
      event_bookings: eventBookingsStore,
      loyalty,
    } as T;
  }

  return { ok: true } as T;
}
