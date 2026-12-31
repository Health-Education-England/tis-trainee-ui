import { act, render, screen } from "@testing-library/react";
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
  });
});
