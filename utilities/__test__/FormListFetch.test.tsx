import { act, render } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import store from "../../redux/store/store";
import { FormsService } from "../../services/FormsService";
import { FormRHome } from "../../components/forms/form-builder/form-r/FormRHome";
import { useLtftHomeStartover } from "../hooks/useLtftHomeStartover";
import { checkPush } from "../FormBuilderUtilities";

jest.mock("../../services/FormsService");
jest.mock("../../components/common/ToastMessage");
jest.mock("../hooks/useIsLtftPilot", () => ({ useIsLtftPilot: () => true }));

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
  it.each(forms)(
    "fetches the list once each time - $formName",
    async ({ formName, url, home, fetchList }) => {
      window.scrollTo = jest.fn();
      fetchList.mockResolvedValue({ data: [] });
      render(
        <Provider store={store}>
          <MemoryRouter initialEntries={[url]}>{home}</MemoryRouter>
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
});
