import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Minus,
  Navigation,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { Order, Product, Shop } from '../types';
import { SafeImage } from '../components/SafeImage';

export function QuickReserveScreen() {
  const { navParams, activeShopId, navigate, session, showToast } = useApp();
  const targetShopId = navParams.shopId || activeShopId || 'biz_verma_electronics';

  const [shop, setShop] = useState<Shop | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [fulfillment, setFulfillment] = useState<'hold' | 'delivery'>('hold');
  const [quantity, setQuantity] = useState(1);
  const [address, setAddress] = useState(
    session?.profile.address || 'B-42, Lajpat Nagar II, New Delhi',
  );
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'cod' | 'pay_at_shop'>('pay_at_shop');
  const [pincode, setPincode] = useState('110024');
  const [pinStatus, setPinStatus] = useState<{
    serviceable: boolean;
    eta: string;
    message: string;
  } | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    PinReelAPI.getShop(targetShopId)
      .then((res) => {
        setShop(res.shop);
        const found =
          res.products.find((p) => p.id === navParams.productId) || res.products[0] || null;
        setProduct(found);
      })
      .catch(() => {});
  }, [targetShopId, navParams.productId]);

  const handleCheckPincode = async () => {
    if (!shop) return;
    const cleanPin = pincode.replace(/\D/g, '').slice(0, 6);
    if (cleanPin.length !== 6) {
      showToast('Enter a valid 6-digit PIN code');
      return;
    }
    setCheckingPin(true);
    try {
      const res = await PinReelAPI.checkDeliveryPincode(shop.id, cleanPin);
      setPinStatus({
        serviceable: res.serviceable,
        eta: res.eta,
        message: res.message,
      });
    } catch (err) {
      showToast((err as Error).message || 'Could not check PIN code');
    } finally {
      setCheckingPin(false);
    }
  };

  const handleConfirm = async () => {
    if (!shop || !product) return;
    if (!session) {
      navigate('login');
      return;
    }
    setSubmitting(true);
    try {
      const res = await PinReelAPI.createOrder({
        business_id: shop.id,
        product_id: product.id,
        quantity,
        fulfillment_mode: fulfillment,
        payment_method: fulfillment === 'hold' ? 'pay_at_shop' : paymentMethod,
        delivery_address: fulfillment === 'delivery' ? `${address} (${pincode})` : undefined,
      });
      setConfirmedOrder(res.order);
      showToast('Order confirmed! +40 loyalty points earned.');
    } catch (err) {
      showToast((err as Error).message || 'Could not confirm reservation');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const activeStep =
      confirmedOrder.status === 'Completed'
        ? 3
        : confirmedOrder.status === 'Ready for Pickup' ||
            confirmedOrder.status === 'Out for Delivery'
          ? 2
          : 1;

    return (
      <div className="nearby-card rounded-2xl p-6 shadow-xl flex flex-col items-center text-center gap-4">
        <span className="w-16 h-16 rounded-full bg-offer-surface text-verified-teal flex items-center justify-center">
          <CheckCircle2 className="w-9 h-9" />
        </span>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-verified-teal dark:text-dark-primary">
            {confirmedOrder.fulfillment_mode === 'hold'
              ? '2-Hour Shop Hold Active'
              : 'Local Delivery Confirmed'}
          </span>
          <h2 className="font-headline text-xl font-bold mt-1">{confirmedOrder.product_title}</h2>
          <p className="text-xs opacity-75 mt-1 font-tabular">
            {confirmedOrder.shop_name} · Qty {confirmedOrder.quantity} · ₹
            {Math.round(confirmedOrder.total_paise / 100).toLocaleString('en-IN')}
          </p>
        </div>

        {/* 3-Step Live Order Tracker */}
        <div className="w-full bg-black/5 dark:bg-white/10 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span>Live Order Tracker</span>
            <span className="text-verified-teal dark:text-dark-primary">
              Step {activeStep} of 3
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { step: 1, label: '1. Confirmed' },
              {
                step: 2,
                label:
                  confirmedOrder.fulfillment_mode === 'hold' ? '2. Ready' : '2. Out for Delivery',
              },
              { step: 3, label: '3. Completed' },
            ].map((s) => {
              const reached = activeStep >= s.step;
              return (
                <div
                  key={s.step}
                  className={`rounded-lg py-2 px-1.5 text-[11px] font-bold transition ${
                    reached
                      ? 'nearby-gradient shadow-sm'
                      : 'bg-black/5 dark:bg-white/5 opacity-60'
                  }`}
                >
                  {s.label}
                </div>
              );
            })}
          </div>
        </div>

        <div className="w-full bg-black/5 dark:bg-white/10 rounded-xl p-4 flex items-center justify-between">
          <div className="text-left">
            <p className="text-[11px] opacity-70">Pickup / Verification Code</p>
            <p className="font-mono text-lg font-bold font-tabular">{confirmedOrder.pickup_code}</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-offer-surface text-on-offer-surface text-xs font-bold">
            {confirmedOrder.status}
          </span>
        </div>

        <div className="w-full grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => navigate('route', { shopId: confirmedOrder.business_id })}
            className="nearby-gradient min-h-[44px] py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Navigation className="w-4 h-4" />
            <span>Navigate to Shop</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('loyalty')}
            className="bg-black/5 dark:bg-white/10 min-h-[44px] py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            View Loyalty Pass
          </button>
        </div>
      </div>
    );
  }

  if (!shop || !product) {
    return (
      <div className="nearby-card rounded-2xl p-6 text-center text-xs opacity-75">
        Loading product summary...
      </div>
    );
  }

  const unitPrice = Math.round(product.price_paise / 100);
  const totalRupees = unitPrice * quantity;

  return (
    <div className="flex flex-col gap-4">
      {/* Product Summary */}
      <section className="nearby-card rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
        <SafeImage
          src={product.image_url}
          alt={product.title}
          className="w-20 h-20 rounded-xl object-cover shrink-0"
        />
        <div className="min-w-0 flex-1">
          <span className="text-[11px] font-semibold opacity-70">{shop.shop_name}</span>
          <h2 className="font-headline text-base font-bold truncate">{product.title}</h2>
          <p className="font-mono text-base font-bold text-light-primary dark:text-dark-primary font-tabular mt-1">
            ₹{unitPrice.toLocaleString('en-IN')}
          </p>
        </div>
      </section>

      {/* Delivery Availability PIN Checker */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-verified-teal dark:text-dark-primary" />
            <span>Check Delivery PIN Code</span>
          </span>
          <span className="text-[11px] opacity-70">Local hyperlocal check</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="6-digit PIN (e.g. 110024)"
            aria-label="6-digit delivery PIN code"
            className="flex-1 min-h-[44px] bg-black/5 dark:bg-white/10 rounded-xl px-3 text-xs font-mono font-tabular outline-none"
          />
          <button
            type="button"
            disabled={checkingPin}
            onClick={handleCheckPincode}
            className="nearby-gradient min-h-[44px] px-4 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {checkingPin ? 'Checking...' : 'Check'}
          </button>
        </div>
        {pinStatus && (
          <div
            className={`rounded-xl px-3 py-2 text-xs font-semibold ${
              pinStatus.serviceable
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
            }`}
          >
            {pinStatus.message} · ETA: {pinStatus.eta}
          </div>
        )}
      </section>

      {/* Fulfillment Mode */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <h3 className="font-headline text-sm font-bold">Choose Fulfillment Mode</h3>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setFulfillment('hold');
              setPaymentMethod('pay_at_shop');
            }}
            className={`p-3 rounded-xl text-left border cursor-pointer transition ${
              fulfillment === 'hold'
                ? 'nearby-gradient border-transparent shadow-md'
                : 'bg-black/5 dark:bg-white/5 border-transparent'
            }`}
          >
            <Store className="w-4 h-4 mb-1.5" />
            <p className="text-xs font-bold">Hold at Shop</p>
            <p className="text-[11px] opacity-80">2h hold · ₹0 advance</p>
          </button>

          <button
            type="button"
            disabled={!shop.delivery_enabled}
            onClick={() => {
              setFulfillment('delivery');
              setPaymentMethod('upi');
            }}
            className={`p-3 rounded-xl text-left border cursor-pointer transition disabled:opacity-45 ${
              fulfillment === 'delivery'
                ? 'nearby-gradient border-transparent shadow-md'
                : 'bg-black/5 dark:bg-white/5 border-transparent'
            }`}
          >
            <Truck className="w-4 h-4 mb-1.5" />
            <p className="text-xs font-bold">Local Delivery</p>
            <p className="text-[11px] opacity-80">
              {shop.delivery_enabled ? `Within ${shop.delivery_eta} · Free` : 'Pickup only'}
            </p>
          </button>
        </div>

        {/* Quantity Stepper */}
        <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
          <span className="text-xs font-semibold">Quantity ({product.stock_qty} in stock)</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-11 h-11 rounded-lg bg-black/5 dark:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="font-mono text-sm font-bold font-tabular w-6 text-center">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(Math.min(4, product.stock_qty || 4), q + 1))}
              aria-label="Increase quantity"
              className="w-11 h-11 rounded-lg bg-black/5 dark:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Delivery Details if Local Delivery */}
      {fulfillment === 'delivery' && (
        <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
          <h3 className="font-headline text-sm font-bold">Delivery Address &amp; Payment</h3>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            aria-label="Delivery address"
            className="min-h-[44px] bg-black/5 dark:bg-white/10 rounded-xl px-3 py-2.5 text-xs outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'upi', label: 'UPI Now' },
              { id: 'cod', label: 'Cash on Delivery' },
            ].map((pm) => (
              <button
                key={pm.id}
                type="button"
                onClick={() => setPaymentMethod(pm.id as 'upi' | 'cod')}
                className={`min-h-[44px] py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                  paymentMethod === pm.id
                    ? 'nearby-gradient shadow-sm'
                    : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                {pm.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Trust Guarantee */}
      <section className="nearby-card rounded-2xl p-3.5 flex items-center gap-3 text-xs">
        <ShieldCheck className="w-5 h-5 text-verified-teal dark:text-dark-primary shrink-0" />
        <p className="opacity-85">
          Nearby Guarantee: Inspect product at the counter or doorstep before settling. Instant
          cancellation anytime within 2 hours.
        </p>
      </section>

      {/* Bottom Total & Confirm */}
      <button
        type="button"
        disabled={submitting}
        onClick={handleConfirm}
        className="w-full min-h-[48px] nearby-gradient py-3.5 px-5 rounded-2xl text-sm font-bold flex items-center justify-between shadow-xl cursor-pointer disabled:opacity-50"
      >
        <span className="flex items-center gap-2">
          <ShoppingBag className="w-4 h-4" />
          <span>
            {submitting
              ? 'Confirming...'
              : fulfillment === 'hold'
                ? 'Hold Item at Shop (₹0 Now)'
                : 'Confirm Local Delivery'}
          </span>
        </span>
        <span className="font-mono font-tabular">₹{totalRupees.toLocaleString('en-IN')}</span>
      </button>
    </div>
  );
}
