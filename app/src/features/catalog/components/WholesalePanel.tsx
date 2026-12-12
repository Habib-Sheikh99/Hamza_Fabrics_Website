"use client";

import { MessageCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { contactConfig } from "@/config/contact";
import { cn } from "@/utils/cn";
import { buildWhatsAppUrl } from "@/utils/whatsapp";
import { buildProductInquiryMessage } from "../services/productInquiry";
import type { Product } from "../types";

interface WholesalePanelProps {
  product: Product;
  categoryName: string;
  /** Hide the colour swatches when a purchase panel with its own colour picker sits above. */
  hideColorPicker?: boolean;
}

/** Color picker plus the "Wholesale Purchase" WhatsApp button. */
export function WholesalePanel({ product, categoryName, hideColorPicker = false }: WholesalePanelProps) {
  const [selectedColorName, setSelectedColorName] = useState<string | null>(
    hideColorPicker ? null : (product.availableColors[0]?.name ?? null),
  );

  const whatsappUrl = buildWhatsAppUrl(
    contactConfig.whatsappNumber,
    buildProductInquiryMessage({ product, categoryName, colorName: selectedColorName }),
  );

  return (
    <div className="space-y-6">
      {!hideColorPicker && product.availableColors.length > 0 ? (
        <div>
          <p className="text-sm font-medium">
            Color: <span className="font-normal text-foreground/70">{selectedColorName}</span>
          </p>
          <div role="group" aria-label="Choose a color" className="mt-3 flex flex-wrap gap-3">
            {product.availableColors.map((color) => {
              const isSelected = color.name === selectedColorName;

              return (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => setSelectedColorName(color.name)}
                  aria-pressed={isSelected}
                  aria-label={color.name}
                  title={color.name}
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-full border-2 transition-colors duration-300",
                    isSelected ? "border-accent-dark" : "border-transparent hover:border-accent",
                  )}
                >
                  <span
                    className="block h-8 w-8 rounded-full border border-foreground/15"
                    style={{ backgroundColor: color.hex }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div>
        <Button href={whatsappUrl} variant="whatsapp" size="lg" className="w-full sm:w-auto sm:min-w-72">
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          Wholesale Purchase
        </Button>
        <p className="mt-3 text-sm leading-relaxed text-foreground/60">
          Opens WhatsApp with this product&rsquo;s details filled in, so you can ask for wholesale
          pricing and minimum order quantity.
        </p>
      </div>
    </div>
  );
}
