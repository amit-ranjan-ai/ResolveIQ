import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { AnimatePresence } from "motion/react";

import { AppLayout } from "@/components/layout/app-layout";
import { AppLoader } from "@/components/layout/app-loader";
import { useAuth } from "@/contexts/use-auth";

const LoginPage = lazy(() =>
  import("@/pages/login").then((module) => ({
    default: module.LoginPage,
  })),
);

const Dashboard = lazy(() =>
  import("@/pages/dashboard").then((module) => ({
    default: module.Dashboard,
  })),
);

const Tickets = lazy(() =>
  import("@/pages/tickets").then((module) => ({
    default: module.Tickets,
  })),
);

const KnowledgeBase = lazy(() =>
  import("@/pages/knowledge-base").then((module) => ({
    default: module.KnowledgeBase,
  })),
);

const UsersPage = lazy(() =>
  import("@/pages/users").then((module) => ({
    default: module.UsersPage,
  })),
);

const Reports = lazy(() =>
  import("@/pages/reports").then((module) => ({
    default: module.Reports,
  })),
);

const SettingsPage = lazy(() =>
  import("@/pages/settings").then((module) => ({
    default: module.SettingsPage,
  })),
);

function App() {
  const { isLoading, isAuthenticated } = useAuth();
  const [showIntro, setShowIntro] = useState(true);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setShowIntro(false);
    }, 1400);

    return () => window.clearTimeout(timeout);
  }, []);

  if (isLoading || showIntro) {
    return (
      <AnimatePresence>
        <AppLoader key="app-loader" />
      </AnimatePresence>
    );
  }

  return (
    <Suspense
      fallback={
        <AnimatePresence>
          <AppLoader key="route-loader" />
        </AnimatePresence>
      }
    >
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/*"
          element={
            isAuthenticated ? (
              <AppLayout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/tickets" element={<Tickets />} />
                  <Route path="/knowledge-base" element={<KnowledgeBase />} />
                  <Route path="/users" element={<UsersPage />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AppLayout>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </Suspense>
  );
}

export default App;
