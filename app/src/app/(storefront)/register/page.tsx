import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { RegisterForm } from "@/features/auth/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";
import { safeNextPath } from "@/utils/safeRedirect";

export const metadata: Metadata = {
  title: "Create account",
  robots: { index: false },
};

interface PageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function RegisterPage({ searchParams }: PageProps) {
  const { next } = await searchParams;
  const nextPath = safeNextPath(next);

  if (await getCurrentUser()) redirect(nextPath);

  return (
    <AuthShell
      eyebrow="Join Hamza Fabrics"
      title="Create your account"
      description="Order online, track deliveries and apply for wholesale pricing."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={`/login?next=${encodeURIComponent(nextPath)}`}
            className="font-medium text-accent-dark underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm next={nextPath} />
    </AuthShell>
  );
}
