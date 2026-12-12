import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { LoginForm } from "@/features/auth/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";
import { safeNextPath } from "@/utils/safeRedirect";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

interface PageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: PageProps) {
  const { next, error } = await searchParams;
  const nextPath = safeNextPath(next);

  if (error !== "inactive" && (await getCurrentUser())) redirect(nextPath);

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in"
      description={
        error === "inactive"
          ? "This account is not active. Please contact us for help."
          : error === "auth"
            ? "That link is invalid or has expired. Please sign in or request a new one."
            : "Access your orders, saved addresses and wholesale pricing."
      }
      footer={
        <>
          New to Hamza Fabrics?{" "}
          <Link
            href={`/register?next=${encodeURIComponent(nextPath)}`}
            className="font-medium text-accent-dark underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm next={nextPath} />
    </AuthShell>
  );
}
