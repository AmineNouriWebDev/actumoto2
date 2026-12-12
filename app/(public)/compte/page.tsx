import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import ClientLogoutButton from "@/components/client/ClientLogoutButton";
import ClientProfileForm from "@/components/client/ClientProfileForm";
import ClientNotificationsPanel from "@/components/client/ClientNotificationsPanel";

export default async function ClientDashboardPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/connexion");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      favorites: {
        include: {
          model: {
            include: { brand: true, images: { take: 1, orderBy: { orderIndex: "asc" } } }
          }
        }
      },
      reviews: {
        include: {
          model: {
            include: { brand: true }
          },
          brand: true,
          _count: {
            select: {
              replies: { where: { isApproved: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" }
      },
      notifications: {
        orderBy: { createdAt: "desc" },
        take: 30,
      },
    }
  });

  if (!user) {
    redirect("/connexion");
  }

  return (
    <div className="auth-page-container" style={{ minHeight: "100vh", alignItems: "flex-start", padding: "3.5rem 1rem 4rem" }}>
      <div className="container" style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: "1200px" }}>
        
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2.5rem", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h1 style={{ fontSize: "2.5rem", fontWeight: 800, margin: 0, fontFamily: "Orbitron, sans-serif", color: "#ffffff" }}>Mon Compte</h1>
            <p style={{ color: "rgba(255,255,255,0.78)", fontSize: "1.1rem", marginTop: "0.5rem" }}>
              Bienvenue, <span style={{ color: "#ffffff", fontWeight: 700 }}>{user.name || user.email}</span>
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link href="/" className="compte-back-btn">
              <span>←</span>
              <span>Retour au site</span>
            </Link>
            <ClientLogoutButton />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "2.5rem" }}>
          
          {/* Notifications (réponses aux commentaires) */}
          <ClientNotificationsPanel initialNotifications={user.notifications} />

          {/* Informations Personnelles */}
          <ClientProfileForm
            initialUser={{
              name: user.name,
              email: user.email,
              phone: user.phone,
              hasWhatsapp: user.hasWhatsapp,
              city: user.city,
            }}
          />

          {/* Favoris */}
          <div className="auth-card" style={{ maxWidth: "100%", padding: "2rem" }}>
            <h2 style={{ fontSize: "1.5rem", borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: "1rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.75rem", color: "#fff" }}>
              <span style={{ color: "#ef4444" }}>❤️</span> Mes Motos Favorites
            </h2>
            {user.favorites.length === 0 ? (
              <p style={{ color: "rgba(255,255,255,0.5)", padding: "1rem 0" }}>Vous n'avez pas encore de favoris.</p>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1.5rem" }}>
                {user.favorites.map((fav) => {
                  const modelHref = fav.model.hasDetailPage
                    ? `/marques/${encodeURIComponent(fav.model.brand.name)}/${encodeURIComponent(fav.model.name)}`
                    : `/marques/${encodeURIComponent(fav.model.brand.name)}`;

                  return (
                    <Link key={fav.id} href={modelHref} style={{ textDecoration: "none", color: "inherit" }}>
                      <div className="fav-card" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "12px", overflow: "hidden", transition: "all 0.3s" }}>
                        <img src={fav.model.images[0]?.url || "/placeholder.png"} alt={fav.model.name} style={{ width: "100%", height: "160px", objectFit: "cover" }} />
                        <div style={{ padding: "1rem" }}>
                          <div style={{ fontSize: "0.8rem", color: "#ef4444", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase" }}>{fav.model.brand.name}</div>
                          <div style={{ fontWeight: 600, fontSize: "1.1rem", color: "#fff", marginTop: "0.25rem" }}>{fav.model.name}</div>
                          {fav.model.price && (
                            <div style={{ color: "#ef4444", fontWeight: 700, fontSize: "0.95rem", marginTop: "0.4rem" }}>
                              {fav.model.price.toLocaleString("fr-FR")} {fav.model.currency || "DT"}
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Avis */}
          <div className="auth-card" style={{ maxWidth: "100%", padding: "2rem" }}>
            <h2 style={{ fontSize: "1.5rem", borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: "1rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.75rem", color: "#fff" }}>
              <span style={{ color: "#eab308" }}>⭐</span> Mes Avis & Notations
            </h2>
            {user.reviews.length === 0 ? (
              <p style={{ color: "rgba(255,255,255,0.5)", padding: "1rem 0" }}>Vous n'avez pas encore laissé d'avis ou de note.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {user.reviews.map((review) => {
                  const targetTitle = review.model
                    ? `${review.model.brand.name} ${review.model.name}`
                    : review.brand
                    ? `Marque ${review.brand.name}`
                    : "Avis";

                  const reviewHref = review.model
                    ? review.model.hasDetailPage
                      ? `/marques/${encodeURIComponent(review.model.brand.name)}/${encodeURIComponent(review.model.name)}`
                      : `/marques/${encodeURIComponent(review.model.brand.name)}`
                    : review.brand
                    ? `/marques/${encodeURIComponent(review.brand.name)}`
                    : "#";

                  return (
                    <div key={review.id} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "12px", padding: "1.25rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
                        <Link href={reviewHref} style={{ fontWeight: 700, color: "#fff", textDecoration: "none", fontSize: "1.1rem" }}>
                          {targetTitle}
                        </Link>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                          {review.comment && (
                            <span
                              style={{
                                fontSize: "0.75rem",
                                fontWeight: 700,
                                padding: "0.2rem 0.6rem",
                                borderRadius: "999px",
                                background: review.isApproved
                                  ? "rgba(16, 185, 129, 0.14)"
                                  : "rgba(245, 158, 11, 0.16)",
                                color: review.isApproved ? "#34d399" : "#fbbf24",
                                border: review.isApproved
                                  ? "1px solid rgba(16, 185, 129, 0.3)"
                                  : "1px solid rgba(245, 158, 11, 0.35)",
                              }}
                            >
                              {review.isApproved ? "✅ Publié" : "⏳ En attente de validation"}
                            </span>
                          )}
                          {(review as any)._count?.replies > 0 && (
                            <Link
                              href={`${reviewHref}#comment-${review.id}`}
                              style={{
                                color: "#fca5a5",
                                fontWeight: 700,
                                background: "rgba(239, 68, 68, 0.14)",
                                border: "1px solid rgba(239, 68, 68, 0.3)",
                                padding: "0.22rem 0.65rem",
                                borderRadius: "999px",
                                fontSize: "0.8rem",
                                textDecoration: "none",
                              }}
                            >
                              💬 {(review as any)._count.replies} réponse{(review as any)._count.replies > 1 ? "s" : ""}
                            </Link>
                          )}
                          {review.rating > 0 && (
                            <span style={{ color: "#eab308", fontWeight: 800, background: "rgba(234, 179, 8, 0.1)", padding: "0.25rem 0.75rem", borderRadius: "999px", fontSize: "0.9rem" }}>
                              ⭐ {review.rating} / 5
                            </span>
                          )}
                        </div>
                      </div>
                      {review.comment ? (
                        <p style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.95rem", margin: 0, fontStyle: "italic", lineHeight: 1.5 }}>
                          "{review.comment}"
                        </p>
                      ) : (
                        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.85rem", margin: 0, fontStyle: "italic" }}>
                          (Note attribuée sans commentaire)
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
