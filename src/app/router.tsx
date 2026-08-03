import { createHashRouter } from "react-router-dom";
import { AppShell } from "../components/app-shell";
import { AboutPage } from "../pages/about-page";
import { DiagnosticsPage } from "../pages/diagnostics-page";
import { HomePage } from "../pages/home-page";
import { NotFoundPage } from "../pages/not-found-page";

export const router = createHashRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "about", element: <AboutPage /> },
      { path: "diagnostics", element: <DiagnosticsPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
