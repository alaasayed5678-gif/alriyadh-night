import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'الرياض ليلًا', description: 'رحلة ثلاثية الأبعاد في الرياض ليلًا: تقودها بالتمرير، وتعبر من فتحة برج المملكة.', icons: { icon: '/icon.svg' } };
export const viewport: Viewport = { themeColor: '#05060d', width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="ar" dir="rtl"><head><link rel="preload" href="/fonts/thmanyahserifdisplay-Bold.woff" as="font" type="font/woff" crossOrigin="" /></head><body>{children}</body></html>;
}
