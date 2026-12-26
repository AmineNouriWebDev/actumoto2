import type { Metadata } from "next";
import { Fragment } from "react";
import prisma from "@/lib/prisma";
import ModelCard from "@/components/modeles/ModelCard";
import Link from "next/link";
import ComparateurBar from "@/components/modeles/ComparateurBar";

interface CategorySeoConfig {
  label: string;
  h1: string;
  title: string;
  description: string;
  keywords: string;
  intro: string;
}

const CATEGORY_SEO: Record<string, CategorySeoConfig> = {
  scooter: {
    label: "Scooter",
    h1: "Scooter en Tunisie — Prix Neufs, 50cc, 125cc & Maxi-Scooters",
    title: "Scooter en Tunisie 2026 — Prix Neufs, 50cc & 125cc | actumoto.tn",
    description:
      "Comparez tous les scooters neufs en Tunisie (50cc, 125cc, GT et maxi-scooters). Prix en DT, fiches techniques, marques et concessionnaires sur actumoto.tn.",
    keywords:
      "scooter tunisie, prix scooter tunisie, scooter 50cc tunisie, scooter 125cc tunisie, maxi scooter tunisie, scooter neuf tunisie, comparateur scooter tunisie, actumoto",
    intro:
      "Retrouvez le catalogue complet des scooters neufs disponibles en Tunisie : scooters urbains 50cc économiques, 125cc polyvalents et maxi-scooters GT. Comparez les prix en dinars tunisiens, la consommation, la cylindrée et trouvez le concessionnaire le plus proche.",
  },
  electrique: {
    label: "Moto & Scooter Électrique",
    h1: "Moto & Scooter Électrique en Tunisie — Prix, Autonomie & Modèles",
    title: "Moto & Scooter Électrique Tunisie 2026 — Prix Neufs | actumoto.tn",
    description:
      "Découvrez tous les scooters et motos électriques en Tunisie : autonomie, batterie lithium, modèles sans permis, prix en DT et comparatif sur actumoto.tn.",
    keywords:
      "moto electrique tunisie, scooter electrique tunisie, prix scooter electrique tunisie, prix moto electrique tunisie, scooter sans permis tunisie, batterie lithium scooter tunisie, actumoto",
    intro:
      "Comparez les meilleurs scooters électriques et motos électriques commercialisés en Tunisie. Consultez les prix neufs en DT, la puissance moteur (W), le type de batterie lithium ou graphène, le temps de charge et l'autonomie réelle pour vos trajets quotidiens.",
  },
  roadster: {
    label: "Moto Roadster",
    h1: "Moto Roadster en Tunisie — Prix Neufs, 125cc à 990cc & Fiches Techniques",
    title: "Moto Roadster Tunisie 2026 — Prix Neufs & Fiches | actumoto.tn",
    description:
      "Catalogue des motos roadster en Tunisie : 125cc, mid-size et gros cubes. Prix en DT, puissance, fiches techniques et comparateur sur actumoto.tn.",
    keywords:
      "roadster tunisie, moto roadster tunisie, prix roadster tunisie, roadster 125 tunisie, moto naked tunisie, prix moto tunisie, comparateur moto tunisie, actumoto",
    intro:
      "Parcourez toutes les motos roadster disponibles en Tunisie, des modèles accessibles 125cc jusqu'aux roadsters sportifs KTM, CFMOTO, QJMOTOR ou Zontes. Comparez les performances moteur, la hauteur de selle et les tarifs actualisés.",
  },
  sportive: {
    label: "Moto Sportive",
    h1: "Moto Sportive en Tunisie — Prix Neufs, Fiches Techniques & Comparateur",
    title: "Moto Sportive Tunisie 2026 — Prix Neufs & Fiches | actumoto.tn",
    description:
      "Découvrez les motos sportives neuves en Tunisie : fiches techniques détaillées, puissance, couple, prix en DT et comparateur sur actumoto.tn.",
    keywords:
      "moto sportive tunisie, prix moto sportive tunisie, sportive tunisie, supersport tunisie, moto carénée tunisie, comparateur moto tunisie, actumoto",
    intro:
      "Consultez les motos sportives vendues neuves en Tunisie avec leurs caractéristiques complètes : cylindrée, puissance, partie-cycle et prix officiel chez les concessionnaires tunisiens.",
  },
  trail: {
    label: "Moto Trail",
    h1: "Moto Trail & Adventure en Tunisie — Prix Neufs & Fiches Techniques",
    title: "Moto Trail Tunisie 2026 — Prix Neufs & Adventure | actumoto.tn",
    description:
      "Tous les trails et motos adventure en Tunisie (BMW GS, Honda Africa Twin, KTM Adventure, Voge DS, CFMOTO MT). Prix en DT et fiches sur actumoto.tn.",
    keywords:
      "moto trail tunisie, trail tunisie, moto adventure tunisie, prix moto trail tunisie, bmw gs tunisie, africa twin tunisie, ktm adventure tunisie, actumoto",
    intro:
      "Explorez la sélection de motos trail et adventure disponibles en Tunisie pour la route et les pistes. Comparez les cylindrées, le poids, la capacité du réservoir et les prix neufs en DT.",
  },
  motocube: {
    label: "Motocube",
    h1: "Motocube en Tunisie — Prix Neufs, 110cc à 125cc & Fiches Techniques",
    title: "Motocube en Tunisie 2026 — Prix Neufs & Modèles | actumoto.tn",
    description:
      "Comparez tous les motocubes neufs en Tunisie (Forza, Sanya, Kim, Haojin, Jialing). Prix pas chers en DT, consommation et fiches techniques sur actumoto.tn.",
    keywords:
      "motocube tunisie, prix motocube tunisie, moto cube tunisie, forza 110 tunisie, forza 125 tunisie, moto pas cher tunisie, actumoto",
    intro:
      "Retrouvez les motocubes les plus populaires en Tunisie, reconnus pour leur fiabilité, leur faible consommation et leur coût d'entretien réduit. Comparez les versions 110cc et 125cc et leurs tarifs en dinars tunisiens.",
  },
  motocross: {
    label: "Motocross",
    h1: "Motocross & Enduro en Tunisie — Prix Neufs & Modèles",
    title: "Motocross en Tunisie 2026 — Prix Neufs & Modèles | actumoto.tn",
    description:
      "Découvrez les modèles motocross et tout-terrain disponibles en Tunisie. Fiches techniques, cylindrées, prix en DT et concessionnaires sur actumoto.tn.",
    keywords:
      "motocross tunisie, prix motocross tunisie, moto enduro tunisie, moto tout terrain tunisie, comparateur moto tunisie, actumoto",
    intro:
      "Comparez les motos motocross et enduro disponibles en Tunisie pour le tout-terrain et les loisirs, avec prix en DT et fiches techniques complètes.",
  },
  cruiser: {
    label: "Moto Cruiser",
    h1: "Moto Cruiser & Custom en Tunisie — Prix Neufs & Modèles",
    title: "Moto Cruiser Tunisie 2026 — Prix Neufs & Modèles | actumoto.tn",
    description:
      "Parcourez les motos cruiser et custom neuves en Tunisie (Zimota Superlight, Senke Hunter...). Prix en DT, fiches techniques et comparatif sur actumoto.tn.",
    keywords:
      "moto cruiser tunisie, moto custom tunisie, prix moto cruiser tunisie, zimota superlight tunisie, actumoto",
    intro:
      "Découvrez les motos cruiser et custom disponibles sur le marché tunisien : position de conduite détendue, style classique et tarifs actualisés en DT.",
  },
  quad: {
    label: "Quad",
    h1: "Quad en Tunisie — Prix Neufs, 450cc & Fiches Techniques",
    title: "Quad en Tunisie 2026 — Prix Neufs & Modèles | actumoto.tn",
    description:
      "Consultez les quads neufs disponibles en Tunisie (CFORCE 450 S, 450 L...). Prix en DT, cylindrée, fiches techniques et concessionnaires sur actumoto.tn.",
    keywords:
      "quad tunisie, prix quad tunisie, quad neuf tunisie, cforce tunisie, quad 450 tunisie, actumoto",
    intro:
      "Comparez les quads neufs proposés en Tunisie pour les loisirs et les déplacements tout-terrain, avec fiches techniques et prix officiels.",
  },
  mobylette: {
    label: "Mobylette",
    h1: "Mobylette & Cyclomoteur en Tunisie — Prix Neufs & Modèles",
    title: "Mobylette en Tunisie 2026 — Prix Neufs & Modèles | actumoto.tn",
    description:
      "Retrouvez les mobylettes et cyclomoteurs disponibles en Tunisie avec leurs prix en DT et caractéristiques sur actumoto.tn.",
    keywords:
      "mobylette tunisie, prix mobylette tunisie, cyclomoteur tunisie, actumoto",
    intro:
      "Consultez les mobylettes et cyclomoteurs économiques disponibles en Tunisie avec leurs tarifs et fiches techniques.",
  },
};

const POPULAR_CATEGORIES = [
  { slug: "Scooter", label: "Scooter" },
  { slug: "Electrique", label: "Électrique" },
  { slug: "Roadster", label: "Roadster" },
  { slug: "Trail", label: "Trail" },
  { slug: "Sportive", label: "Sportive" },
  { slug: "Motocube", label: "Motocube" },
];

function getCategorySeo(categoryName: string): CategorySeoConfig {
  const key = categoryName.toLowerCase();
  if (CATEGORY_SEO[key]) return CATEGORY_SEO[key];
  return {
    label: categoryName,
    h1: `${categoryName} en Tunisie — Prix Neufs & Modèles`,
    title: `${categoryName} en Tunisie — Prix et Modèles | actumoto.tn`,
    description: `Découvrez tous les modèles de la catégorie ${categoryName} disponibles en Tunisie. Prix, fiches techniques et comparateur sur actumoto.tn.`,
    keywords: `${categoryName} tunisie, moto ${categoryName}, prix ${categoryName} tunisie, comparateur moto tunisie, actumoto`,
    intro: `Comparez tous les modèles ${categoryName} disponibles en Tunisie : tarifs neufs en DT, fiches techniques et points de vente officiels.`,
  };
}

function fmtPrice(value: number) {
  return `${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} DT`;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ categorie: string }> }): Promise<Metadata> {
  const { categorie } = await params;
  const categoryName = decodeURIComponent(categorie);
  const seo = getCategorySeo(categoryName);
  const canonicalPath = `/categories/${encodeURIComponent(categoryName)}`;

  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "website",
      url: `https://actumoto.tn${canonicalPath}`,
      title: seo.title,
      description: seo.description,
      siteName: "actumoto.tn",
      locale: "fr_TN",
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
    },
  };
}





export default async function CategoriePage({ params }: { params: Promise<{ categorie: string }> }) {
  const { categorie } = await params;
  const categoryName = decodeURIComponent(categorie);

  let modelsData: any[] = [];
  if (categoryName.toLowerCase() === "electrique") {
    modelsData = await prisma.model.findMany({
      where: { fuelType: { equals: "Electrique", mode: "insensitive" }, isVisible: true },
      include: { brand: true, category: true, images: { orderBy: { orderIndex: "asc" } }, specs: true },
      orderBy: [{ orderIndex: "asc" }],
    });
  } else {
    modelsData = await prisma.model.findMany({
      where: { category: { name: { equals: categoryName, mode: "insensitive" } }, isVisible: true },
      include: { brand: true, category: true, images: { orderBy: { orderIndex: "asc" } }, specs: true },
      orderBy: [{ orderIndex: "asc" }],
    });
  }

  // Collect models grouped by brand (same order as /admin/marques: orderIndex asc)
  const groupedByBrand: Record<string, { models: any[]; brandOrder: number }> = {};
  const brands = await prisma.brand.findMany({ orderBy: { orderIndex: "asc" } });

  modelsData.forEach((model) => {
    const brandName = model.brand.name;
    if (!groupedByBrand[brandName]) {
      const brandOrder = brands.findIndex((b) => b.id === model.brandId);
      groupedByBrand[brandName] = {
        models: [],
        brandOrder: brandOrder === -1 ? 999 : brandOrder,
      };
    }
    groupedByBrand[brandName].models.push({
      ...model,
      images: model.images.map((img: any) => img.url),
      category: model.category?.name,
    });
  });

  const sortedBrands = Object.keys(groupedByBrand).sort(
    (a, b) => groupedByBrand[a].brandOrder - groupedByBrand[b].brandOrder
  );

  const seo = getCategorySeo(categoryName);
  const canonicalUrl = `https://actumoto.tn/categories/${encodeURIComponent(categoryName)}`;
  const validPrices = modelsData
    .map((m) => {
      const p = m.promoPrice && m.promoPrice > 0 ? m.promoPrice : m.price;
      return typeof p === "number" && p > 0 ? p : null;
    })
    .filter((p): p is number => p !== null);
  const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : null;
  const maxPrice = validPrices.length > 0 ? Math.max(...validPrices) : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: seo.title,
        description: seo.description,
        inLanguage: "fr-TN",
        isPartOf: { "@id": "https://actumoto.tn/#website" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: "https://actumoto.tn" },
          { "@type": "ListItem", position: 2, name: seo.label, item: canonicalUrl },
        ],
      },
      {
        "@type": "ItemList",
        name: `${seo.label} en Tunisie`,
        numberOfItems: modelsData.length,
        itemListElement: modelsData.slice(0, 24).map((m, idx) => {
          const effectivePrice = m.promoPrice && m.promoPrice > 0 ? m.promoPrice : m.price;
          return {
            "@type": "ListItem",
            position: idx + 1,
            item: {
              "@type": "Product",
              name: `${m.brand.name} ${m.name}`,
              brand: { "@type": "Brand", name: m.brand.name },
              url: `https://actumoto.tn/marques/${encodeURIComponent(m.brand.name)}/${encodeURIComponent(m.name)}`,
              ...(typeof effectivePrice === "number" && effectivePrice > 0
                ? {
                    offers: {
                      "@type": "Offer",
                      priceCurrency: "TND",
                      price: effectivePrice,
                      availability: "https://schema.org/InStock",
                    },
                  }
                : {}),
            },
          };
        }),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Flèche retour fixe */}
      <div className="container mx-auto px-4 flex justify-end items-center my-[2px]">
        <Link href="/" className="section-back-btn-inline" title="Retour à l'accueil" aria-label="Retour à la page d'accueil">
          ←
        </Link>
      </div>

      <section className="pt-[2px] pb-8 relative" role="main">
        <div className="container mx-auto px-4">

          {sortedBrands.length === 0 ? (
            <div className="flex items-center justify-center w-full min-h-[50vh] p-4">
              <p className="text-gray-500 text-lg">Aucun modèle disponible dans cette catégorie pour le moment.</p>
            </div>
          ) : (
            <div id="models-container" role="list" aria-label="Liste des modèles de motos">
              {sortedBrands.map((brandKey) => (
                <Fragment key={brandKey}>
                  {/* Brand group header — same as original .brand-group-header */}
                  <div key={`header-${brandKey}`} className="brand-group-header">
                    {brandKey}
                  </div>
                  {groupedByBrand[brandKey].models.map((model: any, index: number) => (
                    <ModelCard key={`${brandKey}-${model.id || index}`} model={model} brand={brandKey} index={index} />
                  ))}
                </Fragment>
              ))}
            </div>
          )}

          {/* Editorial SEO & Internal Linking Block (below product grid to keep top view clean) */}
          <article className="mt-10 rounded-2xl border border-zinc-800/80 bg-[#121318]/90 p-5 sm:p-7 text-zinc-300 shadow-lg">
            <h1 className="text-xl sm:text-2xl font-bold text-white mb-2">
              {seo.h1}
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed mb-4">
              {seo.intro}
            </p>

            {modelsData.length > 0 && (
              <div className="flex flex-wrap gap-2 text-xs sm:text-sm text-zinc-200 mb-5">
                <span className="rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-1.5">
                  <strong className="text-white">{modelsData.length}</strong> modèle(s) référencé(s)
                </span>
                <span className="rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-1.5">
                  <strong className="text-white">{sortedBrands.length}</strong> marque(s) disponible(s)
                </span>
                {minPrice !== null && (
                  <span className="rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-1.5">
                    Prix :{" "}
                    <strong className="text-red-400">
                      {maxPrice && maxPrice !== minPrice
                        ? `${fmtPrice(minPrice)} à ${fmtPrice(maxPrice)}`
                        : fmtPrice(minPrice)}
                    </strong>
                  </span>
                )}
              </div>
            )}

            {sortedBrands.length > 0 && (
              <div className="mb-5">
                <h2 className="text-xs uppercase tracking-wider text-zinc-400 font-semibold mb-2.5">
                  Marques {seo.label} en Tunisie
                </h2>
                <div className="flex flex-wrap gap-2">
                  {sortedBrands.map((brandKey) => (
                    <Link
                      key={brandKey}
                      href={`/marques/${encodeURIComponent(brandKey)}`}
                      className="rounded-full border border-zinc-700/80 bg-zinc-900/90 px-3 py-1 text-xs font-medium text-zinc-200 hover:border-red-500 hover:text-white transition"
                    >
                      {brandKey}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-zinc-800/80">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-zinc-400 mr-1">Autres catégories :</span>
                {POPULAR_CATEGORIES.filter(
                  (c) => c.slug.toLowerCase() !== categoryName.toLowerCase()
                ).map((c) => (
                  <Link
                    key={c.slug}
                    href={`/categories/${encodeURIComponent(c.slug)}`}
                    className="rounded-md bg-zinc-900 px-2.5 py-1 text-zinc-300 hover:text-white hover:bg-zinc-800 transition"
                  >
                    {c.label}
                  </Link>
                ))}
              </div>
              <Link
                href="/comparateur"
                className="inline-flex items-center rounded-lg bg-red-600 hover:bg-red-500 px-3.5 py-1.5 text-xs font-semibold text-white transition"
              >
                Comparer les modèles →
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* Comparator bar */}
      <ComparateurBar />
    </>
  );
}
