import { focusSidebar, focusTrigger, stepSidebar, watchSidebarSelection } from "@tideglass/core/sidebar";
import {
  createContext,
  type Context,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type KeyboardEvent,
  type RefAttributes,
} from "react";
import { createPortal, flushSync } from "react-dom";
import { Button, type ButtonProps } from "./button";
import { useControllable } from "./internal/controllable";
import { cx } from "@tideglass/core/cx";
import { useLayout } from "./internal/layout";
import { useRefraction } from "./internal/refraction";

export type SidebarCollapsible = "offcanvas" | "icon" | "none";

export interface SidebarContextValue {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
}

interface Shared extends SidebarContextValue {
  id: string;
}

const SidebarContext = createContext<Shared | null>(null);

export function useSidebar(): SidebarContextValue {
  const context = useContext(SidebarContext);
  if (!context) throw new Error("useSidebar must be used within a SidebarProvider.");
  return context;
}

export interface SidebarProviderProps extends HTMLAttributes<HTMLDivElement> {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  shortcut?: string | false;
  breakpoint?: number;
}

export const SidebarProvider: ForwardRefExoticComponent<SidebarProviderProps & RefAttributes<HTMLDivElement>> =
  forwardRef<HTMLDivElement, SidebarProviderProps>(function SidebarProvider(
    {
      defaultOpen = true,
      open: controlled,
      onOpenChange,
      shortcut = "b",
      breakpoint = 768,
      className,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const ref = useRef<HTMLDivElement>(null);
    useImperativeHandle(forwardedRef, () => ref.current!);
    const id = useId();
    const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
    const [openMobile, setOpenMobile] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    useLayout(() => {
      const wrapper = ref.current!;
      const narrow = () => wrapper.offsetWidth > 0 && wrapper.offsetWidth < breakpoint;
      let was = narrow();
      let settled = 0;
      setIsMobile(was);
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(() => {
        const now = narrow();
        if (now === was) return;
        was = now;
        wrapper.setAttribute("data-resizing", "");
        flushSync(() => setIsMobile(now));
        cancelAnimationFrame(settled);
        settled = requestAnimationFrame(() => {
          settled = requestAnimationFrame(() => wrapper.removeAttribute("data-resizing"));
        });
      });
      observer.observe(wrapper);
      return () => {
        observer.disconnect();
        cancelAnimationFrame(settled);
        wrapper.removeAttribute("data-resizing");
      };
    }, [breakpoint]);

    const toggleSidebar = useCallback(() => {
      if (isMobile) setOpenMobile((now) => !now);
      else setOpen(!open);
    }, [isMobile, open, setOpen]);

    useEffect(() => {
      if (!shortcut) return;
      const pressed = (event: globalThis.KeyboardEvent) => {
        if (
          event.key.toLowerCase() !== shortcut.toLowerCase() ||
          !(event.metaKey || event.ctrlKey) ||
          event.altKey ||
          event.shiftKey
        )
          return;
        event.preventDefault();
        toggleSidebar();
      };
      window.addEventListener("keydown", pressed);
      return () => window.removeEventListener("keydown", pressed);
    }, [shortcut, toggleSidebar]);

    const context = useMemo<Shared>(
      () => ({
        id,
        state: open ? "expanded" : "collapsed",
        open,
        setOpen,
        openMobile,
        setOpenMobile,
        isMobile,
        toggleSidebar,
      }),
      [id, open, setOpen, openMobile, isMobile, toggleSidebar],
    );

    return (
      <SidebarContext.Provider value={context}>
        <div ref={ref} className={cx("lg-sidebar-wrapper", className)} data-state={context.state} {...props}>
          {children}
        </div>
      </SidebarContext.Provider>
    );
  });

interface Within {
  collapsible: SidebarCollapsible;
  icons: boolean;
  value: string | null;
  select: (value: string) => void;
  bar?: HTMLElement | null;
  claim?: () => () => void;
}

export const WithinContext: Context<Within> = createContext<Within>({
  collapsible: "none",
  icons: false,
  value: null,
  select: () => {},
});

export interface SidebarProps extends Omit<HTMLAttributes<HTMLElement>, "defaultValue" | "onChange"> {
  side?: "start" | "end";
  collapsible?: SidebarCollapsible;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
}

export const Sidebar: ForwardRefExoticComponent<SidebarProps & RefAttributes<HTMLElement>> = forwardRef<
  HTMLElement,
  SidebarProps
>(function Sidebar(
  {
    side = "start",
    collapsible: asked = "offcanvas",
    value: controlled,
    defaultValue = null,
    onValueChange,
    className,
    onKeyDown,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current!);
  useRefraction(ref);
  const shared = useContext(SidebarContext);
  const collapsible = shared ? asked : "none";
  const isMobile = !!shared?.isMobile && collapsible !== "none";
  const open = isMobile ? shared!.openMobile : collapsible === "none" || shared!.open;
  const icons = !open && collapsible === "icon" && !isMobile;

  const [bar, setBar] = useState<HTMLElement | null>(null);
  const [triggers, setTriggers] = useState(0);
  const claim = useCallback(() => {
    setTriggers((count) => count + 1);
    return () => setTriggers((count) => count - 1);
  }, []);
  const [own, setOwn] = useState(defaultValue);
  const value = controlled === undefined ? own : controlled;
  const told = useRef(onValueChange);
  told.current = onValueChange;
  const select = (next: string) => {
    if (controlled === undefined) setOwn(next);
    if (next !== value) told.current?.(next);
    if (isMobile) shared!.setOpenMobile(false);
  };

  useLayout(() => (ref.current ? watchSidebarSelection(ref.current) : undefined), []);
  useEffect(() => {
    if (isMobile && open && ref.current) return focusSidebar(ref.current, () => shared!.setOpenMobile(false));
  }, [isMobile, open, shared]);
  useEffect(() => {
    if (!open && collapsible === "offcanvas" && ref.current) focusTrigger(ref.current);
  }, [open, collapsible]);

  const step = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    stepSidebar(ref.current, event);
  };

  const within = useMemo<Within>(
    () => ({ collapsible, icons, value, select, bar: shared && collapsible !== "none" ? bar : undefined, claim }),
    [collapsible, icons, value, controlled === undefined, isMobile, bar, shared],
  );

  return (
    <WithinContext.Provider value={within}>
      <div
        className="lg-sidebar"
        data-state={open ? "expanded" : "collapsed"}
        data-collapsible={collapsible}
        data-side={side}
        data-mobile={isMobile ? "" : undefined}
        data-trigger={triggers > 0 ? "" : undefined}
      >
        {isMobile && <div className="lg-sidebar-scrim" aria-hidden onClick={() => shared!.setOpenMobile(false)} />}
        <div ref={setBar} className="lg-sidebar-bar" />
        <nav
          ref={ref}
          id={shared?.id}
          tabIndex={isMobile ? -1 : undefined}
          className={cx("lg-glass", "lg-sidebar-panel", className)}
          onKeyDown={step}
          {...props}
        >
          {children}
        </nav>
      </div>
    </WithinContext.Provider>
  );
});

const sidebarIcon = (
  <svg
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinejoin="round"
    aria-hidden
  >
    <rect x="2.25" y="3.75" width="13.5" height="10.5" rx="2.75" />
    <path d="M6.75 3.75v10.5" />
  </svg>
);
export const SidebarTrigger: ForwardRefExoticComponent<ButtonProps & RefAttributes<HTMLButtonElement>> = forwardRef<
  HTMLButtonElement,
  ButtonProps
>(function SidebarTrigger({ icon = sidebarIcon, className, onClick, ...props }, ref) {
  const { id, isMobile, open, openMobile, toggleSidebar } = useSidebar() as Shared;
  const { bar, claim } = useContext(WithinContext);
  const own = bar !== undefined;
  useEffect(() => (own ? claim!() : undefined), [own, claim]);
  const shown = isMobile ? openMobile : open;
  const button = (
    <Button
      ref={ref}
      icon={icon}
      aria-label="Toggle Sidebar"
      aria-controls={id}
      aria-expanded={shown}
      className={cx("lg-sidebar-trigger", className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggleSidebar();
      }}
      {...props}
    />
  );
  if (bar === undefined) return button;
  return (
    <>
      <span className="lg-sidebar-trigger-slot" aria-hidden />
      {bar && createPortal(button, bar)}
    </>
  );
});
