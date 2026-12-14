import Link from "next/link";
import { Home, Compass, Flame, ArrowLeftRight } from "lucide-react";

/**
 * Shared branded 404 screen used by both segment-level `not-found.tsx`
 * and top-level `global-not-found.tsx`.
 */
export default function NotFoundView() {
  return (
    <section className="min-h-screen w-full flex items-center justify-center px-4 py-10 relative overflow-hidden">
      <div
        className="relative z-10 w-full max-w-xl rounded-2xl border border-white/15 bg-[#0b0d13]/95 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-md p-6 sm:p-10 text-center overflow-hidden"
      >
        {/* Subtle red ambient glow matching Actumoto hero/cards */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-72 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #ff0000 0%, transparent 70%)" }}
        />

        {/* Top metallic accent bar */}
        <div
          aria-hidden="true"
          className="mx-auto mb-6 h-1 w-20 rounded-full bg-gradient-to-r from-red-700 via-red-500 to-red-700"
        />

        {/* Brand logo */}
        <Link
          href="/"
          aria-label="Retour à l'accueil actumoto.tn"
          className="inline-flex items-center justify-center mb-5 transition-transform duration-200 hover:scale-[1.03]"
        >
          <img
            src="/img/header-logo-version2.webp"
            alt="actumoto.tn"
            width={200}
            height={60}
            className="h-12 sm:h-14 w-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.6)]"
          />
        </Link>

        {/* 404 Display Number */}
        <div
          className="futurist-font select-none text-6xl sm:text-8xl font-black tracking-wider text-white leading-none mb-3"
          style={{ textShadow: "0 0 28px rgba(255, 0, 0, 0.45)" }}
        >
          4<span className="text-[#ff0000]">0</span>4
        </div>

        <h1 className="futurist-font text-xl sm:text-2xl font-bold text-white uppercase tracking-wide mb-3">
          Page introuvable
        </h1>

        <p className="text-base sm:text-lg text-gray-300 max-w-md mx-auto leading-relaxed mb-8">
          Désolé, la page ou le modèle que vous recherchez n&apos;existe pas ou a été déplacé.
        </p>

        {/* Primary CTA */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 mb-7">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#ff0000] to-[#cc0000] hover:from-[#e60000] hover:to-[#b30000] text-white font-semibold uppercase tracking-wider text-sm sm:text-base shadow-[0_10px_25px_rgba(220,38,38,0.35)] border border-red-400/30 transition-all duration-200 hover:-translate-y-0.5"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Retour à l&apos;accueil</span>
          </Link>

          <Link
            href="/modeles"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold uppercase tracking-wider text-sm sm:text-base border border-white/15 hover:border-red-500/50 transition-all duration-200 hover:-translate-y-0.5"
          >
            <Compass className="w-4 h-4 shrink-0 text-red-400" />
            <span>Voir le catalogue</span>
          </Link>
        </div>

        {/* Quick links */}
        <div className="pt-5 border-t border-white/10 flex flex-wrap items-center justify-center gap-2.5 text-sm">
          <span className="text-gray-400 w-full sm:w-auto mb-1 sm:mb-0">
            Accès rapide :
          </span>
          <Link
            href="/occasion"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 transition-colors"
          >
            <Flame className="w-3.5 h-3.5 text-red-400" />
            Motos d&apos;occasion
          </Link>
          <Link
            href="/comparateur"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 transition-colors"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-red-400" />
            Comparateur
          </Link>
        </div>
      </div>
    </section>
  );
}
