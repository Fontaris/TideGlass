import { expect, test } from "vitest";
import * as mod from "../src/index";

test("importing the package does not touch window or document", () => {
  expect(typeof document).toBe("undefined");
  expect(typeof window).toBe("undefined");
  expect(mod.Button).toBeTruthy();
  expect(mod.Glass).toBeTruthy();
  expect(mod.SidebarProvider).toBeTruthy();
  expect(mod.useSidebar).toBeTypeOf("function");
});
