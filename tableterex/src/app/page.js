import HomeClient from '@/components/HomeClient';
import { getHomePageJsonLd, serializeJsonLd } from '@/utils/seo';

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(getHomePageJsonLd()) }}
      />
      <HomeClient />
    </>
  );
}
