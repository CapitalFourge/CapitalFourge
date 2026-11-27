"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, FlaskConical, Loader2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth/AuthContext";
import { enterDemo } from "@/lib/mocks";

// El botón de demo se muestra salvo que se desactive explícitamente (NEXT_PUBLIC_DEMO_BUTTON=false).
const SHOW_DEMO_BUTTON = process.env.NEXT_PUBLIC_DEMO_BUTTON !== "false";

const trustSignals = [
  "Seguimiento consolidado de caja y posiciones",
  "Explorador de instrumentos con ejecución contextual",
  "Workspace sobrio para operar con menos ruido visual",
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { login: authLogin } = useAuth();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setLoading(true);
    try {
      await authLogin(email, password);
      toast.success("Bienvenido de nuevo.");
      router.push("/dashboard");
    } catch (err) {
      toast.error(`Error al iniciar sesión: ${err instanceof Error ? err.message : "Error desconocido"}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-dashboard px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-25" />
      <div className="pointer-events-none absolute left-[-4rem] top-24 h-64 w-64 rounded-full bg-emerald-400/16 blur-[120px]" />
      <div className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-blue-400/14 blur-[140px]" />

      <div className="relative mx-auto grid min-h-[calc(100vh-3rem)] max-w-6xl overflow-hidden rounded-xl border border-white/10 bg-slate-950/45 backdrop-blur-2xl lg:grid-cols-[1.05fr_0.95fr]">
        {/* Panel izquierdo */}
        <section className="flex flex-col justify-between border-b border-white/10 p-8 lg:border-b-0 lg:border-r lg:p-12">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/icon.png"
                alt="Capital Fourge"
                width={120}
                height={30}
                className="h-10 w-[120px] object-contain sm:h-16 sm:w-[180px]"
              />
            </Link>

            <motion.div initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55 }} className="mt-14 max-w-xl">
              <p className="eyebrow">Acceso seguro</p>
              <h1 className="mt-4 text-5xl font-semibold tracking-[-0.05em] text-white md:text-6xl">
                Aprende, practica y domina la inversión con un <span className="text-gradient">workspace sin riesgo</span>.
              </h1>
              <p className="mt-5 text-base leading-8 text-slate-300">
                Inicia sesión para continuar en un entorno diseñado para seguimiento patrimonial, lectura táctica y ejecución con menos fricción visual.
              </p>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.1 }} className="grid gap-4">
              {trustSignals.map((signal) => (
                <div key={signal} className="panel-muted flex items-center gap-4 px-5 py-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-300/10 text-emerald-200">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <p className="text-sm text-slate-300">{signal}</p>
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Panel derecho - Formulario */}
        <section className="flex items-center p-6 sm:p-8 lg:p-12">
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55, delay: 0.12 }} className="w-full">
            <div className="panel mx-auto max-w-md p-7 sm:p-8">
              <div>
                <p className="eyebrow">Inicio de sesión</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-white">Continúa a tu terminal.</h2>
                <p className="mt-3 text-sm leading-7 text-slate-400">
                  Usa tus credenciales para abrir el workspace financiero.
                </p>
              </div>

              <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">Correo</label>
                  <Input
                    type="email"
                    placeholder="analista@firma.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-14 rounded-2xl border-white/10 bg-white/[0.04] px-4 text-white placeholder:text-slate-500"
                    required
                    autoComplete="email"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">Contraseña</label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-14 rounded-2xl border-white/10 bg-white/[0.04] px-4 text-white placeholder:text-slate-500"
                    required
                    autoComplete="current-password"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="h-11 w-full rounded-lg bg-[var(--brand)] text-sm font-semibold text-[var(--brand-ink)] hover:brightness-110"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ingresar"}
                </Button>
              </form>

              {SHOW_DEMO_BUTTON && (
                <>
                  <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.12em] text-slate-500">
                    <span className="h-px flex-1 bg-white/10" /> o <span className="h-px flex-1 bg-white/10" />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      enterDemo();
                      // Recarga completa: Apollo se vuelve a crear apuntando a los datos simulados.
                      window.location.assign("/dashboard");
                    }}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/12 bg-white/[0.03] text-sm font-medium text-slate-200 transition hover:bg-white/[0.06]"
                  >
                    <FlaskConical className="h-4 w-4 text-amber-300" />
                    Probar la demo sin registrarme
                  </button>
                  <p className="mt-2 text-center text-[11px] text-slate-500">Datos simulados guardados solo en este navegador.</p>
                </>
              )}

              <div className="mt-6 flex items-center justify-between text-sm text-slate-400">
                <span>No tienes cuenta aún?</span>
                <Link href="/register" className="inline-flex items-center gap-2 font-medium text-white transition hover:text-emerald-200">
                  Crear cuenta
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </motion.div>
        </section>
      </div>
    </main>
  );
}
