"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { addReview } from "@/lib/client-actions/reviews";
import { toast } from "react-toastify";

export default function DetailReviewSection({
  modelId,
  isLoggedIn,
}: {
  modelId: string;
  isLoggedIn: boolean;
}) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [wasAutoApproved, setWasAutoApproved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const handleRequireLogin = () => {
    const targetUrl = pathname || (typeof window !== "undefined" ? window.location.pathname : "");
    router.push(`/connexion?callbackUrl=${encodeURIComponent(targetUrl)}&needLogin=1&reason=review`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      handleRequireLogin();
      return;
    }
    if (rating === 0 && review.trim() === "") {
      toast.error("Veuillez laisser une note ou un commentaire.");
      return;
    }
    
    setIsLoading(true);
    const res = await addReview(modelId, rating, review);
    setIsLoading(false);

    if (res?.error) {
      toast.error(res.error);
    } else {
      setWasAutoApproved(Boolean((res as any)?.autoApproved));
      setIsSubmitted(true);
      if ((res as any)?.autoApproved) {
        toast.success("Votre commentaire a été publié immédiatement !");
        router.refresh();
      }
    }
  };

  const loginRedirectUrl = `/connexion?callbackUrl=${encodeURIComponent(
    pathname || (typeof window !== "undefined" ? window.location.pathname : "")
  )}&needLogin=1&reason=review`;

  return (
    <div className="max-w-[1200px] mx-auto px-4 mt-8 mb-8">
      <div className="detail-card-section" style={{ background: "#f9fafb", border: "1px solid #e5e7eb" }}>
        <h3 className="detail-section-title">
          ⭐ Laisser un commentaire sur cette moto
        </h3>
        
        {isSubmitted ? (
          <div style={{ padding: "2rem", textAlign: "center", background: "#ecfdf5", borderRadius: "8px", color: "#065f46" }}>
            <span style={{ fontSize: "2rem", display: "block", marginBottom: "0.5rem" }}>✅</span>
            <strong>Merci pour votre commentaire !</strong>
            <p style={{ marginTop: "0.5rem" }}>
              {wasAutoApproved
                ? "Votre commentaire a été publié immédiatement."
                : "Votre commentaire a été envoyé et sera visible publiquement après validation par l'administration."}
            </p>
            <button
              type="button"
              onClick={() => {
                setReview("");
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
            <div style={{ marginBottom: "1.5rem" }}>
              <label style={{ display: "block", fontWeight: 600, color: "#374151", marginBottom: "0.5rem" }}>
                Votre note sur 5 (optionnelle si vous laissez un commentaire)
              </label>
              <div style={{ display: "flex", gap: "0.25rem" }}>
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
                      lineHeight: 1
                    }}
                  >
                    ★
                  </button>
                ))}
                <span style={{ marginLeft: "1rem", color: "#6b7280", fontSize: "0.9rem", alignSelf: "center" }}>
                  {rating > 0 ? `${rating} / 5` : "Aucune note sélectionnée"}
                </span>
              </div>
            </div>

            <div style={{ marginBottom: "1.5rem" }}>
              <label style={{ display: "block", fontWeight: 600, color: "#374151", marginBottom: "0.5rem" }}>
                Votre commentaire (optionnel si vous laissez une note)
              </label>
              <textarea
                value={review}
                onChange={(e) => setReview(e.target.value)}
                onFocus={() => {
                  if (!isLoggedIn) {
                    handleRequireLogin();
                  }
                }}
                placeholder="Partagez votre expérience avec cette moto..."
                style={{
                  width: "100%",
                  minHeight: "100px",
                  padding: "0.75rem",
                  borderRadius: "8px",
                  border: "1px solid #d1d5db",
                  outline: "none",
                  resize: "vertical",
                  fontFamily: "inherit"
                }}
              />
            </div>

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
                  opacity: isLoading ? 0.7 : 1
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
                  transition: "all 0.2s"
                }}
              >
                Se connecter pour donner mon avis
              </button>
            )}
            
            {!isLoggedIn && (
              <p style={{ marginTop: "1rem", fontSize: "0.85rem", color: "#6b7280" }}>
                <em>Vous devez être connecté pour laisser un avis. <Link href={loginRedirectUrl} style={{ color: "#ff0000", textDecoration: "underline", fontWeight: 600 }}>Se connecter</Link></em>
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
