import { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { Route, Router } from "react-router-dom";
import store from "../../../redux/store/store";
import history from "../../../components/navigation/history";
import { FormsService } from "../../../services/FormsService";
import {
  deleteLtft,
  resetToInitLtft,
  saveLtft,
  updatedLtft
} from "../../../redux/slices/ltftSlice";
import {
  mockLtftDraftFirstSuccessSaveResponseDto,
  mockLtftNewFormObj
} from "../../../mock-data/mock-ltft-data";
import { mapLtftDtoToObj } from "../../ltftUtilities";
import { useLtftFormLoad } from "../useLtftFormLoad";

jest.mock("../../../services/FormsService");
jest.mock("../../../components/common/ToastMessage");

const savedDto = mockLtftDraftFirstSuccessSaveResponseDto;
const savedId = savedDto.id as string;
const getLtftFormById = FormsService.prototype.getLtftFormById as jest.Mock;

const renderAt = (path: string, page: "create" | "view") => {
  history.push(path);
  return renderHook(() => useLtftFormLoad(page), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Provider store={store}>
        <Router history={history}>
          <Route path={[`/ltft/new/${page}`, `/ltft/:id/${page}`]}>
            {children}
          </Route>
        </Router>
      </Provider>
    )
  });
};

describe("useLtftFormLoad", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    store.dispatch(resetToInitLtft());
    getLtftFormById.mockResolvedValue({ data: savedDto });
  });

  it.each(["create", "view"] as const)(
    "loads a saved form that is not in the store on the %s page",
    async page => {
      const { result } = renderAt(`/ltft/${savedId}/${page}`, page);

      expect(result.current.loadStatus).toBe("loading");
      await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
      expect(getLtftFormById).toHaveBeenCalledTimes(1);
      expect(getLtftFormById).toHaveBeenCalledWith(savedId);
      expect(result.current.formData.id).toBe(savedId);
    }
  );

  it("loads the form in the URL when the store holds a different one", async () => {
    store.dispatch(
      updatedLtft({ ...mapLtftDtoToObj(savedDto), id: "another-form" })
    );
    const { result } = renderAt(`/ltft/${savedId}/view`, "view");

    expect(result.current.loadStatus).toBe("loading");
    await waitFor(() => expect(result.current.formData.id).toBe(savedId));
  });

  it("does not refetch a form that is already in the store", () => {
    store.dispatch(updatedLtft(mapLtftDtoToObj(savedDto)));
    const { result } = renderAt(`/ltft/${savedId}/view`, "view");

    expect(result.current.loadStatus).toBe("ready");
    expect(getLtftFormById).not.toHaveBeenCalled();
  });

  it("does not refetch a deleted form when Start over resets the store", () => {
    store.dispatch(updatedLtft(mapLtftDtoToObj(savedDto)));
    renderAt(`/ltft/${savedId}/create`, "create");

    act(() => {
      store.dispatch(resetToInitLtft());
    });

    expect(getLtftFormById).not.toHaveBeenCalled();
  });

  it("reports a failed load", async () => {
    getLtftFormById.mockRejectedValue(new Error("not found"));
    const { result } = renderAt(`/ltft/${savedId}/create`, "create");

    await waitFor(() => expect(result.current.loadStatus).toBe("failed"));
  });

  it("keeps showing the form when deleting it fails", () => {
    store.dispatch(updatedLtft(mapLtftDtoToObj(savedDto)));
    const { result } = renderAt(`/ltft/${savedId}/create`, "create");

    act(() => {
      store.dispatch({ type: deleteLtft.rejected.type, error: {} });
    });

    expect(store.getState().ltft.status).toBe("failed");
    expect(result.current.loadStatus).toBe("ready");
  });

  it("reports an unsaved form that is no longer in the store as not started", () => {
    const { result } = renderAt("/ltft/new/create", "create");

    expect(result.current.loadStatus).toBe("notStarted");
    expect(getLtftFormById).not.toHaveBeenCalled();
  });

  it.each(["create", "view"] as const)(
    "puts the id in the URL after the first save on the %s page",
    page => {
      store.dispatch(updatedLtft(mockLtftNewFormObj));
      const { result } = renderAt(`/ltft/new/${page}`, page);
      expect(result.current.loadStatus).toBe("ready");

      act(() => {
        store.dispatch({
          type: saveLtft.fulfilled.type,
          payload: {
            data: mapLtftDtoToObj(savedDto),
            isAutoSave: true,
            isSubmit: false,
            showFailToastOnly: false
          }
        });
      });

      expect(history.location.pathname).toBe(`/ltft/${savedId}/${page}`);
      expect(result.current.loadStatus).toBe("ready");
      expect(getLtftFormById).not.toHaveBeenCalled();
    }
  );
});
