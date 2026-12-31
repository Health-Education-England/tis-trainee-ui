import { ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { Router } from "react-router-dom";
import store from "../../../redux/store/store";
import history from "../../../components/navigation/history";
import { updatedRedirected } from "../../../redux/slices/userSlice";
import { useRedirectHandler } from "../useRedirectHandler";

const renderHandler = () =>
  renderHook(() => useRedirectHandler(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Provider store={store}>
        <Router history={history}>{children}</Router>
      </Provider>
    )
  });

describe("useRedirectHandler", () => {
  beforeEach(() => {
    store.dispatch(updatedRedirected(false));
  });

  it("removes only the redirected parameter from the URL", () => {
    history.push("/home?redirected=1&abc=123");
    renderHandler();

    expect(window.location.pathname).toBe("/home");
    expect(window.location.search).toBe("?abc=123");
    expect(store.getState().user.redirected).toBe(true);
  });

  it("adds one history entry per page and keeps its state after a redirect", () => {
    history.push("/home?redirected=1");
    renderHandler();
    const entries = window.history.length;

    act(() => history.push("/ltft/1/create/start-date", { fieldName: "wte" }));

    expect(window.history.length).toBe(entries + 1);
    expect(window.history.state.state).toEqual({ fieldName: "wte" });
  });
});
