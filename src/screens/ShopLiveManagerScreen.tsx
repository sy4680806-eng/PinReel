import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Megaphone,
  Package,
  Plus,
  StickyNote,
  Store,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type {
  Appointment,
  BusyLevel,
  DetailedShopStatus,
  Order,
  Product,
  Shop,
  ShopSmartData,
  ShopStatus,
} from '../types';

const DETAILED_STATUSES: { id: DetailedShopStatus; label: string }[] = [
  { id: 'auto', label: 'Auto (Schedule)' },
  { id: 'open_now', label: 'Open Now' },
  { id: 'less_busy', label: 'Open · Less Busy' },
  { id: 'busy_right_now', label: 'Busy Right Now' },
  { id: 'lunch_break', label: 'Lunch Break' },
  { id: 'opening_late', label: 'Opening Late Today' },
  { id: 'closing_early', label: 'Closing Early Today' },
  { id: 'fully_booked', label: 'Fully Booked' },
  { id: 'temporarily_closed', label: 'Temporarily Closed' },
  { id: 'closed_today', label: 'Closed Today' },
  { id: 'holiday', label: 'Public Holiday' },
];

const BUSY_LEVELS: { id: BusyLevel; label: string; wait: number }[] = [
  { id: 'not_busy', label: 'No Wait', wait: 0 },
  { id: 'less_busy', label: 'Less Busy (~5m)', wait: 5 },
  { id: 'moderate_rush', label: 'Moderate (~12m)', wait: 12 },
  { id: 'very_busy', label: 'Very Busy (~20m)', wait: 20 },
  { id: 'fully_booked', label: 'Full Queue (~35m)', wait: 35 },
];

export function ShopLiveManagerScreen() {
  const { session, activeShopId, switchDemoRole, showToast } = useApp();
  const ownedShopId = session?.shops?.[0]?.id || activeShopId || 'biz_verma_electronics';

  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [smart, setSmart] = useState<ShopSmartData | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [showAdd, setShowAdd] = useState(false);
  const [itemTitle, setItemTitle] = useState('');
  const [itemPrice, setItemPrice] = useState('1499');
  const [itemStock, setItemStock] = useState('10');

  // Smart Shop Note & Live Update states
  const [noteEmoji, setNoteEmoji] = useState('⚡');
  const [noteText, setNoteText] = useState('');
  const [noteHours, setNoteHours] = useState(24);
  const [updateTitle, setUpdateTitle] = useState('');
  const [updateBody, setUpdateBody] = useState('');
  const [srvName, setSrvName] = useState('');
  const [srvPrice, setSrvPrice] = useState('199');
  const [reopenTime, setReopenTime] = useState('10:00 AM');

  const loadData = () => {
    PinReelAPI.getShop(ownedShopId)
      .then((res) => {
        setShop(res.shop);
        setProducts(res.products || []);
      })
      .catch(() => {});

    PinReelAPI.getShopSmart(ownedShopId)
      .then((res) => {
        setSmart(res.smart);
        setAppointments(res.appointments || []);
        setReopenTime(res.smart.reopen_at || '10:00 AM');
      })
      .catch(() => {});

    PinReelAPI.listOrders('merchant')
      .then((res) => setOrders(res.orders || []))
      .catch(() => setOrders([]));
  };

  useEffect(() => {
    loadData();
  }, [ownedShopId]);

  const ensureMerchant = async () => {
    if (session?.user.role !== 'merchant') {
      await switchDemoRole('merchant');
    }
  };

  const handleStatusChange = async (status: ShopStatus) => {
    if (!shop) return;
    await ensureMerchant();
    try {
      const res = await PinReelAPI.updateShop(shop.id, { status });
      setShop(res.shop);
      showToast(`Shop status synced to ${status}`);
    } catch (err) {
      showToast((err as Error).message || 'Could not update status');
    }
  };

  const handleSmartStatusUpdate = async (
    manual_status: DetailedShopStatus,
    busy_level?: BusyLevel,
    wait_mins?: number,
  ) => {
    if (!shop) return;
    await ensureMerchant();
    try {
      const res = await PinReelAPI.updateShopLiveStatus(shop.id, {
        manual_status,
        busy_level,
        wait_mins,
        reopen_at: reopenTime,
      });
      setShop(res.shop);
      setSmart(res.smart);
      showToast('Live store status & crowd gauge synced');
    } catch (err) {
      showToast((err as Error).message || 'Update failed');
    }
  };

  const handleToggleDelivery = async () => {
    if (!shop) return;
    await ensureMerchant();
    try {
      const res = await PinReelAPI.updateShop(shop.id, {
        delivery_enabled: !shop.delivery_enabled,
      });
      setShop(res.shop);
      showToast(
        res.shop.delivery_enabled ? 'Home Delivery & Buy Now enabled' : 'Switched to Pickup Only',
      );
    } catch (err) {
      showToast((err as Error).message || 'Could not toggle delivery');
    }
  };

  const handlePublishNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop || !noteText.trim()) return;
    await ensureMerchant();
    try {
      const res = await PinReelAPI.addShopNote(shop.id, {
        emoji: noteEmoji,
        text: noteText.trim(),
        pinned: true,
        expires_hours: noteHours,
      });
      setSmart((s) => (s ? { ...s, notes: res.notes } : s));
      setNoteText('');
      showToast('Shop note pinned to storefront!');
    } catch (err) {
      showToast((err as Error).message || 'Could not save note');
    }
  };

  const handlePostUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop || !updateTitle.trim()) return;
    await ensureMerchant();
    try {
      const res = await PinReelAPI.addShopUpdate(shop.id, {
        title: updateTitle.trim(),
        body: updateBody.trim() || updateTitle.trim(),
        badge: 'LIVE STOCK',
      });
      setSmart((s) => (s ? { ...s, updates: res.updates } : s));
      setUpdateTitle('');
      setUpdateBody('');
      showToast('Store update published!');
    } catch (err) {
      showToast((err as Error).message || 'Could not post update');
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop || !srvName.trim()) return;
    await ensureMerchant();
    try {
      const res = await PinReelAPI.addShopService(shop.id, {
        name: srvName.trim(),
        duration_label: '30 mins',
        price_rupees: Number(srvPrice || 0),
      });
      setSmart((s) => (s ? { ...s, services: res.services } : s));
      setSrvName('');
      showToast('Service added to booking catalog');
    } catch (err) {
      showToast((err as Error).message || 'Could not add service');
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop || !itemTitle.trim()) return;
    await ensureMerchant();
    try {
      const res = await PinReelAPI.addProduct(shop.id, {
        title: itemTitle.trim(),
        price_paise: Math.max(100, Math.round(Number(itemPrice || 0) * 100)),
        stock_qty: Math.max(0, Number(itemStock || 1)),
      });
      setProducts((prev) => [res.product, ...prev]);
      setItemTitle('');
      setShowAdd(false);
      showToast(`${res.product.title} added to live catalog`);
    } catch (err) {
      showToast((err as Error).message || 'Could not add product');
    }
  };

  const toggleProductListed = async (p: Product) => {
    await ensureMerchant();
    try {
      const next = p.is_listed === 1 ? 0 : 1;
      const res = await PinReelAPI.updateProduct(p.id, { is_listed: next });
      setProducts((prev) => prev.map((x) => (x.id === p.id ? res.product : x)));
    } catch (err) {
      showToast((err as Error).message || 'Update failed');
    }
  };

  const toggleProductPrice = async (p: Product) => {
    await ensureMerchant();
    try {
      const res = await PinReelAPI.updateProduct(p.id, { show_price: !p.show_price });
      setProducts((prev) => prev.map((x) => (x.id === p.id ? res.product : x)));
    } catch (err) {
      showToast((err as Error).message || 'Update failed');
    }
  };

  const handleMarkReady = async (ord: Order) => {
    await ensureMerchant();
    try {
      const res = await PinReelAPI.updateOrderStatus(ord.id, 'Ready for Pickup');
      setOrders((prev) => prev.map((o) => (o.id === ord.id ? res.order : o)));
      showToast(`Order ${ord.pickup_code} marked Ready for Pickup`);
    } catch (err) {
      showToast((err as Error).message || 'Could not update order');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {session?.user.role !== 'merchant' && (
        <div className="rounded-2xl bg-offer-surface text-on-offer-surface p-3.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">
            Previewing {shop?.shop_name || 'Verma Electronics'}. Switch to Business mode to edit
            live stock.
          </span>
          <button
            type="button"
            onClick={() => switchDemoRole('merchant')}
            className="px-3 py-1.5 rounded-xl bg-verified-teal text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Switch Now
          </button>
        </div>
      )}

      {/* 1-Tap Live Shop Status + Detailed Crowd & Reopen Time */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-headline text-sm font-bold flex items-center gap-1.5">
              <Store className="w-4 h-4" />
              <span>{shop?.shop_name || 'Shop Status'}</span>
            </h2>
            <p className="text-[11px] opacity-75">Syncs immediately to Nearby Map &amp; Profile</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(['OPEN', 'BUSY', 'CLOSED'] as const).map((st) => {
            const active = shop?.status === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => handleStatusChange(st)}
                className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                  active
                    ? st === 'CLOSED'
                      ? 'bg-rose-600 text-white shadow'
                      : st === 'BUSY'
                        ? 'bg-amber-500 text-black shadow'
                        : 'nearby-gradient shadow'
                    : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>

        {smart && (
          <div className="pt-2 border-t border-black/10 dark:border-white/10 flex flex-col gap-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold opacity-75 block mb-1">
                  Detailed Storefront Notice
                </label>
                <select
                  value={smart.manual_status}
                  onChange={(e) => handleSmartStatusUpdate(e.target.value as DetailedShopStatus)}
                  className="w-full min-h-[38px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs font-semibold outline-none"
                >
                  {DETAILED_STATUSES.map((ds) => (
                    <option key={ds.id} value={ds.id}>
                      {ds.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold opacity-75 block mb-1">
                  Reopen / Resume Time
                </label>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 opacity-60" />
                  <input
                    type="text"
                    value={reopenTime}
                    onChange={(e) => setReopenTime(e.target.value)}
                    onBlur={() => handleSmartStatusUpdate(smart.manual_status)}
                    className="flex-1 min-h-[38px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-bold opacity-75 flex items-center gap-1 mb-1.5">
                <Users className="w-3.5 h-3.5 text-verified-teal" />
                Live Crowd &amp; Counter Wait Time
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {BUSY_LEVELS.map((bl) => (
                  <button
                    key={bl.id}
                    type="button"
                    onClick={() => handleSmartStatusUpdate(smart.manual_status, bl.id, bl.wait)}
                    className={`min-h-[34px] px-2.5 rounded-xl text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap ${
                      smart.busy_level === bl.id
                        ? 'nearby-gradient shadow-sm'
                        : 'bg-black/5 dark:bg-white/10 opacity-80'
                    }`}
                  >
                    {bl.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
          <span className="text-xs font-semibold flex items-center gap-2">
            <Truck className="w-4 h-4 text-verified-teal dark:text-dark-primary" />
            <span>Home Delivery &amp; Buy Now</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(shop?.delivery_enabled)}
            onClick={handleToggleDelivery}
            className={`w-12 h-7 rounded-full p-1 transition flex items-center cursor-pointer ${
              shop?.delivery_enabled
                ? 'justify-end nearby-gradient'
                : 'justify-start bg-black/20 dark:bg-white/20'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </button>
        </div>
      </section>

      {/* Today's Pinned Shop Note & Live Updates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
          <h3 className="font-headline text-sm font-bold flex items-center gap-1.5">
            <StickyNote className="w-4 h-4 text-verified-teal" />
            <span>Today&apos;s Shop Note</span>
          </h3>
          <form onSubmit={handlePublishNote} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <select
                value={noteEmoji}
                onChange={(e) => setNoteEmoji(e.target.value)}
                className="min-h-[38px] rounded-xl bg-black/5 dark:bg-white/10 px-2 text-sm outline-none"
              >
                <option value="⚡">⚡</option>
                <option value="📢">📢</option>
                <option value="☕">☕</option>
                <option value="🎉">🎉</option>
              </select>
              <select
                value={noteHours}
                onChange={(e) => setNoteHours(Number(e.target.value))}
                className="flex-1 min-h-[38px] rounded-xl bg-black/5 dark:bg-white/10 px-2.5 text-xs outline-none"
              >
                <option value={12}>Expires in 12h</option>
                <option value={24}>Expires in 24h</option>
                <option value={48}>Expires in 48h</option>
              </select>
            </div>
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="e.g. Fresh BLDC fans just arrived — 15% off today!"
              className="min-h-[40px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-xl nearby-gradient text-xs font-bold cursor-pointer"
            >
              Pin Note to Shop Profile
            </button>
          </form>

          {(smart?.notes || []).slice(0, 2).map((n) => (
            <div
              key={n.id}
              className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-between gap-2 text-xs"
            >
              <span className="truncate">
                {n.emoji} {n.text}
              </span>
              <button
                type="button"
                onClick={async () => {
                  if (!shop) return;
                  const res = await PinReelAPI.deleteShopNote(shop.id, n.id);
                  setSmart((s) => (s ? { ...s, notes: res.notes } : s));
                }}
                aria-label="Delete note"
                className="text-rose-500 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </section>

        <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
          <h3 className="font-headline text-sm font-bold flex items-center gap-1.5">
            <Megaphone className="w-4 h-4 text-verified-teal" />
            <span>Post Live Stock Update</span>
          </h3>
          <form onSubmit={handlePostUpdate} className="flex flex-col gap-2">
            <input
              type="text"
              value={updateTitle}
              onChange={(e) => setUpdateTitle(e.target.value)}
              placeholder="Update headline"
              className="min-h-[40px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
            />
            <textarea
              rows={2}
              value={updateBody}
              onChange={(e) => setUpdateBody(e.target.value)}
              placeholder="Details on restocks, combo offers, or wait times..."
              className="rounded-xl bg-black/5 dark:bg-white/10 p-2.5 text-xs outline-none resize-none"
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-xl nearby-gradient text-xs font-bold cursor-pointer"
            >
              Publish Store Update
            </button>
          </form>
        </section>
      </div>

      {/* Customer Appointments & Services */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-sm font-bold flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-verified-teal" />
            <span>Visit Appointments ({appointments.length})</span>
          </h3>
        </div>
        <div className="flex flex-col gap-2">
          {appointments.map((apt) => (
            <div
              key={apt.id}
              className="p-3 rounded-xl bg-black/5 dark:bg-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <p className="text-xs font-bold">
                  {apt.customer_name} · {apt.service_name}
                </p>
                <p className="text-[11px] opacity-75">
                  {apt.date_label} at {apt.time_slot} · Status:{' '}
                  <span className="font-bold uppercase">{apt.status}</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    await ensureMerchant();
                    const res = await PinReelAPI.updateAppointmentStatus(apt.id, 'approved');
                    setAppointments((prev) => prev.map((a) => (a.id === apt.id ? res.appointment : a)));
                    showToast('Appointment approved');
                  }}
                  className="px-2.5 py-1.5 rounded-lg nearby-gradient text-[11px] font-bold cursor-pointer"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await ensureMerchant();
                    const res = await PinReelAPI.updateAppointmentStatus(apt.id, 'completed');
                    setAppointments((prev) => prev.map((a) => (a.id === apt.id ? res.appointment : a)));
                    showToast('Marked completed');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-black/10 dark:bg-white/10 text-[11px] font-bold cursor-pointer"
                >
                  Complete
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddService} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
          <input
            type="text"
            value={srvName}
            onChange={(e) => setSrvName(e.target.value)}
            placeholder="Add bookable service (e.g. Repair Check)"
            className="sm:col-span-2 min-h-[38px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs outline-none"
          />
          <input
            type="number"
            value={srvPrice}
            onChange={(e) => setSrvPrice(e.target.value)}
            placeholder="Fee ₹"
            className="min-h-[38px] rounded-xl bg-black/5 dark:bg-white/10 px-3 text-xs font-mono outline-none"
          />
          <button
            type="submit"
            className="min-h-[38px] rounded-xl bg-offer-surface text-on-offer-surface text-xs font-bold cursor-pointer"
          >
            + Add Service
          </button>
        </form>
      </section>

      {/* Pickup & Orders Queue */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-sm font-bold">Pickup &amp; Local Orders</h3>
          <span className="font-mono text-xs font-bold font-tabular opacity-75">
            {orders.length} active
          </span>
        </div>

        {orders.length === 0 ? (
          <p className="text-xs opacity-70">No pending holds or delivery orders right now.</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="bg-black/5 dark:bg-white/5 rounded-xl p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-offer-surface text-on-offer-surface">
                      {ord.pickup_code}
                    </span>
                    <span className="text-xs font-bold truncate">{ord.customer_name}</span>
                  </div>
                  <p className="text-xs opacity-80 mt-1 truncate">
                    {ord.quantity}× {ord.product_title} · ₹
                    {Math.round(ord.total_paise / 100).toLocaleString('en-IN')}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={ord.status === 'Ready for Pickup'}
                  onClick={() => handleMarkReady(ord)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 flex items-center gap-1 cursor-pointer ${
                    ord.status === 'Ready for Pickup'
                      ? 'bg-emerald-600/20 text-emerald-700 dark:text-emerald-300'
                      : 'nearby-gradient'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{ord.status === 'Ready for Pickup' ? 'Ready' : 'Mark Ready'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Product List & Price Controls */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-sm font-bold flex items-center gap-1.5">
            <Package className="w-4 h-4" />
            <span>Product List &amp; Price ({products.length})</span>
          </h3>
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="px-3 py-1.5 rounded-xl nearby-gradient text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Item</span>
          </button>
        </div>

        {showAdd && (
          <form
            onSubmit={handleAddProduct}
            className="bg-black/5 dark:bg-white/5 rounded-xl p-3 flex flex-col gap-2.5"
          >
            <input
              type="text"
              value={itemTitle}
              onChange={(e) => setItemTitle(e.target.value)}
              placeholder="Product title (e.g. Copper Steam Iron)"
              className="bg-white dark:bg-dark-surface text-light-on-surface dark:text-white rounded-lg px-3 py-2 text-xs outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={itemPrice}
                onChange={(e) => setItemPrice(e.target.value)}
                placeholder="Price ₹"
                className="bg-white dark:bg-dark-surface text-light-on-surface dark:text-white rounded-lg px-3 py-2 text-xs font-mono outline-none"
              />
              <input
                type="number"
                value={itemStock}
                onChange={(e) => setItemStock(e.target.value)}
                placeholder="Stock qty"
                className="bg-white dark:bg-dark-surface text-light-on-surface dark:text-white rounded-lg px-3 py-2 text-xs font-mono outline-none"
              />
            </div>
            <button type="submit" className="nearby-gradient py-2 rounded-lg text-xs font-bold cursor-pointer">
              Save Product
            </button>
          </form>
        )}

        <div className="flex flex-col gap-2.5">
          {products.map((p) => (
            <div
              key={p.id}
              className="bg-black/5 dark:bg-white/5 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{p.title}</p>
                <p className="font-mono text-[11px] opacity-75 font-tabular">
                  ₹{Math.round(p.price_paise / 100).toLocaleString('en-IN')} · {p.stock_qty} in stock
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleProductPrice(p)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                    p.show_price
                      ? 'bg-offer-surface text-on-offer-surface'
                      : 'bg-black/10 dark:bg-white/10 opacity-75'
                  }`}
                >
                  {p.show_price ? 'Price: Listed' : 'Price: Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleProductListed(p)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    p.is_listed === 1 ? 'nearby-gradient' : 'bg-black/15 dark:bg-white/15'
                  }`}
                >
                  {p.is_listed === 1 ? 'Listed' : 'Unlisted'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
