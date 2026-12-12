import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ unreadCount: 0 });
    }

    const unreadCount = await prisma.userNotification.count({
      where: {
        userId: session.user.id,
        isRead: false,
      },
    });

    return NextResponse.json({ unreadCount });
  } catch (error) {
    console.error("Failed to fetch unread notifications count:", error);
    return NextResponse.json({ unreadCount: 0 });
  }
}
