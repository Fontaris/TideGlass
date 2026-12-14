import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

import { quiet, unseen } from "@tideglass/core/lens";
import { rehearsing } from "./refraction";

export function useAhead(
  dialog: RefObject<HTMLDialogElement | null>,
  shown: boolean,
  name: string,
): [boolean, () => void] {
  const [ahead, setAhead] = useState(false);
  const done = useRef<((drew?: boolean) => void) | null>(null);
  const busy = useRef(shown);
  busy.current = shown;

  useEffect(
    () =>
      rehearsing(
        (finish) => {
          const parent = dialog.current!.parentElement;
          if (quiet() || busy.current || !parent || unseen(parent)) return finish();
          done.current = finish;
          setAhead(true);
        },
        () => {
          done.current = null;
          setAhead(false);
        },
        () =>
          `${name}|${dialog.current!.className}|${dialog.current!.closest<HTMLElement>("[data-theme]")?.dataset.theme ?? ""}`,
        dialog.current?.parentElement,
      ),
    [dialog, name],
  );

  useEffect(() => {
    if (!shown || !done.current) return;
    done.current();
    done.current = null;
    setAhead(false);
  }, [shown]);

  const drawn = useCallback(() => {
    setAhead(false);
    done.current?.(true);
    done.current = null;
  }, []);

  return [ahead && !shown, drawn];
}
