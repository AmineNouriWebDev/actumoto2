"use client";

import { Suspense, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "react-toastify";
import { EyeIcon, EyeOffIcon, AlertCircle, ArrowRight, ArrowLeft, ShieldCheck, Heart, Zap } from "lucide-react";
import SocialAuthButtons from "@/components/auth/SocialAuthButtons";
import { registerClient } from "@/lib/client-actions/auth";

export interface AuthSplitStageProps {
  initialMode: "login" | "register";
  showGoogle?: boolean;
  showFacebook?: boolean;
}

function AuthSplitStageInner({
  initialMode,
  showGoogle = true,
  showFacebook = true,
}: AuthSplitStageProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isLoginLoading, setIsLoginLoading] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register state
  const [isRegisterLoading, setIsRegisterLoading] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();

  const rawCallback = searchParams.get("callbackUrl");
  const callbackUrl =
    rawCallback &&
    !rawCallback.startsWith("/connexion") &&
    !rawCallback.startsWith("/inscription")
      ? rawCallback
      : "/";
  const needLogin = searchParams.get("needLogin") === "1";
  const reason = searchParams.get("reason");

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (needLogin) {
      if (reason === "rating") {
        toast.info("Veuillez vous connecter pour noter cette moto.");
      } else if (reason === "favorite") {
        toast.info("Veuillez vous connecter pour sauvegarder cette moto dans vos favoris.");
      } else {
        toast.info("Vous devez être connecté pour continuer.");
      }
    }
  }, [needLogin, reason]);

  const switchMode = (nextMode: "login" | "register") => {
    setMode(nextMode);
    if (typeof window !== "undefined") {
      const targetPath = nextMode === "register" ? "/inscription" : "/connexion";
      const qs = callbackUrl && callbackUrl !== "/" ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : "";
      window.history.replaceState(null, "", `${targetPath}${qs}`);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoginLoading(true);

    try {
      const result = await signIn("credentials", {
        redirect: false,
        email: loginEmail,
        password: loginPassword,
      });

      if (result?.error) {
        if (result.error.includes("Email non vérifié")) {
          toast.error("Veuillez vérifier votre adresse email pour activer votre compte.");
        } else {
          toast.error("Email ou mot de passe incorrect.");
        }
        setIsLoginLoading(false);
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      toast.error("Une erreur s'est produite lors de la connexion.");
      setIsLoginLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsRegisterLoading(true);

    const form = e.currentTarget;
    const formData = new FormData(form);
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (password !== confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas.");
      setIsRegisterLoading(false);
      return;
    }

    try {
      const res = await registerClient(formData);

      if (res?.error) {
        toast.error(res.error);
        setIsRegisterLoading(false);
      } else {
        const createdEmail = String(formData.get("email") || "");
        toast.success(
          "Compte créé avec succès ! Un email de vérification vous a été envoyé. Pensez à vérifier votre boîte de spam/courrier indésirable.",
          { autoClose: false }
        );
        form.reset();
        setIsRegisterLoading(false);
        if (createdEmail) setLoginEmail(createdEmail);
        switchMode("login");
      }
    } catch (error) {
      console.error(error);
      toast.error("Une erreur inattendue est survenue.");
      setIsRegisterLoading(false);
    }
  };

  const isLogin = mode === "login";

  return (
    <div className="auth-page-container -mt-[80px] min-h-screen relative">
      {/* Arrière-plan showroom lumineux et animé sur PC */}
      <div className="auth-bg-ambient" aria-hidden="true" />
      <div className="auth-bg-beam" aria-hidden="true" />

      {/* Flèche retour en haut à droite */}
      <Link
        href={callbackUrl}
        className="section-back-btn"
        style={{
          position: "fixed",
          top: "1.5rem",
          right: "1.5rem",
          zIndex: 100,
        }}
        title="Retour"
        aria-label="Retour à la page précédente"
      >
        ←
      </Link>

      <div className="auth-stage-wrap">
        <div className="auth-stage">
          {/* ============================================================
              SLOT GAUCHE (Desktop) : Formulaire Inscription
             ============================================================ */}
          <div
            className={`auth-slot auth-slot--register ${
              !isLogin ? "auth-slot--active" : "auth-slot--hidden-mobile auth-slot--inactive-left"
            }`}
            aria-hidden={isLogin}
          >
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: "1.35rem" }}>
              <Link href="/" className="lg:hidden" style={{ display: "inline-flex", justifyContent: "center" }}>
                <img
                  src="/img/logo-final.jpeg"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = "/img/logo2.webp";
                  }}
                  alt="actumoto"
                  style={{
                    height: "44px",
                    width: "auto",
                    maxWidth: "200px",
                    objectFit: "contain",
                    marginBottom: "1rem",
                    filter: "drop-shadow(0 0 10px rgba(220,38,38,0.5))",
                  }}
                />
              </Link>
              <h1 style={{ fontSize: "1.75rem", fontWeight: 800, color: "#fff", letterSpacing: "0.04em", margin: 0 }}>
                Créer un compte
              </h1>
              <p style={{ margin: "0.35rem 0 0", fontSize: "0.85rem", color: "rgba(255,255,255,0.5)" }}>
                Rejoignez le comparateur moto N°1 en Tunisie
              </p>
            </div>

            <SocialAuthButtons
              callbackUrl={callbackUrl}
              showGoogle={showGoogle}
              showFacebook={showFacebook}
              separatorPosition="bottom"
              separatorLabel="OU CRÉER PAR EMAIL"
            />

            <form onSubmit={handleRegisterSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div className="auth-form-group">
                <label>Nom complet</label>
                <input type="text" name="name" className="auth-input" placeholder="Votre nom complet" required />
              </div>

              <div className="auth-form-group">
                <label>Email</label>
                <input type="email" name="email" className="auth-input" placeholder="votre@email.com" required />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="auth-form-group relative">
                  <label>Mot de passe</label>
                  <div className="relative">
                    <input
                      type={showRegPassword ? "text" : "password"}
                      name="password"
                      className="auth-input pr-10"
                      placeholder="••••••••"
                      minLength={8}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                      title={showRegPassword ? "Masquer" : "Afficher"}
                    >
                      {showRegPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                    </button>
                  </div>
                </div>

                <div className="auth-form-group relative">
                  <label>Confirmer</label>
                  <div className="relative">
                    <input
                      type={showRegConfirmPassword ? "text" : "password"}
                      name="confirmPassword"
                      className="auth-input pr-10"
                      placeholder="••••••••"
                      minLength={8}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                      title={showRegConfirmPassword ? "Masquer" : "Afficher"}
                    >
                      {showRegConfirmPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              <button type="submit" className="auth-btn" disabled={isRegisterLoading} style={{ marginTop: "0.4rem" }}>
                {isRegisterLoading ? (
                  <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                    <span className="spinner"></span> Création en cours...
                  </span>
                ) : (
                  "S'inscrire"
                )}
              </button>
            </form>

            <div style={{ marginTop: "1.4rem", textAlign: "center", fontSize: "0.9rem", color: "rgba(255,255,255,0.55)" }}>
              Vous avez déjà un compte ?{" "}
              <button
                type="button"
                onClick={() => switchMode("login")}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  color: "#ef4444",
                  fontWeight: 700,
                  cursor: "pointer",
                  fontSize: "0.9rem",
                }}
              >
                Se connecter
              </button>
            </div>
          </div>

          {/* ============================================================
              SLOT DROITE (Desktop) : Formulaire Connexion
             ============================================================ */}
          <div
            className={`auth-slot auth-slot--login ${
              isLogin ? "auth-slot--active" : "auth-slot--hidden-mobile auth-slot--inactive-right"
            }`}
            aria-hidden={!isLogin}
          >
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", marginBottom: "1.6rem" }}>
              <Link href="/" className="lg:hidden" style={{ display: "inline-flex", justifyContent: "center", alignItems: "center" }}>
                <img
                  src="/img/logo-final.jpeg"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = "/img/logo2.webp";
                  }}
                  alt="actumoto"
                  style={{
                    height: "50px",
                    width: "auto",
                    maxWidth: "220px",
                    objectFit: "contain",
                    display: "block",
                    margin: "0 auto 1.15rem auto",
                    filter: "drop-shadow(0 0 10px rgba(220,38,38,0.5))",
                  }}
                />
              </Link>
              <h1 style={{ fontSize: "1.85rem", fontWeight: 800, color: "#fff", letterSpacing: "0.04em", textAlign: "center", width: "100%", margin: 0 }}>
                Connexion
              </h1>
              <p style={{ margin: "0.35rem 0 0", fontSize: "0.86rem", color: "rgba(255,255,255,0.5)" }}>
                Accédez à votre espace ActuMoto
              </p>
            </div>

            {needLogin && (
              <div
                style={{
                  background: "rgba(220, 38, 38, 0.15)",
                  border: "1px solid rgba(220, 38, 38, 0.4)",
                  borderRadius: "10px",
                  padding: "0.75rem 1rem",
                  marginBottom: "1.25rem",
                  color: "#fca5a5",
                  fontSize: "0.85rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.6rem",
                }}
              >
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                <span>
                  {reason === "rating"
                    ? "Vous devez être connecté pour noter cette moto. Connectez-vous ci-dessous pour être redirigé vers la page."
                    : reason === "favorite"
                    ? "Vous devez être connecté pour sauvegarder cette moto dans vos favoris. Connectez-vous ci-dessous pour être redirigé vers la page."
                    : "Vous devez être connecté pour déposer un avis. Connectez-vous ci-dessous pour être redirigé directement."}
                </span>
              </div>
            )}

            <SocialAuthButtons
              callbackUrl={callbackUrl}
              showGoogle={showGoogle}
              showFacebook={showFacebook}
              separatorPosition="bottom"
              separatorLabel="OU PAR EMAIL"
            />

            <form onSubmit={handleLoginSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div className="auth-form-group">
                <label>Email</label>
                <input
                  type="email"
                  className="auth-input"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="votre@email.com"
                  required
                />
              </div>

              <div className="auth-form-group relative">
                <label>Mot de passe</label>
                <div className="relative">
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    className="auth-input pr-10"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                    title={showLoginPassword ? "Masquer" : "Afficher"}
                  >
                    {showLoginPassword ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
                  </button>
                </div>
                <div style={{ textAlign: "right", marginTop: "0.4rem" }}>
                  <Link
                    href="/mot-de-passe-oublie"
                    style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.8rem", textDecoration: "underline" }}
                  >
                    Mot de passe oublié ?
                  </Link>
                </div>
              </div>

              <button type="submit" className="auth-btn" disabled={isLoginLoading} style={{ marginTop: "0.5rem" }}>
                {isLoginLoading ? (
                  <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                    <span className="spinner"></span> Connexion...
                  </span>
                ) : (
                  "Se connecter"
                )}
              </button>
            </form>

            <div style={{ marginTop: "1.6rem", textAlign: "center", fontSize: "0.9rem", color: "rgba(255,255,255,0.55)" }}>
              Pas encore de compte ?{" "}
              <button
                type="button"
                onClick={() => switchMode("register")}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  color: "#ef4444",
                  fontWeight: 700,
                  cursor: "pointer",
                  fontSize: "0.9rem",
                }}
              >
                S&apos;inscrire
              </button>
            </div>
          </div>

          {/* ============================================================
              PANNEAU VISUEL COULISSANT (PC >= 1024px)
              - Mode login : positionné à GAUCHE (formulaire à droite)
              - Mode register : glisse à DROITE (formulaire bascule à gauche)
             ============================================================ */}
          <aside className={`auth-showcase-panel ${isLogin ? "is-login" : "is-register"}`}>
            {/* Visuels moto en fondu croisé */}
            <img
              src="/img/auth-moto-showcase.webp"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/img/background-mobile.webp";
              }}
              alt="Showroom ActuMoto"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center",
                opacity: isLogin ? 1 : 0,
                transform: isLogin ? "scale(1)" : "scale(1.06)",
                transition: "opacity 0.65s ease, transform 0.85s ease",
              }}
            />
            <img
              src="/img/background-mobile.webp"
              alt="Collection Motos & Scooters ActuMoto"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center 55%",
                opacity: isLogin ? 0 : 1,
                transform: isLogin ? "scale(1.06)" : "scale(1)",
                transition: "opacity 0.65s ease, transform 0.85s ease",
                filter: "brightness(1.02) contrast(1.04)",
              }}
            />

            {/* Voile cinématique léger pour préserver la luminosité des visuels */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: isLogin
                  ? "linear-gradient(180deg, rgba(10,12,18,0.45) 0%, rgba(10,12,18,0.1) 45%, rgba(10,12,18,0.85) 88%, rgba(10,12,18,0.95) 100%)"
                  : "linear-gradient(180deg, rgba(15,23,42,0.35) 0%, rgba(255,255,255,0.02) 45%, rgba(10,12,18,0.82) 88%, rgba(10,12,18,0.94) 100%)",
                transition: "background 0.6s ease",
              }}
            />

            {/* Ligne lumineuse rouge racing en haut du panneau */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: "3px",
                background: "linear-gradient(90deg, transparent, #ef4444, #f87171, transparent)",
                zIndex: 3,
              }}
            />

            {/* Barre supérieure : Logo & Badge */}
            <div
              style={{
                position: "relative",
                zIndex: 2,
                padding: "2rem 2.25rem 0",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
              }}
            >
              <Link href="/" style={{ display: "inline-flex", alignItems: "center" }}>
                <img
                  src="/img/logo-final.jpeg"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = "/img/logo2.webp";
                  }}
                  alt="actumoto.tn"
                  style={{
                    height: "44px",
                    width: "auto",
                    maxWidth: "190px",
                    objectFit: "contain",
                    filter: "drop-shadow(0 4px 14px rgba(0,0,0,0.65))",
                  }}
                />
              </Link>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.45rem",
                  padding: "0.35rem 0.85rem",
                  borderRadius: "9999px",
                  background: "rgba(0,0,0,0.5)",
                  backdropFilter: "blur(10px)",
                  border: "1px solid rgba(255,255,255,0.16)",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  color: "#fff",
                }}
              >
                <span
                  style={{
                    width: "7px",
                    height: "7px",
                    borderRadius: "50%",
                    background: "#ef4444",
                    boxShadow: "0 0 8px #ef4444",
                  }}
                />
                TUNISIE N°1
              </span>
            </div>

            {/* Bloc éditorial & CTA Switch */}
            <div style={{ position: "relative", zIndex: 2, padding: "2.25rem" }}>
              <div
                style={{
                  background: "rgba(10, 12, 18, 0.55)",
                  backdropFilter: "blur(16px)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: "1.35rem",
                  padding: "1.65rem",
                  boxShadow: "0 18px 40px rgba(0,0,0,0.45)",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    fontSize: "0.72rem",
                    fontWeight: 800,
                    letterSpacing: "0.14em",
                    color: "#f87171",
                    marginBottom: "0.55rem",
                    textTransform: "uppercase",
                  }}
                >
                  {isLogin ? "Nouveau sur ActuMoto ?" : "Déjà membre ActuMoto ?"}
                </span>

                <h2
                  style={{
                    fontSize: "1.7rem",
                    fontWeight: 800,
                    lineHeight: 1.2,
                    color: "#fff",
                    margin: "0 0 0.7rem",
                  }}
                >
                  {isLogin ? "Passez la vitesse supérieure" : "Votre garage vous attend"}
                </h2>

                <p
                  style={{
                    fontSize: "0.9rem",
                    lineHeight: 1.55,
                    color: "rgba(255,255,255,0.78)",
                    margin: "0 0 1.25rem",
                  }}
                >
                  {isLogin
                    ? "Créez votre compte gratuitement pour sauvegarder vos motos favorites, comparer les modèles et recevoir les offres des concessionnaires."
                    : "Connectez-vous en un clic pour retrouver vos comparatifs, vos avis vérifiés et vos demandes auprès des concessionnaires."}
                </p>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.35rem" }}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      fontSize: "0.75rem",
                      color: "rgba(255,255,255,0.88)",
                      background: "rgba(255,255,255,0.08)",
                      padding: "0.32rem 0.65rem",
                      borderRadius: "9999px",
                    }}
                  >
                    <Zap size={13} className="text-red-400" />
                    {isLogin ? "Inscription 30 sec" : "Google & Facebook"}
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      fontSize: "0.75rem",
                      color: "rgba(255,255,255,0.88)",
                      background: "rgba(255,255,255,0.08)",
                      padding: "0.32rem 0.65rem",
                      borderRadius: "9999px",
                    }}
                  >
                    <Heart size={13} className="text-red-400" />
                    {isLogin ? "Favoris & Avis" : "Wishlist synchronisée"}
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      fontSize: "0.75rem",
                      color: "rgba(255,255,255,0.88)",
                      background: "rgba(255,255,255,0.08)",
                      padding: "0.32rem 0.65rem",
                      borderRadius: "9999px",
                    }}
                  >
                    <ShieldCheck size={13} className="text-red-400" />
                    Concessionnaires vérifiés
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => switchMode(isLogin ? "register" : "login")}
                  className="auth-showcase-cta"
                >
                  {isLogin ? (
                    <>
                      <span>Créer un compte</span>
                      <ArrowRight size={17} />
                    </>
                  ) : (
                    <>
                      <ArrowLeft size={17} />
                      <span>Se connecter</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function AuthSplitStage(props: AuthSplitStageProps) {
  return (
    <Suspense
      fallback={
        <div className="auth-page-container -mt-[80px] min-h-screen">
          <div className="auth-card" style={{ textAlign: "center", color: "#fff", padding: "3rem" }}>
            Chargement...
          </div>
        </div>
      }
    >
      <AuthSplitStageInner {...props} />
    </Suspense>
  );
}
