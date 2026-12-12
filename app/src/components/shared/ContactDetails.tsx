import { Clock, Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { contactConfig } from "@/config/contact";
import { cn } from "@/utils/cn";

type DetailKey = "phone" | "email" | "address" | "hours";

interface ContactDetailsProps {
  /** Which details to show, in display order. Defaults to all. */
  include?: DetailKey[];
  className?: string;
}

interface DetailRowProps {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}

function DetailRow({ icon: Icon, label, children }: DetailRowProps) {
  return (
    <li className="flex gap-4">
      <Icon className="mt-1 h-5 w-5 shrink-0 text-accent-dark" aria-hidden="true" />
      <div className="text-sm leading-relaxed">
        <p className="font-medium">{label}</p>
        <div className="mt-1 text-foreground/70">{children}</div>
      </div>
    </li>
  );
}

export function ContactDetails({
  include = ["phone", "email", "address", "hours"],
  className,
}: ContactDetailsProps) {
  const rows: Record<DetailKey, ReactNode> = {
    phone: (
      <DetailRow icon={Phone} label="Phone">
        <a href={contactConfig.phone.href} className="transition-colors hover:text-accent-dark">
          {contactConfig.phone.display}
        </a>
      </DetailRow>
    ),
    email: (
      <DetailRow icon={Mail} label="Email">
        <a href={`mailto:${contactConfig.email}`} className="transition-colors hover:text-accent-dark">
          {contactConfig.email}
        </a>
      </DetailRow>
    ),
    address: (
      <DetailRow icon={MapPin} label="Address">
        {contactConfig.address.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </DetailRow>
    ),
    hours: (
      <DetailRow icon={Clock} label="Business Hours">
        {contactConfig.hours.map((entry) => (
          <p key={entry.days}>
            {entry.days}: {entry.time}
          </p>
        ))}
      </DetailRow>
    ),
  };

  return (
    <ul className={cn("space-y-6", className)}>
      {include.map((key) => (
        <Fragment key={key}>{rows[key]}</Fragment>
      ))}
    </ul>
  );
}
