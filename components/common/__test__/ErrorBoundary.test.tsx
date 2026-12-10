import { render, screen } from "@testing-library/react";
import { ErrorBoundary } from "../ErrorBoundary";

const Kerboom = () => {
  throw new Error("Kerboom!!");
};

describe("ErrorBoundary", () => {
  let consoleError: jest.SpyInstance;

  beforeEach(() => {
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it("renders its children when nothing throws", () => {
    render(
      <ErrorBoundary resetKey="/home">
        <p>child content</p>
      </ErrorBoundary>
    );
    expect(screen.getByText("child content")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the error page when a child throws", () => {
    render(
      <ErrorBoundary resetKey="/cct">
        <Kerboom />
      </ErrorBoundary>
    );
    expect(screen.getByRole("alert").textContent).toContain(
      "There was an error loading this page."
    );
  });

  it("keeps the error page until the resetKey changes, then renders the children again", () => {
    const { rerender } = render(
      <ErrorBoundary resetKey="/cct">
        <Kerboom />
      </ErrorBoundary>
    );

    rerender(
      <ErrorBoundary resetKey="/cct">
        <p>child content</p>
      </ErrorBoundary>
    );
    expect(screen.getByRole("alert")).toBeTruthy();

    rerender(
      <ErrorBoundary resetKey="/home">
        <p>child content</p>
      </ErrorBoundary>
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("child content")).toBeTruthy();
  });
});
