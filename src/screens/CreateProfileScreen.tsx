import React, { useState } from 'react';
import { Camera, CheckCircle2, MapPin } from 'lucide-react';
import { APP_LOGO_SRC, useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import { SafeImage } from '../components/SafeImage';

export function CreateProfileScreen() {
  const { session, setSessionData, navigate, showToast } = useApp();
  const [fullName, setFullName] = useState(session?.profile.full_name || '');
  const [handle, setHandle] = useState(session?.profile.handle || '');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState(session?.profile.address || 'Lajpat Nagar, New Delhi');
  const [bio, setBio] = useState(session?.profile.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(session?.profile.avatar_url || APP_LOGO_SRC);
  const [saving, setSaving] = useState(false);

  const handleNameChange = (val: string) => {
    setFullName(val);
    const autoHandle = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    if (autoHandle) setHandle(autoHandle);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await PinReelAPI.uploadDataUrl(String(reader.result || ''));
        setAvatarUrl(res.url);
      } catch {
        showToast('Please choose an image under 2 MB');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await PinReelAPI.updateProfile({
        full_name: fullName.trim() || 'Nearby Neighbor',
        handle: handle.trim() || 'nearby_member',
        password: password.length >= 6 ? password : undefined,
        address: address.trim(),
        city: address.split(',').pop()?.trim() || 'New Delhi',
        bio: bio.trim(),
        avatar_url: avatarUrl,
      });
      setSessionData(updated);
      showToast('Profile ready! Welcome to Nearby.');
      navigate('home');
    } catch (err) {
      showToast((err as Error).message || 'Could not save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form
        onSubmit={handleSave}
        className="w-full max-w-md nearby-card rounded-3xl p-6 shadow-2xl flex flex-col gap-4"
      >
        <div className="text-center">
          <span className="text-[11px] font-bold uppercase tracking-wider text-verified-teal dark:text-dark-primary">
            Step 2 of 2
          </span>
          <h1 className="font-headline text-xl font-bold mt-0.5">Complete Your Profile</h1>
          <p className="text-xs opacity-75">Personalize how neighbors and local shops see you</p>
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="relative">
            <SafeImage
              src={avatarUrl}
              alt="Profile photo"
              className="w-20 h-20 rounded-full object-cover border-4 border-offer-surface shadow"
            />
            <label className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full nearby-gradient flex items-center justify-center cursor-pointer shadow">
              <Camera className="w-4 h-4" />
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold block mb-1">Full / Business Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="e.g. Akash Sharma"
            className="w-full bg-black/5 dark:bg-white/10 rounded-xl px-3.5 py-2.5 text-xs outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-bold block mb-1">Username Handle</label>
          <input
            type="text"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="akash_local"
            className="w-full bg-black/5 dark:bg-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-bold block mb-1">Set Password (Optional)</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="6+ characters for email login"
            className="w-full bg-black/5 dark:bg-white/10 rounded-xl px-3.5 py-2.5 text-xs outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-bold block mb-1">Neighborhood / City</label>
          <div className="flex items-center gap-2 bg-black/5 dark:bg-white/10 rounded-xl px-3.5 py-2.5">
            <MapPin className="w-4 h-4 opacity-60 shrink-0" />
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="flex-1 bg-transparent text-xs outline-none"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold block mb-1">Bio</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="What local deals or items do you share?"
            className="w-full bg-black/5 dark:bg-white/10 rounded-xl p-3 text-xs outline-none resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full nearby-gradient py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save & Enter Nearby'}</span>
        </button>
      </form>
    </div>
  );
}
