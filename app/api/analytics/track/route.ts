import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  BUDGET_SLUG_TO_BUCKET,
  detectDeviceType,
  getPriceBucket,
  isBotUserAgent,
} from "@/lib/analytics-helpers";

const IGNORED_PREFIXES = [
  "/admin",
  "/api/",
  "/connexion",
  "/inscription",
  "/verify",
  "/mot-de-passe-oublie",
  "/reinitialiser-mot-de-passe",
];

async function ensureAnalyticsTable() {
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AnalyticsView" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "path" TEXT NOT NULL,
        "eventType" TEXT NOT NULL DEFAULT 'PAGE_VIEW',
        "brandName" TEXT,
        "modelId" TEXT,
        "modelName" TEXT,
        "category" TEXT,
        "price" INTEGER,
        "priceBucket" TEXT,
        "searchQuery" TEXT,
        "deviceType" TEXT,
        "referrer" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } catch {
    // ignore
  }
}

export async function POST(req: NextRequest) {
  try {
    const ua = req.headers.get("user-agent") || "";
    if (isBotUserAgent(ua)) {
      return NextResponse.json({ ok: true, ignored: "bot" });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body.path !== "string") {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const rawPath = body.path.slice(0, 300);
    if (IGNORED_PREFIXES.some((prefix) => rawPath.startsWith(prefix))) {
      return NextResponse.json({ ok: true, ignored: "excluded" });
    }

    const [pathnameOnly, queryPart = ""] = rawPath.split("?");
    const params = new URLSearchParams(queryPart);
    const segments = pathnameOnly.split("/").filter(Boolean).map((s: string) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });

    const deviceType = detectDeviceType(ua);
    const referrer = typeof body.referrer === "string" ? body.referrer.slice(0, 250) || null : null;

    let eventType = "PAGE_VIEW";
    let brandName: string | null = null;
    let modelId: string | null = null;
    let modelName: string | null = null;
    let category: string | null = null;
    let price: number | null = null;
    let priceBucket: string | null = null;
    let searchQuery: string | null = null;

    if (segments[0] === "marques" && segments[1] && segments[2]) {
      // Fiche moto précise : /marques/<Brand>/<Model>
      const brandSeg = segments[1];
      const modelSeg = segments[2];
      const model = await prisma.model
        .findFirst({
          where: {
            name: { equals: modelSeg, mode: "insensitive" },
            brand: { name: { equals: brandSeg, mode: "insensitive" } },
          },
          include: { brand: true, category: true },
        })
        .catch(() => null);

      eventType = "MODEL_VIEW";
      brandName = model?.brand?.name || brandSeg;
      modelId = model?.id || null;
      modelName = model?.name || modelSeg;
      category = model?.category?.name || null;
      const effectivePrice = model?.promoPrice || model?.price || null;
      price = effectivePrice;
      priceBucket = getPriceBucket(effectivePrice);
    } else if (segments[0] === "marques" && segments[1]) {
      eventType = "BRAND_VIEW";
      brandName = segments[1];
    } else if (segments[0] === "categories" && segments[1]) {
      eventType = "CATEGORY_VIEW";
      category = segments[1];
    } else if (segments[0] === "budget" && segments[1]) {
      eventType = "PRICE_FILTER";
      priceBucket = BUDGET_SLUG_TO_BUCKET[segments[1].toLowerCase()] || segments[1];
    } else if (segments[0] === "modeles" && queryPart) {
      const qCat = params.get("category");
      const qBrand = params.get("marque");
      const qMax = Number(params.get("maxPrice") || "0");
      const qMin = Number(params.get("minPrice") || "0");
      if (qCat) category = qCat;
      if (qBrand) brandName = qBrand;
      if (qMax > 0 || qMin > 0) {
        eventType = "PRICE_FILTER";
        const refPrice = qMax > 0 ? Math.max(1000, qMax - 500) : qMin + 500;
        price = qMax || qMin;
        priceBucket = getPriceBucket(refPrice);
      } else if (qCat) {
        eventType = "CATEGORY_VIEW";
      } else if (qBrand) {
        eventType = "BRAND_VIEW";
      }
    }

    if (typeof body.searchQuery === "string" && body.searchQuery.trim()) {
      eventType = "SEARCH";
      searchQuery = body.searchQuery.trim().slice(0, 120);
    }

    try {
      await prisma.analyticsView.create({
        data: {
          path: pathnameOnly.slice(0, 250),
          eventType,
          brandName,
          modelId,
          modelName,
          category,
          price,
          priceBucket,
          searchQuery,
          deviceType,
          referrer,
        },
      });
    } catch {
      await ensureAnalyticsTable();
      await prisma.analyticsView
        .create({
          data: {
            path: pathnameOnly.slice(0, 250),
            eventType,
            brandName,
            modelId,
            modelName,
            category,
            price,
            priceBucket,
            searchQuery,
            deviceType,
            referrer,
          },
        })
        .catch(() => null);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
