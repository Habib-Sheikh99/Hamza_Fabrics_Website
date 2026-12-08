import type { ProductColor } from "../types";

interface ColorSwatchesProps {
  colors: ProductColor[];
  /** Maximum number of dots to show before collapsing into "+N". */
  max?: number;
}

export function ColorSwatches({ colors, max = 5 }: ColorSwatchesProps) {
  const visibleColors = colors.slice(0, max);
  const hiddenCount = colors.length - visibleColors.length;

  return (
    <ul className="flex items-center gap-1.5" aria-label="Available colors">
      {visibleColors.map((color) => (
        <li key={color.name}>
          <span
            className="block h-4 w-4 rounded-full border border-foreground/15"
            style={{ backgroundColor: color.hex }}
            title={color.name}
          >
            <span className="sr-only">{color.name}</span>
          </span>
        </li>
      ))}
      {hiddenCount > 0 ? <li className="text-xs text-foreground/60">+{hiddenCount}</li> : null}
    </ul>
  );
}
