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
  if (!contentType.includes('application/json') && (res.status === 404 || res.status === 405)) {
    staticMode = true;
    return handleStaticFallback<T>(method, path, body);
  }

  let data: unknown = {};
  try {
    data = await res.json();
  } catch {
    if (!res.ok) {
      staticMode = true;
      return handleStaticFallback<T>(method, path, body);
    }
    data = {};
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
};
