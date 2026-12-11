import logoImg from '../assets/images/nearby_app_logo_1796976884792.jpg';
import vermaImg from '../assets/images/shop_verma_electronics_1796976885208.jpg';
import chaiImg from '../assets/images/reel_chai_video_1796976886119.jpg';
import freshMartImg from '../assets/images/shop_fresh_mart_1796976886018.jpg';
import mapBgImg from '../assets/images/map_neighborhood_bg_1796976885150.jpg';
import mixerImg from '../assets/images/product_mixer_grinder_1796976886335.jpg';

export const ASSETS = {
  logo: logoImg,
  verma: vermaImg,
  chai: chaiImg,
  freshMart: freshMartImg,
  mapBg: mapBgImg,
  mixer: mixerImg,
} as const;

const LEGACY_PATH_MAP: Record<string, string> = {
  '/src/assets/images/nearby_app_logo_1796976884792.jpg': logoImg,
  '/src/assets/images/shop_verma_electronics_1796976885208.jpg': vermaImg,
  '/src/assets/images/reel_chai_video_1796976886119.jpg': chaiImg,
  '/src/assets/images/shop_fresh_mart_1796976886018.jpg': freshMartImg,
  '/src/assets/images/map_neighborhood_bg_1796976885150.jpg': mapBgImg,
  '/src/assets/images/product_mixer_grinder_1796976886335.jpg': mixerImg,
};

export function resolveAssetUrl(src?: string): string {
  if (!src) return '';
  if (LEGACY_PATH_MAP[src]) return LEGACY_PATH_MAP[src];
  return src;
}
