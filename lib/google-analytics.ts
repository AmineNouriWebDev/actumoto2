import crypto from "crypto";
import prisma from "@/lib/prisma";
import { PRICE_BUCKET_ORDER, getPriceBucket } from "@/lib/analytics-helpers";

const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
];

let cachedToken: { accessToken: string; expiresAt: number } | null = null;

async function getGoogleAccessToken(): Promise<string | null> {
  const clientEmail = process.env.GOOGLE_SA_CLIENT_EMAIL?.trim();
  const rawKey = process.env.GOOGLE_SA_PRIVATE_KEY;
  if (!clientEmail || !rawKey) return null;

  const privateKey = rawKey.replace(/\\n/g, "\n");
  const nowSec = Math.floor(Date.now() / 1000);

  if (cachedToken && cachedToken.expiresAt > nowSec + 120) {
    return cachedToken.accessToken;
  }

  const encode = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj)).toString("base64url");

  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: clientEmail,
    scope: SCOPES.join(" "),
    aud: TOKEN_ENDPOINT,
    exp: nowSec + 3600,
    iat: nowSec,
  })}`;

  const signature = crypto
    .createSign("RSA-SHA256")
    .update(unsigned)
    .sign(privateKey, "base64url");

  const res = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google OAuth error (${res.status}): ${text}`);
  }

  const json = await res.json();
  cachedToken = {
    accessToken: json.access_token,
    expiresAt: nowSec + Number(json.expires_in || 3600),
  };
  return cachedToken.accessToken;
}

function formatDateYMD(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 86400 * 1000);
  return d.toISOString().slice(0, 10);
}

async function resolveGscSiteUrl(
  accessToken: string,
  preferredSiteUrl: string
): Promise<{ siteUrl: string; unverifiedMatch: boolean }> {
  try {
    const res = await fetch("https://searchconsole.googleapis.com/webmasters/v3/sites", {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!res.ok) return { siteUrl: preferredSiteUrl, unverifiedMatch: false };
    const json = await res.json();
    const entries: Array<{ siteUrl?: string; permissionLevel?: string }> = json?.siteEntry || [];
    const verified = entries.filter(
      (e) => e.siteUrl && e.permissionLevel && e.permissionLevel !== "siteUnverifiedUser"
    );

    const normalize = (u: string) => u.replace(/\/+$/, "").toLowerCase();
    const exactVerified = verified.find(
      (e) => normalize(e.siteUrl || "") === normalize(preferredSiteUrl)
    );
    if (exactVerified?.siteUrl) {
      return { siteUrl: exactVerified.siteUrl, unverifiedMatch: false };
    }

    const candidates = ["https://actumoto.tn/", "sc-domain:actumoto.tn", "https://www.actumoto.tn/"];
    for (const c of candidates) {
      const hit = verified.find((e) => normalize(e.siteUrl || "") === normalize(c));
      if (hit?.siteUrl) {
        return { siteUrl: hit.siteUrl, unverifiedMatch: false };
      }
    }

    if (verified[0]?.siteUrl) {
      return { siteUrl: verified[0].siteUrl, unverifiedMatch: false };
    }

    const unverifiedMatch = entries.some((e) => e.permissionLevel === "siteUnverifiedUser");
    return { siteUrl: preferredSiteUrl, unverifiedMatch };
  } catch {
    return { siteUrl: preferredSiteUrl, unverifiedMatch: false };
  }
}

async function fetchGscQuery(
  accessToken: string,
  siteUrl: string,
  body: Record<string, unknown>
) {
  const encodedSite = encodeURIComponent(siteUrl);
  const res = await fetch(
    `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Search Console (${res.status}): ${errText}`);
  }
  return res.json();
}

async function fetchGa4Report(
  accessToken: string,
  propertyId: string,
  body: Record<string, unknown>
) {
  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GA4 (${res.status}): ${errText}`);
  }
  return res.json();
}

async function fetchGa4Realtime(accessToken: string, propertyId: string) {
  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runRealtimeReport`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ metrics: [{ name: "activeUsers" }] }),
      cache: "no-store",
    }
  );
  if (!res.ok) return 0;
  const json = await res.json();
  return Number(json?.rows?.[0]?.metricValues?.[0]?.value || 0);
}

export async function getDashboardAnalytics(days = 30) {
  const safeDays = days === 1 || days === 7 || days === 90 ? days : 30;
  const now = new Date();
  const sinceDate =
    safeDays === 1
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
      : new Date(Date.now() - safeDays * 86400 * 1000);

  const settings = (await prisma.siteSettings.findFirst().catch(() => null)) as any;
  const ga4PropertyId = (
    settings?.ga4PropertyId ||
    process.env.GA4_PROPERTY_ID ||
    ""
  )
    .toString()
    .trim();
  const gscSiteUrl = (process.env.GSC_SITE_URL || "https://actumoto.tn/").trim();

  let accessToken: string | null = null;
  let authError: string | null = null;
  try {
    accessToken = await getGoogleAccessToken();
  } catch (err: any) {
    authError = err?.message || "Erreur d'authentification Google";
  }

  // 1. Google Search Console
  const gsc: any = {
    connected: false,
    siteUrl: gscSiteUrl,
    error: authError,
    totals: { clicks: 0, impressions: 0, ctr: 0, position: 0 },
    daily: [] as Array<{ date: string; clicks: number; impressions: number }>,
    queries: [] as Array<{ query: string; clicks: number; impressions: number; ctr: number; position: number }>,
    pages: [] as Array<{ page: string; clicks: number; impressions: number; ctr: number; position: number }>,
    devices: [] as Array<{ device: string; clicks: number; impressions: number }>,
    countries: [] as Array<{ country: string; clicks: number; impressions: number }>,
  };

  if (accessToken) {
    let resolvedSiteUrl = gscSiteUrl;
    let unverifiedMatch = false;
    try {
      const resolved = await resolveGscSiteUrl(accessToken, gscSiteUrl);
      resolvedSiteUrl = resolved.siteUrl;
      unverifiedMatch = resolved.unverifiedMatch;
      gsc.siteUrl = resolvedSiteUrl;

      const startDate = formatDateYMD(safeDays);
      const endDate = formatDateYMD(0);
      const [totalsRes, dailyRes, queriesRes, pagesRes, devicesRes, countriesRes] =
        await Promise.all([
          fetchGscQuery(accessToken, resolvedSiteUrl, { startDate, endDate }),
          fetchGscQuery(accessToken, resolvedSiteUrl, {
            startDate,
            endDate,
            dimensions: ["date"],
            rowLimit: 95,
          }),
          fetchGscQuery(accessToken, resolvedSiteUrl, {
            startDate,
            endDate,
            dimensions: ["query"],
            rowLimit: 20,
          }),
          fetchGscQuery(accessToken, resolvedSiteUrl, {
            startDate,
            endDate,
            dimensions: ["page"],
            rowLimit: 20,
          }),
          fetchGscQuery(accessToken, resolvedSiteUrl, {
            startDate,
            endDate,
            dimensions: ["device"],
            rowLimit: 10,
          }),
          fetchGscQuery(accessToken, resolvedSiteUrl, {
            startDate,
            endDate,
            dimensions: ["country"],
            rowLimit: 10,
          }),
        ]);

      const tRow = totalsRes?.rows?.[0];
      gsc.connected = true;
      gsc.error = null;
      if (tRow) {
        gsc.totals = {
          clicks: Number(tRow.clicks || 0),
          impressions: Number(tRow.impressions || 0),
          ctr: Number(tRow.ctr || 0),
          position: Number(tRow.position || 0),
        };
      }
      gsc.daily = (dailyRes?.rows || [])
        .map((r: any) => ({
          date: r.keys?.[0] || "",
          clicks: Number(r.clicks || 0),
          impressions: Number(r.impressions || 0),
        }))
        .sort((a: any, b: any) => a.date.localeCompare(b.date));

      gsc.queries = (queriesRes?.rows || []).map((r: any) => ({
        query: r.keys?.[0] || "",
        clicks: Number(r.clicks || 0),
        impressions: Number(r.impressions || 0),
        ctr: Number(r.ctr || 0),
        position: Number(r.position || 0),
      }));

      gsc.pages = (pagesRes?.rows || []).map((r: any) => ({
        page: String(r.keys?.[0] || "").replace(/^https?:\/\/[^/]+/, "") || "/",
        clicks: Number(r.clicks || 0),
        impressions: Number(r.impressions || 0),
        ctr: Number(r.ctr || 0),
        position: Number(r.position || 0),
      }));

      gsc.devices = (devicesRes?.rows || []).map((r: any) => ({
        device: String(r.keys?.[0] || "OTHER"),
        clicks: Number(r.clicks || 0),
        impressions: Number(r.impressions || 0),
      }));

      gsc.countries = (countriesRes?.rows || []).map((r: any) => ({
        country: String(r.keys?.[0] || "").toUpperCase(),
        clicks: Number(r.clicks || 0),
        impressions: Number(r.impressions || 0),
      }));
    } catch (err: any) {
      const rawMsg = err?.message || "Erreur Search Console";
      const saEmail = process.env.GOOGLE_SA_CLIENT_EMAIL?.trim() || "compte de service Google";
      if (unverifiedMatch || rawMsg.includes("403") || rawMsg.includes("sufficient permission")) {
        gsc.error = `Accès refusé (403) sur ${resolvedSiteUrl} : propriété non confirmée pour le compte API (${saEmail}). Validez ${resolvedSiteUrl} puis retirez et ré-ajoutez cet email dans Search Console → Paramètres → Utilisateurs et autorisations (accès Complet ou Restreint).`;
      } else {
        gsc.error = rawMsg;
      }
    }
  }

  // 2. Google Analytics 4 Data API
  const ga4: any = {
    connected: false,
    propertyId: ga4PropertyId || null,
    needsPropertyId: !ga4PropertyId,
    error: !ga4PropertyId
      ? "Renseignez l'ID de propriété GA4 numérique (différent du numéro de compte) dans Paramètres ou ci-dessous."
      : authError,
    realtimeUsers: 0,
    totals: {
      activeUsers: 0,
      newUsers: 0,
      sessions: 0,
      pageViews: 0,
      avgSessionDuration: 0,
      bounceRate: 0,
    },
    daily: [] as Array<{ date: string; users: number; sessions: number; pageViews: number }>,
    channels: [] as Array<{ channel: string; sessions: number; users: number }>,
    devices: [] as Array<{ device: string; users: number; sessions: number }>,
    cities: [] as Array<{ city: string; users: number; sessions: number }>,
    topPages: [] as Array<{ path: string; title: string; views: number; users: number }>,
  };

  if (accessToken && ga4PropertyId) {
    const startDate = safeDays === 1 ? "today" : `${safeDays}daysAgo`;
    const endDate = "today";
    const timeDim = safeDays === 1 ? "dateHour" : "date";
    try {
      const [
        realtimeUsers,
        summaryRes,
        dailyRes,
        channelsRes,
        devicesRes,
        citiesRes,
        pagesRes,
      ] = await Promise.all([
        fetchGa4Realtime(accessToken, ga4PropertyId),
        fetchGa4Report(accessToken, ga4PropertyId, {
          dateRanges: [{ startDate, endDate }],
          metrics: [
            { name: "activeUsers" },
            { name: "newUsers" },
            { name: "sessions" },
            { name: "screenPageViews" },
            { name: "averageSessionDuration" },
            { name: "bounceRate" },
          ],
        }),
        fetchGa4Report(accessToken, ga4PropertyId, {
          dateRanges: [{ startDate, endDate }],
          dimensions: [{ name: timeDim }],
          metrics: [
            { name: "activeUsers" },
            { name: "sessions" },
            { name: "screenPageViews" },
          ],
          orderBys: [{ dimension: { dimensionName: timeDim } }],
        }),
        fetchGa4Report(accessToken, ga4PropertyId, {
          dateRanges: [{ startDate, endDate }],
          dimensions: [{ name: "sessionDefaultChannelGroup" }],
          metrics: [{ name: "sessions" }, { name: "activeUsers" }],
          limit: 8,
        }),
        fetchGa4Report(accessToken, ga4PropertyId, {
          dateRanges: [{ startDate, endDate }],
          dimensions: [{ name: "deviceCategory" }],
          metrics: [{ name: "activeUsers" }, { name: "sessions" }],
        }),
        fetchGa4Report(accessToken, ga4PropertyId, {
          dateRanges: [{ startDate, endDate }],
          dimensions: [{ name: "city" }],
          metrics: [{ name: "activeUsers" }, { name: "sessions" }],
          limit: 10,
        }),
        fetchGa4Report(accessToken, ga4PropertyId, {
          dateRanges: [{ startDate, endDate }],
          dimensions: [{ name: "pagePath" }, { name: "pageTitle" }],
          metrics: [{ name: "screenPageViews" }, { name: "activeUsers" }],
          limit: 20,
        }),
      ]);

      ga4.connected = true;
      ga4.error = null;
      ga4.realtimeUsers = realtimeUsers;

      const mv = summaryRes?.rows?.[0]?.metricValues || [];
      ga4.totals = {
        activeUsers: Number(mv[0]?.value || 0),
        newUsers: Number(mv[1]?.value || 0),
        sessions: Number(mv[2]?.value || 0),
        pageViews: Number(mv[3]?.value || 0),
        avgSessionDuration: Number(mv[4]?.value || 0),
        bounceRate: Number(mv[5]?.value || 0),
      };

      ga4.daily = (dailyRes?.rows || []).map((r: any) => {
        const rawDate = String(r.dimensionValues?.[0]?.value || "");
        const formattedDate =
          rawDate.length === 10
            ? `${rawDate.slice(8, 10)}h`
            : rawDate.length === 8
            ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
            : rawDate;
        return {
          date: formattedDate,
          users: Number(r.metricValues?.[0]?.value || 0),
          sessions: Number(r.metricValues?.[1]?.value || 0),
          pageViews: Number(r.metricValues?.[2]?.value || 0),
        };
      });

      ga4.channels = (channelsRes?.rows || []).map((r: any) => ({
        channel: String(r.dimensionValues?.[0]?.value || "Direct"),
        sessions: Number(r.metricValues?.[0]?.value || 0),
        users: Number(r.metricValues?.[1]?.value || 0),
      }));

      ga4.devices = (devicesRes?.rows || []).map((r: any) => ({
        device: String(r.dimensionValues?.[0]?.value || "desktop"),
        users: Number(r.metricValues?.[0]?.value || 0),
        sessions: Number(r.metricValues?.[1]?.value || 0),
      }));

      ga4.cities = (citiesRes?.rows || []).map((r: any) => ({
        city: String(r.dimensionValues?.[0]?.value || "(non défini)"),
        users: Number(r.metricValues?.[0]?.value || 0),
        sessions: Number(r.metricValues?.[1]?.value || 0),
      }));

      ga4.topPages = (pagesRes?.rows || []).map((r: any) => ({
        path: String(r.dimensionValues?.[0]?.value || "/"),
        title: String(r.dimensionValues?.[1]?.value || ""),
        views: Number(r.metricValues?.[0]?.value || 0),
        users: Number(r.metricValues?.[1]?.value || 0),
      }));
    } catch (err: any) {
      ga4.error = err?.message || "Erreur Google Analytics 4";
    }
  }

  // 3. Internal Moto / Category / Price-Bracket Telemetry + Catalog/User Stats
  let internalEvents: any[] = [];
  try {
    internalEvents = await prisma.analyticsView.findMany({
      where: { createdAt: { gte: sinceDate } },
      select: {
        eventType: true,
        path: true,
        brandName: true,
        modelId: true,
        modelName: true,
        category: true,
        price: true,
        priceBucket: true,
        deviceType: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 25000,
    });
  } catch {
    internalEvents = [];
  }

  const [allModels, favoriteCounts, reviewCounts, newClientsCount, clientWithPhoneCount, totalClients] =
    await Promise.all([
      prisma.model.findMany({
        where: { isVisible: true },
        select: {
          id: true,
          name: true,
          price: true,
          promoPrice: true,
          brand: { select: { name: true } },
          category: { select: { name: true } },
          images: { take: 1, orderBy: { orderIndex: "asc" }, select: { url: true } },
          _count: { select: { favorites: true, reviews: true } },
        },
      }),
      prisma.favorite.groupBy({
        by: ["modelId"],
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 10,
      }),
      prisma.review.count({ where: { createdAt: { gte: sinceDate } } }),
      prisma.user.count({ where: { role: "CLIENT", createdAt: { gte: sinceDate } } }),
      prisma.user.count({ where: { role: "CLIENT", phone: { not: null } } }),
      prisma.user.count({ where: { role: "CLIENT" } }),
    ]);

  // Catalog distribution by price bracket & category
  const catalogByBucket: Record<string, number> = {};
  const modelById = new Map<string, any>();
  const modelBySlugKey = new Map<string, any>();

  for (const m of allModels) {
    modelById.set(m.id, m);
    modelBySlugKey.set(`${m.brand.name.toLowerCase()}::${m.name.toLowerCase()}`, m);
    const bucket = getPriceBucket(m.promoPrice || m.price);
    if (bucket) {
      catalogByBucket[bucket] = (catalogByBucket[bucket] || 0) + 1;
    }
  }

  // Merge internal tracking events + GA4 /marques/<brand>/<model> paths if GA4 is connected
  const modelViewsMap: Record<
    string,
    {
      modelId: string | null;
      modelName: string;
      brandName: string;
      category: string;
      price: number | null;
      views: number;
      favorites: number;
      reviews: number;
      imageUrl: string | null;
    }
  > = {};
  const categoryViewsMap: Record<string, number> = {};
  const brandViewsMap: Record<string, number> = {};
  const priceBucketViewsMap: Record<string, number> = {};
  const deviceViewsMap: Record<string, number> = { mobile: 0, desktop: 0, tablet: 0 };
  const dailyInternalMap: Record<string, number> = {};

  for (const ev of internalEvents) {
    const dayKey =
      safeDays === 1
        ? `${String(ev.createdAt.getHours()).padStart(2, "0")}h`
        : ev.createdAt.toISOString().slice(0, 10);
    dailyInternalMap[dayKey] = (dailyInternalMap[dayKey] || 0) + 1;

    if (ev.deviceType) {
      deviceViewsMap[ev.deviceType] = (deviceViewsMap[ev.deviceType] || 0) + 1;
    }
    if (ev.brandName) {
      const bKey = ev.brandName.toUpperCase();
      brandViewsMap[bKey] = (brandViewsMap[bKey] || 0) + 1;
    }
    if (ev.category) {
      const cKey = ev.category.trim();
      categoryViewsMap[cKey] = (categoryViewsMap[cKey] || 0) + 1;
    }
    if (ev.priceBucket) {
      priceBucketViewsMap[ev.priceBucket] = (priceBucketViewsMap[ev.priceBucket] || 0) + 1;
    }
    if (ev.eventType === "MODEL_VIEW" && ev.modelName) {
      const linked =
        (ev.modelId ? modelById.get(ev.modelId) : null) ||
        modelBySlugKey.get(
          `${(ev.brandName || "").toLowerCase()}::${ev.modelName.toLowerCase()}`
        );
      const key = linked?.id || `${ev.brandName || ""}:${ev.modelName}`;
      if (!modelViewsMap[key]) {
        modelViewsMap[key] = {
          modelId: linked?.id || ev.modelId || null,
          modelName: linked?.name || ev.modelName,
          brandName: linked?.brand?.name || ev.brandName || "",
          category: linked?.category?.name || ev.category || "Non classée",
          price: linked ? linked.promoPrice || linked.price || null : ev.price || null,
          views: 0,
          favorites: linked?._count?.favorites || 0,
          reviews: linked?._count?.reviews || 0,
          imageUrl: linked?.images?.[0]?.url || null,
        };
      }
      modelViewsMap[key].views += 1;
    }
  }

  // Enrich model/category/brand interest from GA4 topPages if available (historical data before tracker!)
  if (ga4.connected && ga4.topPages.length > 0) {
    for (const p of ga4.topPages) {
      const segs = p.path
        .split("?")[0]
        .split("/")
        .filter(Boolean)
        .map((s: string) => {
          try {
            return decodeURIComponent(s);
          } catch {
            return s;
          }
        });
      if (segs[0] === "marques" && segs[1] && segs[2]) {
        const linked = modelBySlugKey.get(`${segs[1].toLowerCase()}::${segs[2].toLowerCase()}`);
        if (linked && !modelViewsMap[linked.id]) {
          modelViewsMap[linked.id] = {
            modelId: linked.id,
            modelName: linked.name,
            brandName: linked.brand.name,
            category: linked.category?.name || "Non classée",
            price: linked.promoPrice || linked.price || null,
            views: p.views,
            favorites: linked._count.favorites,
            reviews: linked._count.reviews,
            imageUrl: linked.images?.[0]?.url || null,
          };
          const bucket = getPriceBucket(linked.promoPrice || linked.price);
          if (bucket && internalEvents.length === 0) {
            priceBucketViewsMap[bucket] = (priceBucketViewsMap[bucket] || 0) + p.views;
          }
          if (linked.category?.name && internalEvents.length === 0) {
            categoryViewsMap[linked.category.name] =
              (categoryViewsMap[linked.category.name] || 0) + p.views;
          }
        }
      } else if (segs[0] === "categories" && segs[1] && internalEvents.length === 0) {
        categoryViewsMap[segs[1]] = (categoryViewsMap[segs[1]] || 0) + p.views;
      }
    }
  }

  const topModels = Object.values(modelViewsMap)
    .sort((a, b) => b.views - a.views)
    .slice(0, 15);

  const topFavoritedModels = favoriteCounts
    .map((fc) => {
      const m = modelById.get(fc.modelId);
      if (!m) return null;
      return {
        modelId: m.id,
        modelName: m.name,
        brandName: m.brand.name,
        category: m.category?.name || "Non classée",
        price: m.promoPrice || m.price || null,
        favorites: fc._count.id,
        reviews: m._count.reviews,
        imageUrl: m.images?.[0]?.url || null,
      };
    })
    .filter(Boolean);

  const topCategories = Object.entries(categoryViewsMap)
    .map(([category, views]) => ({ category, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);

  const topBrands = Object.entries(brandViewsMap)
    .map(([brand, views]) => ({ brand, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 12);

  const priceBuckets = PRICE_BUCKET_ORDER.map((label) => ({
    label,
    views: priceBucketViewsMap[label] || 0,
    catalogCount: catalogByBucket[label] || 0,
  }));

  const internalDaily = Object.entries(dailyInternalMap)
    .map(([date, views]) => ({ date, views }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    periodDays: safeDays,
    gsc,
    ga4,
    internal: {
      totalEvents: internalEvents.length,
      modelViewsTotal: internalEvents.filter((e) => e.eventType === "MODEL_VIEW").length,
      daily: internalDaily,
      devices: deviceViewsMap,
      topModels,
      topFavoritedModels,
      topCategories,
      topBrands,
      priceBuckets,
      engagement: {
        newClients: newClientsCount,
        totalClients,
        clientsWithPhone: clientWithPhoneCount,
        newReviews: reviewCounts,
      },
    },
  };
}
