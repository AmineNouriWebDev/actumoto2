import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getDashboardAnalytics } from "@/lib/google-analytics";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const daysParam = Number(req.nextUrl.searchParams.get("days") || "30");
  const days =
    daysParam === 1 || daysParam === 7 || daysParam === 90 ? daysParam : 30;

  try {
    const data = await getDashboardAnalytics(days);
    return NextResponse.json(data);
  } catch (err: any) {
    console.error("Analytics API error:", err);
    return NextResponse.json(
      { error: err?.message || "Erreur lors de la récupération des statistiques" },
      { status: 500 }
    );
  }
}
