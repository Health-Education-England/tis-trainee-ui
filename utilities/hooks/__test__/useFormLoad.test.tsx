import { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { Route, Router } from "react-router-dom";
import store from "../../../redux/store/store";
import history from "../../../components/navigation/history";
import { FormsService } from "../../../services/FormsService";
import {
  deleteFormA,
  saveFormA,
  updatedFormA
} from "../../../redux/slices/formASlice";
import {
  deleteFormB,
  saveFormB,
  updatedFormB
} from "../../../redux/slices/formBSlice";
import {
  deleteLtft,
  saveLtft,
  updatedLtft
} from "../../../redux/slices/ltftSlice";
import { formASavedDraft } from "../../../mock-data/draft-formr-parta";
import { draftFormRPartB } from "../../../mock-data/draft-formr-partb";
import { mockLtftDraftFirstSuccessSaveResponseDto } from "../../../mock-data/mock-ltft-data";
import { mapLtftDtoToObj } from "../../ltftUtilities";
import { resetForm } from "../../FormBuilderUtilities";
import { useFormLoad } from "../useFormLoad";

jest.mock("../../../services/FormsService");
jest.mock("../../../components/common/ToastMessage");

const { prototype } = FormsService;
const savedLtftDto = mockLtftDraftFirstSuccessSaveResponseDto;

const forms = [
  {
    formName: "formA" as const,
    url: "/formr-a",
    getForm: prototype.getTraineeFormRPartAByFormId as jest.Mock,
    response: formASavedDraft,
    savedForm: formASavedDraft,
    update: (form: any) => updatedFormA(form),
    saving: saveFormA.pending.type,
    saved: saveFormA.fulfilled.type,
    saveFailed: saveFormA.rejected.type,
    deleteFailed: deleteFormA.rejected.type
  },
  {
    formName: "formB" as const,
    url: "/formr-b",
    getForm: prototype.getTraineeFormRPartBByFormId as jest.Mock,
    response: draftFormRPartB,
    savedForm: draftFormRPartB,
    update: (form: any) => updatedFormB(form),
    saving: saveFormB.pending.type,
    saved: saveFormB.fulfilled.type,
    saveFailed: saveFormB.rejected.type,
    deleteFailed: deleteFormB.rejected.type
  },
  {
    formName: "ltft" as const,
    url: "/ltft",
    getForm: prototype.getLtftFormById as jest.Mock,
    response: savedLtftDto,
    savedForm: mapLtftDtoToObj(savedLtftDto),
    update: (form: any) => updatedLtft(form),
    saving: saveLtft.pending.type,
    saved: saveLtft.fulfilled.type,
    saveFailed: saveLtft.rejected.type,
    deleteFailed: deleteLtft.rejected.type
  }
];

describe.each(forms)(
  "useFormLoad - $formName",
  ({
    formName,
    url,
    getForm,
    response,
    savedForm,
    update,
    saving,
    saved,
    saveFailed,
    deleteFailed
  }) => {
    const savedId = savedForm.id as string;

    const renderAt = (
      id: string,
      page: "create" | "view",
      locationState?: object
    ) => {
      history.push(`${url}/${id}/${page}`, locationState);
      const statuses: string[] = [];
      const hook = renderHook(
        () => {
          const status = useFormLoad(formName, page);
          statuses.push(status);
          return status;
        },
        {
          wrapper: ({ children }: { children: ReactNode }) => (
            <Provider store={store}>
              <Router history={history}>
                <Route path={[`${url}/new/${page}`, `${url}/:id/${page}`]}>
                  {children}
                </Route>
              </Router>
            </Provider>
          )
        }
      );
      return { ...hook, statuses };
    };

    beforeEach(() => {
      jest.clearAllMocks();
      resetForm(formName);
      getForm.mockResolvedValue({ data: response });
    });

    it.each(["create", "view"] as const)(
      "loads a saved form that is not in the store on the %s page",
      async page => {
        const { result } = renderAt(savedId, page);

        expect(result.current).toBe("loading");
        await waitFor(() => expect(result.current).toBe("ready"));
        expect(getForm).toHaveBeenCalledTimes(1);
        expect(getForm).toHaveBeenCalledWith(savedId);
        expect(store.getState()[formName].formData.id).toBe(savedId);
      }
    );

    it("loads the form in the URL when the store holds a different one", async () => {
      store.dispatch(update({ ...savedForm, id: "another-form" }));
      const { result } = renderAt(savedId, "view");

      expect(result.current).toBe("loading");
      await waitFor(() => expect(result.current).toBe("ready"));
      expect(getForm).toHaveBeenCalledWith(savedId);
    });

    it("does not refetch a form that is already in the store", () => {
      store.dispatch(update(savedForm));
      const { result } = renderAt(savedId, "view");

      expect(result.current).toBe("ready");
      expect(getForm).not.toHaveBeenCalled();
    });

    it("does not refetch a deleted form when Start over resets the store", () => {
      store.dispatch(update(savedForm));
      renderAt(savedId, "create");

      act(() => resetForm(formName));

      expect(getForm).not.toHaveBeenCalled();
    });

    it("reports a failed load", async () => {
      getForm.mockRejectedValue(new Error("not found"));
      const { result } = renderAt(savedId, "create");

      await waitFor(() => expect(result.current).toBe("failed"));
    });

    it("keeps showing the form when deleting it fails", () => {
      store.dispatch(update(savedForm));
      const { result } = renderAt(savedId, "create");

      act(() => {
        store.dispatch({ type: deleteFailed, error: {} });
      });

      expect(store.getState()[formName].status).toBe("failed");
      expect(result.current).toBe("ready");
    });

    it.each(["create", "view"] as const)(
      "puts the id in the URL after the first save on the %s page and keeps the location state",
      page => {
        const locationState = { fieldName: "email" };
        store.dispatch(update({ ...savedForm, id: undefined }));
        const { result } = renderAt("new", page, locationState);
        expect(result.current).toBe("new");

        const meta = { requestId: "first-save", arg: { isQuiet: true } };
        act(() => {
          store.dispatch({ type: saving, meta });
          store.dispatch({
            type: saved,
            payload: { data: savedForm, isQuiet: true, isSubmit: false },
            meta
          });
        });

        expect(history.location.pathname).toBe(`${url}/${savedId}/${page}`);
        expect(history.location.state).toEqual(locationState);
        expect(result.current).toBe("ready");
        expect(getForm).not.toHaveBeenCalled();
      }
    );

    describe("when a new form's first save is still running", () => {
      const meta = { requestId: "first-save", arg: { isQuiet: true } };

      beforeEach(() => {
        store.dispatch(update({ ...savedForm, id: undefined }));
      });

      it("keeps showing the form that is being saved", () => {
        const { result } = renderAt("new", "create");
        act(() => {
          store.dispatch({ type: saving, meta });
        });

        expect(result.current).toBe("new");
      });

      it.each(["create", "view"] as const)(
        "waits when the %s page is reopened, then opens the saved draft",
        page => {
          store.dispatch({ type: saving, meta });
          const { result, statuses } = renderAt("new", page);
          expect(result.current).toBe("loading");

          act(() => {
            store.dispatch({
              type: saved,
              payload: { data: savedForm, isQuiet: true, isSubmit: false },
              meta
            });
          });

          expect(result.current).toBe("ready");
          expect(statuses).not.toContain("new");
          expect(history.location.pathname).toBe(`${url}/${savedId}/${page}`);
        }
      );

      it("shows the new form again if the save fails", () => {
        store.dispatch({ type: saving, meta });
        const { result } = renderAt("new", "create");
        expect(result.current).toBe("loading");

        act(() => {
          store.dispatch({
            type: saveFailed,
            payload: {
              error: { message: "failed" },
              isQuiet: true,
              isSubmit: false
            },
            meta
          });
        });

        expect(result.current).toBe("new");
      });
    });
  }
);
