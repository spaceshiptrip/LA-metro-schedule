import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders the bootstrap schedule search shell", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: /find direct la metro rail trips/i })).toBeInTheDocument();
  });
});
