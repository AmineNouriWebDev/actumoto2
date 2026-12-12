"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { addBrandReview } from "@/lib/client-actions/reviews";
import { toast } from "react-toastify";
import Link from "next/link";
import CommentsThreadList, { ThreadCommentItem } from "@/components/modeles/CommentsThreadList";

type BrandReviewItem = ThreadCommentItem;

interface BrandReviewSectionProps {
  brandId: string;
  brandName: string;
  isLoggedIn: boolean;
  currentUserId?: string | null;
  isAdmin?: boolean;
  approvedReviews: BrandReviewItem[];
}

export default function BrandReviewSection({
  brandId,
  brandName,
  isLoggedIn,
  currentUserId,
  isAdmin = false,
  approvedReviews,
}: BrandReviewSectionProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [wasAutoApproved, setWasAutoApproved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const handleRequireLogin = () => {
    const targetUrl = pathname || `/marques/${encodeURIComponent(brandName)}`;
    router.push(`/connexion?callbackUrl=${encodeURIComponent(targetUrl)}&needLogin=1&reason=review`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      handleRequireLogin();
      return;
    }
    if (rating === 0 && comment.trim() === "") {
      toast.error("Veuillez laisser une note ou un commentaire.");
      return;
    }

    setIsLoading(true);
    const res = await addBrandReview(brandId, rating, comment);
    setIsLoading(false);

    if (res?.error) {
      toast.error(res.error);
    } else {
      const autoApproved = Boolean((res as any)?.autoApproved);
      setWasAutoApproved(autoApproved);
      setIsSubmitted(true);
      if (autoApproved) {
        toast.success("Votre commentaire a été publié immédiatement !");
        router.refresh();
      } else {
        toast.success("Votre commentaire a été soumis avec succès.");
      }
    }
  };

  const loginRedirectUrl = `/connexion?callbackUrl=${encodeURIComponent(
    pathname || `/marques/${encodeURIComponent(brandName)}`
  )}&needLogin=1&reason=review`;

  return (
    <div className="max-w-[1200px] mx-auto px-4 mt-10 mb-12">
      {/* Formulaire d'avis / commentaire sur la marque */}
      <div className="detail-card-section mb-8" style={{ background: "#f9fafb", border: "1px solid #e5e7eb" }}>
        <h3 className="detail-section-title">
          ⭐ Laisser un commentaire sur {brandName}
        </h3>

        {isSubmitted ? (
          <div style={{ padding: "2rem", textAlign: "center", background: "#ecfdf5", borderRadius: "12px", color: "#065f46" }}>
            <span style={{ fontSize: "2rem", display: "block", marginBottom: "0.5rem" }}>✅</span>
            <strong style={{ fontSize: "1.1rem" }}>Merci pour votre avis sur {brandName} !</strong>
            <p style={{ marginTop: "0.5rem", color: "#047857" }}>
              {wasAutoApproved
                ? "Votre commentaire a été publié immédiatement."
                : "Votre commentaire a été envoyé et sera visible publiquement après validation par l'administrateur."}
            </p>
            <button
              type="button"
              onClick={() => {
                setComment("");
                setRating(0);
                setIsSubmitted(false);
              }}
              style={{
                marginTop: "1rem",
                background: "#065f46",
                color: "#fff",
                border: "none",
                padding: "0.55rem 1.1rem",
                borderRadius: "8px",
                fontWeight: 600,
                fontSize: "0.85rem",
                cursor: "pointer",
              }}
            >
              Écrire un autre commentaire
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Note sur 5 */}
            <div style={{ marginBottom: "1.5rem" }}>
              <label style={{ display: "block", fontWeight: 600, color: "#374151", marginBottom: "0.5rem" }}>
                Votre note sur 5 (optionnelle)
              </label>
              <div style={{ display: "flex", gap: "0.25rem", alignItems: "center" }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => {
                      if (!isLoggedIn) {
                        handleRequireLogin();
                        return;
                      }
                      setRating(star);
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      fontSize: "2rem",
                      color: star <= (hoverRating || rating) ? "#fbbf24" : "#d1d5db",
                      transition: "color 0.2s",
                      padding: 0,
                      lineHeight: 1,
                    }}
                    aria-label={`Noter ${star} sur 5`}
                  >
                    ★
                  </button>
                ))}
                <span style={{ marginLeft: "1rem", color: "#6b7280", fontSize: "0.9rem" }}>
                  {rating > 0 ? `${rating} / 5` : "Aucune note sélectionnée"}
                </span>
              </div>
            </div>

            {/* Commentaire texte */}
            <div style={{ marginBottom: "1.5rem" }}>
              <label style={{ display: "block", fontWeight: 600, color: "#374151", marginBottom: "0.5rem" }}>
                Votre commentaire sur la marque {brandName}
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                onFocus={() => {
                  if (!isLoggedIn) {
                    handleRequireLogin();
                  }
                }}
                placeholder={`Partagez votre avis, vos retours d'expérience ou vos questions sur ${brandName}...`}
                style={{
                  width: "100%",
                  minHeight: "110px",
                  padding: "0.75rem",
                  borderRadius: "8px",
                  border: "1px solid #d1d5db",
                  outline: "none",
                  resize: "vertical",
                  fontFamily: "inherit",
                  background: "#fff",
                }}
              />
            </div>

            {/* Bouton d'action */}
            {isLoggedIn ? (
              <button
                type="submit"
                disabled={isLoading}
                style={{
                  background: "#ff0000",
                  color: "#fff",
                  border: "none",
                  padding: "0.75rem 1.5rem",
                  borderRadius: "8px",
                  fontWeight: 600,
                  cursor: isLoading ? "not-allowed" : "pointer",
                  transition: "opacity 0.2s",
                  opacity: isLoading ? 0.7 : 1,
                }}
              >
                {isLoading ? "Envoi en cours..." : "Publier mon commentaire"}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRequireLogin}
                style={{
                  background: "#ff0000",
                  color: "#fff",
                  border: "none",
                  padding: "0.75rem 1.5rem",
                  borderRadius: "8px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                Se connecter pour commenter
              </button>
            )}

            {!isLoggedIn && (
              <p style={{ marginTop: "1rem", fontSize: "0.85rem", color: "#6b7280" }}>
                <em>
                  Vous devez être connecté pour laisser un commentaire.{" "}
                  <Link href={loginRedirectUrl} style={{ color: "#ff0000", textDecoration: "underline", fontWeight: 600 }}>
                    Se connecter maintenant
                  </Link>
                </em>
              </p>
            )}
          </form>
        )}
      </div>

      {/* Liste des commentaires et avis approuvés */}
      <div className="detail-card-section" style={{ background: "#fff", border: "1px solid #e5e7eb" }}>
        <h3 className="detail-section-title">
          💬 Commentaires & Avis sur {brandName}
        </h3>

        <CommentsThreadList
          comments={approvedReviews}
          isLoggedIn={isLoggedIn}
          currentUserId={currentUserId}
          isAdmin={isAdmin}
          emptyMessage={`Aucun commentaire pour le moment. Soyez le premier à donner votre avis sur ${brandName} !`}
        />
      </div>
    </div>
  );
}
