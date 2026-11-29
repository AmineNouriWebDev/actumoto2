"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { uploadAndConvertToWebp } from "@/lib/upload";

// S'assure que les tables BrandBanner et SavedBanner existent avec un fallback SQL direct
async function ensureBannerTables() {
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "BrandBanner" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "brandId" TEXT NOT NULL REFERENCES "Brand"("id") ON DELETE CASCADE,
        "imageDesktop" TEXT NOT NULL,
        "imageMobile" TEXT,
        "title" TEXT,
        "link" TEXT,
        "altText" TEXT,
        "position" TEXT NOT NULL DEFAULT 'TOP',
        "orderIndex" INTEGER NOT NULL DEFAULT 0,
        "isVisible" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "BrandBanner_brandId_idx" ON "BrandBanner"("brandId");
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "SavedBanner" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "imageDesktop" TEXT NOT NULL UNIQUE,
        "imageMobile" TEXT,
        "title" TEXT,
        "link" TEXT,
        "altText" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } catch {
    // ignore
  }
}

export async function saveBannerToLibrary(input: {
  imageDesktop: string;
  imageMobile?: string | null;
  title?: string | null;
  link?: string | null;
  altText?: string | null;
}) {
  if (!input.imageDesktop) return null;
  await ensureBannerTables();

  const normalizedDesktop = input.imageDesktop.trim();
  const normalizedMobile = input.imageMobile?.trim() || null;
  const title = input.title?.trim() || null;
  const link = input.link?.trim() || null;
  const altText = input.altText?.trim() || null;

  try {
    return await prisma.savedBanner.upsert({
      where: { imageDesktop: normalizedDesktop },
      update: {
        ...(normalizedMobile ? { imageMobile: normalizedMobile } : {}),
        ...(title ? { title } : {}),
        ...(link ? { link } : {}),
        ...(altText ? { altText } : {}),
      },
      create: {
        id: crypto.randomUUID(),
        imageDesktop: normalizedDesktop,
        imageMobile: normalizedMobile,
        title,
        link,
        altText,
      },
    });
  } catch {
    try {
      const id = crypto.randomUUID();
      await prisma.$executeRawUnsafe(
        `INSERT INTO "SavedBanner" ("id", "imageDesktop", "imageMobile", "title", "link", "altText")
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT ("imageDesktop") DO UPDATE SET
           "imageMobile" = COALESCE(EXCLUDED."imageMobile", "SavedBanner"."imageMobile"),
           "title" = COALESCE(EXCLUDED."title", "SavedBanner"."title"),
           "link" = COALESCE(EXCLUDED."link", "SavedBanner"."link"),
           "altText" = COALESCE(EXCLUDED."altText", "SavedBanner"."altText");`,
        id,
        normalizedDesktop,
        normalizedMobile,
        title,
        link,
        altText
      );
    } catch {
      // ignore
    }
    return null;
  }
}

export async function getSavedBanners() {
  await ensureBannerTables();

  // Synchronise automatiquement les bannières déjà présentes sur le site (BrandBanner + HomepageBanner)
  try {
    await prisma.$executeRawUnsafe(`
      INSERT INTO "SavedBanner" ("id", "imageDesktop", "imageMobile", "title", "link", "altText", "createdAt")
      SELECT DISTINCT ON ("imageDesktop")
        md5("imageDesktop") || '-bb',
        "imageDesktop",
        "imageMobile",
        "title",
        "link",
        "altText",
        COALESCE("createdAt", CURRENT_TIMESTAMP)
      FROM "BrandBanner"
      WHERE "imageDesktop" IS NOT NULL AND "imageDesktop" <> ''
      ORDER BY "imageDesktop", "createdAt" DESC
      ON CONFLICT ("imageDesktop") DO NOTHING;
    `);
    await prisma.$executeRawUnsafe(`
      INSERT INTO "SavedBanner" ("id", "imageDesktop", "imageMobile", "title", "altText")
      SELECT
        md5("imageDesktop") || '-hb',
        "imageDesktop",
        "imageMobile",
        COALESCE("altText", 'Bannière accueil'),
        "altText"
      FROM "HomepageBanner"
      WHERE "imageDesktop" IS NOT NULL AND "imageDesktop" <> ''
      ON CONFLICT ("imageDesktop") DO NOTHING;
    `);
  } catch {
    // ignore backfill issues
  }

  try {
    return await prisma.savedBanner.findMany({
      orderBy: { createdAt: "desc" },
    });
  } catch {
    try {
      return await prisma.$queryRawUnsafe<any[]>(
        'SELECT * FROM "SavedBanner" ORDER BY "createdAt" DESC;'
      );
    } catch {
      return [];
    }
  }
}

export async function deleteSavedBanner(savedBannerId: string, brandId?: string) {
  await ensureBannerTables();

  try {
    await prisma.savedBanner.delete({ where: { id: savedBannerId } });
  } catch {
    await prisma.$executeRawUnsafe('DELETE FROM "SavedBanner" WHERE "id" = $1;', savedBannerId);
  }

  if (brandId) {
    try {
      revalidatePath(`/admin/marques/${brandId}`);
    } catch {}
  }

  return { success: true };
}

export async function getBrandBanners(brandId: string) {
  await ensureBannerTables();
  try {
    return await prisma.brandBanner.findMany({
      where: { brandId },
      orderBy: [{ orderIndex: "asc" }, { createdAt: "desc" }],
    });
  } catch {
    try {
      return await prisma.$queryRawUnsafe<any[]>(
        'SELECT * FROM "BrandBanner" WHERE "brandId" = $1 ORDER BY "orderIndex" ASC, "createdAt" DESC;',
        brandId
      );
    } catch {
      return [];
    }
  }
}

export async function createBrandBanner(brandId: string, formData: FormData) {
  await ensureBannerTables();

  const savedBannerId = (formData.get("savedBannerId") as string || "").trim();
  const title = (formData.get("title") as string || "").trim() || null;
  const altText = (formData.get("altText") as string || "").trim() || null;
  const link = (formData.get("link") as string || "").trim() || null;
  const position = ((formData.get("position") as string) || "TOP").toUpperCase(); // TOP, BOTTOM, BOTH

  let imageDesktop: string | null = null;
  let imageMobile: string | null = null;
  let finalTitle = title;
  let finalAltText = altText;
  let finalLink = link;
  let savedBanner: any = null;

  if (savedBannerId) {
    // Sélection directe depuis la bibliothèque de bannières sauvegardées
    let saved: any = null;
    try {
      saved = await prisma.savedBanner.findUnique({ where: { id: savedBannerId } });
    } catch {
      const rows = await prisma.$queryRawUnsafe<any[]>(
        'SELECT * FROM "SavedBanner" WHERE "id" = $1 LIMIT 1;',
        savedBannerId
      );
      saved = rows?.[0] || null;
    }

    if (!saved?.imageDesktop) {
      return { error: "Bannière sélectionnée introuvable dans la bibliothèque." };
    }

    imageDesktop = saved.imageDesktop;
    imageMobile = saved.imageMobile || null;
    finalTitle = title ?? saved.title ?? null;
    finalAltText = altText ?? saved.altText ?? null;
    finalLink = link ?? saved.link ?? null;
  } else {
    // Upload d'une nouvelle bannière + sauvegarde automatique dans la bibliothèque
    const desktopFile = formData.get("imageDesktopFile") as File | null;
    const mobileFile = formData.get("imageMobileFile") as File | null;

    if (!desktopFile || desktopFile.size === 0) {
      return { error: "L'image desktop (PC) est obligatoire ou sélectionnez une bannière enregistrée." };
    }

    imageDesktop = await uploadAndConvertToWebp(desktopFile, "banners");
    if (!imageDesktop) {
      return { error: "Erreur lors de l'enregistrement de l'image PC." };
    }

    if (mobileFile && mobileFile.size > 0) {
      imageMobile = await uploadAndConvertToWebp(mobileFile, "banners");
    }

    savedBanner = await saveBannerToLibrary({
      imageDesktop,
      imageMobile,
      title: finalTitle,
      link: finalLink,
      altText: finalAltText,
    });
  }

  // Obtenir le nouvel orderIndex
  let newOrderIndex = 0;
  try {
    const maxOrder = await prisma.brandBanner.findFirst({
      where: { brandId },
      orderBy: { orderIndex: "desc" },
      select: { orderIndex: true },
    });
    newOrderIndex = maxOrder ? maxOrder.orderIndex + 1 : 0;
  } catch {}

  const bannerId = crypto.randomUUID();
  let createdBanner: any = {
    id: bannerId,
    brandId,
    imageDesktop,
    imageMobile,
    title: finalTitle,
    altText: finalAltText,
    link: finalLink,
    position,
    orderIndex: newOrderIndex,
    isVisible: true,
  };

  try {
    createdBanner = await prisma.brandBanner.create({
      data: createdBanner,
    });
  } catch {
    await prisma.$executeRawUnsafe(
      `INSERT INTO "BrandBanner" ("id", "brandId", "imageDesktop", "imageMobile", "title", "altText", "link", "position", "orderIndex", "isVisible")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);`,
      bannerId,
      brandId,
      imageDesktop,
      imageMobile,
      finalTitle,
      finalAltText,
      finalLink,
      position,
      newOrderIndex,
      true
    );
  }

  // Revalidation
  try {
    const brand = await prisma.brand.findUnique({ where: { id: brandId }, select: { name: true } });
    revalidatePath("/admin/marques");
    revalidatePath(`/admin/marques/${brandId}`);
    if (brand?.name) {
      revalidatePath(`/marques/${encodeURIComponent(brand.name)}`);
      revalidatePath(`/marques/${brand.name}`);
    }
    revalidatePath("/");
  } catch {}

  return { success: true, banner: createdBanner, savedBanner };
}

export async function toggleBrandBannerVisibility(id: string, brandId: string, isVisible: boolean) {
  await ensureBannerTables();
  const nextVal = !isVisible;

  try {
    await prisma.brandBanner.update({
      where: { id },
      data: { isVisible: nextVal },
    });
  } catch {
    await prisma.$executeRawUnsafe(
      'UPDATE "BrandBanner" SET "isVisible" = $1 WHERE "id" = $2;',
      nextVal,
      id
    );
  }

  try {
    const brand = await prisma.brand.findUnique({ where: { id: brandId }, select: { name: true } });
    revalidatePath(`/admin/marques/${brandId}`);
    if (brand?.name) {
      revalidatePath(`/marques/${encodeURIComponent(brand.name)}`);
      revalidatePath(`/marques/${brand.name}`);
    }
  } catch {}
}

export async function updateBrandBannerPosition(id: string, brandId: string, position: string) {
  await ensureBannerTables();
  const pos = (position || "TOP").toUpperCase();

  try {
    await prisma.brandBanner.update({
      where: { id },
      data: { position: pos },
    });
  } catch {
    await prisma.$executeRawUnsafe(
      'UPDATE "BrandBanner" SET "position" = $1 WHERE "id" = $2;',
      pos,
      id
    );
  }

  try {
    const brand = await prisma.brand.findUnique({ where: { id: brandId }, select: { name: true } });
    revalidatePath(`/admin/marques/${brandId}`);
    if (brand?.name) {
      revalidatePath(`/marques/${encodeURIComponent(brand.name)}`);
      revalidatePath(`/marques/${brand.name}`);
    }
  } catch {}
}

export async function deleteBrandBanner(id: string, brandId: string) {
  await ensureBannerTables();

  try {
    await prisma.brandBanner.delete({ where: { id } });
  } catch {
    await prisma.$executeRawUnsafe('DELETE FROM "BrandBanner" WHERE "id" = $1;', id);
  }

  try {
    const brand = await prisma.brand.findUnique({ where: { id: brandId }, select: { name: true } });
    revalidatePath(`/admin/marques/${brandId}`);
    if (brand?.name) {
      revalidatePath(`/marques/${encodeURIComponent(brand.name)}`);
      revalidatePath(`/marques/${brand.name}`);
    }
  } catch {}
}
