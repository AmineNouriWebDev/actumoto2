import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import ConfirmForm from "@/components/admin/ConfirmForm";
import {
  approveReview,
  deleteReview,
  approveReviewReply,
  deleteReviewReply,
} from "@/lib/admin-actions/reviews";
import Link from "next/link";

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<{ status?: string, q?: string }> }) {
  const session = await auth();
  if ((session?.user as any)?.role !== "ADMIN") redirect("/admin");

  const params = await searchParams;
  const statusFilter = params.status || "pending"; // 'pending', 'approved', 'all'
  const searchQ = params.q || "";

  let whereClause: any = {};
  
  if (statusFilter === "pending") {
    whereClause.isApproved = false;
  } else if (statusFilter === "approved") {
    whereClause.isApproved = true;
  }

  if (searchQ) {
    whereClause.OR = [
      { comment: { contains: searchQ, mode: "insensitive" } },
      { user: { name: { contains: searchQ, mode: "insensitive" } } },
      { user: { email: { contains: searchQ, mode: "insensitive" } } },
    ];
  }

  let replyWhereClause: any = {};
  if (statusFilter === "pending") {
    replyWhereClause.isApproved = false;
  } else if (statusFilter === "approved") {
    replyWhereClause.isApproved = true;
  }

  if (searchQ) {
    replyWhereClause.OR = [
      { comment: { contains: searchQ, mode: "insensitive" } },
      { user: { name: { contains: searchQ, mode: "insensitive" } } },
      { user: { email: { contains: searchQ, mode: "insensitive" } } },
    ];
  }

  const [reviews, replies] = await Promise.all([
    prisma.review.findMany({
      where: whereClause,
      include: {
        user: true,
        model: { include: { brand: true } },
        brand: true,
      },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
    prisma.reviewReply.findMany({
      where: replyWhereClause,
      include: {
        user: true,
        replyToUser: true,
        review: {
          include: {
            user: true,
            model: { include: { brand: true } },
            brand: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
  ]);

  const combinedItems = [
    ...reviews.map((r) => ({ kind: "review" as const, createdAt: r.createdAt, data: r })),
    ...replies.map((rep) => ({ kind: "reply" as const, createdAt: rep.createdAt, data: rep })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Historique & Modération des Commentaires</h1>
          <p className="admin-page-desc">Gérez l'historique de tous les avis laissés par les clients.</p>
        </div>
      </div>

      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem", flexWrap: "wrap", alignItems: "center" }}>
        <form method="GET" style={{ display: "flex", gap: "0.5rem", flexGrow: 1, maxWidth: "500px" }}>
          <input 
            type="hidden" 
            name="status" 
            value={statusFilter} 
          />
          <input 
            type="text" 
            name="q" 
            placeholder="Rechercher (utilisateur, contenu...)" 
            defaultValue={searchQ}
            style={{ flexGrow: 1, padding: "0.5rem 1rem", border: "1px solid #d1d5db", borderRadius: "6px" }}
          />
          <button type="submit" className="btn-primary" style={{ padding: "0.5rem 1rem" }}>🔍</button>
        </form>

        <div style={{ display: "flex", gap: "0.5rem" }}>
          <Link href="/admin/commentaires?status=pending" className={`btn-secondary ${statusFilter === 'pending' ? 'active-filter' : ''}`} style={statusFilter === 'pending' ? { background: '#f3f4f6', borderColor: '#d1d5db' } : {}}>En attente</Link>
          <Link href="/admin/commentaires?status=approved" className={`btn-secondary ${statusFilter === 'approved' ? 'active-filter' : ''}`} style={statusFilter === 'approved' ? { background: '#f3f4f6', borderColor: '#d1d5db' } : {}}>Approuvés</Link>
          <Link href="/admin/commentaires?status=all" className={`btn-secondary ${statusFilter === 'all' ? 'active-filter' : ''}`} style={statusFilter === 'all' ? { background: '#f3f4f6', borderColor: '#d1d5db' } : {}}>Tous</Link>
        </div>
      </div>

      <div className="admin-table-container">
        {combinedItems.length === 0 ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "#6b7280" }}>
            Aucun commentaire trouvé pour ces filtres.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Statut / Type</th>
                <th>Utilisateur</th>
                <th>Moto / Marque</th>
                <th>Note</th>
                <th>Commentaire / Réponse</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {combinedItems.map((item) => {
                if (item.kind === "review") {
                  const review = item.data;
                  return (
                    <tr key={`review-${review.id}`}>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem", alignItems: "flex-start" }}>
                          {review.isApproved ? (
                            <span className="status-badge status-active">Approuvé</span>
                          ) : (
                            <span className="status-badge" style={{ background: "#fef3c7", color: "#b45309" }}>En attente</span>
                          )}
                          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#6b7280" }}>⭐ Avis</span>
                        </div>
                      </td>
                      <td>
                        <strong>{review.user.name || "Anonyme"}</strong><br />
                        <span style={{ fontSize: "0.85em", color: "#6b7280" }}>{review.user.email || "Sans email"}</span>
                      </td>
                      <td>
                        {review.model ? (
                          <span>🏍️ {review.model.brand.name} {review.model.name}</span>
                        ) : review.brand ? (
                          <span style={{ fontWeight: 600, color: "#dc2626" }}>🏷️ Marque {review.brand.name}</span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td>⭐ {review.rating}/5</td>
                      <td style={{ maxWidth: "300px", whiteSpace: "normal" }}>
                        {review.comment ? review.comment : <em style={{ color: "#9ca3af" }}>Aucun texte</em>}
                      </td>
                      <td>{review.createdAt.toLocaleDateString("fr-FR")}</td>
                      <td>
                        <div className="row-actions">
                          {!review.isApproved && (
                            <form action={approveReview.bind(null, review.id) as any}>
                              <button type="submit" className="btn-primary" style={{ padding: "0.3rem 0.55rem" }} title="Approuver">
                                ✅
                              </button>
                            </form>
                          )}
                          <ConfirmForm
                            action={deleteReview.bind(null, review.id)}
                            confirmMessage="Supprimer définitivement cet avis ?"
                          >
                            <button type="submit" className="btn-danger" style={{ padding: "0.3rem 0.55rem" }} title="Supprimer">
                              🗑️
                            </button>
                          </ConfirmForm>
                        </div>
                      </td>
                    </tr>
                  );
                }

                const reply = item.data;
                const parentReview = reply.review;
                const replyTargetName = reply.replyToName || parentReview.user.name || "Client";
                return (
                  <tr key={`reply-${reply.id}`}>
                    <td>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem", alignItems: "flex-start" }}>
                        {reply.isApproved ? (
                          <span className="status-badge status-active">Approuvé</span>
                        ) : (
                          <span className="status-badge" style={{ background: "#fef3c7", color: "#b45309" }}>En attente</span>
                        )}
                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#dc2626" }}>💬 Réponse</span>
                      </div>
                    </td>
                    <td>
                      <strong>{reply.user.name || "Anonyme"}</strong><br />
                      <span style={{ fontSize: "0.85em", color: "#6b7280" }}>{reply.user.email || "Sans email"}</span>
                    </td>
                    <td>
                      {parentReview.model ? (
                        <span>🏍️ {parentReview.model.brand.name} {parentReview.model.name}</span>
                      ) : parentReview.brand ? (
                        <span style={{ fontWeight: 600, color: "#dc2626" }}>🏷️ Marque {parentReview.brand.name}</span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td style={{ color: "#9ca3af", fontSize: "0.85rem" }}>—</td>
                    <td style={{ maxWidth: "320px", whiteSpace: "normal" }}>
                      <div style={{ fontSize: "0.75rem", color: "#6b7280", marginBottom: "0.25rem", padding: "0.25rem 0.45rem", background: "rgba(107, 114, 128, 0.12)", borderRadius: "4px" }}>
                        ↩️ En réponse à <strong>{replyTargetName}</strong>
                        {parentReview.comment ? ` : « ${parentReview.comment.slice(0, 70)}${parentReview.comment.length > 70 ? "..." : ""} »` : ""}
                      </div>
                      <div>{reply.comment}</div>
                    </td>
                    <td>{reply.createdAt.toLocaleDateString("fr-FR")}</td>
                    <td>
                      <div className="row-actions">
                        {!reply.isApproved && (
                          <form action={approveReviewReply.bind(null, reply.id) as any}>
                            <button type="submit" className="btn-primary" style={{ padding: "0.3rem 0.55rem" }} title="Approuver et notifier">
                              ✅
                            </button>
                          </form>
                        )}
                        <ConfirmForm
                          action={deleteReviewReply.bind(null, reply.id)}
                          confirmMessage="Supprimer définitivement cette réponse ?"
                        >
                          <button type="submit" className="btn-danger" style={{ padding: "0.3rem 0.55rem" }} title="Supprimer">
                            🗑️
                          </button>
                        </ConfirmForm>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
