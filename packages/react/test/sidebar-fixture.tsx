import { screen } from "@testing-library/react";
import type { ReactNode, ReactElement } from "react";
import { afterEach, vi } from "vitest";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  type SidebarProps,
  type SidebarProviderProps,
} from "../src";

export const rows: ReactNode = (
  <SidebarContent>
    <SidebarGroup>
      <SidebarGroupLabel>Mail</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton value="inbox" tooltip="Inbox">
              Inbox
            </SidebarMenuButton>
            <SidebarMenuBadge>12</SidebarMenuBadge>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton value="sent">Sent</SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
    <SidebarGroup>
      <SidebarGroupLabel>More</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton value="help" render={<a href="/help" />}>
              Help
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  </SidebarContent>
);

export const App = ({
  provider,
  children = rows,
  ...props
}: SidebarProps & { provider?: SidebarProviderProps; children?: ReactNode }): ReactElement => (
  <SidebarProvider {...provider}>
    <Sidebar aria-label="Mailboxes" {...props}>
      {children}
    </Sidebar>
    <SidebarInset>
      <SidebarTrigger />
    </SidebarInset>
  </SidebarProvider>
);

export const room = (): Element => document.querySelector(".lg-sidebar")!;
export const trigger = (): HTMLElement => screen.getByRole("button", { name: "Toggle Sidebar" });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
