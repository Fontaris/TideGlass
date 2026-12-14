import { symbols } from "@tideglass/motion/widgets";
export function SymbolIcon({ name }: { name: keyof typeof symbols }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" class="tg-symbol" data-icon={name}>
      <path d={symbols[name]} />
    </svg>
  );
}
