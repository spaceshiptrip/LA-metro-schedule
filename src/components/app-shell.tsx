import { Activity, Info, TrainFront } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";

export function AppShell() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <NavLink to="/" className="flex items-center gap-2 font-semibold">
            <span className="grid size-9 place-items-center rounded bg-metro-a text-white">
              <TrainFront aria-hidden="true" size={20} />
            </span>
            <span>LA Metro Schedule</span>
          </NavLink>
          <nav aria-label="Primary" className="flex items-center gap-1">
            <NavLink className="nav-link" to="/diagnostics">
              <Activity aria-hidden="true" size={16} />
              Diagnostics
            </NavLink>
            <NavLink className="nav-link" to="/about">
              <Info aria-hidden="true" size={16} />
              About
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
