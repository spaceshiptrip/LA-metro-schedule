const diagnostics = [
  ["App version", import.meta.env.VITE_APP_VERSION ?? "0.0.0"],
  ["Base path", import.meta.env.BASE_URL],
  ["Schedule source", "Not generated yet"],
  ["Real-time provider", "Not configured"],
];

export function DiagnosticsPage() {
  return (
    <section className="grid gap-4">
      <h1 className="text-3xl font-semibold">Diagnostics</h1>
      <dl className="grid max-w-2xl overflow-hidden rounded border border-border bg-surface">
        {diagnostics.map(([label, value]) => (
          <div className="grid gap-1 border-b border-border p-4 last:border-b-0 sm:grid-cols-2" key={label}>
            <dt className="font-medium">{label}</dt>
            <dd className="text-muted-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
