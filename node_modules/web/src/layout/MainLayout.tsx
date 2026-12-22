import React from "react";
import { SidebarProvider } from "../context/SidebarContext";
import Breadcrumbs from "../components/Breadcrumbs";
import Header from "../components/Header";
import Sidebar from "../components/sidebar/Sidebar.tsx";

interface MainLayoutProps {
  children: React.ReactNode;
}
const MainLayout = ({ children }: MainLayoutProps) => {
  return (
    <SidebarProvider>
      <div className="flex h-dvh overflow-hidden bg-background">
        <Sidebar />

        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <Header />
          <Breadcrumbs />

          <div
            role="region"
            aria-label="Main content"
            tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto pb-8 custom-scrollbar"
          >
            {/* Centered, padded content wrapper lives inside the scroll root. */}
            <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-6 xl:px-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default MainLayout;
