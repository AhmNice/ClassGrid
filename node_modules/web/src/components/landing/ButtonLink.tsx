import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { FOCUS_RING } from "./shared";

type Variant = "primary" | "secondary" | "ghost";
type Size = "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary:
    "border border-outline-variant bg-surface text-on-surface hover:bg-surface-container",
  ghost:
    "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
};

const SIZES: Record<Size, string> = {
  md: "min-h-10 px-space-lg",
  lg: "min-h-12 px-space-xl",
};

type ButtonLinkProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
} & ({ to: string; href?: never } | { href: string; to?: never });

const ButtonLink = ({
  variant = "primary",
  size = "md",
  className = "",
  children,
  to,
  href,
}: ButtonLinkProps) => {
  const classes = `inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors motion-reduce:transition-none ${VARIANTS[variant]} ${SIZES[size]} ${FOCUS_RING} ${className}`;

  return to ? (
    <Link to={to} className={classes}>
      {children}
    </Link>
  ) : (
    <a href={href} className={classes}>
      {children}
    </a>
  );
};

export default ButtonLink;
