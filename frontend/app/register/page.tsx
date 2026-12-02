"use client";

import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ByFourge } from "@/components/brand/by-fourge";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n/provider";

export default function RegisterPage() {
  const A = useT().auth;
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Get the API base URL from environment variable
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      toast.error(A.weakPassword, {
        description: A.weakPasswordBody,
      });
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${apiBaseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });

      if (response.ok) {
        toast.success(A.created);
        router.push("/login");
      } else {
        const errorData = await response.json().catch(() => ({}));
        toast.error(errorData.message || A.createError);
      }
    } catch {
      toast.error(A.connectionError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-dashboard px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-25" />
      <div className="pointer-events-none absolute right-[-4rem] top-24 h-64 w-64 rounded-full bg-emerald-400/16 blur-[120px]" />
      <div className="pointer-events-none absolute left-0 top-0 h-72 w-72 rounded-full bg-blue-400/14 blur-[140px]" />

      <div className="relative mx-auto grid min-h-[min(calc(100vh-3rem),56rem)] max-w-6xl overflow-hidden rounded-xl border border-white/10 bg-slate-950/45 backdrop-blur-2xl lg:grid-cols-[0.92fr_1.08fr]">
        <section className="flex items-center border-b border-white/10 p-6 sm:p-8 lg:border-b-0 lg:border-r lg:p-12">
          <motion.div initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55 }} className="w-full">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex flex-col items-start gap-2">
                <Logo size="lg" />
                <ByFourge size={10} />
              </span>
            </Link>

            <p className="eyebrow mt-12">{A.registerEyebrow}</p>
            <h1 className="mt-4 text-5xl font-semibold tracking-[-0.05em] text-white md:text-6xl">
              {A.registerHeroA} <span className="text-gradient">{A.registerHeroB}</span>.
            </h1>
               <p className="mt-5 max-w-xl text-base leading-8 text-slate-300">
                             {A.registerHeroBody}
                             </p>

            <div className="mt-10 grid gap-4">
              {A.requirements.map((item) => (
                <div key={item} className="panel-muted flex items-center gap-4 px-5 py-4">
                  <CheckCircle2 className="h-5 w-5 text-emerald-200" />
                  <p className="text-sm text-slate-300">{item}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </section>

        <section className="flex items-center p-6 sm:p-8 lg:p-12">
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="w-full"
          >
            <div className="panel mx-auto max-w-xl p-7 sm:p-8">
              <div>
                <p className="eyebrow">{A.registerKicker}</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-white">{A.registerTitle}</h2>
                <p className="mt-3 text-sm leading-7 text-slate-400">
                  {A.registerBody}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">{A.username}</label>
                    <Input
                      placeholder={A.usernamePlaceholder}
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      className="h-14 rounded-2xl border-white/10 bg-white/[0.04] px-4 text-white placeholder:text-slate-500"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">{A.email}</label>
                    <Input
                      type="email"
                      placeholder={A.emailPlaceholder}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="h-14 rounded-2xl border-white/10 bg-white/[0.04] px-4 text-white placeholder:text-slate-500"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">{A.password}</label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-14 rounded-2xl border-white/10 bg-white/[0.04] px-4 text-white placeholder:text-slate-500"
                    required
                  />
                  <p className="text-xs leading-6 text-slate-500">
                    {A.passwordHint}
                  </p>
                </div>

                {/* Autorización previa y expresa para tratar datos personales (Ley 1581 de 2012, art. 9) */}
                <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-300">
                  <input
                    type="checkbox"
                    name="consent"
                    required
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--brand)]"
                  />
                  <span>
                    {A.consentBefore}
                    <Link href="/terms" target="_blank" className="text-white underline underline-offset-2 hover:text-emerald-200">
                      {A.consentTerms}
                    </Link>
                    {A.consentMiddle}
                    <Link href="/privacy" target="_blank" className="text-white underline underline-offset-2 hover:text-emerald-200">
                      {A.consentPrivacy}
                    </Link>
                    {A.consentAfter}
                  </span>
                </label>

                <Button
                  disabled={loading}
                  className="h-14 w-full rounded-2xl bg-emerald-300 text-sm font-semibold text-slate-950 hover:bg-emerald-200"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : A.registerButton}
                </Button>
              </form>

              <div className="mt-6 flex items-center justify-between text-sm text-slate-400">
                <span>{A.haveAccount}</span>
                <Link href="/login" className="inline-flex items-center gap-2 font-medium text-white transition hover:text-emerald-200">
                  {A.goLogin}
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
