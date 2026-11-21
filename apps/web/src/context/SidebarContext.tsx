import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

interface SidebarContextType {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  closeSidebar: () => void;
  openSidebar: () => void;
  isMobile: boolean;
  isLocked: boolean;
  forceCollapsed: (locked: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

const getIsMobile = () =>
    typeof window !== "undefined" && window.innerWidth < 1024;

export const SidebarProvider = ({ children }: { children: React.ReactNode }) => {
  const [isMobile, setIsMobile] = useState(getIsMobile);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => !getIsMobile());
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile((prevMobile) => {
        if (mobile !== prevMobile) {
          setIsSidebarOpen(!mobile);
        }
        return mobile;
      });
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Stable identities — critical so consumers' useEffect deps don't refire.
  const toggleSidebar = useCallback(
      () => setIsSidebarOpen((open) => !open),
      [],
  );
  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);
  const openSidebar = useCallback(() => setIsSidebarOpen(true), []);
  const forceCollapsed = useCallback((locked: boolean) => {
    setIsLocked(locked);
    if (locked) setIsSidebarOpen(false);
  }, []);

  return (
      <SidebarContext.Provider
          value={{
            isSidebarOpen,
            toggleSidebar,
            closeSidebar,
            openSidebar,
            isMobile,
            isLocked,
            forceCollapsed,
          }}
      >
        {children}
      </SidebarContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (context === undefined) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
};