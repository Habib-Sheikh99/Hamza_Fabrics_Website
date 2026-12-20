"use client";

import { ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { Button } from "@/components/ui/Button";
import { logoutAction } from "@/features/auth/actions";
import { getCartCountAction } from "@/features/cart/actions";
import { CART_CHANGED_EVENT, readGuestCart } from "@/features/cart/guestCart";
import { syncGuestCart } from "@/features/cart/cartSync";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/utils/cn";

type PanelId = "cart" | "profile";

interface AccountInfo {
  name: string;
  isAdmin: boolean;
}

const iconButtonClasses =
  "relative flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-300 hover:bg-primary/60";

const linkClasses =
  "block rounded-sm px-3 py-2 text-sm transition-colors duration-200 hover:bg-primary/60";

/** Cart and account icons with popovers. UI hints only: every action is authorised on the server. */
export function HeaderActions() {
  const [openPanel, setOpenPanel] = useState<PanelId | null>(null);
  const [account, setAccount] = useState<AccountInfo | null | undefined>(undefined);
  const [cartCount, setCartCount] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const refreshCount = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    try {
      const result = await getCartCountAction();
      if (result.authenticated) {
        setCartCount(result.count);
      } else {
        setCartCount(readGuestCart().reduce((total, item) => total + item.quantity, 0));
      }
    } catch {
      setCartCount(readGuestCart().reduce((total, item) => total + item.quantity, 0));
    }
  }, []);

  // Load the signed-in user, merge any guest cart after login, and keep the badge fresh.
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setAccount(null);
      return;
    }

    const supabase = createClient();
    let cancelled = false;

    async function loadAccount() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (cancelled) return;

      if (!user) {
        setAccount(null);
        await refreshCount();
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .maybeSingle();
      if (cancelled) return;

      setAccount({
        name: (profile?.full_name as string | undefined) || user.email || "My account",
        isAdmin: profile?.role === "admin",
      });

      await syncGuestCart();
      await refreshCount();
    }

    void loadAccount();

    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        void loadAccount();
      }
    });

    const onCartChanged = () => void refreshCount();
    window.addEventListener(CART_CHANGED_EVENT, onCartChanged);

    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
      window.removeEventListener(CART_CHANGED_EVENT, onCartChanged);
    };
  }, [refreshCount]);

  useEffect(() => {
    if (!openPanel) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setOpenPanel(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenPanel(null);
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
        aria-label={cartCount > 0 ? `Cart, ${cartCount} suits` : "Cart"}
        aria-expanded={openPanel === "cart"}
        aria-controls="header-panel"
        className={cn(iconButtonClasses, openPanel === "cart" && "bg-primary/60")}
      >
        <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        {cartCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-dark px-1 text-[11px] font-medium text-white">
            {cartCount > 99 ? "99+" : cartCount}
          </span>
        ) : null}
      </button>

      <button
        type="button"
        onClick={() => togglePanel("profile")}
        aria-label="Account"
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
          aria-label={openPanel === "cart" ? "Cart" : "Account"}
          className="animate-fade-in absolute right-0 top-full z-50 mt-3 w-72 max-w-[calc(100vw-2.5rem)] rounded-sm border bg-surface p-5"
        >
          {openPanel === "cart" ? (
            <>
              <p className="font-serif text-xl font-medium">
                {cartCount > 0 ? `${cartCount} suit${cartCount === 1 ? "" : "s"} in your cart` : "Your cart is empty"}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                {cartCount > 0
                  ? "Review your items and check out when you're ready."
                  : "Browse our fabrics and add suits to your cart."}
              </p>
              <Button
                href={cartCount > 0 ? "/cart" : "/products"}
                variant="primary"
                className="mt-4 w-full"
                onClick={closePanel}
              >
                {cartCount > 0 ? "View Cart" : "Browse Products"}
              </Button>
            </>
          ) : account ? (
            <>
              <p className="truncate font-serif text-xl font-medium">{account.name}</p>
              <nav aria-label="Account" className="mt-3 space-y-0.5">
                <Link href="/account" className={linkClasses} onClick={closePanel}>
                  My account
                </Link>
                <Link href="/account/orders" className={linkClasses} onClick={closePanel}>
                  Order history
                </Link>
                {account.isAdmin ? (
                  <Link href="/admin" className={linkClasses} onClick={closePanel}>
                    Admin dashboard
                  </Link>
                ) : null}
              </nav>
              <form action={logoutAction} className="mt-3 border-t pt-3">
                <button type="submit" className={cn(linkClasses, "w-full text-left")}>
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="font-serif text-xl font-medium">Welcome</p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                Sign in to track orders and see wholesale pricing if you&rsquo;re approved.
              </p>
              <Button href="/login" variant="primary" className="mt-4 w-full" onClick={closePanel}>
                Sign in
              </Button>
              <Button href="/register" variant="outline" className="mt-2 w-full" onClick={closePanel}>
                Create account
              </Button>
              <WhatsAppButton className="mt-2 w-full" />
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
