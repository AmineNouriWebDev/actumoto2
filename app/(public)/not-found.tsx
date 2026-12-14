import type { Metadata } from "next";
import NotFoundView from "@/components/shared/NotFoundView";

export const metadata: Metadata = {
  title: "404 — Page introuvable | actumoto.tn",
  description: "La page ou le modèle recherché est introuvable sur actumoto.tn.",
  robots: { index: false, follow: false },
};

export default function PublicNotFound() {
  return <NotFoundView />;
}
