"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Menu,
  X,
  Tag,
  User,
  LogIn,
  LogOut,
  Mail,
  ChevronRight,
  Sliders,
  Sparkles,
  LayoutGrid,
  Bell,
  CheckCircle2,
} from "lucide-react";
import { toast } from "react-toastify";
import { isPushSupported, requestAndSubscribePush } from "@/lib/push-client";

interface CategoryItem {
  id?: string;
  name: string;
  logo: string;
  isVisible?: boolean;
}

interface BurgerMenuProps {
  isLoggedIn: boolean;
  dashboardUrl: string;
  categories: CategoryItem[];
  isHome?: boolean;
  vapidPublicKey?: string;
  initialUnreadCount?: number;
}

function cleanImgSrc(src?: string | null): string {
  if (!src) return "";
  return src.startsWith("./") ? src.substring(1) : src;
}

export default function BurgerMenu({
  isLoggedIn,
  dashboardUrl,
  categories,
  isHome = false,
  vapidPublicKey = "",
  initialUnreadCount = 0,
}: BurgerMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [filterTab, setFilterTab] = useState<"category" | "price">("category");
  const [sliderPrice, setSliderPrice] = useState(30000);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setUnreadCount(initialUnreadCount);
  }, [initialUnreadCount]);

  useEffect(() => {
    if (!isLoggedIn) {
      setUnreadCount(0);
      return;
    }

    let active = true;
    const refreshUnread = async () => {
      try {
        const res = await fetch("/api/user/notifications", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active && typeof data.unreadCount === "number") {
          setUnreadCount(data.unreadCount);
        }
      } catch {
        // ignore transient network errors
      }
    };

    refreshUnread();
    window.addEventListener("actumoto-notifications-updated", refreshUnread);
    window.addEventListener("focus", refreshUnread);
    return () => {
      active = false;
      window.removeEventListener("actumoto-notifications-updated", refreshUnread);
      window.removeEventListener("focus", refreshUnread);
    };
  }, [isLoggedIn]);

  const loginUrl =
    pathname &&
    !pathname.startsWith("/connexion") &&
    !pathname.startsWith("/inscription")
      ? `/connexion?callbackUrl=${encodeURIComponent(pathname)}`
      : "/connexion";

  useEffect(() => {
    setMounted(true);
  }, []);

  // Bloquer le scroll du body et de l'arbre document quand le menu est ouvert
  useEffect(() => {
    if (isOpen) {
      document.documentElement.classList.add("burger-menu-open");
      document.body.classList.add("burger-menu-open");
      document.body.style.overflow = "hidden";
    } else {
      document.documentElement.classList.remove("burger-menu-open");
      document.body.classList.remove("burger-menu-open");
      document.body.style.overflow = "";
    }
    return () => {
      document.documentElement.classList.remove("burger-menu-open");
      document.body.classList.remove("burger-menu-open");
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Fermer avec la touche Échap
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const closeMenu = () => setIsOpen(false);

  const handleApplyPriceFilter = () => {
    closeMenu();
    router.push(`/modeles?maxPrice=${sliderPrice}`);
  };

  const drawerContent = (
    <>
      {/* Overlay Backdrop */}
      <div
        className={`fixed inset-0 top-0 bottom-0 left-0 right-0 bg-black/60 backdrop-blur-sm z-[99998] transition-opacity duration-300 touch-none overscroll-none ${
          isOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        style={{
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          height: "100%",
          minHeight: "100%",
        }}
        onClick={closeMenu}
        aria-hidden="true"
      />

      {/* Drawer Panel Latéral - Couvre 100% de la hauteur sur smartphone et desktop */}
      <aside
        className={`burger-drawer-fullheight fixed top-0 bottom-0 right-0 w-full sm:max-w-[420px] bg-[#12141a] text-gray-100 border-l border-neutral-800 shadow-2xl z-[99999] flex flex-col justify-between overflow-hidden transition-transform duration-300 ease-out transform ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        style={{
          top: 0,
          bottom: 0,
          height: "100%",
          minHeight: "100%",
          overscrollBehavior: "contain",
        }}
        role="dialog"
        aria-label="Menu"
      >
        {/* En-tête du Drawer : Logo centré avec ombre rouge identique à la page connexion */}
        <div className="relative flex items-center justify-center px-12 py-3.5 border-b border-neutral-800">
          <Link
            href="/"
            onClick={closeMenu}
            className="flex items-center justify-center"
            aria-label="Accueil actumoto.tn"
          >
            <img
              src="/img/logo-final.jpeg"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/img/logo2.webp";
              }}
              alt="actumoto.tn"
              className="h-9 sm:h-10 w-auto object-contain"
              style={{ filter: "drop-shadow(0 0 10px rgba(220,38,38,0.6))" }}
            />
          </Link>
          <button
            type="button"
            onClick={closeMenu}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl bg-neutral-800/90 hover:bg-red-600 text-gray-300 hover:text-white flex items-center justify-center transition-all duration-200 cursor-pointer shadow-sm shrink-0"
            aria-label="Fermer le menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corps déroulant du Drawer */}
        <div
          className="flex-1 overflow-y-auto px-5 py-5 space-y-6 scrollbar-thin scrollbar-thumb-neutral-700 scrollbar-track-transparent overscroll-contain touch-pan-y"
          style={{
            overscrollBehavior: "contain",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {/* SECTION 1 : CONNEXION / MON ESPACE */}
          <section aria-label="Compte utilisateur" className="space-y-2.5">
            {isLoggedIn ? (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <Link
                    href={dashboardUrl}
                    onClick={closeMenu}
                    className="flex-1 flex items-center justify-between p-3.5 rounded-xl bg-[#181a22] hover:bg-[#20232f] border border-neutral-800 hover:border-red-500/50 text-white transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-red-500/15 text-red-400 border border-red-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-sm block text-white group-hover:text-red-400 transition-colors">
                          Mon Espace
                        </span>
                        <span className="text-[11px] text-gray-400">
                          Tableau de bord
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-extrabold flex items-center justify-center leading-none">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-red-400 group-hover:translate-x-1 transition-all" />
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu();
                      signOut({ callbackUrl: "/" });
                    }}
                    className="w-12 h-14 rounded-xl bg-neutral-900 hover:bg-red-950/60 border border-neutral-800 hover:border-red-700/50 text-red-400 flex items-center justify-center transition-all cursor-pointer"
                    title="Déconnexion"
                    aria-label="Se déconnecter"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>

                {unreadCount > 0 && (
                  <Link
                    href="/compte#notifications"
                    onClick={closeMenu}
                    className="flex items-center justify-between p-3 rounded-xl bg-red-600/15 hover:bg-red-600/25 border border-red-500/40 text-white transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center shrink-0">
                        <Bell className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-xs block text-white">
                          {unreadCount} nouvelle{unreadCount > 1 ? "s" : ""} réponse{unreadCount > 1 ? "s" : ""}
                        </span>
                        <span className="text-[11px] text-red-200/80">
                          Voir mes notifications
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-red-300 group-hover:translate-x-1 transition-all" />
                  </Link>
                )}
              </div>
            ) : (
              <Link
                href={loginUrl}
                onClick={closeMenu}
                className="flex items-center p-3.5 rounded-xl bg-[#181a22] hover:bg-[#20232f] border border-neutral-800 hover:border-red-500/50 text-white transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-red-500/15 text-red-400 border border-red-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <LogIn className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-sm block text-white group-hover:text-red-400 transition-colors">
                      Connexion
                    </span>
                    <span className="text-[11px] text-gray-400">
                      Accéder à votre compte
                    </span>
                  </div>
                </div>
              </Link>
            )}
          </section>

          {/* SECTION 2 : FILTRER PAR (CATÉGORIE / PRIX) */}
          <section aria-label="Filtres" className="space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-white">
              Filtrer par :
            </h3>

            {/* Onglets interactifs */}
            <div className="flex rounded-xl bg-[#181a22] p-1 border border-neutral-800">
              <button
                type="button"
                onClick={() => setFilterTab("category")}
                className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  filterTab === "category"
                    ? "bg-[#242733] text-white shadow-sm border border-neutral-700/80"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Catégorie
              </button>
              <button
                type="button"
                onClick={() => setFilterTab("price")}
                className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  filterTab === "price"
                    ? "bg-[#242733] text-white shadow-sm border border-neutral-700/80"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                Prix
              </button>
            </div>

            {/* Contenu de l'onglet : PAR CATÉGORIE (3 par ligne avec dernière ligne centrée) */}
            {filterTab === "category" && (
              <div className="pt-1">
                {categories && categories.length > 0 ? (
                  <div className="flex flex-wrap justify-center gap-2">
                    {categories.map((cat, idx) => (
                      <Link
                        key={cat.id || idx}
                        href={`/categories/${encodeURIComponent(cat.name)}`}
                        onClick={closeMenu}
                        className="w-[calc((100%-16px)/3)] flex items-center justify-center p-2 rounded-xl bg-white hover:bg-gray-100 border border-gray-200 hover:border-gray-300 shadow-sm transition-all duration-200 group"
                        title={cat.name}
                        aria-label={cat.name}
                      >
                        <span className="sr-only">{cat.name} en Tunisie</span>
                        {/* Icône agrandie sans texte sur fond blanc */}
                        <div className="w-full h-12 sm:h-14 flex items-center justify-center p-1">
                          <img
                            src={cleanImgSrc(cat.logo)}
                            alt={cat.name}
                            className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-200"
                            loading="lazy"
                          />
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 text-center py-4">
                    Aucune catégorie disponible.
                  </p>
                )}
              </div>
            )}

            {/* Contenu de l'onglet : PAR PRIX (Curseur de budget / rang interactif, sans tranches rapides) */}
            {filterTab === "price" && (
              <div className="pt-1">
                <div className="p-4 rounded-xl bg-[#181a22] border border-neutral-800 space-y-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400 font-medium">Budget max :</span>
                    <span className="text-sm font-bold text-red-400 font-mono">
                      {sliderPrice.toLocaleString("fr-FR")} DT
                    </span>
                  </div>

                  <input
                    type="range"
                    min="2000"
                    max="60000"
                    step="1000"
                    value={sliderPrice}
                    onChange={(e) => setSliderPrice(Number(e.target.value))}
                    className="w-full accent-red-600 cursor-pointer h-2 bg-neutral-700 rounded-lg"
                    aria-label="Sélectionner le prix maximum"
                  />

                  <div className="flex justify-between text-[10px] text-gray-500 font-mono font-medium">
                    <span>2 000 DT</span>
                    <span>30 000 DT</span>
                    <span>60 000 DT+</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleApplyPriceFilter}
                    className="w-full py-2.5 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Voir les modèles jusqu'à {sliderPrice.toLocaleString("fr-FR")} DT
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* SECTION 3 : MOTOS D'OCCASION + NOTIFICATIONS */}
          <section aria-label="Motos d'occasion" className="space-y-2.5">
            <Link
              href="/occasion"
              onClick={closeMenu}
              className="flex items-center justify-between p-3.5 rounded-xl bg-[#181a22] hover:bg-[#20232f] border border-neutral-800 hover:border-red-500/50 text-white transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-red-500/15 text-red-400 border border-red-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Tag className="w-4 h-4" />
                </div>
                <span className="font-bold text-sm text-white group-hover:text-red-400 transition-colors">
                  Motos d&apos;Occasion
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-red-400 group-hover:translate-x-1 transition-all" />
            </Link>

            <BurgerNotificationButton vapidPublicKey={vapidPublicKey} />
          </section>
        </div>

        {/* PIED DU DRAWER : ADRESSE EMAIL (SUPPORT) */}
        <div
          className="p-4 border-t border-neutral-800 bg-[#0a0c10] shrink-0"
          style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom, 1rem))" }}
        >
          <a
            href="mailto:actumoto.tn@gmail.com"
            className="flex items-center gap-3 p-3 rounded-xl bg-[#181a22] hover:bg-[#20232f] border border-neutral-800 hover:border-red-500/40 transition-all group shadow-2xs"
            aria-label="Nous contacter par email"
          >
            <div className="w-9 h-9 rounded-lg bg-red-500/15 text-red-400 border border-red-500/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-gray-400 block uppercase tracking-wider font-semibold">
                Contact & Support
              </span>
              <span className="text-xs font-bold text-gray-200 group-hover:text-red-400 transition-colors truncate block">
                actumoto.tn@gmail.com
              </span>
            </div>
          </a>
        </div>
      </aside>
    </>
  );

  return (
    <>
      {/* Bouton Burger dans le Header (Mobile & Desktop) */}
      {isHome ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="relative w-12 h-12 md:w-16 md:h-16 xl:w-[68px] xl:h-[68px] flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer filter drop-shadow(0 2px 6px rgba(0,0,0,0.6)) shrink-0"
          aria-label={
            isLoggedIn && unreadCount > 0
              ? `Ouvrir le menu (${unreadCount} notification${unreadCount > 1 ? "s" : ""})`
              : "Ouvrir le menu"
          }
          aria-expanded={isOpen}
        >
          <img
            src="/img/header-bouton-menu-burger-version3.webp"
            alt="Menu"
            className="w-full h-full object-contain pointer-events-none select-none"
          />
          {isLoggedIn && unreadCount > 0 && (
            <span
              className="absolute top-0.5 right-0.5 md:top-1 md:right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center leading-none border border-white/90 shadow-[0_2px_6px_rgba(220,38,38,0.85)] pointer-events-none"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="relative w-10 h-10 md:w-11 md:h-11 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white hover:text-red-400 flex items-center justify-center transition-all duration-300 shadow-sm cursor-pointer group"
          aria-label={
            isLoggedIn && unreadCount > 0
              ? `Ouvrir le menu (${unreadCount} notification${unreadCount > 1 ? "s" : ""})`
              : "Ouvrir le menu"
          }
          aria-expanded={isOpen}
        >
          <Menu className="w-5 h-5 md:w-6 md:h-6 group-hover:scale-110 transition-transform" />
          {isLoggedIn && unreadCount > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center leading-none border border-white/90 shadow-[0_2px_6px_rgba(220,38,38,0.85)] pointer-events-none"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      )}

      {/* Liens de navigation rendus côté serveur pour accessibilité et indexation SEO (sans impact visuel) */}
      {!mounted && (
        <nav className="sr-only" aria-label="Catégories et navigation catalogue">
          {categories?.map((cat, idx) => (
            <Link key={cat.id || idx} href={`/categories/${encodeURIComponent(cat.name)}`}>
              {cat.name} en Tunisie
            </Link>
          ))}
          <Link href="/modeles">Catalogue motos et scooters</Link>
          <Link href="/comparateur">Comparateur motos Tunisie</Link>
          <Link href="/occasion">Motos occasion Tunisie</Link>
        </nav>
      )}

      {/* Rendu via Portal pour s'affranchir du backdrop-filter du header et être au-dessus du slider */}
      {mounted && createPortal(drawerContent, document.body)}
    </>
  );
}

function BurgerNotificationButton({ vapidPublicKey }: { vapidPublicKey: string }) {
  const [status, setStatus] = useState<"default" | "granted" | "denied" | "unsupported">("default");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sync = () => {
      if (!isPushSupported()) {
        setStatus("unsupported");
      } else {
        setStatus(Notification.permission);
      }
    };
    sync();
    window.addEventListener("actumoto-push-subscribed", sync);
    return () => window.removeEventListener("actumoto-push-subscribed", sync);
  }, []);

  if (status === "unsupported") return null;

  const handleClick = async () => {
    if (busy) return;
    setBusy(true);

    const res = await requestAndSubscribePush(vapidPublicKey);
    setBusy(false);

    if (res.status === "granted") {
      setStatus("granted");
      toast.success(
        "Notifications activées ! Vous recevrez nos nouveautés et promos en direct."
      );
      return;
    }

    if (res.status === "denied") {
      setStatus("denied");
      toast.info(
        "Notifications bloquées par votre navigateur. Cliquez sur l'icône 🔒 dans la barre d'adresse pour les autoriser."
      );
      return;
    }

    if (res.status === "default") {
      toast.info(
        "Cliquez sur « Autoriser » dans la fenêtre du navigateur pour activer les notifications."
      );
      return;
    }

    toast.error("Impossible d'activer les notifications sur ce navigateur.");
  };

  const isGranted = status === "granted";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className="w-full flex items-center justify-between p-3.5 rounded-xl bg-[#181a22] hover:bg-[#20232f] border border-neutral-800 hover:border-red-500/50 text-white transition-all group cursor-pointer text-left"
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform border ${
            isGranted
              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
              : "bg-red-500/15 text-red-400 border-red-500/30"
          }`}
        >
          {isGranted ? <CheckCircle2 className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
        </div>
        <div>
          <span className="font-bold text-sm block text-white group-hover:text-red-400 transition-colors">
            {busy
              ? "Activation..."
              : isGranted
              ? "Notifications activées"
              : "Activer les notifications"}
          </span>
          <span className="text-[11px] text-gray-400">
            {isGranted
              ? "Vous recevez les promos en direct"
              : status === "denied"
              ? "Bloquées dans le navigateur"
              : "Nouveautés & promos moto"}
          </span>
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-red-400 group-hover:translate-x-1 transition-all shrink-0" />
    </button>
  );
}
