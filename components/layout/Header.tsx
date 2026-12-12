import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import fs from "fs";
import path from "path";
import HeaderClient from "@/components/layout/HeaderClient";

export default async function Header() {
  const session = await auth();
  const [categories, settings, unreadNotificationsCount] = await Promise.all([
    prisma.category.findMany({
      where: { isVisible: true },
      orderBy: { orderIndex: "asc" },
      select: { id: true, name: true, logo: true, isVisible: true },
    }),
    prisma.siteSettings.findFirst().catch(() => null),
    session?.user?.id
      ? prisma.userNotification
          .count({
            where: { userId: session.user.id, isRead: false },
          })
          .catch(() => 0)
      : Promise.resolve(0),
  ]);

  const isLoggedIn = !!session?.user;
  const role = session?.user?.role;
  const dashboardUrl = role === "ADMIN" || role === "DEALER" ? "/admin" : "/compte";

  const hasLogo = fs.existsSync(
    path.join(process.cwd(), "public", "img", "logo-final.jpeg")
  );
  const defaultLogoSrc = hasLogo ? "/img/logo-final.jpeg" : "/img/logo2.webp";
  const useHomeNavEverywhere = (settings as any)?.useHomeNavEverywhere !== false;
  const vapidPublicKey =
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || "";

  return (
    <HeaderClient
      isLoggedIn={isLoggedIn}
      dashboardUrl={dashboardUrl}
      categories={categories}
      defaultLogoSrc={defaultLogoSrc}
      useHomeNavEverywhere={useHomeNavEverywhere}
      vapidPublicKey={vapidPublicKey}
      initialUnreadCount={unreadNotificationsCount}
    />
  );
}
