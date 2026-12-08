"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { logger } from "@/lib/logger";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    logger.error("Unhandled route error", { message: error.message, digest: error.digest });
  }, [error]);

  return (
    <Container className="py-24 text-center sm:py-32">
      <h1 className="font-serif text-3xl font-medium sm:text-4xl">Something went wrong</h1>
      <p className="mx-auto mt-4 max-w-md text-foreground/70">
        We couldn&rsquo;t load this page. Please try again, or head back to the homepage.
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button onClick={reset}>Try again</Button>
        <Button href="/" variant="outline">
          Back to Home
        </Button>
      </div>
    </Container>
  );
}
