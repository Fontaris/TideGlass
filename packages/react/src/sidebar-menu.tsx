import { floatingMaterial } from "@tideglass/core/floating-material";
import {
  cloneElement,
  createContext,
  forwardRef,
  useContext,
  useImperativeHandle,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type KeyboardEvent,
  type LiHTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react";
import { createPortal } from "react-dom";
import { cx } from "@tideglass/core/cx";
import { useLayout } from "./internal/layout";
import { useRefraction } from "./internal/refraction";
import { WithinContext } from "./sidebar";
import { part, type Div, type Disclosure, type Collapses, useDisclosure, Collapse, chevron } from "./sidebar-group";

export const SidebarMenu: ForwardRefExoticComponent<
  HTMLAttributes<HTMLUListElement> & RefAttributes<HTMLUListElement>
> = forwardRef<HTMLUListElement, HTMLAttributes<HTMLUListElement>>(function SidebarMenu({ className, ...props }, ref) {
  return <ul ref={ref} className={cx("lg-sidebar-menu", className)} {...props} />;
});

const ItemContext = createContext<Disclosure | null>(null);

export interface SidebarMenuItemProps extends LiHTMLAttributes<HTMLLIElement>, Collapses {}

export const SidebarMenuItem: ForwardRefExoticComponent<SidebarMenuItemProps & RefAttributes<HTMLLIElement>> =
  forwardRef<HTMLLIElement, SidebarMenuItemProps>(function SidebarMenuItem(
    { collapsible, defaultOpen, open, onOpenChange, className, children, ...props },
    ref,
  ) {
    const disclosure = useDisclosure({ collapsible, defaultOpen, open, onOpenChange });
    return (
      <ItemContext.Provider value={disclosure}>
        <li
          ref={ref}
          className={cx("lg-sidebar-menu-item", className)}
          data-open={disclosure.collapsible && disclosure.open ? "" : undefined}
          {...props}
        >
          {children}
          {disclosure.collapsible && (
            <button
              type="button"
              className="lg-sidebar-menu-disclosure"
              tabIndex={-1}
              aria-labelledby={disclosure.label}
              aria-expanded={disclosure.open}
              aria-controls={disclosure.content}
              onClick={() => disclosure.toggle()}
            >
              {chevron}
            </button>
          )}
        </li>
      </ItemContext.Provider>
    );
  });

function slot(render: ReactElement | undefined, props: Record<string, unknown>, children: ReactNode): ReactElement {
  if (!render) {
    return (
      <button type="button" {...props}>
        {children}
      </button>
    );
  }
  const theirs = render.props as Record<string, unknown>;
  const merged: Record<string, unknown> = { ...props };
  for (const [name, value] of Object.entries(theirs)) {
    const ours = props[name];
    if (name === "className") merged[name] = cx(ours as string, value as string);
    else if (name === "style") merged[name] = { ...(ours as CSSProperties), ...(value as CSSProperties) };
    else if (/^on[A-Z]/.test(name) && typeof ours === "function" && typeof value === "function") {
      merged[name] = (...args: unknown[]) => {
        value(...args);
        ours(...args);
      };
    } else if (value !== undefined) merged[name] = value;
  }
  return cloneElement(render, merged, children ?? (theirs.children as ReactNode));
}

interface Row {
  isActive?: boolean;
  value?: string;
  render?: ReactElement;
}

function useRow(
  { isActive, value }: Row,
  onClick: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined,
): Record<string, unknown> {
  const within = useContext(WithinContext);
  const active = isActive ?? (value !== undefined && value === within.value);
  return {
    "data-lg-sidebar-row": "",
    "data-active": active ? "" : undefined,
    "aria-current": active ? "page" : undefined,
    onClick: (event: MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (value !== undefined && !event.defaultPrevented) within.select(value);
    },
  };
}

function Tip({ of, children }: { of: HTMLElement; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayout(() => (ref.current ? floatingMaterial(of, ref.current) : undefined), [of]);
  useRefraction(ref);
  const box = of.getBoundingClientRect();
  const rtl = getComputedStyle(of).direction === "rtl";
  const end = of.closest(".lg-sidebar")?.getAttribute("data-side") === "end";
  const style: CSSProperties = { top: box.top + box.height / 2 };
  if (rtl !== end) style.right = window.innerWidth - box.left + 10;
  else style.left = box.right + 10;
  return createPortal(
    <div ref={ref} role="tooltip" className="lg-glass lg-sidebar-tooltip" style={style}>
      {children}
    </div>,
    document.body,
  );
}

export interface SidebarMenuButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value">, Row {
  size?: "sm" | "default" | "lg";
  tooltip?: ReactNode;
}

export const SidebarMenuButton: ForwardRefExoticComponent<SidebarMenuButtonProps & RefAttributes<HTMLButtonElement>> =
  forwardRef<HTMLButtonElement, SidebarMenuButtonProps>(function SidebarMenuButton(
    { isActive, value, render, size = "default", tooltip, className, children, onClick, onKeyDown, ...props },
    forwardedRef,
  ) {
    const ref = useRef<HTMLButtonElement>(null);
    useImperativeHandle(forwardedRef, () => ref.current!);
    const item = useContext(ItemContext);
    const { icons } = useContext(WithinContext);
    const parent = !!item?.collapsible && value === undefined && !render && !icons;
    const row = useRow({ isActive, value }, (event) => {
      onClick?.(event);
      if (parent && !event.defaultPrevented) item!.toggle();
    });
    const [tipped, setTipped] = useState(false);
    const tips = tooltip != null && icons;
    const show = tips ? () => setTipped(true) : undefined;
    const hide = tips ? () => setTipped(false) : undefined;

    const keyed = (event: KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || !item?.collapsible || icons) return;
      const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
      const opens = event.key === (rtl ? "ArrowLeft" : "ArrowRight");
      const closes = event.key === (rtl ? "ArrowRight" : "ArrowLeft");
      if ((opens && !item.open) || (closes && item.open)) {
        event.preventDefault();
        item.toggle(opens);
      }
    };

    return (
      <>
        {slot(
          render,
          {
            ref,
            id: item?.collapsible ? item.label : undefined,
            className: cx("lg-sidebar-menu-button", className),
            "data-size": size === "default" ? undefined : size,
            "aria-expanded": item?.collapsible ? item.open : undefined,
            onKeyDown: keyed,
            onPointerEnter: show,
            onPointerLeave: hide,
            onFocus: show,
            onBlur: hide,
            ...props,
            ...row,
          },
          children,
        )}
        {tips && tipped && ref.current && <Tip of={ref.current}>{tooltip}</Tip>}
      </>
    );
  });

export interface SidebarMenuActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  showOnHover?: boolean;
}

export const SidebarMenuAction: ForwardRefExoticComponent<SidebarMenuActionProps & RefAttributes<HTMLButtonElement>> =
  forwardRef<HTMLButtonElement, SidebarMenuActionProps>(function SidebarMenuAction(
    { showOnHover, className, type = "button", ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={cx("lg-sidebar-menu-action", className)}
        data-hover={showOnHover ? "" : undefined}
        {...props}
      />
    );
  });

export const SidebarMenuBadge: Div = part("SidebarMenuBadge", "lg-sidebar-menu-badge");

export const SidebarMenuSub: ForwardRefExoticComponent<
  HTMLAttributes<HTMLUListElement> & RefAttributes<HTMLUListElement>
> = forwardRef<HTMLUListElement, HTMLAttributes<HTMLUListElement>>(function SidebarMenuSub(
  { className, ...props },
  ref,
) {
  const item = useContext(ItemContext);
  const list = <ul ref={ref} id={item?.content} className={cx("lg-sidebar-menu-sub", className)} {...props} />;
  return item ? <Collapse of={item}>{list}</Collapse> : list;
});

export const SidebarMenuSubItem: ForwardRefExoticComponent<
  LiHTMLAttributes<HTMLLIElement> & RefAttributes<HTMLLIElement>
> = forwardRef<HTMLLIElement, LiHTMLAttributes<HTMLLIElement>>(function SidebarMenuSubItem(
  { className, ...props },
  ref,
) {
  return <li ref={ref} className={cx("lg-sidebar-menu-sub-item", className)} {...props} />;
});

export interface SidebarMenuSubButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value">, Row {}

export const SidebarMenuSubButton: ForwardRefExoticComponent<
  SidebarMenuSubButtonProps & RefAttributes<HTMLButtonElement>
> = forwardRef<HTMLButtonElement, SidebarMenuSubButtonProps>(function SidebarMenuSubButton(
  { isActive, value, render, className, children, onClick, ...props },
  ref,
) {
  const row = useRow({ isActive, value }, onClick);
  return slot(render, { ref, className: cx("lg-sidebar-menu-sub-button", className), ...props, ...row }, children);
});
