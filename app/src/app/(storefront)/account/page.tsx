import type { Metadata } from "next";
import { ProfileForm } from "@/features/auth/components/AuthForms";
import { WholesaleApplicationForm } from "@/features/account/components/AccountForms";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false },
};

interface PageProps {
  searchParams: Promise<{ password?: string }>;
}

const wholesaleCopy: Record<string, string> = {
  approved: "Your wholesale account is approved. Wholesale prices apply automatically on eligible products.",
  pending: "Your wholesale application is under review. We'll be in touch soon.",
  rejected: "Your last wholesale application wasn't approved. You're welcome to apply again with more details.",
};

export default async function AccountPage({ searchParams }: PageProps) {
  const { password } = await searchParams;
  const { user, profile } = await requireUser("/account");
  const canApply = profile.wholesale_status === "none" || profile.wholesale_status === "rejected";

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <div>
        <h1 className="font-serif text-4xl font-medium">My account</h1>
        {password === "updated" ? (
          <p role="status" className="mt-4 rounded-sm border border-success/40 bg-success/10 px-4 py-3 text-sm text-success">
            Your password has been updated.
          </p>
        ) : null}
        <div className="mt-8 rounded-sm border bg-surface p-6 sm:p-8">
          <h2 className="mb-5 font-serif text-2xl font-medium">Your details</h2>
          <ProfileForm fullName={profile.full_name} phone={profile.phone} email={user.email ?? ""} />
        </div>
      </div>

      <div>
        <h2 className="font-serif text-3xl font-medium">Wholesale</h2>
        <div className="mt-6 rounded-sm border bg-surface p-6 sm:p-8">
          {wholesaleCopy[profile.wholesale_status] ? (
            <p className="text-sm leading-relaxed text-foreground/80">{wholesaleCopy[profile.wholesale_status]}</p>
          ) : (
            <p className="mb-5 text-sm leading-relaxed text-foreground/80">
              Buying for a business? Apply for a wholesale account to get wholesale prices per suit on orders that
              meet each product&rsquo;s minimum quantity.
            </p>
          )}
          {canApply ? (
            <div className={profile.wholesale_status === "rejected" ? "mt-6" : undefined}>
              <WholesaleApplicationForm />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
