import {
  createContext,
  forwardRef,
  useContext,
  useId,
  useMemo,
  type ButtonHTMLAttributes,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react";
import { useControllable } from "./internal/controllable";
import { cx } from "@tideglass/core/cx";
import { WithinContext } from "./sidebar";

export const chevron: ReactElement = (
  <svg
    className="lg-sidebar-chevron"
    width="10"
    height="10"
    viewBox="0 0 10 10"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="m3.5 1.5 3.5 3.5-3.5 3.5" />
  </svg>
);

type DivProps = HTMLAttributes<HTMLDivElement>;
export type Div = ForwardRefExoticComponent<DivProps & RefAttributes<HTMLDivElement>>;

export function part(name: string, className: string): Div {
  const Part = forwardRef<HTMLDivElement, DivProps>(({ className: more, ...props }, ref) => (
    <div ref={ref} className={cx(className, more)} {...props} />
  ));
  Part.displayName = name;
  return Part;
}

export const SidebarInset: ForwardRefExoticComponent<HTMLAttributes<HTMLElement> & RefAttributes<HTMLElement>> =
  forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(function SidebarInset({ className, ...props }, ref) {
    return <main ref={ref} className={cx("lg-sidebar-inset", className)} {...props} />;
  });

export const SidebarHeader: Div = part("SidebarHeader", "lg-sidebar-header");
export const SidebarFooter: Div = part("SidebarFooter", "lg-sidebar-footer");
export const SidebarContent: Div = part("SidebarContent", "lg-sidebar-content");

export const SidebarSeparator: ForwardRefExoticComponent<HTMLAttributes<HTMLHRElement> & RefAttributes<HTMLHRElement>> =
  forwardRef<HTMLHRElement, HTMLAttributes<HTMLHRElement>>(function SidebarSeparator({ className, ...props }, ref) {
    return <hr ref={ref} className={cx("lg-sidebar-separator", className)} {...props} />;
  });

export interface Disclosure {
  collapsible: boolean;
  open: boolean;
  toggle: (open?: boolean) => void;
  content: string;
  label: string;
}

export interface Collapses {
  collapsible?: boolean;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function useDisclosure({
  collapsible = false,
  defaultOpen = true,
  open: controlled,
  onOpenChange,
}: Collapses): Disclosure {
  const id = useId();
  const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
  return useMemo(
    () => ({
      collapsible,
      open: open || !collapsible,
      toggle: (to = !open) => {
        if (collapsible && to !== open) setOpen(to);
      },
      content: `${id}content`,
      label: `${id}label`,
    }),
    [collapsible, open, setOpen, id],
  );
}

export function Collapse({ of, children }: { of: Disclosure; children: ReactNode }): ReactElement {
  const { icons } = useContext(WithinContext);
  if (!of.collapsible) return <>{children}</>;
  const open = of.open || icons;
  return (
    <div className="lg-sidebar-collapse" data-lg-collapsed={open ? undefined : ""}>
      {children}
    </div>
  );
}

const GroupContext = createContext<Disclosure | null>(null);

export interface SidebarGroupProps extends DivProps, Collapses {}

export const SidebarGroup: ForwardRefExoticComponent<SidebarGroupProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  SidebarGroupProps
>(function SidebarGroup({ collapsible, defaultOpen, open, onOpenChange, className, ...props }, ref) {
  const disclosure = useDisclosure({ collapsible, defaultOpen, open, onOpenChange });
  return (
    <GroupContext.Provider value={disclosure}>
      <div
        ref={ref}
        className={cx("lg-sidebar-group", className)}
        data-open={disclosure.open ? "" : undefined}
        {...props}
      />
    </GroupContext.Provider>
  );
});

export const SidebarGroupLabel: Div = forwardRef<HTMLDivElement, DivProps>(function SidebarGroupLabel(
  { className, children, onClick, ...props },
  ref,
) {
  const group = useContext(GroupContext);
  if (!group?.collapsible) {
    return (
      <div ref={ref} id={group?.label} className={cx("lg-sidebar-group-label", className)} onClick={onClick} {...props}>
        {children}
      </div>
    );
  }
  return (
    <button
      ref={ref as never}
      type="button"
      id={group.label}
      className={cx("lg-sidebar-group-label", className)}
      data-lg-sidebar-row=""
      aria-expanded={group.open}
      aria-controls={group.content}
      onClick={(event) => {
        onClick?.(event as unknown as MouseEvent<HTMLDivElement>);
        if (!event.defaultPrevented) group.toggle();
      }}
      {...(props as ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      <span>{children}</span>
      {chevron}
    </button>
  );
});

type ButtonPart = ForwardRefExoticComponent<ButtonHTMLAttributes<HTMLButtonElement> & RefAttributes<HTMLButtonElement>>;

export const SidebarGroupAction: ButtonPart = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(
  function SidebarGroupAction({ className, type = "button", ...props }, ref) {
    return <button ref={ref} type={type} className={cx("lg-sidebar-group-action", className)} {...props} />;
  },
);

export const SidebarGroupContent: Div = forwardRef<HTMLDivElement, DivProps>(function SidebarGroupContent(
  { className, ...props },
  ref,
) {
  const group = useContext(GroupContext);
  const content = (
    <div ref={ref} id={group?.content} className={cx("lg-sidebar-group-content", className)} {...props} />
  );
  return group ? <Collapse of={group}>{content}</Collapse> : content;
});
