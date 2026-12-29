import { act, render } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import store from "../../redux/store/store";
import { FormsService } from "../../services/FormsService";
import {
  Form,
  FormName
} from "../../components/forms/form-builder/FormBuilder";
import { FormRHome } from "../../components/forms/form-builder/form-r/FormRHome";
import { formASavedDraft } from "../../mock-data/draft-formr-parta";
import { draftFormRPartB } from "../../mock-data/draft-formr-partb";
import { mockLtftDraftFirstSuccessSaveResponseDto } from "../../mock-data/mock-ltft-data";
import { useLtftHomeStartover } from "../hooks/useLtftHomeStartover";
import { mapLtftDtoToObj } from "../ltftUtilities";
import {
  FormDataType,
  resetForm,
  saveDraftForm
} from "../FormBuilderUtilities";

jest.mock("../../services/FormsService");
jest.mock("../../components/common/ToastMessage");
jest.mock("../hooks/useIsLtftPilot", () => ({ useIsLtftPilot: () => true }));
jest.mock("../ProfileUtilities", () => ({
  ...jest.requireActual("../ProfileUtilities"),
  findLinkedProgramme: () => ({ programmeName: "Test Programme" })
}));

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
    create: prototype.saveTraineeFormRPartA as jest.Mock,
    update: prototype.updateTraineeFormRPartA as jest.Mock,
    fetchList: prototype.getTraineeFormRPartAList as jest.Mock,
    savedForm: formASavedDraft as any
  },
  {
    formName: "formB" as const,
    url: "/formr-b",
    home: <FormRHome />,
    create: prototype.saveTraineeFormRPartB as jest.Mock,
    update: prototype.updateTraineeFormRPartB as jest.Mock,
    fetchList: prototype.getTraineeFormRPartBList as jest.Mock,
    savedForm: draftFormRPartB as any
  },
  {
    formName: "ltft" as const,
    url: "/ltft",
    home: <LtftHomeHook />,
    create: prototype.saveLtft as jest.Mock,
    update: prototype.updateLtft as jest.Mock,
    fetchList: prototype.getLtftSummaryList as jest.Mock,
    savedForm: mapLtftDtoToObj(mockLtftDraftFirstSuccessSaveResponseDto) as any
  }
];

const flush = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve));
  });

const save = (formName: FormName, formData: unknown) =>
  saveDraftForm(
    { name: formName, pages: [], declarations: [] } as Form,
    formData as FormDataType,
    true,
    false,
    false,
    false
  );

const holdNext = (request: jest.Mock, id: string) => {
  let release: () => void = () => {};
  const held = new Promise<void>(resolve => {
    release = resolve;
  });
  request.mockImplementationOnce(async form => {
    await held;
    return { data: { ...form, id } };
  });
  return () => release();
};

const answersSent = (request: jest.Mock) =>
  request.mock.calls.map(([form]) => [form.id ?? null, form.traineeTisId]);

describe.each(forms)(
  "Opening the home page during a save - $formName",
  ({ formName, url, home, create, update, fetchList, savedForm }) => {
    const otherForm = forms.find(form => form.formName !== formName)!;
    const newForm = { ...savedForm, id: undefined };

    const openHome = () =>
      render(
        <Provider store={store}>
          <MemoryRouter initialEntries={[url]}>{home}</MemoryRouter>
        </Provider>
      );

    beforeEach(() => {
      jest.resetAllMocks();
      window.scrollTo = jest.fn();
      forms.forEach(form => {
        resetForm(form.formName);
        form.update.mockImplementation(async data => ({ data }));
        form.fetchList.mockResolvedValue({ data: [] });
      });
    });

    it("waits for queued saves, then resets the form and fetches the list", async () => {
      const release = holdNext(otherForm.update, "other-id");
      const otherSave = save(otherForm.formName, {
        ...otherForm.savedForm,
        id: "other-id"
      });
      const queuedSave = save(formName, {
        ...savedForm,
        id: "old-id",
        traineeTisId: "old"
      });
      await flush();
      openHome();
      await flush();
      expect(fetchList).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();

      release();
      await Promise.all([otherSave, queuedSave]);
      await flush();

      expect(answersSent(update)).toEqual([["old-id", "old"]]);
      expect(fetchList).toHaveBeenCalledTimes(1);
      expect(update.mock.invocationCallOrder[0]).toBeLessThan(
        fetchList.mock.invocationCallOrder[0]
      );
      expect(store.getState()[formName].formData.id).toBeUndefined();
      expect(store.getState()[formName].newFormId).toBeUndefined();
    });

    it("makes one draft when a new form's first two saves overlap", async () => {
      const release = holdNext(create, "created-id");
      const firstSave = save(formName, { ...newForm, traineeTisId: "older" });
      const secondSave = save(formName, { ...newForm, traineeTisId: "newer" });
      await flush();
      openHome();
      await flush();

      release();
      await Promise.all([firstSave, secondSave]);
      await flush();

      expect(answersSent(create)).toEqual([[null, "older"]]);
      expect(answersSent(update)).toEqual([["created-id", "newer"]]);
    });

    it("still fetches the list when the save fails", async () => {
      update.mockRejectedValueOnce(new Error("failed"));
      const failedSave = save(formName, { ...savedForm, id: "old-id" });
      openHome();
      await failedSave;
      await flush();

      expect(fetchList).toHaveBeenCalledTimes(1);
      expect(store.getState()[formName].saveStatus).toBe("idle");
    });

    it("does not reset the form if the trainee leaves the home page first", async () => {
      const release = holdNext(create, "created-id");
      const firstSave = save(formName, newForm);
      await flush();
      const { unmount } = openHome();
      await flush();
      unmount();

      release();
      await firstSave;
      await flush();

      expect(store.getState()[formName].newFormId).toBe("created-id");
    });
  }
);
