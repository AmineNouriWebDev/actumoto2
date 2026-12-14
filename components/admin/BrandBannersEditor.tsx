"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createBrandBanner,
  toggleBrandBannerVisibility,
  updateBrandBannerPosition,
  deleteBrandBanner,
  deleteSavedBanner,
  updateBrandMiddleBannerDelay,
} from "@/lib/admin-actions/brand-banners";
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  FolderOpen,
  Upload,
  Check,
  BookmarkCheck,
  Clock,
  Square,
} from "lucide-react";

interface BrandBanner {
  id: string;
  brandId: string;
  imageDesktop: string;
  imageMobile?: string | null;
  title?: string | null;
  link?: string | null;
  altText?: string | null;
  position: string;
  orderIndex: number;
  isVisible: boolean;
}

interface SavedBannerItem {
  id: string;
  imageDesktop: string;
  imageMobile?: string | null;
  title?: string | null;
  link?: string | null;
  altText?: string | null;
}

interface BrandBannersEditorProps {
  brandId: string;
  brandName: string;
  initialBanners: BrandBanner[];
  initialSavedBanners?: SavedBannerItem[];
  initialMiddleDelayMs?: number;
}

function normalizeImg(url?: string | null) {
  if (!url) return "";
  return url.startsWith("./") ? url.substring(1) : url;
}

export default function BrandBannersEditor({
  brandId,
  brandName,
  initialBanners,
  initialSavedBanners = [],
  initialMiddleDelayMs = 3000,
}: BrandBannersEditorProps) {
  const router = useRouter();
  const [banners, setBanners] = useState<BrandBanner[]>(initialBanners);
  const [savedBanners, setSavedBanners] = useState<SavedBannerItem[]>(initialSavedBanners);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [middleDelaySec, setMiddleDelaySec] = useState<number>(
    Math.max(1, Number((initialMiddleDelayMs / 1000).toFixed(1)))
  );
  const [savingDelay, setSavingDelay] = useState(false);

  // Form states
  const [isAdding, setIsAdding] = useState(false);
  const [sourceMode, setSourceMode] = useState<"library" | "upload">(
    initialSavedBanners.length > 0 ? "library" : "upload"
  );
  const [selectedSavedId, setSelectedSavedId] = useState<string>(
    initialSavedBanners[0]?.id || ""
  );
  const [titleInput, setTitleInput] = useState<string>(
    initialSavedBanners[0]?.title || ""
  );
  const [linkInput, setLinkInput] = useState<string>(
    initialSavedBanners[0]?.link || ""
  );
  const [position, setPosition] = useState<"TOP" | "MIDDLE" | "BOTTOM" | "BOTH">("TOP");

  const handleSelectLibraryBanner = (item: SavedBannerItem) => {
    setSelectedSavedId(item.id);
    setTitleInput(item.title || "");
    setLinkInput(item.link || "");
  };

  const handleOpenAddForm = () => {
    const nextState = !isAdding;
    setIsAdding(nextState);
    if (nextState) {
      setErrorMessage(null);
      setSuccessMessage(null);
      if (savedBanners.length > 0) {
        setSourceMode("library");
        if (!selectedSavedId || !savedBanners.some((s) => s.id === selectedSavedId)) {
          handleSelectLibraryBanner(savedBanners[0]);
        }
      } else {
        setSourceMode("upload");
        setSelectedSavedId("");
        setTitleInput("");
        setLinkInput("");
      }
    }
  };

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (sourceMode === "library" && !selectedSavedId) {
      setErrorMessage("Veuillez sélectionner une bannière dans la bibliothèque ou uploader une nouvelle.");
      return;
    }

    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.set("position", position);
    formData.set("title", titleInput);
    formData.set("link", linkInput);

    if (sourceMode === "library") {
      formData.set("savedBannerId", selectedSavedId);
      formData.delete("imageDesktopFile");
      formData.delete("imageMobileFile");
    } else {
      formData.delete("savedBannerId");
    }

    startTransition(async () => {
      const res = await createBrandBanner(brandId, formData);
      if (res?.error) {
        setErrorMessage(res.error);
      } else {
        if (res?.banner) {
          setBanners((prev) => [...prev, res.banner]);
          const nextSaved = res.savedBanner;
          if (sourceMode === "upload" && nextSaved?.id) {
            setSavedBanners((prev) => {
              const filtered = prev.filter((s) => s.imageDesktop !== nextSaved.imageDesktop);
              return [nextSaved, ...filtered];
            });
            setSelectedSavedId(nextSaved.id);
          }
        }
        setSuccessMessage(
          sourceMode === "upload"
            ? "Bannière ajoutée et sauvegardée dans votre bibliothèque réutilisable !"
            : "Bannière ajoutée depuis votre bibliothèque !"
        );
        form.reset();
        setIsAdding(false);
        router.refresh();
      }
    });
  };

  const handleDeleteSaved = (e: React.MouseEvent, item: SavedBannerItem) => {
    e.stopPropagation();
    if (
      !confirm(
        "Retirer cette bannière de la bibliothèque réutilisable ? (Les marques qui l'affichent déjà ne seront pas affectées.)"
      )
    ) {
      return;
    }
    const nextList = savedBanners.filter((s) => s.id !== item.id);
    setSavedBanners(nextList);
    if (selectedSavedId === item.id) {
      if (nextList.length > 0) {
        handleSelectLibraryBanner(nextList[0]);
      } else {
        setSelectedSavedId("");
        setSourceMode("upload");
      }
    }
    startTransition(async () => {
      await deleteSavedBanner(item.id, brandId);
    });
  };

  const handleToggle = (id: string, isVisible: boolean) => {
    setBanners((prev) =>
      prev.map((b) => (b.id === id ? { ...b, isVisible: !isVisible } : b))
    );
    startTransition(async () => {
      await toggleBrandBannerVisibility(id, brandId, isVisible);
    });
  };

  const handlePositionChange = (id: string, newPos: string) => {
    setBanners((prev) =>
      prev.map((b) => (b.id === id ? { ...b, position: newPos } : b))
    );
    startTransition(async () => {
      await updateBrandBannerPosition(id, brandId, newPos);
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Voulez-vous vraiment supprimer cette bannière de cette marque ?")) return;
    setBanners((prev) => prev.filter((b) => b.id !== id));
    startTransition(async () => {
      await deleteBrandBanner(id, brandId);
    });
  };

  const handleSaveMiddleDelay = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setSavingDelay(true);
    const res = await updateBrandMiddleBannerDelay(brandId, middleDelaySec);
    setSavingDelay(false);
    if (res?.success) {
      const savedSec = Number(((res.delayMs || 3000) / 1000).toFixed(1));
      setMiddleDelaySec(savedSec);
      setSuccessMessage(`Durée de défilement de la pub 1:1 enregistrée : ${savedSec} seconde(s).`);
      router.refresh();
    } else {
      setErrorMessage("Erreur lors de la sauvegarde de la durée de défilement.");
    }
  };

  const topCount = banners.filter(
    (b) => b.isVisible && (b.position === "TOP" || b.position === "BOTH")
  ).length;
  const middleCount = banners.filter(
    (b) => b.isVisible && b.position === "MIDDLE"
  ).length;
  const bottomCount = banners.filter(
    (b) => b.isVisible && (b.position === "BOTTOM" || b.position === "BOTH")
  ).length;

  return (
    <div className="admin-card" style={{ marginTop: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>
        <div>
          <h2 className="admin-card-title" style={{ margin: 0 }}>
            Bannières de la Marque {brandName}
          </h2>
          <p style={{ color: "#9ca3af", fontSize: "0.85rem", marginTop: "0.25rem" }}>
            Réutilisez une bannière déjà enregistrée sur le site ou uploadez-en une nouvelle (elle sera automatiquement sauvegardée pour les autres marques).
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAddForm}
          className="btn-primary"
          style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem", fontSize: "0.875rem" }}
        >
          <Plus size={16} />
          {isAdding ? "Fermer le formulaire" : "Ajouter une bannière"}
        </button>
      </div>

      {/* Résumé des bannières actives */}
      <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem", flexWrap: "wrap" }}>
        <div style={{ background: "#1f2937", padding: "0.6rem 1rem", borderRadius: "0.5rem", border: "1px solid #374151", fontSize: "0.85rem" }}>
          <span style={{ color: "#9ca3af" }}>En Haut : </span>
          <strong style={{ color: topCount > 1 ? "#ef4444" : topCount === 1 ? "#10b981" : "#6b7280" }}>
            {topCount === 0 ? "Aucune" : topCount === 1 ? "1 bannière statique" : `${topCount} bannières (Carrousel)`}
          </strong>
        </div>
        <div style={{ background: "#1f2937", padding: "0.6rem 1rem", borderRadius: "0.5rem", border: "1px solid #374151", fontSize: "0.85rem" }}>
          <span style={{ color: "#9ca3af" }}>Milieu (Pub 1:1 après motos) : </span>
          <strong style={{ color: middleCount > 1 ? "#ef4444" : middleCount === 1 ? "#10b981" : "#6b7280" }}>
            {middleCount === 0 ? "Aucune" : middleCount === 1 ? "1 image carrée 1:1" : `${middleCount} images (Défilement ${middleDelaySec}s)`}
          </strong>
        </div>
        <div style={{ background: "#1f2937", padding: "0.6rem 1rem", borderRadius: "0.5rem", border: "1px solid #374151", fontSize: "0.85rem" }}>
          <span style={{ color: "#9ca3af" }}>En Bas (sous les commentaires) : </span>
          <strong style={{ color: bottomCount > 1 ? "#ef4444" : bottomCount === 1 ? "#10b981" : "#6b7280" }}>
            {bottomCount === 0 ? "Aucune" : bottomCount === 1 ? "1 bannière statique" : `${bottomCount} bannières (Carrousel)`}
          </strong>
        </div>
        <div style={{ background: "#1f2937", padding: "0.6rem 1rem", borderRadius: "0.5rem", border: "1px solid #374151", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <BookmarkCheck size={15} color="#60a5fa" />
          <span style={{ color: "#9ca3af" }}>Bibliothèque : </span>
          <strong style={{ color: "#60a5fa" }}>{savedBanners.length} enregistrée(s)</strong>
        </div>
      </div>

      {/* Réglage durée de défilement des pubs 1:1 (Milieu) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "0.75rem",
          background: "#111827",
          border: "1px solid #374151",
          borderRadius: "0.6rem",
          padding: "0.75rem 1rem",
          marginBottom: "1rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
          <Clock size={16} color="#ef4444" />
          <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#f3f4f6" }}>
            Durée de défilement de la pub carrée 1:1 (si plusieurs images) :
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <input
            type="number"
            min={1}
            max={60}
            step={0.5}
            value={middleDelaySec}
            onChange={(e) => setMiddleDelaySec(parseFloat(e.target.value) || 3)}
            style={{
              width: "82px",
              background: "#1f2937",
              color: "#fff",
              border: "1px solid #4b5563",
              borderRadius: "0.375rem",
              padding: "0.38rem 0.6rem",
              fontSize: "0.85rem",
              fontWeight: 700,
              textAlign: "center",
            }}
          />
          <span style={{ fontSize: "0.82rem", color: "#9ca3af" }}>sec</span>
          <button
            type="button"
            onClick={handleSaveMiddleDelay}
            disabled={savingDelay}
            className="btn-secondary"
            style={{ padding: "0.4rem 0.85rem", fontSize: "0.8rem" }}
          >
            {savingDelay ? "..." : "Enregistrer la durée"}
          </button>
        </div>
      </div>

      {errorMessage && (
        <div style={{ background: "#ef444420", border: "1px solid #ef4444", color: "#fca5a5", padding: "0.75rem", borderRadius: "0.5rem", marginBottom: "1rem", fontSize: "0.875rem" }}>
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div style={{ background: "#10b98120", border: "1px solid #10b981", color: "#6ee7b7", padding: "0.75rem", borderRadius: "0.5rem", marginBottom: "1rem", fontSize: "0.875rem" }}>
          {successMessage}
        </div>
      )}

      {/* Formulaire d'ajout */}
      {isAdding && (
        <form
          onSubmit={handleCreate}
          style={{
            background: "#111827",
            padding: "1rem",
            borderRadius: "0.75rem",
            border: "1px solid #374151",
            marginBottom: "1.5rem",
            maxWidth: "100%",
            boxSizing: "border-box",
          }}
        >
          <h3 style={{ color: "#ffffff", fontSize: "1rem", fontWeight: 600, marginBottom: "1rem" }}>
            Ajouter une Bannière pour {brandName}
          </h3>

          {/* Onglets : Bibliothèque sauvegardée vs Nouvel Upload */}
          <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setSourceMode("library")}
              disabled={savedBanners.length === 0}
              style={{
                flex: "1 1 200px",
                minWidth: 0,
                padding: "0.75rem 0.9rem",
                borderRadius: "0.5rem",
                border: sourceMode === "library" ? "2px solid #ef4444" : "1px solid #4b5563",
                background: sourceMode === "library" ? "#ef444420" : "#1f2937",
                color: savedBanners.length === 0 ? "#6b7280" : sourceMode === "library" ? "#ffffff" : "#d1d5db",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                fontWeight: 600,
                fontSize: "0.85rem",
                cursor: savedBanners.length === 0 ? "not-allowed" : "pointer",
              }}
            >
              <FolderOpen size={17} color={sourceMode === "library" ? "#ef4444" : "#9ca3af"} />
              Choisir dans la bibliothèque ({savedBanners.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setSourceMode("upload");
                setTitleInput("");
                setLinkInput("");
              }}
              style={{
                flex: "1 1 200px",
                minWidth: 0,
                padding: "0.75rem 0.9rem",
                borderRadius: "0.5rem",
                border: sourceMode === "upload" ? "2px solid #ef4444" : "1px solid #4b5563",
                background: sourceMode === "upload" ? "#ef444420" : "#1f2937",
                color: sourceMode === "upload" ? "#ffffff" : "#d1d5db",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                fontWeight: 600,
                fontSize: "0.85rem",
                cursor: "pointer",
              }}
            >
              <Upload size={17} color={sourceMode === "upload" ? "#ef4444" : "#9ca3af"} />
              Uploader une nouvelle bannière
            </button>
          </div>

          <div className="admin-form-grid">
            {sourceMode === "library" ? (
              <div className="form-group span-2">
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.5rem" }}>
                  <span>Sélectionnez une bannière sauvegardée *</span>
                  <span style={{ fontSize: "0.75rem", color: "#9ca3af", fontWeight: 400 }}>
                    Cliquez sur un visuel pour le réutiliser immédiatement
                  </span>
                </label>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(min(150px, 100%), 1fr))",
                    gap: "0.75rem",
                    maxHeight: "360px",
                    overflowY: "auto",
                    padding: "0.25rem",
                  }}
                >
                  {savedBanners.map((item) => {
                    const isSelected = selectedSavedId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleSelectLibraryBanner(item)}
                        style={{
                          position: "relative",
                          borderRadius: "0.6rem",
                          overflow: "hidden",
                          background: "#1f2937",
                          border: isSelected ? "2px solid #ef4444" : "1px solid #374151",
                          boxShadow: isSelected ? "0 0 0 2px rgba(239, 68, 68, 0.25)" : "none",
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <div style={{ position: "relative", height: "96px", background: "#0f172a" }}>
                          <img
                            src={normalizeImg(item.imageDesktop)}
                            alt={item.title || "Bannière enregistrée"}
                            style={{ width: "100%", height: "100%", objectFit: "contain" }}
                          />
                          {isSelected && (
                            <span
                              style={{
                                position: "absolute",
                                top: "0.4rem",
                                left: "0.4rem",
                                background: "#ef4444",
                                color: "#fff",
                                borderRadius: "9999px",
                                padding: "0.18rem 0.45rem",
                                fontSize: "0.7rem",
                                fontWeight: 700,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.2rem",
                              }}
                            >
                              <Check size={12} /> Sélectionnée
                            </span>
                          )}
                          {item.imageMobile && (
                            <span
                              style={{
                                position: "absolute",
                                bottom: "0.35rem",
                                left: "0.4rem",
                                background: "rgba(0,0,0,0.75)",
                                color: "#e5e7eb",
                                borderRadius: "0.25rem",
                                padding: "0.1rem 0.35rem",
                                fontSize: "0.65rem",
                                fontWeight: 600,
                              }}
                            >
                              + Mobile
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleDeleteSaved(e, item)}
                            title="Retirer de la bibliothèque"
                            style={{
                              position: "absolute",
                              top: "0.35rem",
                              right: "0.35rem",
                              background: "rgba(17, 24, 39, 0.85)",
                              border: "1px solid rgba(239, 68, 68, 0.5)",
                              color: "#f87171",
                              borderRadius: "0.35rem",
                              width: "26px",
                              height: "26px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              cursor: "pointer",
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <div style={{ padding: "0.5rem 0.65rem" }}>
                          <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#f3f4f6", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {item.title || "Bannière sans titre"}
                          </div>
                          {item.link && (
                            <div style={{ fontSize: "0.7rem", color: "#60a5fa", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {item.link.replace(/^https?:\/\//, "")}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <div className={position === "MIDDLE" ? "form-group span-2" : "form-group"}>
                  <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <ImageIcon size={16} />{" "}
                    {position === "MIDDLE"
                      ? "Image Publicitaire 1:1 (PC & Mobile) *"
                      : "Image Desktop / PC (Requise) *"}
                  </label>
                  <input
                    type="file"
                    name="imageDesktopFile"
                    accept="image/*"
                    required
                    style={{ background: "#1f2937", color: "#f3f4f6", padding: "0.5rem", borderRadius: "0.375rem", width: "100%", border: "1px solid #4b5563" }}
                  />
                  <span className="form-hint">
                    {position === "MIDDLE"
                      ? "Format carré 1:1 recommandé (ex: 800×800 ou 1080×1080). Centrée avec marges gauche/droite sur mobile et desktop, convertie en WebP et enregistrée dans votre bibliothèque."
                      : "Recommandé : format panoramique (ex: 1920x500). Convertie en WebP et automatiquement sauvegardée dans votre bibliothèque."}
                  </span>
                </div>

                {position !== "MIDDLE" && (
                  <div className="form-group">
                    <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <ImageIcon size={16} /> Image Mobile (Optionnelle)
                    </label>
                    <input
                      type="file"
                      name="imageMobileFile"
                      accept="image/*"
                      style={{ background: "#1f2937", color: "#f3f4f6", padding: "0.5rem", borderRadius: "0.375rem", width: "100%", border: "1px solid #4b5563" }}
                    />
                    <span className="form-hint">Si non fournie, l'image PC s'adaptera automatiquement.</span>
                  </div>
                )}
              </>
            )}

            <div className="form-group span-2">
              <label>Emplacement / Position d&apos;affichage *</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(180px, 100%), 1fr))", gap: "0.75rem", marginTop: "0.25rem" }}>
                <button
                  type="button"
                  onClick={() => setPosition("TOP")}
                  style={{
                    padding: "0.75rem 1rem",
                    borderRadius: "0.5rem",
                    border: position === "TOP" ? "2px solid #ef4444" : "1px solid #4b5563",
                    background: position === "TOP" ? "#ef444420" : "#1f2937",
                    color: position === "TOP" ? "#ffffff" : "#9ca3af",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.2s",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 600 }}>
                    <ArrowUp size={16} color="#ef4444" /> En haut
                  </div>
                  <div style={{ fontSize: "0.75rem", marginTop: "0.25rem", color: "#9ca3af" }}>
                    Affichée au-dessus de la liste des motos
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPosition("MIDDLE")}
                  style={{
                    padding: "0.75rem 1rem",
                    borderRadius: "0.5rem",
                    border: position === "MIDDLE" ? "2px solid #ef4444" : "1px solid #4b5563",
                    background: position === "MIDDLE" ? "#ef444420" : "#1f2937",
                    color: position === "MIDDLE" ? "#ffffff" : "#9ca3af",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.2s",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 600 }}>
                    <Square size={16} color="#ef4444" /> Milieu (Pub 1:1)
                  </div>
                  <div style={{ fontSize: "0.75rem", marginTop: "0.25rem", color: "#9ca3af" }}>
                    Entre les motos et la section concessionnaire (ratio 1:1 centré)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPosition("BOTTOM")}
                  style={{
                    padding: "0.75rem 1rem",
                    borderRadius: "0.5rem",
                    border: position === "BOTTOM" ? "2px solid #ef4444" : "1px solid #4b5563",
                    background: position === "BOTTOM" ? "#ef444420" : "#1f2937",
                    color: position === "BOTTOM" ? "#ffffff" : "#9ca3af",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.2s",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 600 }}>
                    <ArrowDown size={16} color="#ef4444" /> En bas
                  </div>
                  <div style={{ fontSize: "0.75rem", marginTop: "0.25rem", color: "#9ca3af" }}>
                    Affichée sous les commentaires
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPosition("BOTH")}
                  style={{
                    padding: "0.75rem 1rem",
                    borderRadius: "0.5rem",
                    border: position === "BOTH" ? "2px solid #ef4444" : "1px solid #4b5563",
                    background: position === "BOTH" ? "#ef444420" : "#1f2937",
                    color: position === "BOTH" ? "#ffffff" : "#9ca3af",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.2s",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 600 }}>
                    <ArrowUpDown size={16} color="#ef4444" /> Les deux (Haut & Bas)
                  </div>
                  <div style={{ fontSize: "0.75rem", marginTop: "0.25rem", color: "#9ca3af" }}>
                    Visible en haut et en bas de la page
                  </div>
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>Titre / Texte alternatif (Optionnel)</label>
              <input
                type="text"
                name="title"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Ex: Nouvelle gamme Peugeot 2026"
                style={{ background: "#1f2937", color: "#f3f4f6", padding: "0.5rem", borderRadius: "0.375rem", width: "100%", border: "1px solid #4b5563" }}
              />
            </div>

            <div className="form-group">
              <label>Lien de redirection au clic (Optionnel)</label>
              <input
                type="url"
                name="link"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder="https://..."
                style={{ background: "#1f2937", color: "#f3f4f6", padding: "0.5rem", borderRadius: "0.375rem", width: "100%", border: "1px solid #4b5563" }}
              />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginTop: "1rem", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.78rem", color: "#9ca3af" }}>
              {sourceMode === "upload"
                ? "💾 Cette bannière sera automatiquement sauvegardée pour les autres marques."
                : "⚡ Aucun ré-upload nécessaire : le fichier existant sera réutilisé."}
            </span>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", width: "100%", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="btn-secondary"
                style={{ padding: "0.5rem 1rem", fontSize: "0.875rem", flex: "1 1 auto" }}
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="btn-primary"
                style={{ padding: "0.5rem 1.25rem", fontSize: "0.875rem", flex: "1 1 auto" }}
              >
                {isPending
                  ? "Enregistrement..."
                  : sourceMode === "library"
                  ? "Ajouter la bannière sélectionnée"
                  : "Uploader et enregistrer"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Liste des bannières existantes */}
      {banners.length === 0 ? (
        <div style={{ textAlign: "center", padding: "2rem", color: "#6b7280", border: "1px dashed #374151", borderRadius: "0.5rem" }}>
          Aucune bannière configurée pour cette marque. Cliquez sur "Ajouter une bannière" pour en créer une ou en choisir une enregistrée.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {banners.map((banner, index) => (
            <div
              key={banner.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0.75rem 1rem",
                background: "#1f2937",
                borderRadius: "0.5rem",
                border: "1px solid #374151",
                gap: "1rem",
                flexWrap: "wrap",
                opacity: banner.isVisible ? 1 : 0.6,
              }}
            >
              {/* Image previews */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flex: "1 1 220px", minWidth: 0 }}>
                <div
                  style={{
                    width: banner.position === "MIDDLE" ? "54px" : "90px",
                    height: banner.position === "MIDDLE" ? "54px" : "45px",
                    flexShrink: 0,
                    background: "#111827",
                    borderRadius: "0.25rem",
                    overflow: "hidden",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1px solid #4b5563",
                  }}
                >
                  <img
                    src={normalizeImg(banner.imageDesktop)}
                    alt="PC"
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
                </div>
                {banner.imageMobile && (
                  <div style={{ width: "35px", height: "45px", flexShrink: 0, background: "#111827", borderRadius: "0.25rem", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #4b5563" }} title="Image Mobile">
                    <img
                      src={normalizeImg(banner.imageMobile)}
                      alt="Mobile"
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                  </div>
                )}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#f3f4f6", wordBreak: "break-word" }}>
                    {banner.title || `Bannière #${index + 1}`}
                  </div>
                  {banner.link && (
                    <a
                      href={banner.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: "0.75rem", color: "#60a5fa", display: "flex", alignItems: "center", gap: "0.25rem", textDecoration: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    >
                      <ExternalLink size={12} style={{ flexShrink: 0 }} />
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                        {banner.link.replace(/^https?:\/\//, "")}
                      </span>
                    </a>
                  )}
                </div>
              </div>

              {/* Emplacement dropdown / selector */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", maxWidth: "100%" }}>
                <span style={{ fontSize: "0.8rem", color: "#9ca3af" }}>Position :</span>
                <select
                  value={banner.position || "TOP"}
                  onChange={(e) => handlePositionChange(banner.id, e.target.value)}
                  style={{
                    background: "#111827",
                    color: "#f3f4f6",
                    border: "1px solid #4b5563",
                    padding: "0.35rem 0.6rem",
                    borderRadius: "0.375rem",
                    fontSize: "0.8rem",
                    cursor: "pointer",
                    maxWidth: "100%",
                  }}
                >
                  <option value="TOP">⬆️ En haut</option>
                  <option value="MIDDLE">🖼️ Milieu (Pub 1:1 après motos)</option>
                  <option value="BOTTOM">⬇️ En bas (sous commentaires)</option>
                  <option value="BOTH">↕️ Les deux (Haut & Bas)</option>
                </select>
              </div>

              {/* Actions : Visibilité + Suppression */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <button
                  type="button"
                  onClick={() => handleToggle(banner.id, banner.isVisible)}
                  style={{
                    padding: "0.4rem 0.75rem",
                    borderRadius: "0.375rem",
                    border: "1px solid #4b5563",
                    background: banner.isVisible ? "#10b98120" : "#374151",
                    color: banner.isVisible ? "#34d399" : "#9ca3af",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    fontSize: "0.75rem",
                    cursor: "pointer",
                  }}
                  title={banner.isVisible ? "Masquer la bannière" : "Activer la bannière"}
                >
                  {banner.isVisible ? <Eye size={14} /> : <EyeOff size={14} />}
                  <span>{banner.isVisible ? "Active" : "Masquée"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(banner.id)}
                  style={{
                    padding: "0.4rem 0.6rem",
                    borderRadius: "0.375rem",
                    border: "1px solid #ef444450",
                    background: "#ef444420",
                    color: "#f87171",
                    display: "flex",
                    alignItems: "center",
                    cursor: "pointer",
                  }}
                  title="Supprimer cette bannière"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
