import { Container } from "@/components/ui/Container";

export default function ProductsLoading() {
  return (
    <Container className="py-12 sm:py-16">
      <div className="h-12 max-w-xl animate-pulse rounded-sm bg-primary/60" />
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index}>
            <div className="aspect-[4/5] animate-pulse rounded-sm bg-primary/60" />
            <div className="mt-4 h-4 w-1/3 animate-pulse rounded-sm bg-primary/60" />
            <div className="mt-3 h-6 w-3/4 animate-pulse rounded-sm bg-primary/60" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading products…</span>
    </Container>
  );
}
