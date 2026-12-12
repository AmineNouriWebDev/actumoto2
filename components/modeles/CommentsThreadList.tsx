"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MessageSquare, CornerDownRight, Send, X, Pencil, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import {
  addReviewReply,
  updateMyReview,
  deleteMyReview,
  updateMyReply,
  deleteMyReply,
} from "@/lib/client-actions/reviews";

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
  currentUserId?: string | null;
  isAdmin?: boolean;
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

function confirmWithToast(message: string, toastId: string): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const settle = (value: boolean) => {
      if (settled) return;
      settled = true;
      toast.dismiss(toastId);
      resolve(value);
    };

    toast.warning(
      () => (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
          <p
            style={{
              margin: 0,
              fontSize: "0.86rem",
              lineHeight: 1.45,
              color: "#111827",
              fontWeight: 500,
            }}
          >
            {message}
          </p>
          <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={() => settle(false)}
              style={{
                padding: "0.35rem 0.7rem",
                borderRadius: "6px",
                border: "1px solid #d1d5db",
                background: "#ffffff",
                color: "#374151",
                fontSize: "0.78rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => settle(true)}
              style={{
                padding: "0.35rem 0.8rem",
                borderRadius: "6px",
                border: "none",
                background: "#dc2626",
                color: "#ffffff",
                fontSize: "0.78rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Supprimer
            </button>
          </div>
        </div>
      ),
      {
        toastId,
        position: "top-center",
        autoClose: false,
        closeOnClick: false,
        draggable: false,
        closeButton: true,
        theme: "light",
        onClose: () => {
          if (!settled) {
            settled = true;
            resolve(false);
          }
        },
      }
    );
  });
}

export default function CommentsThreadList({
  comments,
  isLoggedIn,
  currentUserId = null,
  isAdmin = false,
  emptyMessage,
}: CommentsThreadListProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [deletedReviewIds, setDeletedReviewIds] = useState<Record<string, boolean>>({});
  const [deletedReplyIds, setDeletedReplyIds] = useState<Record<string, boolean>>({});
  const [editedReviewComments, setEditedReviewComments] = useState<Record<string, string>>({});
  const [editedReplyComments, setEditedReplyComments] = useState<Record<string, string>>({});
  const [activeReplyTarget, setActiveReplyTarget] = useState<{
    reviewId: string;
    replyToUserId?: string | null;
    replyToName: string;
  } | null>(null);
  const [replyText, setReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [submittedThreads, setSubmittedThreads] = useState<Record<string, boolean>>({});
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // État d'édition / suppression d'un commentaire parent
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editReviewText, setEditReviewText] = useState("");
  const [savingReviewId, setSavingReviewId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [editedReviewNotices, setEditedReviewNotices] = useState<Record<string, boolean>>({});

  // État d'édition / suppression d'une réponse
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [editReplyText, setEditReplyText] = useState("");
  const [savingReplyId, setSavingReplyId] = useState<string | null>(null);
  const [deletingReplyId, setDeletingReplyId] = useState<string | null>(null);
  const [editedReplyNotices, setEditedReplyNotices] = useState<Record<string, boolean>>({});

  const items = comments
    .filter((c) => !deletedReviewIds[c.id])
    .map((c) => ({
      ...c,
      comment: editedReviewComments[c.id] ?? c.comment,
      replies: (c.replies || [])
        .filter((r) => !deletedReplyIds[r.id])
        .map((r) => ({
          ...r,
          comment: editedReplyComments[r.id] ?? r.comment,
        })),
    }));

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    if (hash && hash.startsWith("#comment-")) {
      const targetId = hash.replace("#comment-", "");
      const startTimer = setTimeout(() => setHighlightedId(targetId), 0);
      const clearTimer = setTimeout(() => setHighlightedId(null), 5000);
      return () => {
        clearTimeout(startTimer);
        clearTimeout(clearTimer);
      };
    }
  }, []);

  const handleReplyClick = (
    reviewId: string,
    targetAuthorName: string,
    replyToUserId?: string | null
  ) => {
    if (!isLoggedIn) {
      const basePath =
        pathname || (typeof window !== "undefined" ? window.location.pathname : "/");
      const targetUrl = `${basePath}#comment-${reviewId}`;
      router.push(
        `/connexion?callbackUrl=${encodeURIComponent(targetUrl)}&needLogin=1&reason=reply`
      );
      return;
    }

    setEditingReviewId(null);
    setEditingReplyId(null);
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

    setSubmittingReply(true);
    const res = await addReviewReply(
      reviewId,
      replyText,
      activeReplyTarget.replyToUserId
    );
    setSubmittingReply(false);

    if (res?.error) {
      toast.error(res.error);
      return;
    }

    if ((res as any)?.autoApproved) {
      toast.success("Réponse publiée !");
      setActiveReplyTarget(null);
      setReplyText("");
      router.refresh();
    } else {
      toast.success("Réponse envoyée ! Elle sera visible après confirmation de l'administration.");
      setSubmittedThreads((prev) => ({ ...prev, [reviewId]: true }));
      setActiveReplyTarget(null);
      setReplyText("");
    }
  };

  const handleStartEditReview = (rev: ThreadCommentItem) => {
    setActiveReplyTarget(null);
    setEditingReplyId(null);
    setEditingReviewId(rev.id);
    setEditReviewText(rev.comment || "");
  };

  const handleSaveEditReview = async (e: React.FormEvent, reviewId: string) => {
    e.preventDefault();
    if (editReviewText.trim().length < 2) {
      toast.error("Votre commentaire doit contenir au moins 2 caractères.");
      return;
    }
    setSavingReviewId(reviewId);
    const res = await updateMyReview(reviewId, editReviewText);
    setSavingReviewId(null);

    if (res?.error) {
      toast.error(res.error);
      return;
    }

    setEditedReviewComments((prev) => ({
      ...prev,
      [reviewId]: editReviewText.trim(),
    }));
    setEditingReviewId(null);
    if ((res as any)?.autoApproved) {
      toast.success("Commentaire modifié et publié !");
    } else {
      setEditedReviewNotices((prev) => ({ ...prev, [reviewId]: true }));
      toast.success("Commentaire modifié ! Il sera republié après validation par l'administration.");
    }
    router.refresh();
  };

  const handleDeleteReview = async (rev: ThreadCommentItem) => {
    const confirmed = await confirmWithToast(
      "Êtes-vous sûr de vouloir supprimer ce commentaire ?",
      `confirm-delete-review-${rev.id}`
    );
    if (!confirmed) return;

    setDeletingReviewId(rev.id);
    const res = await deleteMyReview(rev.id);
    setDeletingReviewId(null);

    if (res?.error) {
      toast.error(res.error);
      return;
    }

    setDeletedReviewIds((prev) => ({ ...prev, [rev.id]: true }));
    window.dispatchEvent(new Event("actumoto-notifications-updated"));
    toast.success("Commentaire supprimé.");
    router.refresh();
  };

  const handleStartEditReply = (reply: ReviewReplyItem) => {
    setActiveReplyTarget(null);
    setEditingReviewId(null);
    setEditingReplyId(reply.id);
    setEditReplyText(reply.comment);
  };

  const handleSaveEditReply = async (e: React.FormEvent, replyId: string) => {
    e.preventDefault();
    if (editReplyText.trim().length < 2) {
      toast.error("Votre réponse doit contenir au moins 2 caractères.");
      return;
    }
    setSavingReplyId(replyId);
    const res = await updateMyReply(replyId, editReplyText);
    setSavingReplyId(null);

    if (res?.error) {
      toast.error(res.error);
      return;
    }

    setEditedReplyComments((prev) => ({
      ...prev,
      [replyId]: editReplyText.trim(),
    }));
    setEditingReplyId(null);
    if ((res as any)?.autoApproved) {
      toast.success("Réponse modifiée et publiée !");
    } else {
      setEditedReplyNotices((prev) => ({ ...prev, [replyId]: true }));
      toast.success("Réponse modifiée ! Elle sera republiée après validation par l'administration.");
    }
    router.refresh();
  };

  const handleDeleteReply = async (replyId: string) => {
    const confirmed = await confirmWithToast(
      "Êtes-vous sûr de vouloir supprimer cette réponse ?",
      `confirm-delete-reply-${replyId}`
    );
    if (!confirmed) return;

    setDeletingReplyId(replyId);
    const res = await deleteMyReply(replyId);
    setDeletingReplyId(null);

    if (res?.error) {
      toast.error(res.error);
      return;
    }

    setDeletedReplyIds((prev) => ({ ...prev, [replyId]: true }));
    window.dispatchEvent(new Event("actumoto-notifications-updated"));
    toast.success("Réponse supprimée.");
    router.refresh();
  };

  if (!items || items.length === 0) {
    return (
      <p className="text-gray-500 text-sm italic" style={{ padding: "1rem 0" }}>
        {emptyMessage}
      </p>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", marginTop: "1.5rem" }}>
      {items.map((rev) => {
        const author = getDisplayAuthor(rev.user);
        const replies = rev.replies || [];
        const isHighlighted = highlightedId === rev.id;
        const isReplyingHere = activeReplyTarget?.reviewId === rev.id;
        const isEditingThisReview = editingReviewId === rev.id;
        const isOwner = Boolean(currentUserId && rev.user?.id === currentUserId);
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

            {isEditingThisReview ? (
              <form
                onSubmit={(e) => handleSaveEditReview(e, rev.id)}
                style={{
                  marginTop: "0.5rem",
                  padding: "0.85rem",
                  background: "#ffffff",
                  border: "1px solid #d1d5db",
                  borderRadius: "10px",
                }}
              >
                <textarea
                  value={editReviewText}
                  onChange={(e) => setEditReviewText(e.target.value)}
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
                    marginTop: "0.6rem",
                    gap: "0.5rem",
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>
                    {isAdmin
                      ? "Publication immédiate (Admin)"
                      : "La modification devra être confirmée par l'administration"}
                  </span>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button
                      type="button"
                      onClick={() => setEditingReviewId(null)}
                      style={{
                        padding: "0.4rem 0.8rem",
                        borderRadius: "8px",
                        border: "1px solid #d1d5db",
                        background: "#fff",
                        color: "#4b5563",
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={savingReviewId === rev.id}
                      style={{
                        padding: "0.4rem 0.9rem",
                        borderRadius: "8px",
                        border: "none",
                        background: "#dc2626",
                        color: "#fff",
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        cursor: savingReviewId === rev.id ? "not-allowed" : "pointer",
                        opacity: savingReviewId === rev.id ? 0.7 : 1,
                      }}
                    >
                      {savingReviewId === rev.id ? "Enregistrement..." : "Enregistrer"}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              hasCommentText && (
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
              )
            )}

            {editedReviewNotices[rev.id] && (
              <div
                style={{
                  marginTop: "0.65rem",
                  padding: "0.6rem 0.85rem",
                  borderRadius: "8px",
                  background: "#fef3c7",
                  border: "1px solid #fde68a",
                  color: "#92400e",
                  fontSize: "0.8rem",
                  fontWeight: 500,
                }}
              >
                ⏳ Commentaire modifié : il est en attente de re-confirmation par l&apos;administration.
              </div>
            )}

            {/* Barre d'actions : Répondre / Modifier / Supprimer */}
            {hasCommentText && !isEditingThisReview && (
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
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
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

                  {isOwner && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStartEditReview(rev)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                          padding: "0.38rem 0.72rem",
                          borderRadius: "8px",
                          border: "1px solid #d1d5db",
                          background: "#ffffff",
                          color: "#1f2937",
                          fontSize: "0.8rem",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5 text-blue-600" />
                        <span>Modifier</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev)}
                        disabled={deletingReviewId === rev.id}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                          padding: "0.38rem 0.72rem",
                          borderRadius: "8px",
                          border: "1px solid #fecaca",
                          background: "#fef2f2",
                          color: "#dc2626",
                          fontSize: "0.8rem",
                          fontWeight: 600,
                          cursor: deletingReviewId === rev.id ? "not-allowed" : "pointer",
                          opacity: deletingReviewId === rev.id ? 0.65 : 1,
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{deletingReviewId === rev.id ? "Suppression..." : "Supprimer"}</span>
                      </button>
                    </>
                  )}
                </div>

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
                  const isReplyOwner = Boolean(
                    currentUserId && reply.user?.id === currentUserId
                  );
                  const isEditingThisReply = editingReplyId === reply.id;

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

                      {isEditingThisReply ? (
                        <form
                          onSubmit={(e) => handleSaveEditReply(e, reply.id)}
                          style={{ marginTop: "0.4rem" }}
                        >
                          <textarea
                            value={editReplyText}
                            onChange={(e) => setEditReplyText(e.target.value)}
                            rows={2}
                            maxLength={2000}
                            autoFocus
                            style={{
                              width: "100%",
                              padding: "0.55rem 0.7rem",
                              borderRadius: "8px",
                              border: "1px solid #d1d5db",
                              fontSize: "0.86rem",
                              fontFamily: "inherit",
                              resize: "vertical",
                              outline: "none",
                              color: "#111827",
                              background: "#f9fafb",
                            }}
                          />
                          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.45rem", marginTop: "0.45rem" }}>
                            <button
                              type="button"
                              onClick={() => setEditingReplyId(null)}
                              style={{
                                padding: "0.35rem 0.7rem",
                                borderRadius: "6px",
                                border: "1px solid #d1d5db",
                                background: "#fff",
                                color: "#4b5563",
                                fontSize: "0.76rem",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Annuler
                            </button>
                            <button
                              type="submit"
                              disabled={savingReplyId === reply.id}
                              style={{
                                padding: "0.35rem 0.8rem",
                                borderRadius: "6px",
                                border: "none",
                                background: "#dc2626",
                                color: "#fff",
                                fontSize: "0.76rem",
                                fontWeight: 600,
                                cursor: savingReplyId === reply.id ? "not-allowed" : "pointer",
                              }}
                            >
                              {savingReplyId === reply.id ? "..." : "Enregistrer"}
                            </button>
                          </div>
                        </form>
                      ) : (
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
                      )}

                      {editedReplyNotices[reply.id] && (
                        <div
                          style={{
                            marginTop: "0.45rem",
                            padding: "0.45rem 0.65rem",
                            borderRadius: "6px",
                            background: "#fef3c7",
                            color: "#92400e",
                            fontSize: "0.74rem",
                          }}
                        >
                          ⏳ Réponse modifiée : en attente de validation par l&apos;administration.
                        </div>
                      )}

                      {!isEditingThisReply && (
                        <div style={{ marginTop: "0.55rem", display: "flex", alignItems: "center", gap: "0.85rem", flexWrap: "wrap" }}>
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

                          {isReplyOwner && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleStartEditReply(reply)}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "0.25rem",
                                  background: "transparent",
                                  border: "none",
                                  padding: 0,
                                  color: "#2563eb",
                                  fontSize: "0.76rem",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                }}
                              >
                                <Pencil className="w-3 h-3" />
                                <span>Modifier</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteReply(reply.id)}
                                disabled={deletingReplyId === reply.id}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "0.25rem",
                                  background: "transparent",
                                  border: "none",
                                  padding: 0,
                                  color: "#dc2626",
                                  fontSize: "0.76rem",
                                  fontWeight: 600,
                                  cursor: deletingReplyId === reply.id ? "not-allowed" : "pointer",
                                }}
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>{deletingReplyId === reply.id ? "..." : "Supprimer"}</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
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
                    {isAdmin
                      ? "Publication immédiate (Admin)"
                      : "Publiée après validation par l'administration"}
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
                      disabled={submittingReply}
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
                        cursor: submittingReply ? "not-allowed" : "pointer",
                        opacity: submittingReply ? 0.7 : 1,
                      }}
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{submittingReply ? "Envoi..." : "Envoyer"}</span>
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
