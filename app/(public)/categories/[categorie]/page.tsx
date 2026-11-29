import { notFound } from "next/navigation";
import { Fragment } from "react";
import prisma from "@/lib/prisma";
import ModelCard from "@/components/modeles/ModelCard";
import Link from "next/link";
import ComparateurBar from "@/components/modeles/ComparateurBar";

const CATEGORIES = ["Sportive", "Trail", "Roadster", "Scooter", "Electrique", "Motocube", "Custom", "Motocross", "Mobylette"];

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ categorie: string }> }) {
  const { categorie } = await params;
  const categoryName = decodeURIComponent(categorie);
  return {
    title: `${categoryName} en Tunisie - Prix et Modèles | actumoto.tn`,
    description: `Découvrez tous les modèles de la catégorie ${categoryName} disponibles en Tunisie. Prix, fiches techniques et comparateur.`,
    keywords: `${categoryName} tunisie, moto ${categoryName}, prix ${categoryName} tunisie, actumoto`,
    alternates: { canonical: `/categories/${encodeURIComponent(categoryName)}` },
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

  // Removed notFound() for empty categories

  return (
    <>
      {/* Flèche retour fixe */}
      <div className="container mx-auto px-4 flex justify-end items-center my-[2px]">
        <Link href="/" className="section-back-btn-inline" title="Retour à l'accueil" aria-label="Retour à la page d'accueil">
          ←
        </Link>
      </div>

      <section className="pt-[2px] pb-8 relative" role="main">
        <div className="container mx-auto px-4">
          <div className="sr-only">
            <h1>Catalogue {categoryName} - Motos et Scooters en Tunisie</h1>
            <p>Découvrez tous les modèles de {categoryName.toLowerCase()} disponibles avec prix et caractéristiques.</p>
          </div>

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
        </div>
      </section>

      {/* Comparator bar */}
      <ComparateurBar />
    </>
  );
}
