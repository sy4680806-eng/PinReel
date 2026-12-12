import React, { useEffect, useState } from 'react';
import { Bell, MessageCircle, Navigation, Phone, Send, Tag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { ChatMessage, Conversation, NotificationItem } from '../types';
import { SafeImage } from '../components/SafeImage';

const QUICK_REPLIES = [
  'Hold 1 piece for me',
  'Home delivery possible?',
  'Is today’s offer still live?',
];

export function ShopChatScreen() {
  const { navParams, navigate, showToast, session } = useApp();
  const [tab, setTab] = useState<'chat' | 'alerts'>('chat');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [alerts, setAlerts] = useState<NotificationItem[]>([]);
  const [text, setText] = useState('');

  useEffect(() => {
    Promise.all([PinReelAPI.listConversations(), PinReelAPI.listNotifications()])
      .then(([cRes, nRes]) => {
        const convs = cRes.conversations || [];
        setConversations(convs);
        setAlerts(nRes.notifications || []);
        const matched =
          convs.find(
            (c) => c.id === navParams.conversationId || c.business_id === navParams.shopId,
          ) || convs[0];
        if (matched) setActiveConv(matched);
      })
      .catch(() => {});
  }, [navParams.conversationId, navParams.shopId]);

  useEffect(() => {
    if (navParams.initialMessage) {
      setText(navParams.initialMessage);
    }
  }, [navParams.initialMessage]);

  useEffect(() => {
    if (!activeConv) return;
    PinReelAPI.getMessages(activeConv.id)
      .then((res) => setMessages(res.messages || []))
      .catch(() => {});
  }, [activeConv]);

  const handleSend = async (bodyText: string) => {
    const trimmed = bodyText.trim();
    if (!trimmed || !activeConv) return;
    if (!session) {
      navigate('login');
      return;
    }
    setText('');
    try {
      const res = await PinReelAPI.sendMessage(activeConv.id, trimmed);
      setMessages((prev) => [...prev, res.message, res.reply]);
    } catch (err) {
      showToast((err as Error).message || 'Could not send message');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Business Chat vs Offer Alerts */}
      <div className="nearby-card rounded-2xl p-1.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setTab('chat')}
          className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
            tab === 'chat' ? 'nearby-gradient shadow-sm' : 'opacity-75'
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          <span>Business Chat</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('alerts')}
          className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer font-tabular ${
            tab === 'alerts' ? 'nearby-gradient shadow-sm' : 'opacity-75'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Offer Alerts ({alerts.length})</span>
        </button>
      </div>

      {tab === 'alerts' ? (
        <section className="flex flex-col gap-3">
          {alerts.map((al) => (
            <div
              key={al.id}
              className="nearby-card rounded-2xl p-4 flex items-start justify-between gap-3 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-offer-surface text-on-offer-surface flex items-center justify-center shrink-0">
                  <Tag className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-offer-surface text-on-offer-surface text-[10px] font-bold">
                      {al.badge}
                    </span>
                    <span className="text-[11px] opacity-65">{al.time_label}</span>
                  </div>
                  <h3 className="font-headline text-sm font-bold mt-1">{al.title}</h3>
                  <p className="text-xs opacity-80 mt-0.5">{al.body}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('shop', { shopId: al.business_id })}
                className="px-3 py-1.5 rounded-xl nearby-gradient text-xs font-semibold shrink-0 cursor-pointer"
              >
                Open
              </button>
            </div>
          ))}
        </section>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Conversation Switcher Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {conversations.map((c) => {
              const active = activeConv?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveConv(c)}
                  className={`px-3 py-2 rounded-xl flex items-center gap-2 shrink-0 cursor-pointer ${
                    active ? 'nearby-gradient shadow-sm' : 'nearby-card'
                  }`}
                >
                  <SafeImage
                    src={c.shop_avatar}
                    alt={c.shop_name}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                  <span className="text-xs font-bold">{c.shop_name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          {activeConv && (
            <section className="nearby-card rounded-2xl overflow-hidden shadow-lg flex flex-col">
              {/* Shop Chat Header */}
              <div className="px-4 py-3 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => navigate('shop', { shopId: activeConv.business_id })}
                  className="flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <SafeImage
                    src={activeConv.shop_avatar}
                    alt={activeConv.shop_name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div>
                    <h2 className="font-headline text-sm font-bold">{activeConv.shop_name}</h2>
                    <p className="text-[11px] opacity-70">{activeConv.shop_locality}</p>
                  </div>
                </button>
                <a
                  href={`tel:${activeConv.shop_phone.replace(/\s+/g, '')}`}
                  onClick={() => showToast(`Calling ${activeConv.shop_name}`)}
                  aria-label="Call shop"
                  className="w-9 h-9 rounded-full bg-offer-surface text-on-offer-surface flex items-center justify-center cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                </a>
              </div>

              {/* Attached Product Card */}
              {activeConv.attached_product && (
                <div className="mx-4 mt-3 p-2.5 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SafeImage
                      src={activeConv.attached_product.image_url}
                      alt={activeConv.attached_product.title}
                      className="w-11 h-11 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">
                        {activeConv.attached_product.title}
                      </p>
                      <p className="font-mono text-xs font-semibold text-verified-teal dark:text-dark-primary">
                        {activeConv.attached_product.price_label}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('reserve', {
                        shopId: activeConv.business_id,
                        productId: activeConv.attached_product?.id,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg nearby-gradient text-xs font-bold shrink-0 cursor-pointer"
                  >
                    Reserve
                  </button>
                </div>
              )}

              {/* Messages Stream */}
              <div className="p-4 flex flex-col gap-3 min-h-[260px] max-h-[380px] overflow-y-auto">
                {messages.map((m) => {
                  const isMe = m.sender_role === 'customer';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col gap-1.5 max-w-[85%] ${
                        isMe ? 'self-end items-end' : 'self-start items-start'
                      }`}
                    >
                      <div
                        className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                          isMe
                            ? 'nearby-gradient rounded-br-sm'
                            : 'bg-black/5 dark:bg-white/10 rounded-bl-sm'
                        }`}
                      >
                        <p>{m.body}</p>
                      </div>
                      {m.route_card && (
                        <button
                          type="button"
                          onClick={() => navigate('route', { shopId: m.route_card!.shop_id })}
                          className="px-3 py-2 rounded-xl bg-offer-surface text-on-offer-surface text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>
                            Start Route · {m.route_card.eta} ({m.route_card.distance})
                          </span>
                        </button>
                      )}
                      <span className="text-[10px] opacity-60 px-1">{m.created_at}</span>
                    </div>
                  );
                })}
              </div>

              {/* Quick Inquiry Chips */}
              <div className="px-4 pb-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
                {QUICK_REPLIES.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => handleSend(qr)}
                    className="px-3 py-1.5 rounded-full bg-offer-surface text-on-offer-surface text-[11px] font-semibold shrink-0 cursor-pointer"
                  >
                    {qr}
                  </button>
                ))}
              </div>

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend(text);
                }}
                className="p-3 border-t border-black/10 dark:border-white/10 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Ask about stock, price, or delivery..."
                  className="flex-1 bg-black/5 dark:bg-white/10 rounded-xl px-3.5 py-2.5 text-xs outline-none"
                />
                <button
                  type="submit"
                  className="nearby-gradient px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
