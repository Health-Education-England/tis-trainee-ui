import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { Router } from "react-router-dom";
import store from "../../redux/store/store";
import history from "../../components/navigation/history";
import { FormsService } from "../../services/FormsService";
import { FormRHome } from "../../components/forms/form-builder/form-r/FormRHome";
import { useLtftHomeStartover } from "../hooks/useLtftHomeStartover";
import { checkPush } from "../FormBuilderUtilities";
import { LifeCycleState } from "../../models/LifeCycleState";

jest.mock("../../services/FormsService");
jest.mock("../../components/common/ToastMessage");
jest.mock("../hooks/useIsLtftPilot", () => ({ useIsLtftPilot: () => true }));

HTMLDialogElement.prototype.showModal = jest.fn();
HTMLDialogElement.prototype.close = jest.fn();

const { prototype } = FormsService;

const LtftHomeHook = () => {
  useLtftHomeStartover();
  return null;
};

const forms = [
  {
    formName: "formA" as const,
    url: "/formr-a",
    home: <FormRHome />,
    fetchList: prototype.getTraineeFormRPartAList as jest.Mock
  },
  {
    formName: "formB" as const,
    url: "/formr-b",
    home: <FormRHome />,
    fetchList: prototype.getTraineeFormRPartBList as jest.Mock
  },
  {
    formName: "ltft" as const,
    url: "/ltft",
    home: <LtftHomeHook />,
    fetchList: prototype.getLtftSummaryList as jest.Mock
  }
];

const flush = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve));
  });

describe("After an action on the home page list", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.scrollTo = jest.fn();
  });

  it.each(forms)(
    "fetches the list once each time - $formName",
    async ({ formName, url, home, fetchList }) => {
      fetchList.mockResolvedValue({ data: [] });
      history.push(url);
      render(
        <Provider store={store}>
          <Router history={history}>{home}</Router>
        </Provider>
      );
      await flush();
      expect(fetchList).toHaveBeenCalledTimes(1);

      act(() => checkPush(formName, "formsList"));
      await flush();
      expect(fetchList).toHaveBeenCalledTimes(2);

      act(() => checkPush(formName, "formsList"));
      await flush();
      expect(fetchList).toHaveBeenCalledTimes(3);
    }
  );

  it("keeps the Form B list when a Form A draft finishes deleting after moving to Form B", async () => {
    const draftA = { id: "draft-a", lifecycleState: LifeCycleState.Draft };
    const draftB = { id: "draft-b", lifecycleState: LifeCycleState.Draft };
    const fetchListA = prototype.getTraineeFormRPartAList as jest.Mock;
    const fetchListB = prototype.getTraineeFormRPartBList as jest.Mock;
    fetchListA.mockResolvedValue({ data: [draftA] });
    fetchListB.mockResolvedValue({ data: [draftB] });
    let finishDelete = () => {};
    (prototype.deleteTraineeFormRPartA as jest.Mock).mockReturnValue(
      new Promise<void>(resolve => {
        finishDelete = resolve;
      })
    );
    history.push("/formr-a");
    render(
      <Provider store={store}>
        <Router history={history}>
          <FormRHome />
        </Router>
      </Provider>
    );
    await flush();

    fireEvent.click(screen.getByText("Start over"));
    fireEvent.click(screen.getByText("Confirm & Continue"));
    act(() => history.push("/formr-b"));
    await flush();
    expect(store.getState().formA.status).toBe("deleting");
    finishDelete();
    await flush();

    expect(prototype.deleteTraineeFormRPartA).toHaveBeenCalledWith("draft-a");
    expect(store.getState().formA.status).toBe("idle");
    expect(fetchListA).toHaveBeenCalledTimes(1);
    expect(fetchListB).toHaveBeenCalledTimes(1);
    expect(store.getState().forms.draftFormProps?.id).toBe("draft-b");
  });
});
