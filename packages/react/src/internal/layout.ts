import { useEffect, useLayoutEffect } from "react";

export const useLayout: typeof useLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;
