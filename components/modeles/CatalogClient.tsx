"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, Fragment } from "react";
import ModelCard from "./ModelCard";
import ComparateurBar from "./ComparateurBar";

export default function CatalogClient({ models, isLoggedIn = false }: { models: any[]; isLoggedIn?: boolean }) {
  const searchParams = useSearchParams();

  // Lecture des paramètres de recherche pour filtrer directement (compatible SSR et client)
  const marqueParam = searchParams.get("marque");
  const categoryParam = searchParams.get("category");
  const minPriceParam = searchParams.get("minPrice");
  const maxPriceParam = searchParams.get("maxPrice");

  const filteredModels = useMemo(() => {
    let result = [...models];

    if (marqueParam) {
      result = result.filter((m) => m.brand === marqueParam);
    }
    if (categoryParam) {
      result = result.filter((m) => m.category === categoryParam);
    }
    if (minPriceParam) {
      result = result.filter((m) => (m.price || 0) >= Number(minPriceParam));
    }
    if (maxPriceParam) {
      result = result.filter((m) => (m.price || 0) <= Number(maxPriceParam));
    }

    return result;
  }, [models, marqueParam, categoryParam, minPriceParam, maxPriceParam]);

  // Organisation par marque (ordre identique à /admin/marques) puis tri par prix croissant
  const { groupedByBrand, sortedBrands } = useMemo(() => {
    const grouped: Record<string, any[]> = {};
    const brandOrders: Record<string, number> = {};

    filteredModels.forEach((model) => {
      const brandName = model.brand || "Autres";
      if (!grouped[brandName]) {
        grouped[brandName] = [];
        brandOrders[brandName] =
          typeof model.brandOrder === "number" ? model.brandOrder : 9999;
      }
      grouped[brandName].push(model);
    });

    // Tri des modèles par prix croissant à l'intérieur de chaque marque
    Object.keys(grouped).forEach((brandName) => {
      grouped[brandName].sort(
        (a, b) => (a.price || 0) - (b.price || 0)
      );
    });

    const sorted = Object.keys(grouped).sort((a, b) => {
      const diff = (brandOrders[a] ?? 9999) - (brandOrders[b] ?? 9999);
      return diff !== 0 ? diff : a.localeCompare(b);
    });

    return { groupedByBrand: grouped, sortedBrands: sorted };
  }, [filteredModels]);

  return (
    <section className="pt-[2px] pb-8 relative" role="main">
      <div className="container mx-auto px-4">
        {filteredModels.length === 0 ? (
          <div className="text-center py-20 text-gray-500 text-lg">
            Aucun modèle ne correspond à vos critères.
          </div>
        ) : (
          <div id="models-container" role="list" aria-label="Liste des modèles de motos">
            {sortedBrands.map((brandKey) => (
              <Fragment key={brandKey}>
                <div key={`header-${brandKey}`} className="brand-group-header">
                  {brandKey}
                </div>
                {groupedByBrand[brandKey].map((model: any, index: number) => (
                  <ModelCard
                    key={`${brandKey}-${model.id || index}`}
                    model={model}
                    brand={brandKey}
                    index={index}
                    isLoggedIn={isLoggedIn}
                  />
                ))}
              </Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Barre de comparaison flottante */}
      <ComparateurBar />
    </section>
  );
}
