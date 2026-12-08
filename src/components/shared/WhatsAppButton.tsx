import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { contactConfig } from "@/config/contact";
import { buildWhatsAppUrl } from "@/utils/whatsapp";

interface WhatsAppButtonProps {
  label?: string;
  message?: string;
  size?: "md" | "lg";
  className?: string;
}

/** General-purpose "chat on WhatsApp" button using the centralized number. */
export function WhatsAppButton({
  label = "Chat on WhatsApp",
  message = contactConfig.whatsappDefaultMessage,
  size = "md",
  className,
}: WhatsAppButtonProps) {
  return (
    <Button
      href={buildWhatsAppUrl(contactConfig.whatsappNumber, message)}
      variant="whatsapp"
      size={size}
      className={className}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {label}
    </Button>
  );
}
