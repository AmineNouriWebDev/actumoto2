"use server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { notifyAdminNewComment } from "@/lib/n8n";
import { notifyReplyRecipients } from "@/lib/reply-notifications";

async function getTargetInfoForReview(review: {
  modelId: string | null;
  brandId: string | null;
}) {
  if (review.modelId) {
    const model = await prisma.model.findUnique({
      where: { id: review.modelId },
      include: { brand: { select: { name: true } } },
    });
    return {
      targetType: "model" as const,
      targetName: model ? `${model.brand?.name || ""} ${model.name}`.trim() : "Modèle",
    };
  }
  if (review.brandId) {
    const brand = await prisma.brand.findUnique({
      where: { id: review.brandId },
      select: { name: true },
    });
    return {
      targetType: "brand" as const,
      targetName: brand ? `Marque ${brand.name}` : "Marque",
    };
  }
  return { targetType: "model" as const, targetName: "Actumoto" };
}

export async function addReview(modelId: string, rating: number, comment: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Vous devez être connecté pour laisser un avis." };

  const isAdmin = session.user.role === "ADMIN";
  if (rating < 0 || rating > 5) return { error: "La note doit être entre 0 et 5." };

  const trimmedComment = comment.trim();
  if (rating === 0 && !trimmedComment) {
    return { error: "Veuillez laisser une note ou un commentaire." };
  }
  if (trimmedComment.length > 2000) {
    return { error: "Votre commentaire ne doit pas dépasser 2000 caractères." };
  }

  if (trimmedComment.length === 0) {
    // Note seule : mise à jour de la note existante sans commentaire si présente, sinon création
    const existingRating = await prisma.review.findFirst({
      where: { userId: session.user.id, modelId, comment: null },
      orderBy: { createdAt: "desc" },
    });
    if (existingRating) {
      await prisma.review.update({
        where: { id: existingRating.id },
        data: { rating, isApproved: true },
      });
    } else {
      await prisma.review.create({
        data: {
          userId: session.user.id,
          modelId,
          rating,
          comment: null,
          isApproved: true,
        },
      });
    }
  } else {
    // Nouveau commentaire : publié immédiatement si Admin, sinon en attente de validation admin
    await prisma.review.create({
      data: {
        userId: session.user.id,
        modelId,
        rating,
        comment: trimmedComment,
        isApproved: isAdmin,
      },
    });

    if (!isAdmin) {
      try {
        const [targetInfo, user] = await Promise.all([
          getTargetInfoForReview({ modelId, brandId: null }),
          prisma.user.findUnique({
            where: { id: session.user.id },
            select: { name: true, email: true },
          }),
        ]);

        notifyAdminNewComment({
          authorName: user?.name || session.user.name || "Client",
          authorEmail: user?.email || session.user.email || "",
          targetType: targetInfo.targetType,
          targetName: targetInfo.targetName,
          rating,
          comment: trimmedComment,
        }).catch((err) => console.error("Notification n8n error:", err));
      } catch (notifErr) {
        console.error("Failed to prepare comment notification:", notifErr);
      }
    }
  }

  revalidatePath("/", "layout");
  revalidatePath("/compte", "page");
  revalidatePath("/marques", "layout");
  revalidatePath("/admin/commentaires");
  revalidatePath("/admin", "layout");
  return { success: true, autoApproved: isAdmin || trimmedComment.length === 0 };
}

export async function addBrandReview(brandId: string, rating: number, comment: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Vous devez être connecté pour laisser un avis." };

  const isAdmin = session.user.role === "ADMIN";
  if (rating < 0 || rating > 5) return { error: "La note doit être entre 0 et 5." };

  const trimmedComment = comment.trim();
  if (rating === 0 && !trimmedComment) {
    return { error: "Veuillez laisser une note ou un commentaire." };
  }
  if (trimmedComment.length > 2000) {
    return { error: "Votre commentaire ne doit pas dépasser 2000 caractères." };
  }

  if (trimmedComment.length === 0) {
    const existingRating = await prisma.review.findFirst({
      where: { userId: session.user.id, brandId, comment: null },
      orderBy: { createdAt: "desc" },
    });
    if (existingRating) {
      await prisma.review.update({
        where: { id: existingRating.id },
        data: { rating, isApproved: true },
      });
    } else {
      await prisma.review.create({
        data: {
          userId: session.user.id,
          brandId,
          rating,
          comment: null,
          isApproved: true,
        },
      });
    }
  } else {
    await prisma.review.create({
      data: {
        userId: session.user.id,
        brandId,
        rating,
        comment: trimmedComment,
        isApproved: isAdmin,
      },
    });

    if (!isAdmin) {
      try {
        const [targetInfo, user] = await Promise.all([
          getTargetInfoForReview({ modelId: null, brandId }),
          prisma.user.findUnique({
            where: { id: session.user.id },
            select: { name: true, email: true },
          }),
        ]);

        notifyAdminNewComment({
          authorName: user?.name || session.user.name || "Client",
          authorEmail: user?.email || session.user.email || "",
          targetType: targetInfo.targetType,
          targetName: targetInfo.targetName,
          rating,
          comment: trimmedComment,
        }).catch((err) => console.error("Notification n8n error:", err));
      } catch (notifErr) {
        console.error("Failed to prepare brand comment notification:", notifErr);
      }
    }
  }

  revalidatePath("/", "layout");
  revalidatePath("/compte", "page");
  revalidatePath("/admin/commentaires");
  revalidatePath("/admin", "layout");
  revalidatePath("/marques", "layout");
  return { success: true, autoApproved: isAdmin || trimmedComment.length === 0 };
}

export async function rateModel(modelId: string, rating: number) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Vous devez être connecté pour noter cette moto." };

  if (rating < 1 || rating > 5) return { error: "La note doit être entre 1 et 5." };

  const existing = await prisma.review.findFirst({
    where: {
      userId: session.user.id,
      modelId,
      rating: { gt: 0 },
    },
    orderBy: { createdAt: "desc" },
  });

  if (existing) {
    await prisma.review.update({
      where: { id: existing.id },
      data: {
        rating,
        ...(existing.comment ? {} : { isApproved: true }),
      },
    });
  } else {
    await prisma.review.create({
      data: {
        userId: session.user.id,
        modelId,
        rating,
        comment: null,
        isApproved: true,
      },
    });
  }

  const allApproved = await prisma.review.findMany({
    where: { modelId, isApproved: true, rating: { gt: 0 } },
    select: { rating: true },
  });
  const totalRatings = allApproved.length;
  const averageRating =
    totalRatings > 0
      ? allApproved.reduce((sum, r) => sum + r.rating, 0) / totalRatings
      : 0;

  revalidatePath("/", "layout");
  revalidatePath("/compte", "page");
  revalidatePath("/marques", "layout");
  return { success: true, rating, averageRating, totalRatings };
}

export async function updateMyReview(reviewId: string, comment: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Vous devez être connecté pour modifier votre commentaire." };
  }

  const trimmedComment = comment.trim();
  if (trimmedComment.length < 2) {
    return { error: "Votre commentaire doit contenir au moins 2 caractères." };
  }
  if (trimmedComment.length > 2000) {
    return { error: "Votre commentaire ne doit pas dépasser 2000 caractères." };
  }

  const existing = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { id: true, userId: true, modelId: true, brandId: true, rating: true },
  });

  if (!existing || existing.userId !== session.user.id) {
    return { error: "Commentaire introuvable ou non autorisé." };
  }

  const isAdmin = session.user.role === "ADMIN";

  await prisma.review.update({
    where: { id: reviewId },
    data: {
      comment: trimmedComment,
      isApproved: isAdmin,
    },
  });

  if (!isAdmin) {
    try {
      const [targetInfo, user] = await Promise.all([
        getTargetInfoForReview({ modelId: existing.modelId, brandId: existing.brandId }),
        prisma.user.findUnique({
          where: { id: session.user.id },
          select: { name: true, email: true },
        }),
      ]);

      notifyAdminNewComment({
        authorName: user?.name || session.user.name || "Client",
        authorEmail: user?.email || session.user.email || "",
        targetType: targetInfo.targetType,
        targetName: targetInfo.targetName,
        rating: existing.rating,
        comment: trimmedComment,
        isEdited: true,
      }).catch((err) => console.error("Notification n8n edit review error:", err));
    } catch (err) {
      console.error("Failed to prepare edited review notification:", err);
    }
  }

  revalidatePath("/marques", "layout");
  revalidatePath("/compte", "page");
  revalidatePath("/admin/commentaires");
  revalidatePath("/admin", "layout");
  return { success: true, autoApproved: isAdmin };
}

export async function deleteMyReview(reviewId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Vous devez être connecté pour supprimer votre commentaire." };
  }

  const existing = await prisma.review.findUnique({
    where: { id: reviewId },
    include: {
      replies: { select: { id: true } },
    },
  });

  if (!existing || existing.userId !== session.user.id) {
    return { error: "Commentaire introuvable ou non autorisé." };
  }

  const replyIds = existing.replies.map((r) => r.id);
  if (replyIds.length > 0) {
    await prisma.userNotification.deleteMany({
      where: { replyId: { in: replyIds } },
    });
  }

  // Supprime aussi les éventuelles notifications pointant vers l'ancre du commentaire supprimé
  await prisma.userNotification.deleteMany({
    where: { link: { endsWith: `#comment-${reviewId}` } },
  });

  await prisma.review.delete({
    where: { id: reviewId },
  });

  revalidatePath("/", "layout");
  revalidatePath("/marques", "layout");
  revalidatePath("/compte", "page");
  revalidatePath("/admin/commentaires");
  revalidatePath("/admin", "layout");
  return { success: true };
}

export async function updateMyReply(replyId: string, comment: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Vous devez être connecté pour modifier votre réponse." };
  }

  const trimmedComment = comment.trim();
  if (trimmedComment.length < 2) {
    return { error: "Votre réponse doit contenir au moins 2 caractères." };
  }
  if (trimmedComment.length > 2000) {
    return { error: "Votre réponse ne doit pas dépasser 2000 caractères." };
  }

  const existing = await prisma.reviewReply.findUnique({
    where: { id: replyId },
    include: {
      review: { select: { modelId: true, brandId: true, user: { select: { name: true } } } },
    },
  });

  if (!existing || existing.userId !== session.user.id) {
    return { error: "Réponse introuvable ou non autorisée." };
  }

  const isAdmin = session.user.role === "ADMIN";

  await prisma.reviewReply.update({
    where: { id: replyId },
    data: {
      comment: trimmedComment,
      isApproved: isAdmin,
    },
  });

  if (!isAdmin) {
    try {
      const [targetInfo, user] = await Promise.all([
        getTargetInfoForReview({
          modelId: existing.review.modelId,
          brandId: existing.review.brandId,
        }),
        prisma.user.findUnique({
          where: { id: session.user.id },
          select: { name: true, email: true },
        }),
      ]);

      notifyAdminNewComment({
        authorName: user?.name || session.user.name || "Client",
        authorEmail: user?.email || session.user.email || "",
        targetType: targetInfo.targetType,
        targetName: targetInfo.targetName,
        comment: trimmedComment,
        isReply: true,
        replyToName: existing.replyToName || existing.review.user.name || "Client",
        isEdited: true,
      }).catch((err) => console.error("Notification n8n edit reply error:", err));
    } catch (err) {
      console.error("Failed to prepare edited reply notification:", err);
    }
  }

  revalidatePath("/marques", "layout");
  revalidatePath("/compte", "page");
  revalidatePath("/admin/commentaires");
  revalidatePath("/admin", "layout");
  return { success: true, autoApproved: isAdmin };
}

export async function deleteMyReply(replyId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Vous devez être connecté pour supprimer votre réponse." };
  }

  const existing = await prisma.reviewReply.findUnique({
    where: { id: replyId },
    select: { id: true, userId: true },
  });

  if (!existing || existing.userId !== session.user.id) {
    return { error: "Réponse introuvable ou non autorisée." };
  }

  await prisma.userNotification.deleteMany({
    where: { replyId },
  });

  await prisma.reviewReply.delete({
    where: { id: replyId },
  });

  revalidatePath("/", "layout");
  revalidatePath("/marques", "layout");
  revalidatePath("/compte", "page");
  revalidatePath("/admin/commentaires");
  revalidatePath("/admin", "layout");
  return { success: true };
}

export async function addReviewReply(
  reviewId: string,
  comment: string,
  replyToUserId?: string | null
) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Vous devez être connecté pour répondre à un commentaire." };
  }

  const trimmedComment = comment.trim();
  if (trimmedComment.length < 2) {
    return { error: "Votre réponse est trop courte." };
  }
  if (trimmedComment.length > 2000) {
    return { error: "Votre réponse ne doit pas dépasser 2000 caractères." };
  }

  const parentReview = await prisma.review.findUnique({
    where: { id: reviewId },
    include: {
      user: { select: { id: true, name: true } },
      model: { include: { brand: { select: { name: true } } } },
      brand: { select: { name: true } },
    },
  });

  if (!parentReview || !parentReview.isApproved || !parentReview.comment) {
    return { error: "Commentaire introuvable ou non publié." };
  }

  let resolvedReplyToUserId: string | null = null;
  let resolvedReplyToName: string | null = null;

  if (replyToUserId && replyToUserId !== session.user.id) {
    const targetUser = await prisma.user.findUnique({
      where: { id: replyToUserId },
      select: { id: true, name: true },
    });
    if (targetUser) {
      resolvedReplyToUserId = targetUser.id;
      resolvedReplyToName = targetUser.name || "Client actumoto";
    }
  }

  const isAdmin = session.user.role === "ADMIN";

  const createdReply = await prisma.reviewReply.create({
    data: {
      reviewId,
      userId: session.user.id,
      comment: trimmedComment,
      replyToUserId: resolvedReplyToUserId,
      replyToName: resolvedReplyToName,
      isApproved: isAdmin,
    },
  });

  if (isAdmin) {
    await notifyReplyRecipients(createdReply.id);
    revalidatePath("/", "layout");
    revalidatePath("/marques", "layout");
    revalidatePath("/compte", "page");
  } else {
    try {
      const author = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { name: true, email: true },
      });
      const targetType: "model" | "brand" = parentReview.model ? "model" : "brand";
      const targetName = parentReview.model
        ? `${parentReview.model.brand?.name || ""} ${parentReview.model.name}`.trim()
        : parentReview.brand
        ? `Marque ${parentReview.brand.name}`
        : "Actumoto";

      notifyAdminNewComment({
        authorName: author?.name || session.user.name || "Client",
        authorEmail: author?.email || session.user.email || "",
        targetType,
        targetName,
        comment: trimmedComment,
        isReply: true,
        replyToName: resolvedReplyToName || parentReview.user.name || "Client",
      }).catch((err) => console.error("Notification n8n reply error:", err));
    } catch (err) {
      console.error("Failed to prepare reply admin notification:", err);
    }
  }

  revalidatePath("/admin/commentaires");
  revalidatePath("/admin", "layout");
  return { success: true, autoApproved: isAdmin };
}

