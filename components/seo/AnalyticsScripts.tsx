"use client";

import Script from "next/script";
import { GoogleAnalytics } from "@next/third-parties/google";

interface AnalyticsScriptsProps {
  ga4Enabled: boolean;
  ga4MeasurementId: string;
  metaPixelEnabled?: boolean;
  metaPixelId?: string | null;
}

export default function AnalyticsScripts({
  ga4Enabled,
  ga4MeasurementId,
  metaPixelEnabled = false,
  metaPixelId,
}: AnalyticsScriptsProps) {
  const cleanGa4Id = ga4MeasurementId?.trim();
  const cleanPixelId = metaPixelId?.trim();

  return (
    <>
      {ga4Enabled && cleanGa4Id && <GoogleAnalytics gaId={cleanGa4Id} />}

      {metaPixelEnabled && cleanPixelId && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${cleanPixelId}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}
    </>
  );
}
