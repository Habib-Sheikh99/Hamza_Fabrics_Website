import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { ResetPasswordForm } from "@/features/auth/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false },
};

export default async function ResetPasswordPage() {
  // The recovery link signs the visitor in (via /auth/callback) before they land here.
  const user = await getCurrentUser();

  if (!user) {
    return (
      <AuthShell
        eyebrow="Account recovery"
        title="Link expired"
        description="This password reset link is invalid or has expired."
        footer={
          <Link href="/login" className="font-medium text-accent-dark underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        }
      >
        <Link
          href="/forgot-password"
          className="text-sm font-medium text-accent-dark underline-offset-4 hover:underline"
        >
          Request a new reset link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell eyebrow="Account recovery" title="Choose a new password">
      <ResetPasswordForm />
    </AuthShell>
  );
}
