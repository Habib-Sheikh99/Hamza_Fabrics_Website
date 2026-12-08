import type { ProductSpecification } from "../types";

interface ProductSpecificationsProps {
  specifications: ProductSpecification[];
}

export function ProductSpecifications({ specifications }: ProductSpecificationsProps) {
  if (specifications.length === 0) {
    return null;
  }

  return (
    <dl className="divide-y border-y">
      {specifications.map((spec) => (
        <div key={spec.label} className="grid grid-cols-3 gap-4 py-4 text-sm sm:grid-cols-4">
          <dt className="font-medium">{spec.label}</dt>
          <dd className="col-span-2 text-foreground/70 sm:col-span-3">{spec.value}</dd>
        </div>
      ))}
    </dl>
  );
}
