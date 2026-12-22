import { Navigate } from "react-router-dom";
import PremiumLanding from "../../components/landing/PremiumLanding";
import { useAuthStore } from "../../store/auth.store";

const RootIndex = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAuthenticating = useAuthStore((s) => s.isAuthenticating);

  if (isAuthenticating) {
    return (
      <main
        role="status"
        aria-live="polite"
        className="flex min-h-dvh items-center justify-center bg-background px-space-lg"
      >
        <p className="text-sm text-on-surface-variant">
          Loading your workspace…
        </p>
      </main>
    );
  }

  if (isAuthenticated) return <Navigate to="/overview" replace />;

  return <PremiumLanding />;
};

export default RootIndex;
