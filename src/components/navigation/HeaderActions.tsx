"use client";

import { ShoppingBag, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { cn } from "@/utils/cn";

type PanelId = "cart" | "profile";

const iconButtonClasses =
  "flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-300 hover:bg-primary/60";

/**
 * Cart and profile icons with placeholder popovers.
 * Replace the panel contents once cart and account features are decided.
 */
export function HeaderActions() {
  const [openPanel, setOpenPanel] = useState<PanelId | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openPanel) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setOpenPanel(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenPanel(null);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openPanel]);

  const togglePanel = (panel: PanelId) => setOpenPanel((current) => (current === panel ? null : panel));
  const closePanel = () => setOpenPanel(null);

  return (
    <div ref={containerRef} className="relative flex items-center">
      <button
        type="button"
        onClick={() => togglePanel("cart")}
        aria-label="Cart"
        aria-expanded={openPanel === "cart"}
        aria-controls="header-panel"
        className={cn(iconButtonClasses, openPanel === "cart" && "bg-primary/60")}
      >
        <ShoppingBag className="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => togglePanel("profile")}
        aria-label="Profile"
        aria-expanded={openPanel === "profile"}
        aria-controls="header-panel"
        className={cn(iconButtonClasses, openPanel === "profile" && "bg-primary/60")}
      >
        <User className="h-5 w-5" aria-hidden="true" />
      </button>

      {openPanel ? (
        <div
          id="header-panel"
          role="dialog"
          aria-label={openPanel === "cart" ? "Cart" : "Profile"}
          className="animate-fade-in absolute right-0 top-full z-50 mt-3 w-72 max-w-[calc(100vw-2.5rem)] rounded-sm border bg-background p-5"
        >
          {openPanel === "cart" ? (
            <>
              <p className="font-serif text-xl font-medium">Your cart is empty</p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                Online checkout isn&rsquo;t available yet. For wholesale orders, send us an inquiry on
                WhatsApp from any product page.
              </p>
              <Button href="/products" variant="primary" className="mt-4 w-full" onClick={closePanel}>
                Browse Products
              </Button>
            </>
          ) : (
            <>
              <p className="font-serif text-xl font-medium">Customer accounts</p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                Accounts are coming soon. In the meantime, reach out to us directly and we&rsquo;ll be glad
                to help.
              </p>
              <WhatsAppButton className="mt-4 w-full" />
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
