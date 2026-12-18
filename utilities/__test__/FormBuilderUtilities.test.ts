import {
  mockTransformedCombinedReferenceData,
  mockedCombinedReference
} from "../../mock-data/combinedReferenceData";
import { mockForms } from "../../mock-data/formr-list";
import { mockTraineeProfile } from "../../mock-data/trainee-profile";
import { CombinedReferenceData } from "../../models/CombinedReferenceData";
import { LifeCycleState } from "../../models/LifeCycleState";
import { updatedTraineeProfileData } from "../../redux/slices/traineeProfileSlice";
import store from "../../redux/store/store";
import {
  BtnLocation,
  checkPush,
  continueToConfirm,
  getDraftFormId,
  getEditPageLocation,
  handleSaveRedirect,
  prepLtftFormData,
  setDraftFormRProps,
  setFormRDataForSubmit,
  transformReferenceData
} from "../FormBuilderUtilities";
import formAJson from "../../components/forms/form-builder/form-r/part-a/formA.json";
import formBJson from "../../components/forms/form-builder/form-r/part-b/formB.json";
import { formANew } from "../../mock-data/draft-formr-parta";
import { draftFormRPartB } from "../../mock-data/draft-formr-partb";
import {
  Form,
  FormName
} from "../../components/forms/form-builder/FormBuilder";
import { FormRPartA } from "../../models/FormRPartA";
import { FormRPartB } from "../../models/FormRPartB";
import history from "../../components/navigation/history";
import { resetToInitFormA, saveFormA } from "../../redux/slices/formASlice";
import { resetToInitFormB, saveFormB } from "../../redux/slices/formBSlice";
import { updatedFormsRefreshNeeded } from "../../redux/slices/formsSlice";
import {
  resetToInitLtft,
  saveLtft,
  updatedLtft
} from "../../redux/slices/ltftSlice";
import { mockLtftNewFormObj } from "../../mock-data/mock-ltft-data";
import { updatedLtftFormsRefreshNeeded } from "../../redux/slices/ltftSummaryListSlice";

describe("transformReferenceData", () => {
  beforeEach(() => {
    store.dispatch(updatedTraineeProfileData(mockTraineeProfile));
  });

  it("should transform reference data to a new format", () => {
    const data: CombinedReferenceData = mockedCombinedReference;
    const expected = mockTransformedCombinedReferenceData;
    const result = transformReferenceData(data);
    expect(result).toEqual(expected);
  });
});

describe("Get the latest 'draft' form version to open ", () => {
  // Test the draft form priority logic
  it("should return null if forms list is empty", () => {
    expect(setDraftFormRProps([])).toBe(null);
  });

  it("should return null if forms list only contains submitted forms", () => {
    expect(setDraftFormRProps(mockForms.slice(1, 3))).toBe(null);
  });

  it("should return the unsubmitted form", () => {
    expect(setDraftFormRProps(mockForms)).toEqual({
      id: "3",
      lifecycleState: LifeCycleState.Unsubmitted
    });
  });

  it("should return the single draft form", () => {
    expect(setDraftFormRProps(mockForms.slice(1, 4))).toEqual({
      id: "4",
      lifecycleState: LifeCycleState.Draft
    });
  });

  it("should return the most recent form between draft and local forms", () => {
    const forms = mockForms.slice(3, 5);
    expect(setDraftFormRProps(forms)).toEqual({
      id: "4",
      lifecycleState: LifeCycleState.Draft
    });
  });
});

describe("Set formData for submit", () => {
  it("should set user-input hidden form fields to null before submit", () => {
    const result = setFormRDataForSubmit(
      formAJson as Form,
      formANew as FormRPartA
    );
    expect((result as FormRPartA).cctSpecialty1).toBeNull();
    expect((result as FormRPartA).cctSpecialty2).toBeNull();
  });
});

describe("For submission, set blank work site data to null", () => {
  const formBWithBlankSites: FormRPartB = {
    ...draftFormRPartB,
    work: [
      {
        ...draftFormRPartB.work[0],
        trainingPost: "No",
        site: "",
        siteLocation: "   ",
        siteKnownAs: ""
      },
      draftFormRPartB.work[1]
    ]
  };

  it("should set blank site details to null before submission", () => {
    const result = setFormRDataForSubmit(
      formBJson as Form,
      formBWithBlankSites
    ) as FormRPartB;
    expect(result.work[0].site).toBeNull();
    expect(result.work[0].siteLocation).toBeNull();
    expect(result.work[0].siteKnownAs).toBeNull();
  });

  it("should leave non-blank site details untouched before submit", () => {
    const result = setFormRDataForSubmit(
      formBJson as Form,
      formBWithBlankSites
    ) as FormRPartB;
    expect(result.work[1]).toEqual(draftFormRPartB.work[1]);
  });
});

describe("Set formData programmeName for submit", () => {
  beforeEach(() => {
    store.dispatch(updatedTraineeProfileData(mockTraineeProfile));
  });

  it("should derive programme name and local office from the linked programme before submit", () => {
    const linkedProgramme = mockTraineeProfile.programmeMemberships[0];
    const result = setFormRDataForSubmit(
      formAJson as Form,
      {
        ...formANew,
        programmeMembershipId: linkedProgramme.tisId
      } as FormRPartA
    );

    expect((result as FormRPartA).programmeName).toEqual(
      linkedProgramme.programmeName
    );
    expect((result as FormRPartA).localOfficeName).toEqual(
      linkedProgramme.managingDeanery
    );
    expect((result as FormRPartA).programmeSpecialty).toEqual(
      linkedProgramme.programmeName
    );
  });

  it("should fall back to the saved prog name and local office if the profile no longer has the prog used for the original linkage.", () => {
    const result = setFormRDataForSubmit(
      formAJson as Form,
      {
        ...formANew,
        programmeMembershipId: "no-longer-in-the-profile-data",
        programmeName: "saved prog name",
        localOfficeName: "saved local office",
        programmeSpecialty: "saved prog specialty"
      } as FormRPartA
    );

    expect((result as FormRPartA).programmeName).toEqual("saved prog name");
    expect((result as FormRPartA).localOfficeName).toEqual(
      "saved local office"
    );
    expect((result as FormRPartA).programmeSpecialty).toEqual(
      "saved prog specialty"
    );
  });
});

describe("getDraftFormId", () => {
  it("should return formData.id if it exists for formA", () => {
    const formData: FormRPartA = {
      id: "123",
      traineeTisId: "456"
    } as FormRPartA;
    const formName = "formA";
    const result = getDraftFormId(formData, formName);
    expect(result).toBe("123");
  });

  it("should return newFormId from store if formData.id does not exist for formB", () => {
    const formData: FormRPartB = { traineeTisId: "456" } as FormRPartB;
    const formName = "formB";
    const mockState = {
      formB: {
        newFormId: "newFormBId"
      }
    };
    jest.spyOn(store, "getState").mockReturnValue(mockState as any);

    const result = getDraftFormId(formData, formName);
    expect(result).toBe("newFormBId");
  });
});

jest.mock("../../components/navigation/history");

describe("handleSaveRedirect", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Test successful redirects for all form types
  const successCases = [
    { formName: "formA", path: "/formr-a" },
    { formName: "formB", path: "/formr-b" },
    { formName: "ltft", path: "/ltft" }
  ];

  successCases.forEach(({ formName, path }) => {
    it(`should redirect to ${path} when saveStatus is 'succeeded' for ${formName}`, () => {
      const mockState = {
        [formName]: { saveStatus: "succeeded" }
      };
      jest.spyOn(store, "getState").mockReturnValue(mockState as any);

      handleSaveRedirect(formName as FormName, true);

      expect(history.push).toHaveBeenCalledWith(path);
    });
  });

  // Test saveStatus values
  const saveStatusCases = ["idle", "failed"];

  saveStatusCases.forEach(status => {
    it(`should not redirect when saveStatus is '${status}'`, () => {
      const mockState = {
        formA: { saveStatus: status }
      };
      jest.spyOn(store, "getState").mockReturnValue(mockState as any);

      handleSaveRedirect("formA", true);

      expect(history.push).not.toHaveBeenCalled();
    });
  });

  // Test shouldRedirect parameter
  it("should not redirect when shouldRedirect is false even if saveStatus is 'succeeded'", () => {
    const mockState = {
      formA: { saveStatus: "succeeded" }
    };
    jest.spyOn(store, "getState").mockReturnValue(mockState as any);

    handleSaveRedirect("formA", false);

    expect(history.push).not.toHaveBeenCalled();
  });

  // Test both conditions must be met
  it("should only redirect when both conditions are met (saveStatus='succeeded' AND shouldRedirect=true)", () => {
    const mockState = {
      ltft: { saveStatus: "succeeded" }
    };
    jest.spyOn(store, "getState").mockReturnValue(mockState as any);

    // Both met
    handleSaveRedirect("ltft", true);
    expect(history.push).toHaveBeenCalledWith("/ltft");

    jest.clearAllMocks();

    // Only one met
    handleSaveRedirect("ltft", false);
    expect(history.push).not.toHaveBeenCalled();

    mockState.ltft.saveStatus = "failed";
    handleSaveRedirect("ltft", true);
    expect(history.push).not.toHaveBeenCalled();
  });
});

describe("checkPush", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should dispatch updatedFormsRefreshNeeded when btnLocation is formsList and formName is not ltft", () => {
    const dispatchSpy = jest.spyOn(store, "dispatch");

    checkPush("formA", "formsList");

    expect(dispatchSpy).toHaveBeenCalledWith(updatedFormsRefreshNeeded(true));
  });

  it("should dispatch updatedLtftFormsRefreshNeeded when btnLocation is formsList and formName is ltft", () => {
    const dispatchSpy = jest.spyOn(store, "dispatch");

    checkPush("ltft", "formsList");

    expect(dispatchSpy).toHaveBeenCalledWith(
      updatedLtftFormsRefreshNeeded(true)
    );
  });

  it.each([
    ["formA", "/formr-a"],
    ["formB", "/formr-b"],
    ["ltft", "/ltft"]
  ])(
    "should navigate to '%s' when btnLocation is not formsList and formName is %s",
    (formName, expectedPath) => {
      const btnLocation: BtnLocation = "form";
      checkPush(formName as FormName, btnLocation);
      expect(history.push).toHaveBeenCalledWith(expectedPath);
    }
  );
});

describe("LTFT form ids", () => {
  const savedId = "saved-ltft-id";
  const unsavedCopy = {
    ...mockLtftNewFormObj,
    pmId: mockTraineeProfile.programmeMemberships[0].tisId as string
  };
  const recordFirstSave = () => {
    const meta = { requestId: "first-save", arg: { isAutoSave: true } };
    store.dispatch({ type: saveLtft.pending.type, meta });
    store.dispatch({
      type: saveLtft.fulfilled.type,
      payload: {
        data: { ...unsavedCopy, id: savedId, lastModified: new Date() },
        isAutoSave: true,
        isSubmit: false,
        showFailToastOnly: false
      },
      meta
    });
  };

  beforeEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    store.dispatch(resetToInitLtft());
    store.dispatch(
      updatedTraineeProfileData({
        ...mockTraineeProfile,
        programmeMemberships: [
          {
            ...mockTraineeProfile.programmeMemberships[0],
            endDate: "2999-01-01"
          }
        ]
      })
    );
    store.dispatch(updatedLtft(unsavedCopy));
  });

  it("should keep the saved id when the form data being prepped has none", () => {
    recordFirstSave();

    prepLtftFormData(unsavedCopy);

    expect(store.getState().ltft.formData.id).toBe(savedId);
  });

  it("should review and edit an unsaved form on the new routes", () => {
    continueToConfirm("ltft", unsavedCopy);

    expect(history.push).toHaveBeenCalledWith("/ltft/new/view");
    expect(getEditPageLocation("ltft", "wte")).toEqual({
      pathname: "/ltft/new/create",
      state: { fieldName: "wte" }
    });
  });

  it("should review and edit a saved form on its id routes", () => {
    recordFirstSave();

    continueToConfirm("ltft", unsavedCopy);

    expect(history.push).toHaveBeenCalledWith(`/ltft/${savedId}/view`);
    expect(getEditPageLocation("ltft", "wte").pathname).toBe(
      `/ltft/${savedId}/create`
    );
  });
});

describe("Form R form ids", () => {
  const savedId = "saved-formr-id";

  beforeEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    store.dispatch(resetToInitFormA());
    store.dispatch(resetToInitFormB());
  });

  it.each([
    ["formA" as const, "/formr-a", saveFormA],
    ["formB" as const, "/formr-b", saveFormB]
  ])(
    "should keep the saved id in the store when %s goes to review",
    (formName, url, save) => {
      const unsavedCopy = { forename: "edited" };
      const meta = { requestId: "first-save", arg: { isAutoSave: false } };
      store.dispatch({ type: save.pending.type, meta });
      store.dispatch({
        type: save.fulfilled.type,
        payload: { data: { id: savedId }, isAutoSave: false, isSubmit: false },
        meta
      });

      continueToConfirm(formName, unsavedCopy);

      expect(store.getState()[formName].formData).toEqual({
        forename: "edited",
        id: savedId
      });
      expect(history.push).toHaveBeenCalledWith(`${url}/${savedId}/view`);
    }
  );

  it.each([
    ["formA" as const, "/formr-a"],
    ["formB" as const, "/formr-b"]
  ])("should review an unsaved %s on the new route", (formName, url) => {
    continueToConfirm(formName, {});

    expect(history.push).toHaveBeenCalledWith(`${url}/new/view`);
  });
});
