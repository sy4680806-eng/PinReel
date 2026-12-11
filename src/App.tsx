/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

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
    default:
      return <HomeFeedScreen />;
  }
}

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <AppShell>
          <ScreenRouter />
        </AppShell>
      </AppProvider>
    </ThemeProvider>
  );
}
