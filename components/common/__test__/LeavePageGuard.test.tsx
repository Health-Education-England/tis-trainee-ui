import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Router } from "react-router-dom";
import history from "../../navigation/history";
import { LeavePageGuard } from "../LeavePageGuard";

HTMLDialogElement.prototype.showModal = jest.fn();

const guard = (hasUnsavedChanges: boolean, isSaving = false) => (
  <MemoryRouter>
    <LeavePageGuard hasUnsavedChanges={hasUnsavedChanges} isSaving={isSaving} />
  </MemoryRouter>
);

const isUnloadCancelled = () => {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

describe("LeavePageGuard", () => {
  it("lets the page unload when there are no unsaved changes", () => {
    render(guard(false));
    expect(isUnloadCancelled()).toBe(false);
  });

  it("asks the browser to warn before the page unloads while there are unsaved changes", () => {
    render(guard(true));
    expect(isUnloadCancelled()).toBe(true);
  });

  it("asks the browser to warn before the page unloads during a save", () => {
    render(guard(false, true));
    expect(isUnloadCancelled()).toBe(true);
  });

  it("stops asking once there are no unsaved changes left", () => {
    const { rerender } = render(guard(true));
    rerender(guard(false));
    expect(isUnloadCancelled()).toBe(false);
  });

  it("stops asking once it's removed from the page", () => {
    const { unmount } = render(guard(true));
    unmount();
    expect(isUnloadCancelled()).toBe(false);
  });

  describe("with an allowed path", () => {
    const formPath = "/ltft/form-1/create/";

    const renderOnForm = (isSaving = false) => {
      act(() => history.push(`${formPath}your-programme`));
      render(
        <Router history={history}>
          <LeavePageGuard
            hasUnsavedChanges
            isSaving={isSaving}
            allowedPath={formPath}
          />
        </Router>
      );
    };

    it("lets the trainee move within the path without a warning", () => {
      renderOnForm();
      act(() => history.push(`${formPath}start-date`));

      expect(history.location.pathname).toBe(`${formPath}start-date`);
      expect(screen.queryByText("You have unsaved changes")).toBeNull();
    });

    it.each(["/ltft/form-1/view", "/ltft/form-2/create/start-date"])(
      "still warns before going to %s",
      path => {
        renderOnForm();
        act(() => history.push(path));

        expect(history.location.pathname).toBe(`${formPath}your-programme`);
        expect(screen.getByText("You have unsaved changes")).toBeTruthy();
      }
    );

    it("still blocks moves within the path during a save", () => {
      renderOnForm(true);
      act(() => history.push(`${formPath}start-date`));

      expect(history.location.pathname).toBe(`${formPath}your-programme`);
    });

    it.each(["Stay on this page", "Leave without saving"])(
      "keeps the URL and page in step after Forward is pressed with the warning open, then '%s'",
      async answer => {
        const goAndWait = async (delta: number) => {
          await act(async () => {
            const hasMoved = new Promise(resolve =>
              window.addEventListener("popstate", resolve, { once: true })
            );
            history.go(delta);
            await hasMoved;
          });
        };
        act(() => history.push("/ltft"));
        renderOnForm();
        act(() => history.push(`${formPath}start-date`));
        await goAndWait(-1);
        await goAndWait(-1);
        expect(screen.getByText("You have unsaved changes")).toBeTruthy();

        await goAndWait(1);
        fireEvent.click(screen.getByText(answer));
        await act(() => new Promise(resolve => setTimeout(resolve, 50)));

        expect(history.location.pathname).toBe(`${formPath}your-programme`);
        expect(window.location.pathname).toBe(`${formPath}your-programme`);
        expect(screen.queryByText("You have unsaved changes")).toBeNull();
      }
    );
  });
});
