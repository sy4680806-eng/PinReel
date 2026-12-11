import React, { useState } from 'react';
import { ArrowRight, Briefcase, KeyRound, Mail, Phone, Sparkles, User } from 'lucide-react';
import { APP_LOGO_SRC, useApp } from '../context/AppContext';
import { PinReelAPI } from '../lib/api';
import { SafeImage } from '../components/SafeImage';

export function LoginOnboardingScreen() {
  const { navigate, setSessionData, switchDemoRole, showToast } = useApp();

  const [authTab, setAuthTab] = useState<'signup' | 'login'>('signup');
  const [role, setRole] = useState<'personal' | 'merchant'>('personal');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');

  const [showEmailForm, setShowEmailForm] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const clean = phoneInput.replace(/\D/g, '');
    if (clean.length < 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    setBusy(true);
    try {
      const formatted = `+91 ${clean.slice(-10)}`;
      const res = await PinReelAPI.requestOtp(formatted);
      setOtpSent(true);
      setDevOtpHint(res.dev_otp);
      setOtpCode(res.dev_otp);
      showToast(`OTP sent! Test code: ${res.dev_otp}`);
    } catch (err) {
      setError((err as Error).message || 'Could not send OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const formatted = `+91 ${phoneInput.replace(/\D/g, '').slice(-10)}`;
      const res = await PinReelAPI.verifyOtp({
        identifier: formatted,
        code: otpCode.trim(),
        role,
      });
      try {
        localStorage.removeItem('nearby_logged_out');
      } catch {
        // ignore
      }
      setSessionData(res);
      if (authTab === 'signup' || res.isNew) {
        navigate('create-profile');
      } else {
        navigate('home');
      }
    } catch (err) {
      setError((err as Error).message || 'Invalid OTP code.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res =
        authTab === 'signup'
          ? await PinReelAPI.register({
              email: email.trim(),
              password,
              full_name: fullName.trim() || 'Nearby Neighbor',
              role,
            })
          : await PinReelAPI.login({
              identifier: email.trim(),
              password,
            });
      try {
        localStorage.removeItem('nearby_logged_out');
      } catch {
        // ignore
      }
      setSessionData(res);
      if (authTab === 'signup') {
        navigate('create-profile');
      } else {
        navigate('home');
      }
    } catch (err) {
      setError((err as Error).message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md flex flex-col gap-5">
        {/* Brand Hero */}
        <div className="flex flex-col items-center text-center gap-2.5 text-white">
          <SafeImage
            src={APP_LOGO_SRC}
            alt="Nearby"
            className="w-16 h-16 rounded-2xl object-cover shadow-xl border-2 border-white/30"
          />
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">Nearby</h1>
            <p className="text-xs text-white/80 mt-0.5">
              Discover local shops, video reels &amp; real-time neighborhood offers
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="nearby-card rounded-3xl p-5 shadow-2xl flex flex-col gap-4">
          {/* Sign Up / Log In Tabs */}
          <div className="bg-black/5 dark:bg-white/10 rounded-xl p-1 grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                setOtpSent(false);
                setError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                authTab === 'signup' ? 'nearby-gradient shadow' : 'opacity-75'
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setOtpSent(false);
                setError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                authTab === 'login' ? 'nearby-gradient shadow' : 'opacity-75'
              }`}
            >
              Log In
            </button>
          </div>

          {/* Account Role Selector */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRole('personal')}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border cursor-pointer ${
                role === 'personal'
                  ? 'border-light-primary bg-offer-surface text-on-offer-surface'
                  : 'border-transparent bg-black/5 dark:bg-white/10'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Personal User</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('merchant')}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border cursor-pointer ${
                role === 'merchant'
                  ? 'border-light-primary bg-offer-surface text-on-offer-surface'
                  : 'border-transparent bg-black/5 dark:bg-white/10'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Business</span>
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 px-3 py-2 text-xs font-semibold">
              {error}
            </div>
          )}

          {!showEmailForm ? (
            !otpSent ? (
              <form onSubmit={handleRequestOtp} className="flex flex-col gap-3">
                <label className="text-xs font-bold block">Mobile Number (+91)</label>
                <div className="flex items-center gap-2 bg-black/5 dark:bg-white/10 rounded-xl px-3.5 py-2.5">
                  <Phone className="w-4 h-4 opacity-60 shrink-0" />
                  <span className="font-mono text-xs font-bold opacity-80">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="98110 42190"
                    className="flex-1 bg-transparent text-sm font-mono outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full nearby-gradient py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer"
                >
                  <span>{busy ? 'Sending...' : 'Send OTP'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">Enter 6-Digit OTP</span>
                  <button
                    type="button"
                    onClick={() => setOtpSent(false)}
                    className="opacity-70 underline cursor-pointer"
                  >
                    Change Number
                  </button>
                </div>
                {devOtpHint && (
                  <p className="text-[11px] px-3 py-1.5 rounded-lg bg-offer-surface text-on-offer-surface font-mono font-semibold">
                    Preview OTP Code: {devOtpHint}
                  </p>
                )}
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="6-digit OTP"
                  className="bg-black/5 dark:bg-white/10 rounded-xl px-4 py-3 text-center font-mono text-lg tracking-widest outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full nearby-gradient py-3 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {busy ? 'Verifying...' : 'Verify & Continue'}
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3">
              {authTab === 'signup' && (
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={role === 'merchant' ? 'Business / Owner Name' : 'Full Name'}
                  className="bg-black/5 dark:bg-white/10 rounded-xl px-3.5 py-2.5 text-xs outline-none"
                />
              )}
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="bg-black/5 dark:bg-white/10 rounded-xl px-3.5 py-2.5 text-xs outline-none"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (6+ chars)"
                className="bg-black/5 dark:bg-white/10 rounded-xl px-3.5 py-2.5 text-xs outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full nearby-gradient py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>{authTab === 'signup' ? 'Create Account' : 'Log In'}</span>
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={() => {
              setShowEmailForm((s) => !s);
              setError('');
            }}
            className="w-full py-2.5 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{showEmailForm ? 'Use Mobile OTP Instead' : 'Continue with Email & Password'}</span>
          </button>

          {/* Instant Demo Access */}
          <div className="pt-3 border-t border-black/10 dark:border-white/10 flex flex-col gap-2">
            <span className="text-[11px] opacity-70 text-center flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>Quick Preview Accounts</span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  await switchDemoRole('personal');
                  navigate('home');
                }}
                className="py-2 rounded-xl bg-offer-surface text-on-offer-surface text-xs font-bold cursor-pointer"
              >
                Personal Demo
              </button>
              <button
                type="button"
                onClick={async () => {
                  await switchDemoRole('merchant');
                  navigate('home');
                }}
                className="py-2 rounded-xl bg-offer-surface text-on-offer-surface text-xs font-bold cursor-pointer"
              >
                Business Demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
