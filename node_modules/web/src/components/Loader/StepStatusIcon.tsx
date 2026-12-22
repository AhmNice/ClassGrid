import { Check, Loader2 } from "lucide-react";

interface StepStatusIconProps {
  /** true shows the spinner, false shows the check. */
  loading: boolean;
  /** Size of the inner icon in px (default 14). */
  size?: number;
}

/**
 * Decorative status marker. Always pair it with real text or an sr-only label,
 * because it is hidden from assistive tech.
 */
const StepStatusIcon = ({ loading, size = 14 }: StepStatusIconProps) => (
  <span
    aria-hidden="true"
    className={[
      "grid h-6 w-6 shrink-0 place-items-center rounded-full ring-1 ring-inset",
      "transition-colors duration-150 motion-reduce:transition-none",
      loading
        ? "bg-primary-soft text-primary ring-primary/20"
        : "bg-success-soft text-success ring-success/25",
    ].join(" ")}
  >
    {loading ? (
      <Loader2 size={size} className="motion-safe:animate-spin" />
    ) : (
      <Check size={size} />
    )}
  </span>
);

export default StepStatusIcon;
