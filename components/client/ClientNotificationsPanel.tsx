"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import { toast } from "react-toastify";

export interface ClientNotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: Date | string;
}

export default function ClientNotificationsPanel({
  initialNotifications,
}: {
  initialNotifications: ClientNotificationItem[];
}) {
  const [notifications, setNotifications] = useState<ClientNotificationItem[]>(
    initialNotifications
  );
  const [markingAll, setMarkingAll] = useState(false);
  const router = useRouter();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markReadRequest = async (notificationId?: string) => {
    const res = await fetch("/api/user/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(notificationId ? { notificationId } : {}),
    });
    if (!res.ok) throw new Error("Failed to mark read");
    window.dispatchEvent(new Event("actumoto-notifications-updated"));
  };

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await markReadRequest();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success("Toutes les notifications ont été marquées comme lues.");
      router.refresh();
    } catch {
      toast.error("Impossible de mettre à jour les notifications.");
    } finally {
      setMarkingAll(false);
    }
  };

  const handleOpenNotification = async (item: ClientNotificationItem) => {
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      );
      markReadRequest(item.id).catch(() => {});
    }
    router.push(item.link || "/compte");
  };

  const handleMarkOneRead = async (itemId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === itemId ? { ...n, isRead: true } : n))
    );
    try {
      await markReadRequest(itemId);
      router.refresh();
    } catch {
      toast.error("Erreur lors de la mise à jour.");
    }
  };

  return (
    <div
      id="notifications"
      className="auth-card scroll-mt-24"
      style={{ maxWidth: "100%", padding: "2rem" }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
          paddingBottom: "1rem",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
          gap: "0.75rem",
        }}
      >
        <h2
          style={{
            fontSize: "1.5rem",
            margin: 0,
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            color: "#fff",
          }}
        >
          <span
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: "rgba(239, 68, 68, 0.16)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#f87171",
            }}
          >
            <Bell className="w-5 h-5" />
          </span>
          <span>Mes Notifications</span>
          {unreadCount > 0 && (
            <span
              style={{
                background: "#dc2626",
                color: "#fff",
                fontSize: "0.8rem",
                fontWeight: 800,
                padding: "0.18rem 0.6rem",
                borderRadius: "9999px",
                boxShadow: "0 2px 8px rgba(220,38,38,0.5)",
              }}
            >
              {unreadCount} non lue{unreadCount > 1 ? "s" : ""}
            </span>
          )}
        </h2>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={markingAll}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.45rem",
              padding: "0.5rem 0.9rem",
              borderRadius: "10px",
              border: "1px solid rgba(255,255,255,0.15)",
              background: "rgba(255,255,255,0.06)",
              color: "#f3f4f6",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: markingAll ? "not-allowed" : "pointer",
            }}
          >
            <CheckCheck className="w-4 h-4 text-emerald-400" />
            <span>{markingAll ? "Mise à jour..." : "Tout marquer comme lu"}</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <p style={{ color: "rgba(255,255,255,0.5)", padding: "0.5rem 0", margin: 0 }}>
          Aucune notification pour le moment. Vous serez averti ici et par email lorsqu&apos;un membre répondra à l&apos;un de vos commentaires.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {notifications.map((n) => (
            <div
              key={n.id}
              style={{
                background: n.isRead
                  ? "rgba(255,255,255,0.03)"
                  : "rgba(220, 38, 38, 0.10)",
                border: n.isRead
                  ? "1px solid rgba(255,255,255,0.06)"
                  : "1px solid rgba(239, 68, 68, 0.4)",
                borderRadius: "12px",
                padding: "1.1rem 1.25rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <div style={{ flex: 1, minWidth: "220px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    flexWrap: "wrap",
                    marginBottom: "0.35rem",
                  }}
                >
                  {!n.isRead && (
                    <span
                      style={{
                        width: "9px",
                        height: "9px",
                        borderRadius: "9999px",
                        background: "#ef4444",
                        display: "inline-block",
                        boxShadow: "0 0 8px rgba(239,68,68,0.8)",
                      }}
                    />
                  )}
                  <strong style={{ color: "#ffffff", fontSize: "0.98rem" }}>
                    {n.title}
                  </strong>
                  <span style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.78rem" }}>
                    • {new Date(n.createdAt).toLocaleDateString("fr-FR", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                <p
                  style={{
                    color: "rgba(255,255,255,0.78)",
                    fontSize: "0.9rem",
                    margin: 0,
                    lineHeight: 1.5,
                  }}
                >
                  {n.message}
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkOneRead(n.id)}
                    style={{
                      padding: "0.45rem 0.75rem",
                      borderRadius: "8px",
                      border: "1px solid rgba(255,255,255,0.14)",
                      background: "transparent",
                      color: "rgba(255,255,255,0.75)",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Marquer lu
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleOpenNotification(n)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    padding: "0.5rem 0.9rem",
                    borderRadius: "8px",
                    border: "none",
                    background: "#dc2626",
                    color: "#fff",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <span>Voir la réponse</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
