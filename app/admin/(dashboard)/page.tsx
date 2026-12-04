import prisma from "@/lib/prisma";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getDashboardAnalytics } from "@/lib/google-analytics";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const session = await auth();
  const role = session?.user?.role as string | undefined;

  if (role === "DEALER") {
    return (
      <div>
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Tableau de Bord Professionnel</h1>
            <p className="admin-page-subtitle">Bienvenue sur votre espace concessionnaire.</p>
          </div>
          <a href="/" target="_blank" className="btn-secondary">🌐 Voir le site en direct</a>
        </div>

        <div className="admin-card" style={{ textAlign: "center", padding: "4rem 2rem", color: "#9ca3af" }}>
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>👋</div>
          <h2 style={{ fontSize: "1.25rem", color: "#e5e7eb", marginBottom: "0.5rem" }}>Bienvenue dans votre espace Pro</h2>
          <p>Utilisez le menu à gauche pour gérer les modèles de vos marques assignées.</p>
          <div style={{ marginTop: "2rem" }}>
            <Link href="/admin/modeles" className="btn-primary">Gérer mes modèles</Link>
          </div>
        </div>
      </div>
    );
  }

  const [brands, models, admins, activeUsers, pendingUsers, dealers, initialAnalytics] = await Promise.all([
    prisma.brand.findMany({ select: { id: true, isVisible: true } }),
    prisma.model.findMany({ select: { id: true, isVisible: true } }),
    prisma.user.count({ where: { role: "ADMIN" } }),
    prisma.user.count({ where: { role: "CLIENT", emailVerified: { not: null } } }),
    prisma.user.count({ where: { role: "CLIENT", emailVerified: null } }),
    prisma.user.count({ where: { role: "DEALER" } }),
    getDashboardAnalytics(30),
  ]);

  const staticStats = {
    brandsCount: brands.length,
    hiddenBrands: brands.filter((b) => !b.isVisible).length,
    modelsCount: models.length,
    hiddenModels: models.filter((m) => !m.isVisible).length,
    totalUsers: activeUsers + pendingUsers + dealers,
    activeUsers,
    pendingUsers,
    dealers,
    adminsCount: admins,
  };

  return <AdminDashboardClient initialData={initialAnalytics} staticStats={staticStats} />;
}
