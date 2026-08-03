export function AboutPage() {
  return (
    <section className="grid gap-4">
      <h1 className="text-3xl font-semibold">About</h1>
      <p className="max-w-3xl text-muted-foreground">
        This is an unofficial static transit schedule tool. Schedule data will be generated from LA Metro public sources and may change without notice.
      </p>
      <p className="max-w-3xl text-muted-foreground">
        The application is designed to run on GitHub Pages without a backend service or browser-bundled secrets.
      </p>
    </section>
  );
}
