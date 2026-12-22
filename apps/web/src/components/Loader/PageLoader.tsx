import { Loader2 } from "lucide-react";

export default function PageLoader() {
  return (
    <div role="status" aria-live="polite" className="w-full">
      <div className="progress-line" aria-hidden="true" />

      <div className="fade-in-delayed flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6">
        <Loader2
          className="h-5 w-5 animate-spin text-primary motion-reduce:animate-none"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-text-secondary">
          Loading your workspace
        </p>
      </div>
    </div>
  );
}
