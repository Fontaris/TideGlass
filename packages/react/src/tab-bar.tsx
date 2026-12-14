import {
  forwardRef,
  type ElementType,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type ReactNode,
  type RefAttributes,
} from "react";

import { Segments } from "./internal/segments";

export interface TabBarItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  href?: string;
}

export interface TabBarProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  items: TabBarItem[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  link?: ElementType;
}

export const TabBar: ForwardRefExoticComponent<TabBarProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  TabBarProps
>(function TabBar(props, ref) {
  return <Segments ref={ref} kind="tab-bar" {...props} />;
});
