"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

export default function ClientLogoutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/connexion" })}
      style={{
        padding: "0.65rem 1.25rem",
        fontSize: "0.95rem",
        display: "inline-flex",
        alignItems: "center",
        gap: "0.5rem",
        fontWeight: 700,
        border: "1px solid #ef4444",
        backgroundColor: "#dc2626",
        color: "#ffffff",
        borderRadius: "0.65rem",
        cursor: "pointer",
        transition: "all 0.2s ease",
        boxShadow: "0 4px 14px rgba(220, 38, 38, 0.35)",
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.backgroundColor = "#b91c1c";
        e.currentTarget.style.transform = "translateY(-1px)";
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.backgroundColor = "#dc2626";
        e.currentTarget.style.transform = "translateY(0)";
      }}
    >
      <LogOut size={17} />
      <span>Déconnexion</span>
    </button>
  );
}
