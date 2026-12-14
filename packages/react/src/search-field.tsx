import { forwardRef, type ForwardRefExoticComponent, type RefAttributes } from "react";

import { Input, type InputProps } from "./input";

export type SearchFieldProps = Omit<InputProps, "type">;

const magnifier = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" aria-hidden>
    <circle cx="7" cy="7.25" r="4.6" />
    <path d="m10.4 10.65 3.1 3.1" />
  </svg>
);

export const SearchField: ForwardRefExoticComponent<SearchFieldProps & RefAttributes<HTMLInputElement>> = forwardRef<
  HTMLInputElement,
  SearchFieldProps
>(function SearchField({ icon = magnifier, placeholder = "Search", ...props }, ref) {
  return <Input ref={ref} type="search" icon={icon} placeholder={placeholder} {...props} />;
});
