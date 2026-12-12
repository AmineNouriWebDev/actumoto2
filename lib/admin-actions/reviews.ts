"use server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { notifyReplyRecipients } from "@/lib/reply-notifications";

export async function approveReview(id: string) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { error: "Non autorisé" };

  await prisma.review.update({
    where: { id },
    data: { isApproved: true },
  });

  revalidatePath("/admin/commentaires");
  revalidatePath("/admin", "layout");
  revalidatePath("/marques", "layout");
  return { success: true };
}

export async function deleteReview(id: string) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { error: "Non autorisé" };

  const existing = await prisma.review.findUnique({
    where: { id },
    include: { replies: { select: { id: true } } },
  });

  if (existing) {
    const replyIds = existing.replies.map((r) => r.id);
    if (replyIds.length > 0) {
      await prisma.userNotification.deleteMany({
        where: { replyId: { in: replyIds } },
      });
    }
    await prisma.userNotification.deleteMany({
      where: { link: { endsWith: `#comment-${id}` } },
    });
    await prisma.review.delete({
      where: { id },
    });
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/commentaires");
  revalidatePath("/admin", "layout");
  revalidatePath("/marques", "layout");
  revalidatePath("/compte", "page");
  return { success: true };
}

export async function approveReviewReply(replyId: string) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { error: "Non autorisé" };

  const existing = await prisma.reviewReply.findUnique({
    where: { id: replyId },
    select: { id: true },
  });

  if (!existing) return { error: "Réponse introuvable" };

  await prisma.reviewReply.update({
    where: { id: replyId },
    data: { isApproved: true },
  });

  await notifyReplyRecipients(replyId);

  revalidatePath("/admin/commentaires");
  revalidatePath("/admin", "layout");
  revalidatePath("/marques", "layout");
  revalidatePath("/compte", "page");
  revalidatePath("/", "page");
  return { success: true };
}

export async function deleteReviewReply(replyId: string) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { error: "Non autorisé" };

  await prisma.userNotification.deleteMany({
    where: { replyId },
  });

  await prisma.reviewReply.delete({
    where: { id: replyId },
  });

  revalidatePath("/admin/commentaires");
  revalidatePath("/admin", "layout");
  revalidatePath("/marques", "layout");
  revalidatePath("/compte", "page");
  revalidatePath("/", "page");
  return { success: true };
}
