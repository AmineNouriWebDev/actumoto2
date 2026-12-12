"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MessageSquare, CornerDownRight, Send, X } from "lucide-react";
import { toast } from "react-toastify";
import { addReviewReply } from "@/lib/client-actions/reviews";

export interface ReviewReplyItem {
  id: string;
  comment: string;
  replyToUserId?: string | null;
  replyToName?: string | null;
  createdAt: Date | string;
  user?: {
    id?: string;
    name: string | null;
    role?: string;
  } | null;
}

export interface ThreadCommentItem {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: Date | string;
  user?: {
    id?: string;
    name: string | null;
    role?: string;
  } | null;
  replies?: ReviewReplyItem[];
}

interface CommentsThreadListProps {
  comments: ThreadCommentItem[];
  isLoggedIn: boolean;
  emptyMessage: string;
}

function getDisplayAuthor(user?: { name: string | null; role?: string } | null) {
  if (user?.role === "ADMIN") {
    return { name: "Équipe Actumoto", badge: "Admin", isStaff: true, isDealer: false };
  }
  if (user?.role === "DEALER") {
    return {
      name: user.name || "Concessionnaire",
      badge: "Pro",
      isStaff: false,
      isDealer: true,
    };
  }
  return {
    name: user?.name || "Client actumoto",
    badge: null,
    isStaff: false,
    isDealer: false,
  };
}

export default function CommentsThreadList({
  comments,
  isLoggedIn,
  emptyMessage,
}: CommentsThreadListProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [activeReplyTarget, setActiveReplyTarget] = useState<{
    reviewId: string;
    replyToUserId?: string | null;
    replyToName: string;
  } | null>(null);
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedThreads, setSubmittedThreads] = useState<Record<string, boolean>>({});
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    if (hash && hash.startsWith("#comment-")) {
      const targetId = hash.replace("#comment-", "");
      setHighlightedId(targetId);
      const timer = setTimeout(() => setHighlightedId(null), 5000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleReplyClick = (
    reviewId: string,
    targetAuthorName: string,
    replyToUserId?: string | null
  ) => {
    if (!isLoggedIn) {
      const basePath = pathname || (typeof window !== "undefined" ? window.location.pathname : "/");
      const targetUrl = `${basePath}#comment-${reviewId}`;
      router.push(
        `/connexion?callbackUrl=${encodeURIComponent(targetUrl)}&needLogin=1&reason=reply`
      );
      return;
    }

    setActiveReplyTarget({
      reviewId,
      replyToUserId: replyToUserId || null,
      replyToName: targetAuthorName,
    });
    setReplyText("");
  };

  const handleSubmitReply = async (e: React.FormEvent, reviewId: string) => {
    e.preventDefault();
    if (!activeReplyTarget || activeReplyTarget.reviewId !== reviewId) return;
    if (replyText.trim().length < 2) {
      toast.error("Veuillez saisir une réponse d'au moins 2 caractères.");
      return;
    }

    setSubmitting(true);
    const res = await addReviewReply(
      reviewId,
      replyText,
      activeReplyTarget.replyToUserId
    );
    setSubmitting(false);

    if (res?.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Réponse envoyée ! Elle sera visible après confirmation de l'administration.");
    setSubmittedThreads((prev) => ({ ...prev, [reviewId]: true }));
    setActiveReplyTarget(null);
    setReplyText("");
  };

  if (!comments || comments.length === 0) {
    return (
      <p className="text-gray-500 text-sm italic" style={{ padding: "1rem 0" }}>
        {emptyMessage}
      </p>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", marginTop: "1.5rem" }}>
      {comments.map((rev) => {
        const author = getDisplayAuthor(rev.user);
        const replies = rev.replies || [];
        const isHighlighted = highlightedId === rev.id;
        const isReplyingHere = activeReplyTarget?.reviewId === rev.id;
        const hasCommentText = Boolean(rev.comment && rev.comment.trim().length > 0);

        return (
          <div
            key={rev.id}
            id={`comment-${rev.id}`}
            className="scroll-mt-24 transition-all duration-500"
            style={{
              padding: "1.25rem",
              background: isHighlighted ? "#fff5f5" : "#f9fafb",
              borderRadius: "14px",
              border: isHighlighted
                ? "1.5px solid rgba(220, 38, 38, 0.55)"
                : "1px solid #e5e7eb",
              boxShadow: isHighlighted ? "0 0 0 4px rgba(220, 38, 38, 0.08)" : undefined,
            }}
          >
            {/* En-tête du commentaire parent */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.75rem",
                flexWrap: "wrap",
                marginBottom: "0.55rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
                <div
                  style={{
                    width: "30px",
                    height: "30px",
                    borderRadius: "9999px",
                    background: author.isStaff ? "#dc2626" : "#111827",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {author.name.charAt(0).toUpperCase()}
                </div>
                <strong style={{ color: "#1f2937", fontSize: "0.96rem" }}>{author.name}</strong>
                {author.badge && (
                  <span
                    style={{
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      padding: "0.12rem 0.5rem",
                      borderRadius: "9999px",
                      background: author.isStaff
                        ? "rgba(220, 38, 38, 0.12)"
                        : "rgba(59, 130, 246, 0.12)",
                      color: author.isStaff ? "#dc2626" : "#2563eb",
                    }}
                  >
                    {author.badge}
                  </span>
                )}
              </div>

              <span style={{ fontSize: "0.82rem", color: "#6b7280" }}>
                {new Date(rev.createdAt).toLocaleDateString("fr-FR")}
              </span>
            </div>

            {rev.rating > 0 && (
              <div style={{ color: "#fbbf24", marginBottom: "0.45rem", fontSize: "1.05em" }}>
                {"⭐".repeat(rev.rating)}
              </div>
            )}

            {hasCommentText && (
              <p
                style={{
                  color: "#374151",
                  lineHeight: 1.6,
                  margin: 0,
                  whiteSpace: "pre-wrap",
                  fontSize: "0.95rem",
                }}
              >
                {rev.comment}
              </p>
            )}

            {/* Barre d'action : Bouton Répondre */}
            {hasCommentText && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                  marginTop: "0.8rem",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  onClick={() => handleReplyClick(rev.id, author.name, null)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    padding: "0.38rem 0.78rem",
                    borderRadius: "8px",
                    border: "1px solid #d1d5db",
                    background: "#ffffff",
                    color: "#374151",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <MessageSquare className="w-3.5 h-3.5 text-red-600" />
                  <span>Répondre</span>
                </button>

                {replies.length > 0 && (
                  <span style={{ fontSize: "0.78rem", color: "#6b7280", fontWeight: 600 }}>
                    {replies.length} réponse{replies.length > 1 ? "s" : ""}
                  </span>
                )}
              </div>
            )}

            {/* Liste des réponses approuvées sous le commentaire */}
            {replies.length > 0 && (
              <div
                style={{
                  marginTop: "1rem",
                  marginLeft: "0.5rem",
                  paddingLeft: "1rem",
                  borderLeft: "3px solid rgba(220, 38, 38, 0.35)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.75rem",
                }}
              >
                {replies.map((reply) => {
                  const replyAuthor = getDisplayAuthor(reply.user);
                  return (
                    <div
                      key={reply.id}
                      style={{
                        background: "#ffffff",
                        border: "1px solid #e5e7eb",
                        borderRadius: "10px",
                        padding: "0.85rem 1rem",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "0.5rem",
                          flexWrap: "wrap",
                          marginBottom: "0.4rem",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.45rem",
                            flexWrap: "wrap",
                          }}
                        >
                          <CornerDownRight className="w-3.5 h-3.5 text-red-500 shrink-0" />
                          <strong style={{ color: "#111827", fontSize: "0.88rem" }}>
                            {replyAuthor.name}
                          </strong>
                          {replyAuthor.badge && (
                            <span
                              style={{
                                fontSize: "0.68rem",
                                fontWeight: 700,
                                padding: "0.1rem 0.45rem",
                                borderRadius: "9999px",
                                background: replyAuthor.isStaff
                                  ? "rgba(220, 38, 38, 0.12)"
                                  : "rgba(59, 130, 246, 0.12)",
                                color: replyAuthor.isStaff ? "#dc2626" : "#2563eb",
                              }}
                            >
                              {replyAuthor.badge}
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: "0.76rem", color: "#9ca3af" }}>
                          {new Date(reply.createdAt).toLocaleDateString("fr-FR")}
                        </span>
                      </div>

                      <p
                        style={{
                          color: "#374151",
                          fontSize: "0.9rem",
                          lineHeight: 1.55,
                          margin: 0,
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {reply.replyToName && (
                          <span
                            style={{
                              color: "#dc2626",
                              fontWeight: 600,
                              marginRight: "0.35rem",
                            }}
                          >
                            @{reply.replyToName}
                          </span>
                        )}
                        {reply.comment}
                      </p>

                      <div style={{ marginTop: "0.5rem" }}>
                        <button
                          type="button"
                          onClick={() =>
                            handleReplyClick(
                              rev.id,
                              replyAuthor.name,
                              reply.user?.id || null
                            )
                          }
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.3rem",
                            background: "transparent",
                            border: "none",
                            padding: 0,
                            color: "#6b7280",
                            fontSize: "0.76rem",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          <MessageSquare className="w-3 h-3 text-red-500" />
                          <span>Répondre</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Confirmation de soumission de réponse */}
            {submittedThreads[rev.id] && !isReplyingHere && (
              <div
                style={{
                  marginTop: "0.85rem",
                  padding: "0.75rem 1rem",
                  borderRadius: "10px",
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  color: "#065f46",
                  fontSize: "0.84rem",
                  fontWeight: 500,
                }}
              >
                ✅ Merci ! Votre réponse a bien été envoyée et sera publiée sous ce commentaire après validation par l&apos;administration.
              </div>
            )}

            {/* Formulaire inline de réponse */}
            {isReplyingHere && (
              <form
                onSubmit={(e) => handleSubmitReply(e, rev.id)}
                style={{
                  marginTop: "0.95rem",
                  padding: "0.95rem",
                  background: "#ffffff",
                  border: "1px solid rgba(220, 38, 38, 0.35)",
                  borderRadius: "12px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "0.55rem",
                    gap: "0.5rem",
                  }}
                >
                  <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#1f2937" }}>
                    ↩️ Répondre à <span style={{ color: "#dc2626" }}>{activeReplyTarget.replyToName}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveReplyTarget(null)}
                    aria-label="Fermer le formulaire de réponse"
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#6b7280",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Écrivez votre réponse à ${activeReplyTarget.replyToName}...`}
                  rows={3}
                  maxLength={2000}
                  autoFocus
                  style={{
                    width: "100%",
                    padding: "0.65rem 0.75rem",
                    borderRadius: "8px",
                    border: "1px solid #d1d5db",
                    fontSize: "0.9rem",
                    fontFamily: "inherit",
                    resize: "vertical",
                    outline: "none",
                    color: "#111827",
                    background: "#f9fafb",
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: "0.65rem",
                    gap: "0.75rem",
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>
                    Publiée après validation par l&apos;administration
                  </span>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button
                      type="button"
                      onClick={() => setActiveReplyTarget(null)}
                      style={{
                        padding: "0.45rem 0.85rem",
                        borderRadius: "8px",
                        border: "1px solid #d1d5db",
                        background: "#fff",
                        color: "#4b5563",
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        padding: "0.45rem 0.95rem",
                        borderRadius: "8px",
                        border: "none",
                        background: "#dc2626",
                        color: "#fff",
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        cursor: submitting ? "not-allowed" : "pointer",
                        opacity: submitting ? 0.7 : 1,
                      }}
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{submitting ? "Envoi..." : "Envoyer"}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        );
      })}
    </div>
  );
}
