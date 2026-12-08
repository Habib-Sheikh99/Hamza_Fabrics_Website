"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { DesktopNav } from "@/components/navigation/DesktopNav";
import { HeaderActions } from "@/components/navigation/HeaderActions";
import { MobileSidebar } from "@/components/navigation/MobileSidebar";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/shared/Logo";
import { mainNavigation } from "@/config/navigation";

const SIDEBAR_ID = "mobile-sidebar";

export function Header() {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);

  // Return focus to the menu button after the sidebar closes.
  useEffect(() => {
    if (wasOpenRef.current && !isSidebarOpen) {
      menuButtonRef.current?.focus();
    }
    wasOpenRef.current = isSidebarOpen;
  }, [isSidebarOpen]);

  // Close the sidebar if the viewport grows to the desktop layout.
  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsSidebarOpen(false);
      }
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
        <Container className="flex h-16 items-center justify-between gap-4 lg:h-20">
          <Logo />
          <DesktopNav items={mainNavigation} pathname={pathname} />

          <div className="flex items-center gap-1">
            <HeaderActions />
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open menu"
              aria-expanded={isSidebarOpen}
              aria-controls={SIDEBAR_ID}
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-300 hover:bg-primary/60 lg:hidden"
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </Container>
      </header>

      {/* Rendered outside <header> so its fixed positioning isn't affected by the header's backdrop blur. */}
      <MobileSidebar
        id={SIDEBAR_ID}
        isOpen={isSidebarOpen}
        items={mainNavigation}
        pathname={pathname}
        onClose={closeSidebar}
      />
    </>
  );
}
