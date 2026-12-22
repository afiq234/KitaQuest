import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import "@radix-ui/themes/styles.css";
import "./styles.css";
import { createContainer } from "./app/di/container";
import { AppProviders } from "./app/providers/AppProviders";
import { router } from "./app/router/router";

const container = createContainer();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProviders container={container}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
