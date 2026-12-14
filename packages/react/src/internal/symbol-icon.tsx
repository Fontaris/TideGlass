import { symbols } from "@tideglass/motion/widgets";
export function SymbolIcon({ name }: { name: keyof typeof symbols }): import("react").ReactElement {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="tg-symbol" data-icon={name}>
      <path d={symbols[name]} />
    </svg>
  );
}
