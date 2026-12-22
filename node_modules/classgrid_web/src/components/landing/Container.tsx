import type { ReactNode } from "react";

interface ContainerProps {
  children: ReactNode;
  className?: string;
}

const Container = ({ children, className = "" }: ContainerProps) => (
  <div
    className={`mx-auto w-full max-w-7xl px-space-lg sm:px-space-xl lg:px-10 ${className}`}
  >
    {children}
  </div>
);

export default Container;
