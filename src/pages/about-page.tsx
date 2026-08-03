import logoUrl from "../../docs/logo.png";
import vibeMonkeyUrl from "../../docs/vibemonkey.png";

export function AboutPage() {
  return (
    <section className="grid gap-6">
      <h1 className="text-3xl font-semibold">About</h1>
      <p className="max-w-3xl text-muted-foreground">
        This is an unofficial static transit schedule tool. Schedule data will be generated from LA Metro public sources and may change without notice.
      </p>
      <p className="max-w-3xl text-muted-foreground">
        The application is designed to run on GitHub Pages without a backend service or browser-bundled secrets.
      </p>

      <div className="flex flex-wrap items-center gap-4" aria-label="Project logos">
        <img
          src={logoUrl}
          alt="LA Metro Schedule logo"
          className="size-24 rounded-full border border-border bg-surface object-cover shadow-sm"
        />
        <img
          src={vibeMonkeyUrl}
          alt="Vibe Monkey logo"
          className="size-24 rounded-full border border-border bg-surface object-cover shadow-sm"
        />
      </div>
    </section>
  );
}
