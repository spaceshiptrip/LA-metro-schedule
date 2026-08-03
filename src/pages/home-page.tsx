import { ArrowRightLeft, CalendarDays, Clock, Search } from "lucide-react";
import { Button } from "../components/ui/button";

export function HomePage() {
  return (
    <section className="grid gap-8">
      <div className="grid gap-3">
        <p className="text-sm font-medium uppercase text-muted-foreground">A Line schedule lookup</p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-normal text-balance">
          Find direct LA Metro rail trips from static schedule data.
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Phase 0 bootstrap is in place. The GTFS compiler and query engine will populate this search flow in later phases.
        </p>
      </div>

      <form className="grid gap-4 rounded border border-border bg-surface p-4 shadow-sm" aria-label="Journey search">
        <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
          <label className="grid gap-2 text-sm font-medium">
            From
            <input className="input" placeholder="Del Mar" disabled />
          </label>
          <Button type="button" variant="secondary" aria-label="Swap origin and destination" disabled>
            <ArrowRightLeft aria-hidden="true" size={18} />
          </Button>
          <label className="grid gap-2 text-sm font-medium">
            To
            <input className="input" placeholder="Downtown Long Beach" disabled />
          </label>
        </div>
        <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <label className="grid gap-2 text-sm font-medium">
            <span className="inline-flex items-center gap-2">
              <CalendarDays aria-hidden="true" size={16} />
              Date
            </span>
            <input className="input" type="date" disabled />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            <span className="inline-flex items-center gap-2">
              <Clock aria-hidden="true" size={16} />
              Earliest time
            </span>
            <input className="input" type="time" disabled />
          </label>
          <Button type="submit" disabled>
            <Search aria-hidden="true" size={18} />
            Search
          </Button>
        </div>
      </form>
    </section>
  );
}
