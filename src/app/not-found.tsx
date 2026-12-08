import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function NotFound() {
  return (
    <Container className="py-24 text-center sm:py-32">
      <p className="font-serif text-7xl font-medium text-accent sm:text-8xl">404</p>
      <h1 className="mt-6 font-serif text-3xl font-medium sm:text-4xl">This page couldn&rsquo;t be found</h1>
      <p className="mx-auto mt-4 max-w-md text-foreground/70">
        The page you&rsquo;re looking for may have moved or no longer exists. Let&rsquo;s get you back to
        our fabrics.
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button href="/">Back to Home</Button>
        <Button href="/products" variant="outline">
          Browse Products
        </Button>
      </div>
    </Container>
  );
}
