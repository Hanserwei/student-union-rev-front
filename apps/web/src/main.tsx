import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createAppRouter } from "./app/router";
import { watchSessionChanges } from "./features/identity/api/session";
import "./styles.css";

const container = document.getElementById("root");
if (!container) throw new Error("缺少应用挂载节点。");

const router = createAppRouter();
const stopWatching = watchSessionChanges(router.options.context.queryClient);
if (import.meta.hot) import.meta.hot.dispose(stopWatching);
createRoot(container).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={router.options.context.queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </MotionConfig>
  </StrictMode>,
);
