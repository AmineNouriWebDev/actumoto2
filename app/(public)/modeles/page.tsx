import { Suspense } from "react";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import CatalogClient from "@/components/modeles/CatalogClient";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Modèles de Motos & Scooters - Catalogue & Prix | actumoto.tn",
  description: "🇹🇳 Catalogue complet de motos et scooters avec prix en Tunisie. Découvrez tous les modèles par marque : Peugeot, CFMOTO, Suzuki. Comparateur de prix motos.",
  keywords: "catalogue moto tunisie, prix moto tunisie, scooter tunisie, motos neuves tunisie, comparateur moto, actumoto.tn",
  alternates: { canonical: "/modeles" },
};

export default async function ModelesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawCategory = typeof sp.category === "string" ? sp.category.trim() : "";
  const hasExtraFilters = Boolean(
    sp.marque || sp.minPrice || sp.maxPrice || sp.search
  );
  if (rawCategory && !hasExtraFilters) {
    permanentRedirect(`/categories/${encodeURIComponent(rawCategory)}`);
  }

  const session = await auth();
  const isLoggedIn = Boolean(session?.user?.id);

  const modelsData = await prisma.model.findMany({
    where: { isVisible: true },
    include: { brand: true, category: true, images: { orderBy: { orderIndex: "asc" } }, specs: true },
    orderBy: [{ orderIndex: "asc" }],
  });

  const formattedModels = modelsData.map((m) => ({
    ...m,
    brand: m.brand.name,
    brandOrder: m.brand.orderIndex,
    category: m.category?.name,
    images: m.images.map((img: any) => img.url),
  }));

  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://actumoto.tn").replace(/\/$/, "");
  const catalogSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Catalogue Motos & Scooters en Tunisie",
    description: metadata.description,
    url: `${baseUrl}/modeles`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: formattedModels.length,
      itemListElement: formattedModels.slice(0, 50).map((m: any, idx: number) => ({
        "@type": "ListItem",
        position: idx + 1,
        item: {
          "@type": "Product",
          name: `${m.brand} ${m.name}`,
          brand: { "@type": "Brand", name: m.brand },
          ...(m.promoPrice || m.price
            ? {
                offers: {
                  "@type": "Offer",
                  priceCurrency: "TND",
                  price: m.promoPrice || m.price,
                  availability: "https://schema.org/InStock",
                },
              }
            : {}),
        },
      })),
    },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "Modèles", item: `${baseUrl}/modeles` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(catalogSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {/* Flèche retour fixe */}
      <div className="container mx-auto px-4 flex justify-end items-center my-[2px]">
        <Link
          href="/"
          className="section-back-btn-inline"
          title="Retour à l'accueil"
          aria-label="Retour à la page d'accueil"
        >
          ←
        </Link>
      </div>

      <div className="sr-only">
        <h1>Catalogue Motos &amp; Scooters en Tunisie</h1>
        <p>Trouvez la moto ou le scooter qui vous correspond parmi notre sélection des meilleures marques en Tunisie.</p>
      </div>

      <Suspense fallback={<div className="container mx-auto p-12 text-center text-xl">Chargement du catalogue...</div>}>
        <CatalogClient models={formattedModels} isLoggedIn={isLoggedIn} />
      </Suspense>
    </>
  );
}
