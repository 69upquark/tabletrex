'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import FloatingConcierge from '@/components/FloatingConcierge';
import ExitOfferBot from '@/components/ExitOfferBot';
import {
  captureAttribution,
  inferSourceLabel,
  sendTelemetry,
  trackEvent,
} from '@/utils/analytics';
import { isDesktopBrowser, toWhatsAppWebUrl } from '@/utils/whatsapp';

const GA4_ID = (process.env.NEXT_PUBLIC_GA4_ID || '').trim();
const GADS_ID = (process.env.NEXT_PUBLIC_GADS_ID || 'AW-18650754113').trim();
const GADS_CONTACT_SEND_TO = (process.env.NEXT_PUBLIC_GADS_CONTACT_SEND_TO || 'AW-18650754113/vrhoCPb5qdIdEMHYr71F').trim();
const META_PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID || '').trim();
const CLARITY_ID = (process.env.NEXT_PUBLIC_CLARITY_ID || '').trim();

const PRIMARY_GTAG_ID = GA4_ID || GADS_ID;

export default function Analytics() {
  const pathname = usePathname();
  const lastTrackedPathRef = useRef('');

  useEffect(() => {
    const attrib = captureAttribution();
    if (!pathname || pathname.startsWith('/stats')) return;
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;

    let refHost = '';
    try {
      if (typeof document !== 'undefined' && document.referrer) {
        const h = new URL(document.referrer).hostname.replace(/^www\./i, '').toLowerCase();
        if (h && h !== 'tabletrex.in') refHost = h;
      }
    } catch {}

    sendTelemetry({
      event_type: 'page_view',
      path: pathname,
      title: typeof document !== 'undefined' ? document.title || '' : '',
      source_label: inferSourceLabel(attrib),
      ...(refHost ? { meta: { ref_host: refHost } } : {}),
    });

    if (
      pathname === '/contact' &&
      GADS_CONTACT_SEND_TO &&
      typeof window !== 'undefined' &&
      typeof window.gtag === 'function'
    ) {
      window.gtag('event', 'conversion', {
        send_to: GADS_CONTACT_SEND_TO,
        value: 1.0,
        currency: 'INR',
      });
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;

    const handleDocumentClick = (event) => {
      const target = event.target;
      if (!target || typeof target.closest !== 'function') return;

      const anchor = target.closest('a[href]');
      if (!anchor || anchor.hasAttribute('data-game-invite')) return;

      const href = anchor.getAttribute('href') || '';
      const isWaMe = href.includes('wa.me');
      const isWaWeb = href.includes('web.whatsapp.com');
      if (!isWaMe && !isWaWeb) return;

      trackEvent('generate_lead', {
        event_category: 'outbound',
        event_label: 'whatsapp_concierge',
        // Order URLs can contain names, addresses and phone numbers.
        link_url: isWaWeb ? 'https://web.whatsapp.com/' : 'https://wa.me/',
        link_text: (anchor.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'WhatsApp',
        page_path: typeof window !== 'undefined' ? window.location.pathname : '/',
        fbEvent: 'Contact',
      });

      if (
        GADS_CONTACT_SEND_TO &&
        typeof window !== 'undefined' &&
        typeof window.gtag === 'function'
      ) {
        window.gtag('event', 'conversion', {
          send_to: GADS_CONTACT_SEND_TO,
          value: 1.0,
          currency: 'INR',
        });
      }

      // On desktop browsers, open WhatsApp Web directly so visitors don't get stuck on app-launch prompts.
      if (isWaMe && isDesktopBrowser()) {
        event.preventDefault();
        window.open(toWhatsAppWebUrl(href), '_blank', 'noopener,noreferrer');
      }
    };

    document.addEventListener('click', handleDocumentClick, true);
    return () => document.removeEventListener('click', handleDocumentClick, true);
  }, []);

  const gtagInitCode = PRIMARY_GTAG_ID
    ? [
        'window.dataLayer = window.dataLayer || [];',
        'function gtag(){window.dataLayer.push(arguments);}',
        'window.gtag = window.gtag || gtag;',
        "gtag('js', new Date());",
        GA4_ID ? `gtag('config', ${JSON.stringify(GA4_ID)});` : '',
        GADS_ID ? `gtag('config', ${JSON.stringify(GADS_ID)});` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  const metaPixelInitCode = META_PIXEL_ID
    ? `
      !function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', ${JSON.stringify(META_PIXEL_ID)});
      fbq('track', 'PageView');
    `
    : '';

  const clarityInitCode = CLARITY_ID
    ? `
      (function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
      })(window, document, "clarity", "script", ${JSON.stringify(CLARITY_ID)});
    `
    : '';

  return (
    <>
      {PRIMARY_GTAG_ID && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(PRIMARY_GTAG_ID)}`}
            strategy="afterInteractive"
          />
          <Script id="google-gtag-init" strategy="afterInteractive">
            {gtagInitCode}
          </Script>
        </>
      )}

      {META_PIXEL_ID && (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {metaPixelInitCode}
        </Script>
      )}

      {CLARITY_ID && (
        <Script id="ms-clarity-init" strategy="afterInteractive">
          {clarityInitCode}
        </Script>
      )}

      {!pathname?.startsWith('/stats') && pathname !== '/play' && (
        <>
          <FloatingConcierge />
          <ExitOfferBot />
        </>
      )}
    </>
  );
}
