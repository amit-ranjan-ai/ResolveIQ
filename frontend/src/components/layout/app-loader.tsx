import { Activity, Sparkles } from "lucide-react";
import { motion } from "motion/react";

export function AppLoader() {
  return (
    <motion.div
      className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center overflow-hidden bg-background"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      role="status"
      aria-label="Loading ResolveIQ"
    >
      {/* Ambient background */}
      <div className="pointer-events-none absolute -left-32 -top-32 size-96 rounded-full bg-blue-500/15 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 size-96 rounded-full bg-violet-500/15 blur-[110px]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/10 blur-[100px]" />

      <motion.div
        className="glass-strong glass-border relative mx-4 flex w-full max-w-sm flex-col items-center overflow-hidden rounded-3xl px-8 py-12 text-center shadow-2xl shadow-primary/10"
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-16 size-48 rounded-full bg-violet-500/10 blur-3xl" />

        <motion.div
          className="relative mb-7 flex size-20 items-center justify-center rounded-3xl border border-white/20 bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-xl shadow-blue-500/25"
          animate={{ y: [0, -7, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          <Activity size={38} strokeWidth={2.2} />

          <motion.span
            className="absolute -right-2 -top-2 rounded-xl border border-white/30 bg-background p-1.5 text-primary shadow-lg"
            animate={{ rotate: [0, 15, -15, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Sparkles size={17} />
          </motion.span>
        </motion.div>

        <motion.h1
          className="relative text-3xl font-bold tracking-tight text-foreground"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          Resolve<span className="text-gradient">IQ</span>
        </motion.h1>

        <p className="relative mt-2 text-sm text-muted-foreground">
          Support intelligence. Simplified.
        </p>

        <div className="relative mt-9 h-1.5 w-56 overflow-hidden rounded-full bg-primary/10">
          <motion.div
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-violet-500"
            animate={{ scaleX: [0, 1, 0] }}
            transition={{
              duration: 1.6,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </div>

        <p className="relative mt-4 text-xs font-medium tracking-[0.18em] text-muted-foreground">
          PREPARING YOUR WORKSPACE...
        </p>
      </motion.div>
    </motion.div>
  );
}
