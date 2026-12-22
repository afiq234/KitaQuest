import { Box, Container } from "@radix-ui/themes";
import { Outlet } from "react-router";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export function AppLayout() {
  return (
    <Box className="app">
      <SiteHeader />
      <Container size="4" px="4" pt="5" asChild>
        <main>
          <Outlet />
        </main>
      </Container>
      <SiteFooter />
    </Box>
  );
}
