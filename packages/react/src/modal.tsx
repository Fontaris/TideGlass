import {
  Children,
  createContext,
  forwardRef,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useContext,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Button, type ButtonProps } from "./button";
import { Card, type Latest } from "./dialog";
import { cx } from "@tideglass/core/cx";
import { useAhead } from "./internal/modal";
import { ScrollEdges } from "./internal/scroll";

export interface ModalProps extends Omit<HTMLAttributes<HTMLDialogElement>, "title"> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: ReactNode;
  closeButton?: boolean;
  action?: ReactNode;
  footer?: ReactNode;
  dismissible?: boolean;
  size?: "sm" | "md" | "lg";
  children?: ReactNode;
}

interface Within {
  title: string;
  body: RefObject<HTMLDivElement | null>;
  bar: boolean;
  close(): void;
}

const ModalContext = createContext<Within | null>(null);

function useModal(part: string): Within {
  const modal = useContext(ModalContext);
  if (!modal) throw new Error(`${part} must be inside a Modal`);
  return modal;
}

export const ModalHeader: ForwardRefExoticComponent<HTMLAttributes<HTMLDivElement> & RefAttributes<HTMLDivElement>> =
  forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function ModalHeader({ className, ...props }, ref) {
    return <div ref={ref} className={cx("lg-sheet-bar lg-modal-bar", className)} {...props} />;
  });

export const ModalTitle: ForwardRefExoticComponent<
  HTMLAttributes<HTMLHeadingElement> & RefAttributes<HTMLHeadingElement>
> = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(function ModalTitle(
  { className, ...props },
  ref,
) {
  const modal = useModal("ModalTitle");
  return <h2 ref={ref} id={modal.title} className={cx("lg-sheet-title", className)} {...props} />;
});

export const ModalAction: ForwardRefExoticComponent<HTMLAttributes<HTMLDivElement> & RefAttributes<HTMLDivElement>> =
  forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function ModalAction({ className, ...props }, ref) {
    return <div ref={ref} className={cx("lg-sheet-action", className)} {...props} />;
  });

export const ModalClose: ForwardRefExoticComponent<ButtonProps & RefAttributes<HTMLButtonElement>> = forwardRef<
  HTMLButtonElement,
  ButtonProps
>(function ModalClose({ className, children, icon, onClick, ...props }, ref) {
  const modal = useModal("ModalClose");
  const cross = children == null && icon == null;
  return (
    <Button
      ref={ref}
      className={cx(cross && "lg-sheet-close", className)}
      aria-label={cross ? "Close" : undefined}
      icon={
        cross ? (
          <svg
            viewBox="0 0 16 16"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
          </svg>
        ) : (
          icon
        )
      }
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) modal.close();
      }}
      {...props}
    >
      {children}
    </Button>
  );
});

export const ModalBody: ForwardRefExoticComponent<HTMLAttributes<HTMLDivElement> & RefAttributes<HTMLDivElement>> =
  forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function ModalBody({ className, ...props }, ref) {
    const modal = useModal("ModalBody");
    useImperativeHandle(ref, () => modal.body.current!);
    return (
      <div className="lg-scroll lg-modal-scroll">
        <div ref={modal.body} className={cx("lg-modal-body", className)} {...props} />
        <ScrollEdges view={modal.body} bar={modal.bar} />
      </div>
    );
  });

export const ModalFooter: ForwardRefExoticComponent<HTMLAttributes<HTMLDivElement> & RefAttributes<HTMLDivElement>> =
  forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function ModalFooter({ className, ...props }, ref) {
    return <div ref={ref} className={cx("lg-modal-footer", className)} {...props} />;
  });

interface ModalParts {
  Header: typeof ModalHeader;
  Title: typeof ModalTitle;
  Action: typeof ModalAction;
  Close: typeof ModalClose;
  Body: typeof ModalBody;
  Footer: typeof ModalFooter;
}

const part = (node: ReactNode, type: unknown): node is ReactElement<{ children?: ReactNode }> =>
  isValidElement(node) && node.type === type;

export const Modal: ForwardRefExoticComponent<ModalProps & RefAttributes<HTMLDialogElement>> & ModalParts =
  Object.assign(
    forwardRef<HTMLDialogElement, ModalProps>(function Modal(
      {
        open: controlled,
        defaultOpen = false,
        onOpenChange,
        title,
        closeButton = true,
        action,
        footer,
        dismissible = true,
        size,
        children,
        className,
        ...props
      },
      forwardedRef,
    ) {
      const ref = useRef<HTMLDialogElement>(null);
      const bodyRef = useRef<HTMLDivElement>(null);
      useImperativeHandle(forwardedRef, () => ref.current!);
      const id = useId();
      const [own, setOwn] = useState(defaultOpen);
      const open = controlled ?? own;
      const [shown, setShown] = useState(open);
      if (open && !shown) setShown(true);
      const [ahead, drawn] = useAhead(ref, shown, "modal");

      const latest = useRef<Latest>(null!);
      latest.current = {
        open,
        dismissible,
        ask(next) {
          if (controlled === undefined) setOwn(next);
          onOpenChange?.(next);
        },
        left: () => setShown(false),
        drawn,
      };

      const held = Children.toArray(children);
      const header =
        held.find((node) => part(node, ModalHeader)) ??
        (title != null || closeButton || action != null ? (
          <ModalHeader>
            {title != null && <ModalTitle>{title}</ModalTitle>}
            {closeButton && <ModalClose data-side={action != null ? "near" : "far"} />}
            {action != null && <ModalAction>{action}</ModalAction>}
          </ModalHeader>
        ) : null);
      const foot =
        held.find((node) => part(node, ModalFooter)) ?? (footer != null ? <ModalFooter>{footer}</ModalFooter> : null);
      const body = held.find((node) => part(node, ModalBody)) ?? (
        <ModalBody>{held.filter((node) => !part(node, ModalHeader) && !part(node, ModalFooter))}</ModalBody>
      );
      const named =
        part(header, ModalHeader) && Children.toArray(header.props.children).some((node) => part(node, ModalTitle));
      const within: Within = {
        title: `${id}-title`,
        body: bodyRef,
        bar: header != null,
        close: () => latest.current.open && latest.current.ask(false),
      };

      return (
        <dialog
          ref={ref}
          aria-labelledby={!named || props["aria-label"] != null ? undefined : within.title}
          className={cx("lg-dialog lg-modal", className)}
          data-size={size}
          {...props}
        >
          {ahead && (
            <Card key="ahead" dialog={ref} latest={latest} ahead open={false} className="lg-modal-card">
              <span className="lg-ahead-thumb" aria-hidden="true" />
            </Card>
          )}
          {shown && (
            <Card key="shown" dialog={ref} latest={latest} ahead={false} open={open} className="lg-modal-card">
              <ModalContext.Provider value={within}>
                {}
                {body}
                {foot}
                {header}
              </ModalContext.Provider>
            </Card>
          )}
        </dialog>
      );
    }),
    {
      Header: ModalHeader,
      Title: ModalTitle,
      Action: ModalAction,
      Close: ModalClose,
      Body: ModalBody,
      Footer: ModalFooter,
    },
  );
