import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="grid gap-3">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <Link className="text-metro-a underline-offset-4 hover:underline" to="/">
        Return to schedule search
      </Link>
    </section>
  );
}
