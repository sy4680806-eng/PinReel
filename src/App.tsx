/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppShell } from './components/AppShell';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { BusinessShopScreen } from './screens/BusinessShopScreen';
import { CreateProfileScreen } from './screens/CreateProfileScreen';
import { CreateReelStoryScreen } from './screens/CreateReelStoryScreen';
import { HomeFeedScreen } from './screens/HomeFeedScreen';
import { LoginOnboardingScreen } from './screens/LoginOnboardingScreen';
import { LoyaltyCouponsScreen } from './screens/LoyaltyCouponsScreen';
import { NearbyMapScreen } from './screens/NearbyMapScreen';
import { PersonalProfileScreen } from './screens/PersonalProfileScreen';
import { QuickReserveScreen } from './screens/QuickReserveScreen';
import { RealtimeRouteScreen } from './screens/RealtimeRouteScreen';
import { SettingsPrivacyScreen } from './screens/SettingsPrivacyScreen';
import { ShopAnalyticsScreen } from './screens/ShopAnalyticsScreen';
import { ShopChatScreen } from './screens/ShopChatScreen';
import { ShopLiveManagerScreen } from './screens/ShopLiveManagerScreen';
import { StoryViewerScreen } from './screens/StoryViewerScreen';
import { TopRatedScreen } from './screens/TopRatedScreen';
import { EventsScreen } from './screens/EventsScreen';
import { UserProfileScreen } from './screens/UserProfileScreen';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 text-white">
          <div className="nearby-card rounded-2xl p-6 max-w-md w-full text-center flex flex-col gap-3 shadow-xl">
            <h1 className="font-headline text-lg font-bold">Nearby encountered an issue</h1>
            <p className="text-xs opacity-80">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="nearby-gradient py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScreenRouter() {
  const { screen } = useApp();

  switch (screen) {
    case 'home':
      return <HomeFeedScreen />;
    case 'explore':
      return <NearbyMapScreen />;
    case 'story':
      return <StoryViewerScreen />;
    case 'shop':
      return <BusinessShopScreen />;
    case 'top-rated':
      return <TopRatedScreen />;
    case 'route':
      return <RealtimeRouteScreen />;
    case 'reserve':
      return <QuickReserveScreen />;
    case 'loyalty':
      return <LoyaltyCouponsScreen />;
    case 'chat':
      return <ShopChatScreen />;
    case 'create':
      return <CreateReelStoryScreen />;
    case 'profile':
      return <PersonalProfileScreen />;
    case 'shop-manager':
      return <ShopLiveManagerScreen />;
    case 'analytics':
      return <ShopAnalyticsScreen />;
    case 'settings':
      return <SettingsPrivacyScreen />;
    case 'login':
      return <LoginOnboardingScreen />;
    case 'create-profile':
      return <CreateProfileScreen />;
    case 'events':
      return <EventsScreen />;
    case 'user-profile':
      return <UserProfileScreen />;
    default:
      return <HomeFeedScreen />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AppProvider>
          <AppShell>
            <ScreenRouter />
          </AppShell>
        </AppProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
