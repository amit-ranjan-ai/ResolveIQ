import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  LockKeyhole,
  CheckCircle2,
} from "lucide-react";
import { motion } from "motion/react";

import { useAuth } from "@/contexts/use-auth";

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      navigate("/", { replace: true });
    } catch (error) {
      const detail = axios.isAxiosError(error)
        ? error.response?.data?.detail
        : null;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#f5f7ff] px-4 py-10">
      {/* Animated background gradients */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-40 size-[550px] animate-[float_16s_ease-in-out_infinite] rounded-full bg-blue-400/20 blur-[120px]" />
        <div className="absolute -right-40 top-0 size-[550px] animate-[float_13s_ease-in-out_infinite_reverse] rounded-full bg-violet-400/20 blur-[130px]" />
        <div className="absolute -bottom-48 left-1/4 size-[500px] animate-[float_18s_ease-in-out_infinite] rounded-full bg-cyan-300/20 blur-[120px]" />

        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(245,247,255,0.5)_100%)]" />
      </div>

      {/* Decorative animated rings */}
      <div className="pointer-events-none absolute left-[8%] top-[15%] hidden size-24 animate-[float_12s_ease-in-out_infinite] rounded-3xl border border-white/60 bg-white/20 shadow-xl shadow-blue-200/20 backdrop-blur-md lg:block">
        <div className="absolute inset-3 rounded-2xl border border-blue-200/40" />
      </div>

      <div className="pointer-events-none absolute bottom-[15%] right-[9%] hidden size-20 animate-[float_15s_ease-in-out_infinite_reverse] rounded-full border border-white/70 bg-white/30 shadow-xl shadow-violet-200/20 backdrop-blur-md lg:block">
        <div className="absolute inset-4 rounded-full bg-gradient-to-br from-blue-300/30 to-violet-300/30" />
      </div>

      <motion.div
        className="relative w-full max-w-md"
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: "easeOut" }}
      >
        {/* Brand */}
        <div className="mb-8 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.7, rotate: -12 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="relative mx-auto mb-5 flex size-[68px] items-center justify-center rounded-[22px] bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white shadow-xl shadow-blue-500/30"
          >
            <div className="absolute inset-0 rounded-[22px] bg-gradient-to-br from-white/25 to-transparent" />
            <Activity className="relative size-9" />

            <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border-2 border-[#f5f7ff] bg-emerald-400">
              <span className="size-1.5 rounded-full bg-white" />
            </span>
          </motion.div>

          <h1 className="bg-gradient-to-r from-slate-950 via-blue-900 to-violet-800 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
            ResolveIQ
          </h1>

          <p className="mt-2 text-sm font-medium text-slate-500">
            Support intelligence. Simplified.
          </p>

          <div className="mt-4 flex items-center justify-center gap-2">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-blue-300" />
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-blue-600">
              Intelligent operations platform
            </span>
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-violet-300" />
          </div>
        </div>

        {/* Login glass card */}
        <div className="relative overflow-hidden rounded-[28px] border border-white/90 bg-white/65 p-7 shadow-[0_25px_80px_-20px_rgba(59,87,150,0.22)] backdrop-blur-2xl sm:p-9">
          {/* Top gradient accent */}
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500" />

          <div className="pointer-events-none absolute -right-24 -top-24 size-56 rounded-full bg-blue-400/10 blur-[70px]" />

          <div className="relative mb-8">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/80 px-3 py-1.5">
              <Sparkles className="size-3.5 text-blue-600" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                Secure workspace access
              </span>
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Welcome back
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Sign in to access your ResolveIQ workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="relative space-y-5">
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-xs font-bold tracking-wide text-slate-700"
              >
                Email address
              </label>

              <div className="group relative">
                <Activity className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-600" />

                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  className="h-12 w-full rounded-xl border border-slate-200/80 bg-white/65 pl-11 pr-4 text-sm font-medium text-slate-900 shadow-sm shadow-slate-200/20 outline-none transition-all duration-200 placeholder:font-normal placeholder:text-slate-400 hover:border-blue-200 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-xs font-bold tracking-wide text-slate-700"
                >
                  Password
                </label>

                <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
                  <LockKeyhole className="size-3" />
                  Protected
                </span>
              </div>

              <div className="group relative">
                <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-600" />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="h-12 w-full rounded-xl border border-slate-200/80 bg-white/65 pl-11 pr-12 text-sm font-medium text-slate-900 shadow-sm shadow-slate-200/20 outline-none transition-all duration-200 placeholder:font-normal placeholder:text-slate-400 hover:border-blue-200 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <motion.div
                role="alert"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-2.5 rounded-xl border border-rose-200/80 bg-rose-50/80 px-4 py-3 text-sm text-rose-700"
              >
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </motion.div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-4 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />

              <span className="relative flex items-center gap-2">
                {isSubmitting ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in to workspace
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </>
                )}
              </span>
            </button>
          </form>

          {/* Security footer */}
          <div className="relative mt-7 flex items-center justify-center gap-2 border-t border-slate-200/60 pt-6 text-xs text-slate-400">
            <ShieldCheck className="size-4 text-emerald-500" />
            Secure authentication powered by ResolveIQ
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-[10px] text-slate-400">
            <CheckCircle2 className="size-3 text-emerald-500" />
            Your workspace connection is protected
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          © 2026 ResolveIQ. All rights reserved.
        </p>

        <p className="mt-2 text-center text-[10px] text-slate-400/80">
          Built for modern IT service operations
        </p>
      </motion.div>
    </div>
  );
}
