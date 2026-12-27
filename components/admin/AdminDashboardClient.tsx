"use client";

import { useState } from "react";
import Link from "next/link";
import {
  RefreshCw,
  TrendingUp,
  Search,
  Smartphone,
  Monitor,
  Tablet,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MousePointerClick,
  Eye,
  Heart,
  Users,
  Bike,
  Tag,
  Banknote,
} from "lucide-react";

interface StaticStats {
  brandsCount: number;
  hiddenBrands: number;
  modelsCount: number;
  hiddenModels: number;
  totalUsers: number;
  activeUsers: number;
  pendingUsers: number;
  dealers: number;
  adminsCount: number;
}

interface AdminDashboardClientProps {
  initialData: any;
  staticStats: StaticStats;
}

function formatNum(n: number) {
  return new Intl.NumberFormat("fr-FR").format(Math.round(n || 0));
}

function formatDuration(sec: number) {
  if (!sec || sec <= 0) return "0s";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function TrendAreaChart({
  title,
  subtitle,
  points,
  primaryColor,
  secondaryColor,
  primaryLabel,
  secondaryLabel,
}: {
  title: string;
  subtitle: string;
  points: Array<{ label: string; primary: number; secondary?: number }>;
  primaryColor: string;
  secondaryColor?: string;
  primaryLabel: string;
  secondaryLabel?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!points || points.length === 0) {
    return (
      <div className="admin-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "260px" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#f9fafb" }}>{title}</h3>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.8rem", color: "#9ca3af" }}>{subtitle}</p>
        </div>
        <div style={{ textAlign: "center", padding: "3rem 1rem", color: "#6b7280", fontSize: "0.85rem" }}>
          Aucune donnée disponible pour cette période.
        </div>
      </div>
    );
  }

  const W = 560;
  const H = 190;
  const padX = 16;
  const padY = 18;
  const maxPrimary = Math.max(1, ...points.map((p) => p.primary));
  const maxSecondary = secondaryLabel
    ? Math.max(1, ...points.map((p) => p.secondary || 0))
    : 1;

  const xAt = (i: number) =>
    points.length === 1
      ? W / 2
      : padX + (i / (points.length - 1)) * (W - padX * 2);

  const yAt = (val: number, max: number) =>
    H - padY - (val / max) * (H - padY * 2);

  const primaryLine = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(p.primary, maxPrimary).toFixed(1)}`)
    .join(" ");

  const primaryArea = `${primaryLine} L${xAt(points.length - 1).toFixed(1)},${(H - padY).toFixed(1)} L${xAt(0).toFixed(1)},${(H - padY).toFixed(1)} Z`;

  const secondaryLine =
    secondaryLabel && secondaryColor
      ? points
          .map(
            (p, i) =>
              `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(p.secondary || 0, maxSecondary).toFixed(1)}`
          )
          .join(" ")
      : null;

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="admin-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#f9fafb" }}>{title}</h3>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.78rem", color: "#9ca3af" }}>{subtitle}</p>
        </div>
        <div style={{ display: "flex", gap: "0.85rem", fontSize: "0.75rem", alignItems: "center" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", color: "#e5e7eb" }}>
            <span style={{ width: 9, height: 9, borderRadius: "50%", background: primaryColor }} />
            {primaryLabel} : <strong>{formatNum(activePoint.primary)}</strong>
          </span>
          {secondaryLabel && secondaryColor && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", color: "#d1d5db" }}>
              <span style={{ width: 9, height: 9, borderRadius: "50%", background: secondaryColor }} />
              {secondaryLabel} : <strong>{formatNum(activePoint.secondary || 0)}</strong>
            </span>
          )}
        </div>
      </div>

      <div style={{ position: "relative" }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "190px", overflow: "visible" }}>
          <defs>
            <linearGradient id={`grad-${title.replace(/\W/g, "")}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primaryColor} stopOpacity="0.32" />
              <stop offset="100%" stopColor={primaryColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((ratio) => {
            const y = padY + ratio * (H - padY * 2);
            return (
              <line
                key={ratio}
                x1={padX}
                y1={y}
                x2={W - padX}
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="4 4"
              />
            );
          })}
          <path d={primaryArea} fill={`url(#grad-${title.replace(/\W/g, "")})`} />
          <path d={primaryLine} fill="none" stroke={primaryColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {secondaryLine && secondaryColor && (
            <path
              d={secondaryLine}
              fill="none"
              stroke={secondaryColor}
              strokeWidth="2"
              strokeDasharray="5 3"
              strokeLinecap="round"
            />
          )}
          {points.map((pt, i) => (
            <g key={pt.label}>
              <rect
                x={xAt(i) - (W - padX * 2) / Math.max(points.length * 2, 2)}
                y={0}
                width={(W - padX * 2) / Math.max(points.length, 1)}
                height={H}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                style={{ cursor: "crosshair" }}
              />
              {(hoverIdx === i || points.length <= 12) && (
                <circle
                  cx={xAt(i)}
                  cy={yAt(pt.primary, maxPrimary)}
                  r={hoverIdx === i ? 5 : 2.8}
                  fill={primaryColor}
                  stroke="#111827"
                  strokeWidth="1.5"
                />
              )}
            </g>
          ))}
        </svg>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "#9ca3af", marginTop: "0.25rem" }}>
          <span>{points[0]?.label}</span>
          {hoverIdx !== null && (
            <span style={{ color: "#f9fafb", fontWeight: 600 }}>📅 {activePoint.label}</span>
          )}
          <span>{points[points.length - 1]?.label}</span>
        </div>
      </div>
    </div>
  );
}

function HorizontalBarList({
  title,
  subtitle,
  items,
  accentColor,
  emptyText,
}: {
  title: string;
  subtitle?: string;
  items: Array<{ label: string; value: number; meta?: string; color?: string }>;
  accentColor: string;
  emptyText: string;
}) {
  const total = items.reduce((sum, i) => sum + i.value, 0);
  const maxVal = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="admin-card">
      <div style={{ marginBottom: "1rem" }}>
        <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#f9fafb" }}>{title}</h3>
        {subtitle && (
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.78rem", color: "#9ca3af" }}>{subtitle}</p>
        )}
      </div>
      {items.length === 0 ? (
        <div style={{ textAlign: "center", padding: "2rem 1rem", color: "#6b7280", fontSize: "0.85rem" }}>
          {emptyText}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
          {items.map((item) => {
            const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
            const barW = item.value > 0 ? Math.max(4, Math.round((item.value / maxVal) * 100)) : 0;
            const color = item.color || accentColor;
            return (
              <div key={item.label}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: "0.28rem", gap: "0.5rem" }}>
                  <span style={{ color: "#f3f4f6", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {item.label}
                    {item.meta && (
                      <span style={{ color: "#9ca3af", fontWeight: 400, marginLeft: "0.4rem", fontSize: "0.74rem" }}>
                        ({item.meta})
                      </span>
                    )}
                  </span>
                  <span style={{ color: "#d1d5db", fontWeight: 700, flexShrink: 0 }}>
                    {formatNum(item.value)} <span style={{ color: "#9ca3af", fontWeight: 400 }}>({pct}%)</span>
                  </span>
                </div>
                <div style={{ height: "8px", background: "rgba(255,255,255,0.06)", borderRadius: "9999px", overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${barW}%`,
                      height: "100%",
                      background: color,
                      borderRadius: "9999px",
                      transition: "width 0.35s ease",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardClient({
  initialData,
  staticStats,
}: AdminDashboardClientProps) {
  const [data, setData] = useState<any>(initialData);
  const [days, setDays] = useState<number>(initialData?.periodDays || 30);
  const [loading, setLoading] = useState(false);

  // Quick GA4 Property ID connector state
  const [ga4PropInput, setGa4PropInput] = useState(initialData?.ga4?.propertyId || "");
  const [savingProp, setSavingProp] = useState(false);
  const [propMessage, setPropMessage] = useState<string | null>(null);

  const loadPeriod = async (nextDays: number) => {
    setDays(nextDays);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?days=${nextDays}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGa4PropertyId = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = ga4PropInput.replace(/\D/g, "").trim();
    if (!cleaned) {
      setPropMessage("Veuillez saisir uniquement l'ID numérique de propriété GA4.");
      return;
    }
    setSavingProp(true);
    setPropMessage(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ga4PropertyId: cleaned }),
      });
      if (res.ok) {
        await loadPeriod(days);
      } else {
        setPropMessage("Erreur lors de l'enregistrement de l'ID de propriété.");
      }
    } finally {
      setSavingProp(false);
    }
  };

  const gsc = data?.gsc || {};
  const ga4 = data?.ga4 || {};
  const internal = data?.internal || {};

  // Build Device Donut stats (prioritize GA4, then GSC, then Internal)
  const rawDevices: Array<{ label: string; value: number; color: string }> = ga4.connected && ga4.devices?.length
    ? ga4.devices.map((d: any) => ({
        label: d.device.toLowerCase() === "mobile" ? "Mobile" : d.device.toLowerCase() === "tablet" ? "Tablette" : "Ordinateur",
        value: d.users,
        color: d.device.toLowerCase() === "mobile" ? "#ef4444" : d.device.toLowerCase() === "tablet" ? "#f59e0b" : "#3b82f6",
      }))
    : gsc.connected && gsc.devices?.length
    ? gsc.devices.map((d: any) => ({
        label: d.device === "MOBILE" ? "Mobile" : d.device === "TABLET" ? "Tablette" : "Ordinateur",
        value: d.impressions,
        color: d.device === "MOBILE" ? "#ef4444" : d.device === "TABLET" ? "#f59e0b" : "#3b82f6",
      }))
    : [
        { label: "Mobile", value: internal.devices?.mobile || 0, color: "#ef4444" },
        { label: "Ordinateur", value: internal.devices?.desktop || 0, color: "#3b82f6" },
        { label: "Tablette", value: internal.devices?.tablet || 0, color: "#f59e0b" },
      ];

  const totalDeviceVal = rawDevices.reduce((s, d) => s + d.value, 0);

  const inventoryCards = [
    { label: "Marques", value: staticStats.brandsCount, sub: `${staticStats.hiddenBrands} cachée(s)`, icon: "🏷️", color: "#3b82f6", href: "/admin/marques" },
    { label: "Modèles", value: staticStats.modelsCount, sub: `${staticStats.hiddenModels} caché(s)`, icon: "🏍️", color: "#8b5cf6", href: "/admin/modeles" },
    { label: "Clients & Pros", value: staticStats.totalUsers, sub: `${internal.engagement?.clientsWithPhone || 0} avec tél · ${staticStats.dealers} pros`, icon: "👥", color: "#ec4899", href: "/admin/utilisateurs" },
    { label: "Admins", value: staticStats.adminsCount, sub: "comptes admin", icon: "👤", color: "#f59e0b", href: "/admin/admins" },
  ];

  const quickActions = [
    { label: "Ajouter une Marque", href: "/admin/marques/nouvelle", icon: "➕" },
    { label: "Ajouter un Modèle", href: "/admin/modeles/nouveau", icon: "🏍️" },
    { label: "Nouveautés (Haut)", href: "/admin/nouveautes?pos=HAUT", icon: "✨" },
    { label: "Notifications Push", href: "/admin/notifications", icon: "🔔" },
    { label: "Commentaires", href: "/admin/commentaires", icon: "💬" },
    { label: "Utilisateurs", href: "/admin/utilisateurs", icon: "👥" },
    { label: "Paramètres SEO & GA4", href: "/admin/parametres", icon: "⚙️" },
  ];

  const categoryColors = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* En-tête + Sélecteur de période */}
      <div className="admin-page-header" style={{ marginBottom: 0 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <h1 className="admin-page-title" style={{ margin: 0 }}>Tableau de Bord Analytique</h1>
            {ga4.connected && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.25rem 0.7rem", borderRadius: "9999px", fontSize: "0.78rem", fontWeight: 700, background: "rgba(16, 185, 129, 0.16)", color: "#34d399", border: "1px solid rgba(16, 185, 129, 0.35)" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} />
                {ga4.realtimeUsers} en ligne (30 min)
              </span>
            )}
          </div>
          <p className="admin-page-subtitle" style={{ margin: "0.35rem 0 0" }}>
            Trafic Google Analytics 4, performances Google Search Console et intérêt motos/prix sur actumoto.tn
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
          {[
            { value: 1, label: "Aujourd'hui (24h)" },
            { value: 7, label: "7j" },
            { value: 30, label: "30j" },
            { value: 90, label: "90j" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => loadPeriod(opt.value)}
              disabled={loading}
              style={{
                padding: "0.45rem 0.85rem",
                borderRadius: "0.5rem",
                fontSize: "0.82rem",
                fontWeight: 700,
                cursor: "pointer",
                border: days === opt.value ? "1px solid #ef4444" : "1px solid #374151",
                background: days === opt.value ? "#dc2626" : "#1f2937",
                color: "#ffffff",
              }}
            >
              {opt.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => loadPeriod(days)}
            disabled={loading}
            className="btn-secondary"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.85rem", fontSize: "0.82rem" }}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Actualiser
          </button>
          <a href="/" target="_blank" className="btn-secondary" style={{ fontSize: "0.82rem", padding: "0.45rem 0.85rem" }}>
            🌐 Voir le site
          </a>
        </div>
      </div>

      {/* Statut des connexions Google */}
      {(!ga4.connected || !gsc.connected) && (
        <div
          className="admin-card"
          style={{
            border: "1px solid rgba(245, 158, 11, 0.4)",
            background: "rgba(245, 158, 11, 0.08)",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "0.85rem", flexWrap: "wrap", justifyContent: "space-between" }}>
            <div style={{ flex: 1, minWidth: "260px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#fbbf24", fontWeight: 700, fontSize: "0.95rem" }}>
                <AlertTriangle size={18} />
                {ga4.needsPropertyId
                  ? "Finaliser la connexion Google Analytics 4 (1 champ requis)"
                  : "Statut de connexion des API Google"}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginTop: "0.55rem", fontSize: "0.83rem" }}>
                {ga4.connected ? (
                  <div style={{ color: "#34d399", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <CheckCircle2 size={14} />
                    <span>
                      <strong>Google Analytics 4</strong> : connecté (Propriété <strong>{ga4.propertyId}</strong>)
                    </span>
                  </div>
                ) : (
                  <div style={{ color: "#fbbf24", display: "flex", alignItems: "flex-start", gap: "0.4rem", lineHeight: 1.45 }}>
                    <XCircle size={15} style={{ marginTop: "0.15rem", flexShrink: 0, color: "#f87171" }} />
                    <div>
                      <strong>Google Analytics 4</strong> : non connecté —{" "}
                      <span style={{ color: "#e5e7eb" }}>{ga4.error || "Configuration manquante"}</span>
                      <br />
                      <span style={{ color: "#9ca3af" }}>
                        (Note : <strong>376469512</strong> est votre numéro de compte Analytics. L&apos;<strong>ID de propriété</strong> se trouve dans{" "}
                        <em>Google Analytics → Admin → colonne Propriété → Informations sur la propriété</em>, en haut à droite.)
                      </span>
                    </div>
                  </div>
                )}

                {gsc.connected ? (
                  <div style={{ color: "#34d399", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <CheckCircle2 size={14} />
                    <span>
                      <strong>Google Search Console</strong> : connecté sur <strong>{gsc.siteUrl}</strong>
                    </span>
                  </div>
                ) : (
                  <div style={{ color: "#fbbf24", display: "flex", alignItems: "flex-start", gap: "0.4rem", lineHeight: 1.45 }}>
                    <XCircle size={15} style={{ marginTop: "0.15rem", flexShrink: 0, color: "#f87171" }} />
                    <div>
                      <strong>Google Search Console</strong> ({gsc.siteUrl}) : non connecté —{" "}
                      <span style={{ color: "#e5e7eb" }}>
                        {gsc.error || "Permissions insuffisantes ou propriété non confirmée."}
                      </span>
                    </div>
                  </div>
                )}
              </div>
              {propMessage && (
                <p style={{ color: "#fca5a5", fontSize: "0.8rem", margin: "0.45rem 0 0" }}>{propMessage}</p>
              )}
            </div>

            {!ga4.connected && (
              <form onSubmit={handleSaveGa4PropertyId} style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                <input
                  type="text"
                  value={ga4PropInput}
                  onChange={(e) => setGa4PropInput(e.target.value)}
                  placeholder="ID de propriété GA4 (ex: 451234567)"
                  className="form-input"
                  style={{ width: "240px", padding: "0.5rem 0.75rem", fontSize: "0.85rem" }}
                />
                <button type="submit" disabled={savingProp} className="btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.85rem" }}>
                  {savingProp ? "Connexion..." : "Connecter GA4"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* KPIs Inventaire & Utilisateurs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem" }}>
        {inventoryCards.map((stat) => (
          <Link key={stat.label} href={stat.href} style={{ textDecoration: "none" }}>
            <div className="admin-card" style={{ display: "flex", alignItems: "center", gap: "1rem", cursor: "pointer", height: "100%" }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: "0.75rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.4rem",
                  flexShrink: 0,
                  background: `${stat.color}20`,
                  color: stat.color,
                }}
              >
                {stat.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ color: "#f9fafb", fontSize: "1.6rem", fontWeight: 700, lineHeight: 1, marginBottom: "0.25rem" }}>
                  {formatNum(stat.value)}
                </div>
                <div style={{ color: "#d1d5db", fontSize: "0.85rem", fontWeight: 600 }}>{stat.label}</div>
                <div style={{ color: "#9ca3af", fontSize: "0.74rem" }}>{stat.sub}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* KPIs Trafic & SEO */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "1rem" }}>
        <div className="admin-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#9ca3af", fontSize: "0.8rem" }}>
            <span>{ga4.connected ? "Visiteurs Actifs (GA4)" : "Pages vues suivies"}</span>
            <Users size={16} color="#3b82f6" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "#fff", marginTop: "0.4rem" }}>
            {ga4.connected ? formatNum(ga4.totals.activeUsers) : formatNum(internal.totalEvents || 0)}
          </div>
          <div style={{ fontSize: "0.76rem", color: "#9ca3af", marginTop: "0.25rem" }}>
            {ga4.connected
              ? `${formatNum(ga4.totals.sessions)} sessions · ${formatNum(ga4.totals.pageViews)} vues`
              : "Suivi interne ActuMoto actif"}
          </div>
        </div>

        <div className="admin-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#9ca3af", fontSize: "0.8rem" }}>
            <span>Clics Google (Search Console)</span>
            <MousePointerClick size={16} color="#10b981" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "#34d399", marginTop: "0.4rem" }}>
            {formatNum(gsc.totals?.clicks || 0)}
          </div>
          <div style={{ fontSize: "0.76rem", color: "#9ca3af", marginTop: "0.25rem" }}>
            {formatNum(gsc.totals?.impressions || 0)} impressions sur Google
          </div>
        </div>

        <div className="admin-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#9ca3af", fontSize: "0.8rem" }}>
            <span>CTR & Position Google</span>
            <Search size={16} color="#f59e0b" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "#fbbf24", marginTop: "0.4rem" }}>
            {((gsc.totals?.ctr || 0) * 100).toFixed(1)}%
          </div>
          <div style={{ fontSize: "0.76rem", color: "#9ca3af", marginTop: "0.25rem" }}>
            Position moyenne : <strong style={{ color: "#fff" }}>#{Number(gsc.totals?.position || 0).toFixed(1)}</strong>
          </div>
        </div>

        <div className="admin-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#9ca3af", fontSize: "0.8rem" }}>
            <span>{ga4.connected ? "Durée & Rebond (GA4)" : "Fiches Motos Consultées"}</span>
            <TrendingUp size={16} color="#ef4444" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "#f87171", marginTop: "0.4rem" }}>
            {ga4.connected
              ? formatDuration(ga4.totals.avgSessionDuration)
              : formatNum(internal.modelViewsTotal || 0)}
          </div>
          <div style={{ fontSize: "0.76rem", color: "#9ca3af", marginTop: "0.25rem" }}>
            {ga4.connected
              ? `Taux de rebond : ${(ga4.totals.bounceRate * 100).toFixed(1)}%`
              : `${internal.engagement?.newClients || 0} nouveaux inscrits · ${internal.engagement?.newReviews || 0} avis`}
          </div>
        </div>
      </div>

      {/* Graphiques Évolution Temporelle (2 colonnes) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "1rem" }}>
        <TrendAreaChart
          title="Performance Google Search Console"
          subtitle={
            days === 1
              ? "Dernières 24h (Google publie les données Search Console sous 24–48h)"
              : `Clics et impressions organiques sur les ${days} derniers jours`
          }
          points={(gsc.daily || []).map((d: any) => ({
            label: d.date,
            primary: d.clicks,
            secondary: d.impressions,
          }))}
          primaryColor="#10b981"
          secondaryColor="#60a5fa"
          primaryLabel="Clics"
          secondaryLabel="Impressions"
        />

        <TrendAreaChart
          title={ga4.connected ? "Trafic Google Analytics 4" : "Consultations enregistrées sur le site"}
          subtitle={
            ga4.connected
              ? days === 1
                ? "Visiteurs actifs et pages vues par heure (aujourd'hui)"
                : `Visiteurs actifs et pages vues (${days} jours)`
              : days === 1
              ? "Suivi interne par heure (aujourd'hui)"
              : `Suivi interne des pages et fiches motos (${days} jours)`
          }
          points={
            ga4.connected
              ? (ga4.daily || []).map((d: any) => ({
                  label: d.date,
                  primary: d.users,
                  secondary: d.pageViews,
                }))
              : (internal.daily || []).map((d: any) => ({
                  label: d.date,
                  primary: d.views,
                }))
          }
          primaryColor="#ef4444"
          secondaryColor={ga4.connected ? "#fbbf24" : undefined}
          primaryLabel={ga4.connected ? "Visiteurs" : "Consultations"}
          secondaryLabel={ga4.connected ? "Pages vues" : undefined}
        />
      </div>

      {/* Catégories & Fourchettes de Prix (2 colonnes) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "1rem" }}>
        <HorizontalBarList
          title="🏷️ Catégories de motos les plus consultées"
          subtitle="Basé sur les visites de fiches modèles et pages catégories"
          items={(internal.topCategories || []).map((c: any, idx: number) => ({
            label: c.category,
            value: c.views,
            color: categoryColors[idx % categoryColors.length],
          }))}
          accentColor="#ef4444"
          emptyText="Les statistiques par catégorie apparaîtront au fil des prochaines visites."
        />

        <HorizontalBarList
          title="💰 Fourchettes de prix les plus demandées"
          subtitle="Consultations et filtres budget comparés au nombre de modèles disponibles"
          items={(internal.priceBuckets || []).map((b: any) => ({
            label: b.label,
            value: b.views,
            meta: `${b.catalogCount} modèles au catalogue`,
            color: "#10b981",
          }))}
          accentColor="#10b981"
          emptyText="Les tranches de prix consultées apparaîtront au fil des visites."
        />
      </div>

      {/* Appareils + Canaux / Villes / Pays */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1rem" }}>
        {/* Répartition Appareils */}
        <div className="admin-card">
          <h3 style={{ margin: "0 0 0.25rem", fontSize: "1rem", fontWeight: 700, color: "#f9fafb" }}>
            📱 Répartition des appareils
          </h3>
          <p style={{ margin: "0 0 1.1rem", fontSize: "0.78rem", color: "#9ca3af" }}>
            Source : {ga4.connected ? "Google Analytics 4" : gsc.connected ? "Google Search Console" : "Suivi ActuMoto"}
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {rawDevices.map((dev) => {
              const pct = totalDeviceVal > 0 ? Math.round((dev.value / totalDeviceVal) * 100) : 0;
              const Icon =
                dev.label === "Mobile" ? Smartphone : dev.label === "Tablette" ? Tablet : Monitor;
              return (
                <div key={dev.label} style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <div style={{ width: 34, height: 34, borderRadius: "0.5rem", background: `${dev.color}20`, color: dev.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Icon size={17} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", marginBottom: "0.25rem" }}>
                      <span style={{ color: "#f3f4f6", fontWeight: 600 }}>{dev.label}</span>
                      <span style={{ color: "#d1d5db", fontWeight: 700 }}>{formatNum(dev.value)} ({pct}%)</span>
                    </div>
                    <div style={{ height: 7, background: "rgba(255,255,255,0.06)", borderRadius: 9999, overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: dev.color }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <HorizontalBarList
          title="🚀 Top Marques consultées"
          subtitle="Motos et pages marques les plus visitées"
          items={(internal.topBrands || []).slice(0, 7).map((b: any) => ({
            label: b.brand,
            value: b.views,
            color: "#3b82f6",
          }))}
          accentColor="#3b82f6"
          emptyText="Les visites par marque s'afficheront ici dès les prochains clics."
        />

        <HorizontalBarList
          title={ga4.connected ? "🌐 Sources de trafic (GA4)" : "🌍 Pays sur Google Search"}
          subtitle={ga4.connected ? "Origine des sessions visiteurs" : "Impressions Google par pays"}
          items={
            ga4.connected
              ? (ga4.channels || []).map((c: any) => ({
                  label: c.channel,
                  value: c.sessions,
                  meta: `${formatNum(c.users)} utilisateurs`,
                  color: "#8b5cf6",
                }))
              : (gsc.countries || []).slice(0, 7).map((c: any) => ({
                  label: c.country,
                  value: c.impressions,
                  meta: `${c.clicks} clics`,
                  color: "#8b5cf6",
                }))
          }
          accentColor="#8b5cf6"
          emptyText="Aucune donnée de provenance disponible."
        />
      </div>

      {/* Tableau 1 : Motos les plus consultées + Motos les plus mises en favoris */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: "1rem" }}>
        <div className="admin-card" style={{ overflowX: "auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.9rem" }}>
            <Bike size={18} color="#ef4444" />
            <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#f9fafb" }}>
              Motos les plus consultées ({days === 1 ? "aujourd'hui" : `${days}j`})
            </h3>
          </div>
          {!internal.topModels || internal.topModels.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2rem 1rem", color: "#6b7280", fontSize: "0.85rem" }}>
              Le classement des modèles les plus consultés s&apos;enrichira automatiquement à chaque visite de fiche moto.
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Modèle</th>
                  <th>Catégorie</th>
                  <th>Prix</th>
                  <th style={{ textAlign: "right" }}>Vues</th>
                  <th style={{ textAlign: "right" }}>Favoris</th>
                </tr>
              </thead>
              <tbody>
                {internal.topModels.map((m: any, idx: number) => (
                  <tr key={`${m.brandName}-${m.modelName}-${idx}`}>
                    <td>
                      <Link
                        href={`/marques/${encodeURIComponent(m.brandName)}/${encodeURIComponent(m.modelName)}`}
                        target="_blank"
                        style={{ color: "#f9fafb", textDecoration: "none", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.55rem" }}
                      >
                        <span style={{ color: "#9ca3af", fontSize: "0.75rem", width: "18px" }}>#{idx + 1}</span>
                        <div>
                          <div>{m.brandName} {m.modelName}</div>
                        </div>
                      </Link>
                    </td>
                    <td style={{ fontSize: "0.8rem", color: "#d1d5db" }}>{m.category}</td>
                    <td style={{ fontSize: "0.82rem", color: "#f87171", fontWeight: 700 }}>
                      {m.price ? `${formatNum(m.price)} DT` : "—"}
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 700, color: "#fff" }}>
                      {formatNum(m.views)}
                    </td>
                    <td style={{ textAlign: "right", color: "#fb7185" }}>
                      ❤️ {m.favorites}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="admin-card" style={{ overflowX: "auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.9rem" }}>
            <Heart size={18} color="#ec4899" />
            <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#f9fafb" }}>
              Motos les plus ajoutées en favoris (Clients)
            </h3>
          </div>
          {!internal.topFavoritedModels || internal.topFavoritedModels.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2rem 1rem", color: "#6b7280", fontSize: "0.85rem" }}>
              Aucun favori enregistré par les clients pour le moment.
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Modèle</th>
                  <th>Catégorie</th>
                  <th>Prix</th>
                  <th style={{ textAlign: "right" }}>Favoris</th>
                  <th style={{ textAlign: "right" }}>Avis</th>
                </tr>
              </thead>
              <tbody>
                {internal.topFavoritedModels.map((m: any, idx: number) => (
                  <tr key={m.modelId}>
                    <td>
                      <Link
                        href={`/marques/${encodeURIComponent(m.brandName)}/${encodeURIComponent(m.modelName)}`}
                        target="_blank"
                        style={{ color: "#f9fafb", textDecoration: "none", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.55rem" }}
                      >
                        <span style={{ color: "#9ca3af", fontSize: "0.75rem", width: "18px" }}>#{idx + 1}</span>
                        <span>{m.brandName} {m.modelName}</span>
                      </Link>
                    </td>
                    <td style={{ fontSize: "0.8rem", color: "#d1d5db" }}>{m.category}</td>
                    <td style={{ fontSize: "0.82rem", color: "#f87171", fontWeight: 700 }}>
                      {m.price ? `${formatNum(m.price)} DT` : "—"}
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 700, color: "#fb7185" }}>
                      ❤️ {m.favorites}
                    </td>
                    <td style={{ textAlign: "right", color: "#fbbf24" }}>
                      ⭐ {m.reviews}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Tableaux Google Search Console : Mots-clés & Top Pages */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: "1rem" }}>
        <div className="admin-card" style={{ overflowX: "auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.9rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Search size={18} color="#10b981" />
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#f9fafb" }}>
                Top Recherches Google (Search Console)
              </h3>
            </div>
            <span style={{ fontSize: "0.74rem", color: "#9ca3af" }}>{days === 1 ? "24h" : `${days} jours`}</span>
          </div>
          {!gsc.queries || gsc.queries.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2rem 1rem", color: "#6b7280", fontSize: "0.85rem" }}>
              Aucune requête disponible pour cette période.
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mot-clé recherché</th>
                  <th style={{ textAlign: "right" }}>Clics</th>
                  <th style={{ textAlign: "right" }}>Impressions</th>
                  <th style={{ textAlign: "right" }}>CTR</th>
                  <th style={{ textAlign: "right" }}>Pos.</th>
                </tr>
              </thead>
              <tbody>
                {gsc.queries.map((q: any) => {
                  const posColor =
                    q.position <= 3 ? "#34d399" : q.position <= 10 ? "#fbbf24" : "#9ca3af";
                  return (
                    <tr key={q.query}>
                      <td style={{ fontWeight: 600, color: "#f9fafb" }}>{q.query}</td>
                      <td style={{ textAlign: "right", fontWeight: 700, color: "#34d399" }}>{formatNum(q.clicks)}</td>
                      <td style={{ textAlign: "right", color: "#d1d5db" }}>{formatNum(q.impressions)}</td>
                      <td style={{ textAlign: "right", color: "#9ca3af" }}>{(q.ctr * 100).toFixed(1)}%</td>
                      <td style={{ textAlign: "right", fontWeight: 700, color: posColor }}>
                        #{q.position.toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="admin-card" style={{ overflowX: "auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.9rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Eye size={18} color="#60a5fa" />
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#f9fafb" }}>
                {ga4.connected ? "Pages les plus vues (GA4)" : "Top Pages sur Google (Search Console)"}
              </h3>
            </div>
            <span style={{ fontSize: "0.74rem", color: "#9ca3af" }}>{days === 1 ? "24h" : `${days} jours`}</span>
          </div>

          {ga4.connected && ga4.topPages?.length > 0 ? (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Page</th>
                  <th style={{ textAlign: "right" }}>Vues</th>
                  <th style={{ textAlign: "right" }}>Visiteurs</th>
                </tr>
              </thead>
              <tbody>
                {ga4.topPages.map((p: any, i: number) => (
                  <tr key={`${p.path}-${i}`}>
                    <td>
                      <a
                        href={p.path}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: "#60a5fa", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.82rem" }}
                      >
                        <span style={{ maxWidth: "260px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {p.path}
                        </span>
                        <ExternalLink size={11} />
                      </a>
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 700, color: "#fff" }}>{formatNum(p.views)}</td>
                    <td style={{ textAlign: "right", color: "#d1d5db" }}>{formatNum(p.users)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : !gsc.pages || gsc.pages.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2rem 1rem", color: "#6b7280", fontSize: "0.85rem" }}>
              Aucune page disponible pour cette période.
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Page</th>
                  <th style={{ textAlign: "right" }}>Clics</th>
                  <th style={{ textAlign: "right" }}>Impressions</th>
                  <th style={{ textAlign: "right" }}>Pos.</th>
                </tr>
              </thead>
              <tbody>
                {gsc.pages.map((p: any) => (
                  <tr key={p.page}>
                    <td>
                      <a
                        href={p.page}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: "#60a5fa", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.82rem" }}
                      >
                        <span style={{ maxWidth: "250px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {p.page}
                        </span>
                        <ExternalLink size={11} />
                      </a>
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 700, color: "#34d399" }}>{formatNum(p.clicks)}</td>
                    <td style={{ textAlign: "right", color: "#d1d5db" }}>{formatNum(p.impressions)}</td>
                    <td style={{ textAlign: "right", color: "#fbbf24", fontWeight: 700 }}>#{p.position.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Villes GA4 si disponibles */}
      {ga4.connected && ga4.cities?.length > 0 && (
        <HorizontalBarList
          title="📍 Villes les plus actives (GA4)"
          subtitle="Répartition géographique des visiteurs sur la période"
          items={ga4.cities.map((c: any) => ({
            label: c.city === "(not set)" ? "Non défini" : c.city,
            value: c.users,
            meta: `${formatNum(c.sessions)} sessions`,
            color: "#f59e0b",
          }))}
          accentColor="#f59e0b"
          emptyText="Aucune donnée géographique."
        />
      )}

      {/* Actions Rapides */}
      <div>
        <h2 style={{ color: "#d1d5db", fontSize: "1.05rem", fontWeight: 600, margin: "0 0 0.9rem" }}>Actions Rapides</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(155px, 1fr))", gap: "0.75rem" }}>
          {quickActions.map((action) => (
            <Link key={action.label} href={action.href} style={{ textDecoration: "none" }}>
              <div
                className="admin-card"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "0.6rem",
                  textAlign: "center",
                  cursor: "pointer",
                }}
              >
                <span style={{ fontSize: "1.6rem" }}>{action.icon}</span>
                <span style={{ color: "#d1d5db", fontSize: "0.84rem", fontWeight: 500, lineHeight: 1.3 }}>{action.label}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
