import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    let notificationId: string | undefined;
    try {
      const body = await req.json();
      if (body && typeof body.notificationId === "string" && body.notificationId.trim()) {
        notificationId = body.notificationId.trim();
      }
    } catch {
      // Body optionnel : marquer toutes les notifications comme lues
    }

    if (notificationId) {
      await prisma.userNotification.updateMany({
        where: {
          id: notificationId,
          userId: session.user.id,
          isRead: false,
        },
        data: { isRead: true },
      });
    } else {
      await prisma.userNotification.updateMany({
        where: {
          userId: session.user.id,
          isRead: false,
        },
        data: { isRead: true },
      });
    }

    const unreadCount = await prisma.userNotification.count({
      where: {
        userId: session.user.id,
        isRead: false,
      },
    });

    return NextResponse.json({ success: true, unreadCount });
  } catch (error) {
    console.error("Failed to mark notifications as read:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
