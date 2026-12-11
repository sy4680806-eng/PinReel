import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Film, ImagePlus, MapPin, Sparkles, Tag, Video } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import type { Product } from '../types';
import { SafeImage } from '../components/SafeImage';

const MEDIA_PRESETS = [
  { label: 'Electronics', url: '/src/assets/images/shop_verma_electronics_1796976885208.jpg' },
  { label: 'Chai Pour', url: '/src/assets/images/reel_chai_video_1796976886119.jpg' },
  { label: 'Fresh Mart', url: '/src/assets/images/shop_fresh_mart_1796976886018.jpg' },
  { label: 'Mixer Demo', url: '/src/assets/images/product_mixer_grinder_1796976886335.jpg' },
];

export function CreateReelStoryScreen() {
  const { navParams, activeShopId, navigate, session, showToast, locationLabel } = useApp();
  const [format, setFormat] = useState<'short' | 'long' | 'story'>(
    navParams.createFormat || 'short',
  );
  const [mediaUrl, setMediaUrl] = useState(MEDIA_PRESETS[0].url);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [offerBadgeType, setOfferBadgeType] = useState<'OFFER' | 'CLOSED'>('OFFER');
  const [durationMode, setDurationMode] = useState<'date' | 'days'>('days');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [daysCount, setDaysCount] = useState(3);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    PinReelAPI.getShop(activeShopId)
      .then((res) => {
        setProducts(res.products || []);
        if (res.products?.[0]) setSelectedProductId(res.products[0].id);
      })
      .catch(() => {});
  }, [activeShopId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      try {
        const uploaded = await PinReelAPI.uploadDataUrl(dataUrl);
        setMediaUrl(uploaded.url);
        showToast('Media uploaded!');
      } catch {
        showToast('Please select a PNG/JPG image under 2 MB');
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      navigate('login');
      return;
    }
    if (!title.trim()) {
      showToast('Please enter a title or offer headline.');
      return;
    }
    setPublishing(true);
    try {
      if (format === 'story') {
        await PinReelAPI.createStory({
          title: title.trim(),
          caption: caption.trim() || title.trim(),
          media_url: mediaUrl,
          badge_type: offerBadgeType,
          valid_till: durationMode === 'date' ? `Until ${endDate}` : `${daysCount} days left`,
        });
        showToast('Offer Story published to Map & Feed!');
        navigate('home');
      } else {
        await PinReelAPI.createReel({
          format,
          title: title.trim(),
          caption: caption.trim() || title.trim(),
          media_url: mediaUrl,
          offer_tag: offerBadgeType === 'OFFER' ? 'LIVE OFFER' : 'SHOP NOTE',
          product_id: selectedProductId || undefined,
        });
        showToast(`${format === 'short' ? 'Short Reel' : 'Long Video'} published!`);
        navigate('home');
      }
    } catch (err) {
      showToast((err as Error).message || 'Could not publish');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <form onSubmit={handlePublish} className="flex flex-col gap-4">
      {/* Format Selector */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <h2 className="font-headline text-sm font-bold">Post Format</h2>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'short', label: 'Short Reel', icon: <Sparkles className="w-4 h-4" /> },
            { id: 'long', label: 'Long Video', icon: <Video className="w-4 h-4" /> },
            { id: 'story', label: 'Offer Story', icon: <Tag className="w-4 h-4" /> },
          ].map((f) => {
            const active = format === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFormat(f.id as typeof format)}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold flex flex-col items-center gap-1 cursor-pointer transition ${
                  active ? 'nearby-gradient shadow-md' : 'bg-black/5 dark:bg-white/10'
                }`}
              >
                {f.icon}
                <span>{f.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Media Preview & Upload */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="relative h-52 rounded-xl overflow-hidden bg-black/15">
          <SafeImage src={mediaUrl} alt="Media preview" className="w-full h-full object-cover" />
          <label className="absolute bottom-3 right-3 px-3 py-2 rounded-xl bg-black/70 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-black/85">
            <ImagePlus className="w-4 h-4" />
            <span>Change Media</span>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {MEDIA_PRESETS.map((p) => (
            <button
              key={p.url}
              type="button"
              onClick={() => setMediaUrl(p.url)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                mediaUrl === p.url ? 'nearby-gradient' : 'bg-black/5 dark:bg-white/10'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </section>

      {/* Title, Offer Text & Tag */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <div>
          <label className="text-xs font-bold block mb-1">
            {format === 'story' ? 'Story / Offer Headline' : 'Reel / Video Title'}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. 20% Off Diwali Sale on BLDC Ceiling Fans"
            className="w-full bg-black/5 dark:bg-white/10 rounded-xl px-3.5 py-2.5 text-xs outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-bold block mb-1">Offer / Stock Details</label>
          <textarea
            rows={2}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Describe offer terms, stock count, or walk-in demo hours..."
            className="w-full bg-black/5 dark:bg-white/10 rounded-xl p-3 text-xs outline-none resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setOfferBadgeType('OFFER')}
            className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
              offerBadgeType === 'OFFER' ? 'nearby-gradient' : 'bg-black/5 dark:bg-white/10'
            }`}
          >
            Badge: OFFER
          </button>
          <button
            type="button"
            onClick={() => setOfferBadgeType('CLOSED')}
            className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
              offerBadgeType === 'CLOSED'
                ? 'bg-rose-600 text-white'
                : 'bg-black/5 dark:bg-white/10'
            }`}
          >
            Badge: CLOSED NOTICE
          </button>
        </div>
      </section>

      {/* Story / Offer Duration Picker */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-sm font-bold flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>Auto-Remove Duration</span>
          </h3>
          <span className="text-[11px] opacity-70">Syncs with Map pins</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setDurationMode('days')}
            className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              durationMode === 'days' ? 'nearby-gradient' : 'bg-black/5 dark:bg-white/10'
            }`}
          >
            Number of Days
          </button>
          <button
            type="button"
            onClick={() => setDurationMode('date')}
            className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              durationMode === 'date' ? 'nearby-gradient' : 'bg-black/5 dark:bg-white/10'
            }`}
          >
            Until Offer Ends
          </button>
        </div>

        {durationMode === 'days' ? (
          <div className="flex items-center justify-between bg-black/5 dark:bg-white/10 rounded-xl p-3">
            <span className="text-xs font-medium">Keep live for (1–30 days)</span>
            <input
              type="number"
              min={1}
              max={30}
              value={daysCount}
              onChange={(e) => setDaysCount(Math.min(30, Math.max(1, Number(e.target.value) || 1)))}
              className="w-16 bg-white dark:bg-dark-surface text-light-on-surface dark:text-white rounded-lg px-2 py-1 text-xs font-mono font-bold text-center"
            />
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-black/5 dark:bg-white/10 rounded-xl p-3">
            <Calendar className="w-4 h-4 opacity-70" />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="flex-1 bg-transparent text-xs font-mono outline-none"
            />
          </div>
        )}
      </section>

      {/* Location & Product Tagging */}
      <section className="nearby-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-semibold">
            <MapPin className="w-4 h-4 text-verified-teal dark:text-dark-primary" />
            <span>Location Tag</span>
          </span>
          <span className="opacity-80">{locationLabel}</span>
        </div>

        <div>
          <label className="text-xs font-bold block mb-1">Link Catalog Product (Optional)</label>
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="w-full bg-black/5 dark:bg-white/10 rounded-xl px-3 py-2.5 text-xs outline-none"
          >
            <option value="" className="text-black">
              No product tag
            </option>
            {products.map((p) => (
              <option key={p.id} value={p.id} className="text-black">
                {p.title} (₹{Math.round(p.price_paise / 100)})
              </option>
            ))}
          </select>
        </div>
      </section>

      <button
        type="submit"
        disabled={publishing}
        className="w-full nearby-gradient py-3.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 shadow-xl cursor-pointer disabled:opacity-50"
      >
        <Film className="w-4 h-4" />
        <span>{publishing ? 'Publishing...' : 'Publish to Map & Feed'}</span>
      </button>
    </form>
  );
}
