import prisma from "@/lib/prisma";
import { sendReplyNotificationEmail } from "@/lib/n8n";

/**
 * Envoie les notifications in-app et email (via n8n) aux destinataires d'une réponse publiée,
 * sans doublon et en excluant l'auteur de la réponse.
 */
export async function notifyReplyRecipients(replyId: string): Promise<void> {
  const reply = await prisma.reviewReply.findUnique({
    where: { id: replyId },
    include: {
      user: { select: { id: true, name: true, role: true } },
      replyToUser: { select: { id: true, name: true, email: true } },
      review: {
        include: {
          user: { select: { id: true, name: true, email: true } },
          model: { include: { brand: { select: { name: true } } } },
          brand: { select: { name: true } },
        },
      },
    },
  });

  if (!reply || !reply.isApproved) return;

  const { review } = reply;
  const targetName = review.model
    ? `${review.model.brand?.name || ""} ${review.model.name}`.trim()
    : review.brand
    ? `Marque ${review.brand.name}`
    : "Actumoto";

  const relativePath = review.model
    ? review.model.hasDetailPage
      ? `/marques/${encodeURIComponent(review.model.brand.name)}/${encodeURIComponent(review.model.name)}#comment-${review.id}`
      : `/marques/${encodeURIComponent(review.model.brand.name)}#comment-${review.id}`
    : review.brand
    ? `/marques/${encodeURIComponent(review.brand.name)}#comment-${review.id}`
    : "/compte";

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://actumoto.tn").replace(/\/$/, "");
  const fullLink = `${siteUrl}${relativePath}`;

  const replyAuthorName =
    reply.user.role === "ADMIN"
      ? "Équipe Actumoto"
      : reply.user.name || "Un utilisateur";

  const excerpt =
    reply.comment.length > 140
      ? `${reply.comment.slice(0, 137)}...`
      : reply.comment;

  const recipientsMap = new Map<string, { id: string; name: string | null; email: string | null }>();
  if (review.user && review.user.id !== reply.userId) {
    recipientsMap.set(review.user.id, review.user);
  }
  if (reply.replyToUser && reply.replyToUser.id !== reply.userId) {
    recipientsMap.set(reply.replyToUser.id, reply.replyToUser);
  }

  for (const recipient of recipientsMap.values()) {
    const existingNotif = await prisma.userNotification.findFirst({
      where: { replyId: reply.id, userId: recipient.id },
      select: { id: true },
    });

    if (!existingNotif) {
      await prisma.userNotification.create({
        data: {
          userId: recipient.id,
          type: "COMMENT_REPLY",
          title: `Nouvelle réponse sur ${targetName}`,
          message: `${replyAuthorName} a répondu à votre commentaire : « ${excerpt} »`,
          link: relativePath,
          replyId: reply.id,
        },
      });

      if (recipient.email) {
        sendReplyNotificationEmail({
          email: recipient.email,
          recipientName: recipient.name || "Client Actumoto",
          replyAuthorName,
          targetName,
          originalComment: review.comment,
          replyComment: reply.comment,
          link: fullLink,
        }).catch((err) => console.error("Reply email notification error:", err));
      }
    }
  }
}
