"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "react-toastify";
import { registerClient } from "@/lib/client-actions/auth";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import SocialAuthButtons from "@/components/auth/SocialAuthButtons";

interface InscriptionClientProps {
  showGoogle?: boolean;
  showFacebook?: boolean;
}

function RegisterForm({ showGoogle = true, showFacebook = true }: InscriptionClientProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawCallback = searchParams.get("callbackUrl");
  const callbackUrl =
    rawCallback &&
    !rawCallback.startsWith("/connexion") &&
    !rawCallback.startsWith("/inscription")
      ? rawCallback
      : "/";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (password !== confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas.");
      setIsLoading(false);
      return;
    }

    try {
      const res = await registerClient(formData);

      if (res?.error) {
        toast.error(res.error);
        setIsLoading(false);
      } else {
        toast.success(
          "Compte créé avec succès ! Un email de vérification vous a été envoyé. Pensez à vérifier votre boîte de spam/courrier indésirable.",
          { autoClose: false }
        );
        router.push(`/connexion?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      }
    } catch (error) {
      console.error(error);
      toast.error("Une erreur inattendue est survenue.");
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page-container auth-page-luminous -mt-[80px] min-h-screen relative">
      {/* Arrière-plan showroom lumineux et animé sur PC */}
      <div className="auth-bg-ambient" aria-hidden="true" />
      <div className="auth-bg-beam" aria-hidden="true" />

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

      <div className="auth-card">
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", marginBottom: "2rem" }}>
          <Link href="/" style={{ display: "inline-flex", justifyContent: "center", alignItems: "center" }}>
            <img
              src="/img/logo-final.jpeg"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/img/logo2.webp";
              }}
              alt="actumoto"
              style={{
                height: "48px",
                width: "auto",
                maxWidth: "220px",
                objectFit: "contain",
                display: "block",
                margin: "0 auto 1.25rem auto",
                filter: "drop-shadow(0 0 10px rgba(220,38,38,0.5))",
              }}
            />
          </Link>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 800, color: "#fff", letterSpacing: "0.05em", margin: 0 }}>
            Créer un compte
          </h1>
        </div>

        <SocialAuthButtons
          callbackUrl={callbackUrl}
          showGoogle={showGoogle}
          showFacebook={showFacebook}
          separatorPosition="bottom"
          separatorLabel="OU CRÉER PAR EMAIL"
        />

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.35rem" }}>
          <div className="auth-form-group">
            <label>Nom complet</label>
            <input type="text" name="name" className="auth-input" placeholder="Votre nom" required />
          </div>

          <div className="auth-form-group">
            <label>Email</label>
            <input type="email" name="email" className="auth-input" placeholder="votre@email.com" required />
          </div>

          <div className="auth-form-group relative">
            <label>Mot de passe</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                className="auth-input pr-10"
                placeholder="••••••••"
                minLength={8}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                title={showPassword ? "Masquer" : "Afficher"}
              >
                {showPassword ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
              </button>
            </div>
          </div>

          <div className="auth-form-group relative">
            <label>Confirmer le mot de passe</label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                className="auth-input pr-10"
                placeholder="••••••••"
                minLength={8}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                title={showConfirmPassword ? "Masquer" : "Afficher"}
              >
                {showConfirmPassword ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
              </button>
            </div>
          </div>

          <button type="submit" className="auth-btn" disabled={isLoading} style={{ marginTop: "0.75rem" }}>
            {isLoading ? (
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                <span className="spinner"></span> Création en cours...
              </span>
            ) : (
              "S'inscrire"
            )}
          </button>
        </form>

        <div style={{ marginTop: "2rem", textAlign: "center", fontSize: "0.9rem", color: "rgba(255,255,255,0.5)" }}>
          Vous avez déjà un compte ?{" "}
          <Link
            href={`/connexion?callbackUrl=${encodeURIComponent(callbackUrl)}`}
            style={{ color: "#ef4444", fontWeight: 700, textDecoration: "none" }}
          >
            Se connecter
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function InscriptionClient(props: InscriptionClientProps) {
  return (
    <Suspense
      fallback={
        <div className="auth-page-container auth-page-luminous -mt-[80px] min-h-screen">
          <div className="auth-card" style={{ textAlign: "center", color: "#fff", padding: "3rem" }}>
            Chargement...
          </div>
        </div>
      }
    >
      <RegisterForm {...props} />
    </Suspense>
  );
}
