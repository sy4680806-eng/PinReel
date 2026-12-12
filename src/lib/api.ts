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
  EventTicketInstance,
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

import { handleStaticFallback } from './staticFallback';

let memoryToken = '';
let staticMode = false;

export function setMemoryToken(token: string) {
  memoryToken = token;
}

export function getMemoryToken(): string {
  return memoryToken;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (staticMode) {
    return handleStaticFallback<T>(method, path, body);
  }

  const headers: Record<string, string> = {
    'X-Requested-With': 'Nearby-SPA',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (memoryToken) {
    headers['Authorization'] = `Bearer ${memoryToken}`;
  }

  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    staticMode = true;
    return handleStaticFallback<T>(method, path, body);
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    staticMode = true;
    return handleStaticFallback<T>(method, path, body);
  }

  let data: unknown = {};
  try {
    data = await res.json();
  } catch {
    staticMode = true;
    return handleStaticFallback<T>(method, path, body);
  }

  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    const err = new Error(errMsg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  return data as T;
}

export const PinReelAPI = {
  getMe: () => request<AuthSessionResponse>('GET', '/api/auth/me'),

  demoLogin: async (role: 'personal' | 'merchant') => {
    const res = await request<AuthSessionResponse>('POST', '/api/auth/demo', { role });
    if (res.token) setMemoryToken(res.token);
    return res;
  },

  requestOtp: (identifier: string) =>
    request<{ ok: boolean; dev_otp: string; message: string }>('POST', '/api/auth/otp/request', {
      identifier,
    }),

  verifyOtp: async (payload: { identifier: string; code: string; role: 'personal' | 'merchant' }) => {
    const res = await request<AuthSessionResponse & { isNew?: boolean }>(
      'POST',
      '/api/auth/otp/verify',
      payload,
    );
    if (res.token) setMemoryToken(res.token);
    return res;
  },

  register: async (payload: {
    email: string;
    password: string;
    full_name: string;
    role: 'personal' | 'merchant';
  }) => {
    const res = await request<AuthSessionResponse & { isNew?: boolean }>(
      'POST',
      '/api/auth/register',
      payload,
    );
    if (res.token) setMemoryToken(res.token);
    return res;
  },

  login: async (payload: { identifier: string; password: string }) => {
    const res = await request<AuthSessionResponse>('POST', '/api/auth/login', payload);
    if (res.token) setMemoryToken(res.token);
    return res;
  },

  logout: async () => {
    await request<{ ok: boolean }>('POST', '/api/auth/logout');
    setMemoryToken('');
  },

  deleteAccount: async () => {
    await request<{ ok: boolean }>('DELETE', '/api/auth/me');
    setMemoryToken('');
  },

  updateProfile: (payload: Record<string, unknown>) =>
    request<AuthSessionResponse>('PUT', '/api/profiles/me', payload),

  uploadDataUrl: (dataUrl: string) =>
    request<{ url: string }>('POST', '/api/uploads', { dataUrl }),

  listShops: (params?: { radiusKm?: string; category?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.radiusKm) qs.set('radiusKm', params.radiusKm);
    if (params?.category) qs.set('category', params.category);
    if (params?.q) qs.set('q', params.q);
    const str = qs.toString();
    return request<{ shops: Shop[] }>('GET', '/api/shops' + (str ? `?${str}` : ''));
  },

  getShop: (id: string) =>
    request<{ shop: Shop; products: Product[]; reviews: Review[]; reels: Reel[] }>(
      'GET',
      `/api/shops/${encodeURIComponent(id)}`,
    ),

  createShop: (payload: Record<string, unknown>) =>
    request<{ shop: Shop }>('POST', '/api/shops', payload),

  updateShop: (id: string, payload: Record<string, unknown>) =>
    request<{ shop: Shop }>('PATCH', `/api/shops/${encodeURIComponent(id)}`, payload),

  followShop: (id: string) =>
    request<{ following: boolean; follower_count: number }>(
      'POST',
      `/api/shops/${encodeURIComponent(id)}/follow`,
    ),

  addProduct: (shopId: string, payload: Record<string, unknown>) =>
    request<{ product: Product }>(
      'POST',
      `/api/shops/${encodeURIComponent(shopId)}/products`,
      payload,
    ),

  updateProduct: (productId: string, payload: Record<string, unknown>) =>
    request<{ product: Product }>(
      'PATCH',
      `/api/products/${encodeURIComponent(productId)}`,
      payload,
    ),

  addReview: (shopId: string, payload: { rating: number; body: string }) =>
    request<{ review: Review; shop: Shop }>(
      'POST',
      `/api/shops/${encodeURIComponent(shopId)}/reviews`,
      payload,
    ),

  getAnalytics: (shopId: string) =>
    request<AnalyticsData>('GET', `/api/shops/${encodeURIComponent(shopId)}/analytics`),

  boostShop: (shopId: string, payload: { radius_km: number; plan_label: string }) =>
    request<AnalyticsData>('POST', `/api/shops/${encodeURIComponent(shopId)}/boost`, payload),

  listReels: (category?: string) => {
    const qs = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
    return request<{ reels: Reel[] }>('GET', `/api/reels${qs}`);
  },

  createReel: (payload: Record<string, unknown>) =>
    request<{ reel: Reel }>('POST', '/api/reels', payload),

  toggleLike: (reelId: string) =>
    request<{ liked: boolean; likes_count: number }>(
      'POST',
      `/api/reels/${encodeURIComponent(reelId)}/like`,
    ),

  toggleSave: (reelId: string) =>
    request<{ saved: boolean }>('POST', `/api/reels/${encodeURIComponent(reelId)}/save`),

  getComments: (reelId: string) =>
    request<{ comments: ReelComment[] }>('GET', `/api/reels/${encodeURIComponent(reelId)}/comments`),

  addComment: (reelId: string, body: string) =>
    request<{ comment: ReelComment; comments_count: number }>(
      'POST',
      `/api/reels/${encodeURIComponent(reelId)}/comments`,
      { body },
    ),

  listStories: () => request<{ stories: StoryGroup[] }>('GET', '/api/stories'),

  createStory: (payload: Record<string, unknown>) =>
    request<{ story: StoryGroup }>('POST', '/api/stories', payload),

  listOrders: (scope: 'customer' | 'merchant' = 'customer') =>
    request<{ orders: Order[] }>('GET', `/api/orders?scope=${scope}`),

  createOrder: (payload: Record<string, unknown>) =>
    request<{ order: Order }>('POST', '/api/orders', payload),

  updateOrderStatus: (orderId: string, status: string) =>
    request<{ order: Order }>('PATCH', `/api/orders/${encodeURIComponent(orderId)}/status`, {
      status,
    }),

  getLoyalty: () => request<LoyaltyData>('GET', '/api/loyalty'),

  redeemCoupon: (couponId: string) =>
    request<{ coupon: LoyaltyData['coupons'][0]; loyalty: LoyaltyData }>(
      'POST',
      `/api/loyalty/redeem/${encodeURIComponent(couponId)}`,
    ),

  issueLoyaltyCoupon: (payload: { regular_id: string; reward_label: string }) =>
    request<{ coupon: LoyaltyData['coupons'][0]; loyalty: LoyaltyData }>(
      'POST',
      '/api/loyalty/issue',
      payload,
    ),

  listConversations: () => request<{ conversations: Conversation[] }>('GET', '/api/conversations'),

  startConversation: (businessId: string) =>
    request<{ conversation: Conversation }>('POST', '/api/conversations', {
      business_id: businessId,
    }),

  getMessages: (convId: string) =>
    request<{ messages: ChatMessage[] }>(
      'GET',
      `/api/conversations/${encodeURIComponent(convId)}/messages`,
    ),

  sendMessage: (convId: string, body: string) =>
    request<{ message: ChatMessage; reply: ChatMessage }>(
      'POST',
      `/api/conversations/${encodeURIComponent(convId)}/messages`,
      { body },
    ),

  listNotifications: () => request<{ notifications: NotificationItem[] }>('GET', '/api/notifications'),

  trackEvent: (businessId: string, eventType: string) =>
    request<{ ok: boolean }>('POST', '/api/analytics/event', {
      business_id: businessId,
      event_type: eventType,
    }).catch(() => ({ ok: false })),

  // ---- Events & Tickets ----
  listEvents: (params?: {
    q?: string;
    category?: string;
    city?: string;
    district?: string;
    state?: string;
    radius_km?: string;
    time_filter?: string;
    price_filter?: string;
    organizer_only?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.category && params.category !== 'All') qs.set('category', params.category);
    if (params?.city) qs.set('city', params.city);
    if (params?.district) qs.set('district', params.district);
    if (params?.state) qs.set('state', params.state);
    if (params?.radius_km) qs.set('radius_km', params.radius_km);
    if (params?.time_filter) qs.set('time_filter', params.time_filter);
    if (params?.price_filter) qs.set('price_filter', params.price_filter);
    if (params?.organizer_only) qs.set('organizer_only', '1');
    const str = qs.toString();
    return request<{ server_now_ms: number; events: EventItem[] }>('GET', '/api/events' + (str ? `?${str}` : ''));
  },

  createEvent: (payload: Record<string, unknown>) =>
    request<{ event: EventItem }>('POST', '/api/events', payload),

  updateEventStatus: (eventId: string, status: EventItem['status']) =>
    request<{ event: EventItem }>('PATCH', `/api/events/${encodeURIComponent(eventId)}`, { status }),

  toggleEventRsvp: (eventId: string) =>
    request<{ is_interested: boolean; interested_count: number }>(
      'POST',
      `/api/events/${encodeURIComponent(eventId)}/rsvp`,
    ),

  remindEvent: (eventId: string) =>
    request<{ ok: boolean }>('POST', `/api/events/${encodeURIComponent(eventId)}/remind`),

  bookEventTicket: (
    eventId: string,
    payload: {
      ticket_type_id: string;
      quantity: number;
      attendee_name: string;
      payment_method: 'upi' | 'card' | 'free';
      simulate_fail?: boolean;
    },
  ) =>
    request<{ booking: EventBooking; event: EventItem }>(
      'POST',
      `/api/events/${encodeURIComponent(eventId)}/book`,
      payload,
    ),

  listMyTickets: (tab: 'upcoming' | 'past' | 'cancelled' = 'upcoming') =>
    request<{ bookings: EventBooking[] }>('GET', `/api/events/my-tickets?tab=${tab}`),

  cancelBooking: (bookingId: string) =>
    request<{ booking: EventBooking }>('POST', `/api/bookings/${encodeURIComponent(bookingId)}/cancel`),

  scanEventQr: (eventId: string, qr_token: string) =>
    request<{ ok: boolean; ticket: EventTicketInstance; booking: EventBooking }>(
      'POST',
      `/api/events/${encodeURIComponent(eventId)}/scan-qr`,
      { qr_token },
    ),

  // ---- Flash Deals / Big Sales ----
  listDeals: (params?: { category?: string; filter?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'All') qs.set('category', params.category);
    if (params?.filter) qs.set('filter', params.filter);
    if (params?.q) qs.set('q', params.q);
    const str = qs.toString();
    return request<{ server_now_ms: number; deals: FlashDeal[] }>('GET', '/api/deals' + (str ? `?${str}` : ''));
  },

  createDeal: (payload: Record<string, unknown>) =>
    request<{ deal: FlashDeal }>('POST', '/api/deals', payload),

  toggleDealSave: (dealId: string) =>
    request<{ saved: boolean }>('POST', `/api/deals/${encodeURIComponent(dealId)}/save`),

  remindDeal: (dealId: string) =>
    request<{ ok: boolean }>('POST', `/api/deals/${encodeURIComponent(dealId)}/remind`),

  // ---- Community Posts & Polls ----
  listPosts: (params?: { feedType?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (params?.feedType) qs.set('feedType', params.feedType);
    if (params?.category && params.category !== 'All') qs.set('category', params.category);
    const str = qs.toString();
    return request<{ posts: LocalPost[] }>('GET', '/api/posts' + (str ? `?${str}` : ''));
  },

  createPost: (payload: Record<string, unknown>) =>
    request<{ post: LocalPost }>('POST', '/api/posts', payload),

  togglePostLike: (postId: string) =>
    request<{ liked: boolean; likes_count: number }>('POST', `/api/posts/${encodeURIComponent(postId)}/like`),

  togglePostRepost: (postId: string) =>
    request<{ reposted: boolean; reposts_count: number }>('POST', `/api/posts/${encodeURIComponent(postId)}/repost`),

  togglePostSave: (postId: string) =>
    request<{ saved: boolean }>('POST', `/api/posts/${encodeURIComponent(postId)}/save`),

  votePostPoll: (postId: string, option_id: string) =>
    request<{ post: LocalPost }>('POST', `/api/posts/${encodeURIComponent(postId)}/vote`, { option_id }),

  getPostComments: (postId: string) =>
    request<{ comments: PostComment[] }>('GET', `/api/posts/${encodeURIComponent(postId)}/comments`),

  addPostComment: (postId: string, body: string) =>
    request<{ comment: PostComment; comments_count: number }>(
      'POST',
      `/api/posts/${encodeURIComponent(postId)}/comments`,
      { body },
    ),

  // ---- Discoverable Public Profiles ----
  listPublicProfiles: (q?: string) =>
    request<{ profiles: PublicProfile[] }>('GET', '/api/profiles' + (q ? `?q=${encodeURIComponent(q)}` : '')),

  getPublicProfile: (id: string) =>
    request<{ profile: PublicProfile }>('GET', `/api/profiles/${encodeURIComponent(id)}`),

  toggleFollowPublicProfile: (id: string) =>
    request<{ profile: PublicProfile }>('POST', `/api/profiles/${encodeURIComponent(id)}/follow`),

  safetyActionPublicProfile: (id: string, action: 'mute' | 'restrict' | 'block' | 'favorite' | 'alerts') =>
    request<{ profile: PublicProfile }>('POST', `/api/profiles/${encodeURIComponent(id)}/safety`, { action }),

  // ---- Smart Shop Details & Appointments ----
  getShopSmart: (shopId: string) =>
    request<{ smart: ShopSmartData; appointments: Appointment[] }>(
      'GET',
      `/api/shops/${encodeURIComponent(shopId)}/smart`,
    ),

  updateShopLiveStatus: (
    shopId: string,
    payload: { manual_status?: DetailedShopStatus; busy_level?: BusyLevel; reopen_at?: string; wait_mins?: number },
  ) =>
    request<{ shop: Shop; smart: ShopSmartData }>('PUT', `/api/shops/${encodeURIComponent(shopId)}/status`, payload),

  updateShopDailyInfo: (shopId: string, payload: Record<string, unknown>) =>
    request<{ smart: ShopSmartData }>('PUT', `/api/shops/${encodeURIComponent(shopId)}/daily-info`, payload),

  updateShopEntranceInfo: (shopId: string, payload: Record<string, unknown>) =>
    request<{ smart: ShopSmartData }>('PUT', `/api/shops/${encodeURIComponent(shopId)}/entrance`, payload),

  toggleSaveShop: (shopId: string) =>
    request<{ saved: boolean }>('POST', `/api/shops/${encodeURIComponent(shopId)}/save`),

  updateShopNotificationPrefs: (shopId: string, payload: { offers?: boolean; updates?: boolean; live_status?: boolean }) =>
    request<{ notification_prefs: ShopSmartData['notification_prefs'] }>(
      'PUT',
      `/api/shops/${encodeURIComponent(shopId)}/notification-prefs`,
      payload,
    ),

  addShopNote: (shopId: string, payload: { emoji: string; text: string; pinned: boolean; expires_hours: number }) =>
    request<{ note: ShopNote; notes: ShopNote[] }>('POST', `/api/shops/${encodeURIComponent(shopId)}/notes`, payload),

  deleteShopNote: (shopId: string, noteId: string) =>
    request<{ notes: ShopNote[] }>(
      'DELETE',
      `/api/shops/${encodeURIComponent(shopId)}/notes/${encodeURIComponent(noteId)}`,
    ),

  addShopUpdate: (shopId: string, payload: { title: string; body: string; badge: string }) =>
    request<{ update: ShopUpdate; updates: ShopUpdate[] }>(
      'POST',
      `/api/shops/${encodeURIComponent(shopId)}/updates`,
      payload,
    ),

  likeShopUpdate: (updateId: string) =>
    request<{ liked: boolean; likes_count: number }>('POST', `/api/shop-updates/${encodeURIComponent(updateId)}/like`),

  addShopService: (shopId: string, payload: { name: string; duration_label: string; price_rupees: number }) =>
    request<{ service: ShopService; services: ShopService[] }>(
      'POST',
      `/api/shops/${encodeURIComponent(shopId)}/services`,
      payload,
    ),

  bookAppointment: (
    shopId: string,
    payload: { service_id?: string; service_name: string; date_label: string; time_slot: string; notes?: string },
  ) =>
    request<{ appointment: Appointment }>(
      'POST',
      `/api/shops/${encodeURIComponent(shopId)}/appointments`,
      payload,
    ),

  updateAppointmentStatus: (appointmentId: string, status: Appointment['status']) =>
    request<{ appointment: Appointment }>(
      'PATCH',
      `/api/appointments/${encodeURIComponent(appointmentId)}`,
      { status },
    ),

  checkDeliveryPincode: (shopId: string, pincode: string) =>
    request<{ pincode: string; serviceable: boolean; eta: string; message: string }>(
      'GET',
      `/api/shops/${encodeURIComponent(shopId)}/delivery-check?pincode=${encodeURIComponent(pincode)}`,
    ),

  // ---- Privacy & Security ----
  getPrivacySettings: () => request<{ settings: UserPrivacySettings }>('GET', '/api/settings'),

  updatePrivacySettings: (payload: Partial<UserPrivacySettings>) =>
    request<{ settings: UserPrivacySettings }>('PUT', '/api/settings', payload),

  listSecuritySessions: () => request<{ sessions: SecuritySession[] }>('GET', '/api/security/sessions'),

  logoutAllSessions: () =>
    request<{ ok: boolean; sessions: SecuritySession[] }>('POST', '/api/security/logout-all'),

  changePassword: (new_password: string) =>
    request<{ ok: boolean; message: string }>('POST', '/api/security/change-password', { new_password }),

  exportMyData: () => request<Record<string, unknown>>('GET', '/api/data/export'),
};
