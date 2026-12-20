"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { syncGuestCart } from "@/features/cart/cartSync";
import { readGuestCart } from "@/features/cart/guestCart";

/**
 * Right after login, a guest cart may still be in this browser. Move it into the
 * customer's saved cart, then refresh so the server-rendered page shows it.
 */
export function GuestCartSync() {
  const router = useRouter();

  useEffect(() => {
    if (readGuestCart().length === 0) return;
    void syncGuestCart().then(() => router.refresh());
  }, [router]);

  return null;
}
