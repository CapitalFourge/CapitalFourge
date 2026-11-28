"use client";

import React, { useState } from "react";
import { gql, useMutation, useQuery } from "@apollo/client";
import { Check, Download, Eye, EyeOff, FileText, Globe2, Loader2, MessageSquare, RefreshCw, Shield, User, Wrench } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

const ME_QUERY = gql`
  query GetMe {
    me {
      id
      username
      email
      language
      createdAt
    }
    portfolios {
      id
      name
    }
    myFeedbacks {
      id
      category
      message
      createdAt
      read
    }
  }
`;

const UPDATE_PROFILE = gql`
  mutation UpdateProfile($username: String, $email: String, $language: String) {
    updateProfile(username: $username, email: $email, language: $language) {
      id
      username
      email
      language
    }
  }
`;

// El esquema del backend define changePassword(currentPassword, newPassword).
// (Antes se enviaba oldPassword y el backend rechazaba la operación.)
const CHANGE_PASSWORD = gql`
  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {
    changePassword(currentPassword: $currentPassword, newPassword: $newPassword)
  }
`;

const REPAIR_BALANCE = gql`
  mutation RepairMyBalance {
    repairMyBalance
  }
`;

const SUBMIT_FEEDBACK = gql`
  mutation SubmitFeedback($category: FeedbackCategory!, $message: String!) {
    submitFeedback(category: $category, message: $message) {
      id
      category
      message
      createdAt
      read
    }
  }
`;

type FeedbackCategoryInput = "QUEJA" | "RECLAMO" | "SUGERENCIA" | "OTRO";
const FEEDBACK_CATEGORIES: Record<FeedbackCategoryInput, string> = { SUGERENCIA: "Sugerencia", QUEJA: "Queja", RECLAMO: "Reclamo", OTRO: "Otro" };

type SectionKey = "profile" | "security" | "reports" | "feedback";
const SECTIONS: { id: SectionKey; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "profile", label: "Perfil", hint: "Nombre, correo e idioma", icon: User },
  { id: "security", label: "Seguridad", hint: "Contraseña", icon: Shield },
  { id: "reports", label: "Reportes y datos", hint: "PDF y sincronización", icon: FileText },
  { id: "feedback", label: "Comentarios", hint: "Cuéntanos qué mejorar", icon: MessageSquare },
];

interface Me {
  id: string;
  username: string;
  email: string;
  language: string;
  createdAt?: string | null;
}

const inputCls =
  "h-10 w-full rounded-lg border border-white/10 bg-[var(--ink-0)] px-3 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-[var(--brand)]/60 focus:ring-2 focus:ring-[var(--brand)]/20";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-300">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}

function SectionCard({ title, description, children, footer }: { title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <section className="panel overflow-hidden">
      <div className="border-b border-white/[0.06] px-6 py-5">
        <h2 className="text-base font-semibold text-white">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-400">{description}</p>}
      </div>
      <div className="px-6 py-6">{children}</div>
      {footer && <div className="flex justify-end border-t border-white/[0.06] bg-white/[0.015] px-6 py-4">{footer}</div>}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Perfil (el formulario se monta con los datos ya cargados: así no aparece vacío)
// ---------------------------------------------------------------------------
function ProfileSection({ me }: { me: Me }) {
  const [username, setUsername] = useState(me.username);
  const [email, setEmail] = useState(me.email);
  const [updateProfile, { loading }] = useMutation(UPDATE_PROFILE, { refetchQueries: ["GetMe"] });
  const dirty = username !== me.username || email !== me.email;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({ variables: { username: username.trim(), email: email.trim(), language: "es" } });
      toast.success("Perfil actualizado");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit}>
        <SectionCard
          title="Información personal"
          description="Así te ven los demás en el ranking público."
          footer={
            <button type="submit" disabled={!dirty || loading} className="btn-primary h-9 disabled:cursor-not-allowed disabled:opacity-40">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Guardar cambios
            </button>
          }
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nombre de usuario" hint="Visible en tus portafolios públicos.">
              <input className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={3} />
            </Field>
            <Field label="Correo" hint="Lo usamos para iniciar sesión.">
              <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </Field>
          </div>
        </SectionCard>
      </form>

      <SectionCard title="Idioma" description="Idioma de la interfaz y de los mensajes del sistema.">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-lg border border-[var(--brand)]/50 bg-[var(--brand)]/[0.06] p-4">
            <Globe2 className="h-5 w-5 text-[var(--brand)]" />
            <div className="flex-1">
              <p className="text-sm font-medium text-white">Español</p>
              <p className="text-xs text-slate-400">Idioma actual</p>
            </div>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand)] text-[var(--brand-ink)]">
              <Check className="h-3 w-3" />
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-white/10 p-4 opacity-60" aria-disabled="true">
            <Globe2 className="h-5 w-5 text-slate-500" />
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-300">English</p>
              <p className="text-xs text-slate-500">La interfaz aún no está traducida</p>
            </div>
            <span className="chip">Próximamente</span>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Seguridad
// ---------------------------------------------------------------------------
function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s);
}
const STRENGTH = [
  { label: "Muy débil", color: "bg-rose-400" },
  { label: "Débil", color: "bg-rose-400" },
  { label: "Aceptable", color: "bg-amber-300" },
  { label: "Buena", color: "bg-green-400" },
  { label: "Fuerte", color: "bg-green-400" },
];

function SecuritySection() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [changePassword, { loading }] = useMutation(CHANGE_PASSWORD);
  const score = strength(next);
  const mismatch = confirm.length > 0 && confirm !== next;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8) return toast.error("La nueva contraseña debe tener al menos 8 caracteres");
    if (next !== confirm) return toast.error("Las contraseñas no coinciden");
    try {
      await changePassword({ variables: { currentPassword: current, newPassword: next } });
      toast.success("Contraseña actualizada");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const type = show ? "text" : "password";
  return (
    <form onSubmit={submit}>
      <SectionCard
        title="Cambiar contraseña"
        description="Usa al menos 8 caracteres combinando letras, números y símbolos."
        footer={
          <button type="submit" disabled={loading || !current || !next || mismatch} className="btn-primary h-9 disabled:cursor-not-allowed disabled:opacity-40">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
            Actualizar contraseña
          </button>
        }
      >
        <div className="grid max-w-xl gap-5">
          <Field label="Contraseña actual">
            <input className={inputCls} type={type} value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
          </Field>
          <Field label="Nueva contraseña">
            <div className="relative">
              <input className={cn(inputCls, "pr-10")} type={type} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" required />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-200" aria-label={show ? "Ocultar contraseñas" : "Mostrar contraseñas"}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {next && (
              <div className="mt-2 flex items-center gap-3">
                <div className="flex flex-1 gap-1">
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors", i < score ? STRENGTH[score].color : "bg-white/[0.08]")} />
                  ))}
                </div>
                <span className="text-[11px] text-slate-400">{STRENGTH[score].label}</span>
              </div>
            )}
          </Field>
          <Field label="Confirmar nueva contraseña" hint={mismatch ? "No coincide con la nueva contraseña." : undefined}>
            <input className={cn(inputCls, mismatch && "border-rose-400/60")} type={type} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
          </Field>
        </div>
      </SectionCard>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Reportes y datos
// ---------------------------------------------------------------------------
function ReportsSection({ portfolios }: { portfolios: { id: string; name: string }[] }) {
  const [downloading, setDownloading] = useState<string | null>(null);
  const [repairBalance, { loading: repairing }] = useMutation(REPAIR_BALANCE, { refetchQueries: ["GetMe", "GetDashboardData", "GetPortfolios"] });

  const download = async (id: string, name: string) => {
    setDownloading(id);
    try {
      const token = localStorage.getItem("access_token");
      const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
      const res = await fetch(`${base}/api/reports/portfolio/${id}`, { headers: { Authorization: token ? `Bearer ${token}` : "" } });
      if (!res.ok) throw new Error("No se pudo generar el reporte");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Reporte_${name.replace(/\s+/g, "_")}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Reporte de ${name} descargado`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionCard title="Reportes en PDF" description="Posiciones, movimientos y rendimiento de cada portafolio.">
        {portfolios.length === 0 ? (
          <p className="text-sm text-slate-500">Crea un portafolio para poder exportar su reporte.</p>
        ) : (
          <ul className="divide-y divide-white/[0.05] overflow-hidden rounded-lg border border-white/[0.07]">
            {portfolios.map((p) => (
              <li key={p.id} className="flex items-center gap-4 px-4 py-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04] text-slate-400">
                  <FileText className="h-4 w-4" />
                </span>
                <span className="flex-1 truncate text-sm font-medium text-white">{p.name}</span>
                <button type="button" onClick={() => download(p.id, p.name)} disabled={downloading === p.id} className="btn-secondary h-8 px-3 text-xs">
                  {downloading === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  Descargar
                </button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard title="Sincronizar balance" description="Recalcula tu billetera a partir del historial si ves cifras que no cuadran.">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="flex items-center gap-2 text-sm text-slate-400">
            <Wrench className="h-4 w-4 text-slate-500" /> No cambia tus posiciones ni tus portafolios.
          </p>
          <button
            type="button"
            disabled={repairing}
            onClick={async () => {
              try {
                await repairBalance();
                toast.success("Balance sincronizado");
              } catch (err) {
                toast.error((err as Error).message);
              }
            }}
            className="btn-secondary h-9"
          >
            {repairing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Sincronizar ahora
          </button>
        </div>
      </SectionCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Comentarios
// ---------------------------------------------------------------------------
interface Feedback {
  id: string;
  category: FeedbackCategoryInput;
  message: string;
  createdAt: string;
  read: boolean;
}

function FeedbackSection({ feedbacks }: { feedbacks: Feedback[] }) {
  const [category, setCategory] = useState<FeedbackCategoryInput>("SUGERENCIA");
  const [message, setMessage] = useState("");
  const [submit, { loading }] = useMutation(SUBMIT_FEEDBACK, { refetchQueries: ["GetMe"] });
  const max = 1000;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return toast.error("Escribe tu mensaje antes de enviarlo");
    try {
      await submit({ variables: { category, message: message.trim() } });
      toast.success("¡Gracias! Recibimos tu comentario");
      setMessage("");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit}>
        <SectionCard
          title="Envíanos un comentario"
          description="Leemos todo. Las sugerencias más pedidas entran en las próximas versiones."
          footer={
            <button type="submit" disabled={loading || !message.trim()} className="btn-primary h-9 disabled:cursor-not-allowed disabled:opacity-40">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
              Enviar comentario
            </button>
          }
        >
          <div className="space-y-5">
            <div>
              <span className="text-xs font-medium text-slate-300">Categoría</span>
              <div className="segmented mt-1.5" role="radiogroup" aria-label="Categoría">
                {(Object.keys(FEEDBACK_CATEGORIES) as FeedbackCategoryInput[]).map((c) => (
                  <button key={c} type="button" role="radio" aria-checked={category === c} data-active={category === c} onClick={() => setCategory(c)}>
                    {FEEDBACK_CATEGORIES[c]}
                  </button>
                ))}
              </div>
            </div>
            <Field label="Tu mensaje">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, max))}
                rows={5}
                placeholder="Cuéntanos con detalle qué pasó o qué te gustaría ver…"
                className={cn(inputCls, "h-auto resize-y py-2.5")}
              />
              <span className="mt-1 block text-right text-[11px] text-slate-500">
                {message.length}/{max}
              </span>
            </Field>
          </div>
        </SectionCard>
      </form>

      <SectionCard title="Tus comentarios anteriores">
        {feedbacks.length === 0 ? (
          <p className="text-sm text-slate-500">Aún no has enviado comentarios.</p>
        ) : (
          <ul className="space-y-3">
            {[...feedbacks].reverse().map((f) => (
              <li key={f.id} className="rounded-lg border border-white/[0.07] bg-[var(--ink-0)] p-4">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="chip">{FEEDBACK_CATEGORIES[f.category] ?? f.category}</span>
                  <span className="text-slate-500">{new Date(f.createdAt).toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" })}</span>
                  <span className={cn("ml-auto font-medium", f.read ? "text-green-400" : "text-slate-500")}>{f.read ? "Leído por el equipo" : "Pendiente de lectura"}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{f.message}</p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
export default function SettingsPage() {
  const [active, setActive] = useState<SectionKey>("profile");
  const { data, loading, error } = useQuery(ME_QUERY, { fetchPolicy: "cache-and-network" });
  const me = data?.me as Me | undefined;

  const since = me?.createdAt ? new Date(me.createdAt).toLocaleDateString("es-CO", { month: "long", year: "numeric" }) : null;

  if (loading && !data) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="skeleton h-24" />
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <div className="skeleton h-64" />
          <div className="skeleton h-80" />
        </div>
      </div>
    );
  }

  if (error || !me) {
    return (
      <div className="panel border-rose-400/20 p-8">
        <h2 className="text-lg font-semibold text-rose-200">No fue posible cargar la configuración</h2>
        <p className="mt-2 text-sm text-rose-100/70">{error?.message ?? "Inténtalo de nuevo en unos segundos."}</p>
      </div>
    );
  }

  const initials = me.username.slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6">
      {/* Cabecera con la cuenta */}
      <header className="relative overflow-hidden rounded-xl border border-white/[0.07] bg-[var(--ink-1)] p-6">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(closest-side,rgba(217,180,90,0.16),transparent)]" />
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand-hi)] to-[var(--brand-lo)] text-lg font-semibold text-[var(--brand-ink)] shadow-[0_8px_30px_-8px_rgba(217,180,90,0.6)]">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight text-white">Configuración</h1>
            <p className="mt-0.5 truncate text-sm text-slate-400">
              {me.username} · {me.email}
              {since && <span className="text-slate-500"> · miembro desde {since}</span>}
            </p>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav className="flex gap-2 overflow-x-auto scrollbar-subtle lg:flex-col lg:overflow-visible" aria-label="Secciones de configuración">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const isActive = active === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActive(s.id)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "group relative flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                  isActive ? "bg-white/[0.06] text-white" : "text-slate-400 hover:bg-white/[0.03] hover:text-slate-100"
                )}
              >
                {isActive && <span className="absolute inset-y-2 left-0 hidden w-0.5 rounded-full bg-[var(--brand)] lg:block" />}
                <Icon className={cn("h-4 w-4", isActive ? "text-[var(--brand)]" : "text-slate-500")} />
                <span>
                  <span className="block text-sm font-medium">{s.label}</span>
                  <span className="hidden text-[11px] text-slate-500 lg:block">{s.hint}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">
          {active === "profile" && <ProfileSection key={me.id + me.username + me.email} me={me} />}
          {active === "security" && <SecuritySection />}
          {active === "reports" && <ReportsSection portfolios={data?.portfolios ?? []} />}
          {active === "feedback" && <FeedbackSection feedbacks={data?.myFeedbacks ?? []} />}
        </div>
      </div>
    </div>
  );
}
