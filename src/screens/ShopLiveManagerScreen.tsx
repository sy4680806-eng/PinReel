import React, { useEffect, useState } from 'react';
import { Check, Package, Plus, Store, Truck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { Order, Product, Shop, ShopStatus } from '../types';

export function ShopLiveManagerScreen() {
  const { session, activeShopId, switchDemoRole, showToast } = useApp();
  const ownedShopId = session?.shops?.[0]?.id || activeShopId || 'biz_verma_electronics';

  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [itemTitle, setItemTitle] = useState('');
  const [itemPrice, setItemPrice] = useState('1499');
  const [itemStock, setItemStock] = useState('10');

  const loadData = () => {
    PinReelAPI.getShop(ownedShopId)
      .then((res) => {
        setShop(res.shop);
        setProducts(res.products || []);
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

      {/* 1-Tap Live Shop Status */}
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
