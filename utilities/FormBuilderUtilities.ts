import { CombinedReferenceData } from "../models/CombinedReferenceData";
import { FormRPartA } from "../models/FormRPartA";
import { KeyValue } from "../models/KeyValue";
import {
  saveFormA,
  updateFormA,
  deleteFormA,
  resetToInitFormA,
  updatedEditPageNumber,
  updatedFormALifecycleState
} from "../redux/slices/formASlice";
import store from "../redux/store/store";
import { queueSave, waitForSaves } from "./SliceUtilities";
import type {
  Form,
  FormData,
  FormName
} from "../components/forms/form-builder/FormBuilder";
import { showFormField } from "../components/forms/form-builder/FormRunnerUtilities";
import {
  saveFormB,
  updateFormB,
  deleteFormB,
  resetToInitFormB,
  updatedEditPageNumberB,
  updatedFormBLifecycleState
} from "../redux/slices/formBSlice";
import { FormRPartB } from "../models/FormRPartB";
import { LifeCycleState } from "../models/LifeCycleState";
import { CurriculumKeyValue } from "../models/CurriculumKeyValue";
import { IFormR } from "../models/IFormR";
import history from "../components/navigation/history";
import {
  deleteLtft,
  resetToInitLtft,
  saveLtft,
  updatedEditPageNumberLtft,
  updateLtft
} from "../redux/slices/ltftSlice";
import {
  fetchForms,
  updatedFormsRefreshNeeded
} from "../redux/slices/formsSlice";
import { updatedLtftFormsRefreshNeeded } from "../redux/slices/ltftSummaryListSlice";
import { LtftObjNew } from "../models/LtftTypes";
import { isPastIt } from "./DateUtilities";
import { toastSuccessText } from "./Constants";
import { showToast, ToastType } from "../components/common/ToastMessage";
import { buildFormRPrefill, processLinkedFormData } from "./FormRUtilities";
import { findLinkedProgramme } from "./ProfileUtilities";

export function mapItemToNewFormat(item: KeyValue): {
  value: string;
  label: string;
} {
  return {
    value: item.label,
    label: item.label
  };
}

// ----------------------------------------------------------
// Note - Lots of these functions below repeat the same logic for formA and formB - look to combine the form slices into one slice?

// This is used in FormBuilder to set the initial page value (needed because when reviewing/editing mutli-page form needs to take user to the correct page)
export function getEditPageNumber(formName: string) {
  if (formName === "formA") {
    return store.getState().formA.editPageNumber;
  } else if (formName === "formB") {
    return store.getState().formB.editPageNumber;
  } else if (formName === "ltft") {
    return store.getState().ltft.editPageNumber;
  }
  return 0;
}

export function resetForm(formName: string) {
  if (formName === "formA") {
    store.dispatch(resetToInitFormA());
  } else if (formName === "formB") {
    store.dispatch(resetToInitFormB());
  } else if (formName === "ltft") {
    store.dispatch(resetToInitLtft());
  }
}

export function resetFormAfterSaves(formName: FormName) {
  let isCancelled = false;
  void waitForSaves().then(() => {
    if (!isCancelled) resetForm(formName);
  });
  return () => {
    isCancelled = true;
  };
}

export function prepLtftFormData(formData: LtftObjNew) {
  const pmArrayNotPast = store
    .getState()
    .traineeProfile.traineeProfileData.programmeMemberships.filter(
      prog => !isPastIt(prog.endDate)
    );
  const linkedProgramme = findLinkedProgramme(formData.pmId, pmArrayNotPast);
  if (linkedProgramme) {
    const {
      programmeName,
      programmeNumber,
      startDate,
      endDate,
      designatedBodyCode,
      managingDeanery
    } = linkedProgramme;

    return {
      ...formData,
      id: getDraftFormId(formData, "ltft") ?? undefined,
      pmName: programmeName ?? "",
      pmNumber: programmeNumber ?? "",
      pmStartDate: startDate ?? "",
      pmEndDate: endDate ?? "",
      designatedBodyCode: designatedBodyCode ?? "",
      managingDeanery: managingDeanery ?? ""
    };
  }
}

export function continueToConfirm(formName: FormName) {
  const id = getDraftFormId(store.getState()[formName].formData, formName);
  history.push(`/${mapFormNameToUrl(formName)}/${id}/view`);
}

// review & submit
export function setEditPageNumber(formName: string, pageNumber: number) {
  if (formName === "formA") {
    store.dispatch(updatedEditPageNumber(pageNumber));
  } else if (formName === "formB") {
    store.dispatch(updatedEditPageNumberB(pageNumber));
  } else if (formName === "ltft") {
    store.dispatch(updatedEditPageNumberLtft(pageNumber));
  }
}

export function getEditPageLocation(formName: FormName, fieldName: string) {
  const id = getDraftFormId(store.getState()[formName].formData, formName);
  return {
    pathname: `/${mapFormNameToUrl(formName)}/${id || "new"}/create`,
    state: { fieldName }
  };
}

// ----------------------------------------------------------------------

export async function isFormDeleted(
  formName: FormName,
  formId: string
): Promise<boolean> {
  if (formName === "formA") {
    await store.dispatch(deleteFormA(formId));
  } else if (formName === "formB") {
    await store.dispatch(deleteFormB(formId));
  } else if (formName === "ltft") {
    await store.dispatch(deleteLtft(formId));
  }
  const state = store.getState();
  return state[formName].status === "succeeded";
}

export type BtnLocation = "formsList" | "form" | "formView";

export function checkPush(formName: FormName, btnLocation: BtnLocation) {
  resetForm(formName);
  if (btnLocation === "formsList") {
    if (formName !== "ltft") {
      store.dispatch(updatedFormsRefreshNeeded(true));
    } else store.dispatch(updatedLtftFormsRefreshNeeded(true));
  } else {
    const mappedUrl = mapFormNameToUrl(formName);
    history.push(`/${mappedUrl}`);
  }
}

// ----------------------------------------------------------

export function filterCurriculumOptions(
  curriculumOptions: CurriculumKeyValue[] | null,
  curriculumSubType: string | null | undefined
) {
  return curriculumOptions
    ?.filter(c => c?.curriculumSubType === curriculumSubType)
    .map(option => mapItemToNewFormat(option));
}

export function transformReferenceData(
  data: CombinedReferenceData
): CombinedReferenceData {
  const transformedData = {} as CombinedReferenceData;

  Object.keys(data).forEach(key => {
    transformedData[key] = data[key].map(mapItemToNewFormat);
  });

  return transformedData;
}

export interface DraftFormProps {
  id?: string;
  lifecycleState: LifeCycleState;
  programmeMembershipId?: string | null;
}

export function setDraftFormRProps(forms: IFormR[]): DraftFormProps | null {
  if (forms.every(form => form.lifecycleState === LifeCycleState.Submitted))
    return null;

  const unsubmittedForm = forms.find(
    form => form.lifecycleState === LifeCycleState.Unsubmitted
  );
  if (unsubmittedForm) {
    return {
      id: unsubmittedForm.id,
      lifecycleState: LifeCycleState.Unsubmitted,
      programmeMembershipId: unsubmittedForm.programmeMembershipId
    };
  }

  const draftForm = forms.find(
    form => form.lifecycleState === LifeCycleState.Draft
  );

  if (draftForm) {
    return {
      id: draftForm.id,
      lifecycleState: LifeCycleState.Draft,
      programmeMembershipId: draftForm.programmeMembershipId
    };
  }
  return null;
}

export async function openPrefilledFormR(
  formType: "A" | "B",
  programmeMembershipId: string
): Promise<DraftFormProps | null> {
  const basePath = formType === "A" ? "/formr-a" : "/formr-b";
  const formName: FormName = formType === "A" ? "formA" : "formB";
  const returnPath = history.location.pathname;

  const forms = await store.dispatch(fetchForms(basePath)).unwrap();
  const formInProgress = setDraftFormRProps(forms);
  if (formInProgress) return formInProgress;

  const { programmeMemberships } =
    store.getState().traineeProfile.traineeProfileData;
  const prefillResult = buildFormRPrefill(
    programmeMemberships,
    programmeMembershipId
  );

  resetForm(formName);
  store.dispatch(
    formName === "formA"
      ? updatedFormALifecycleState(LifeCycleState.Draft)
      : updatedFormBLifecycleState(LifeCycleState.Draft)
  );
  history.push(`${basePath}/new/create`, { prefillResult, returnPath });
  return null;
}
// NOTE: This function sets the hidden form fields to null whilst retaining the precious formData for submission
export function setFormRDataForSubmit(
  jsonForm: Form,
  formData: FormRPartA | FormRPartB
): FormRPartA | FormRPartB {
  const { programmeMemberships } =
    store.getState().traineeProfile.traineeProfileData;
  const { linkedProgramme, localOfficeName } = processLinkedFormData(
    {
      isArcp: formData.isArcp ?? null,
      programmeMembershipId: formData.programmeMembershipId ?? null
    },
    programmeMemberships
  );
  const preciousFormDataBoth = {
    lifecycleState: LifeCycleState.Submitted,
    lastModifiedDate: new Date(),
    submissionDate: new Date(),
    traineeTisId: formData.traineeTisId,
    isArcp: formData.isArcp,
    programmeMembershipId: formData.programmeMembershipId,
    programmeName: linkedProgramme?.programmeName ?? formData.programmeName,
    localOfficeName: localOfficeName ?? formData.localOfficeName,
    programmeSpecialty:
      linkedProgramme?.programmeName ?? formData.programmeSpecialty
  };

  // NOTE: Have to account for the seemingly useless isLeadingToCct field in formA
  const myPreciousFormDataFields =
    jsonForm.name === "formB"
      ? preciousFormDataBoth
      : {
          ...preciousFormDataBoth,
          isLeadingToCct: (formData as FormRPartA).isLeadingToCct
        };

  const newFormData = jsonForm.pages.reduce((fd, page) => {
    page.sections.forEach(section => {
      section.fields.forEach(field => {
        if (showFormField(field, fd)) {
          (fd as FormData)[field.name] = (formData as FormData)[field.name];
        } else {
          (fd as FormData)[field.name] = null;
        }
      });
    });
    return fd;
  }, {} as FormRPartA | FormRPartB);

  const formDataToSubmit = { ...newFormData, ...myPreciousFormDataFields };

  return jsonForm.name === "formB"
    ? setBlankWorkSitesToNull(formDataToSubmit as FormRPartB)
    : formDataToSubmit;
}

function setBlankWorkSitesToNull(formData: FormRPartB): FormRPartB {
  if (!Array.isArray(formData.work)) return formData;
  const blankToNull = (value: string | null) => (value?.trim() ? value : null);
  return {
    ...formData,
    work: formData.work.map(workPanel => ({
      ...workPanel,
      site: blankToNull(workPanel.site),
      siteLocation: blankToNull(workPanel.siteLocation),
      siteKnownAs: blankToNull(workPanel.siteKnownAs)
    }))
  };
}

function prepFormRData(
  formData: Extract<FormDataType, FormRPartA | FormRPartB>,
  isSubmit: boolean,
  jsonForm: Form
) {
  if (isSubmit) {
    return setFormRDataForSubmit(jsonForm, formData);
  }
  if (formData.lifecycleState !== LifeCycleState.Unsubmitted) {
    return {
      ...formData,
      submissionDate: null,
      lifecycleState: LifeCycleState.Draft,
      lastModifiedDate: new Date()
    };
  }
  return {
    ...formData,
    lastModifiedDate: new Date()
  };
}

async function updateForm(
  formName: string,
  formData: FormData,
  isQuiet: boolean,
  isSubmit: boolean,
  showFailToastOnly: boolean = false
) {
  if (formName === "formA") {
    await store.dispatch(
      updateFormA({
        formData: formData as FormRPartA,
        isQuiet,
        isSubmit
      })
    );
  } else if (formName === "formB") {
    await store.dispatch(
      updateFormB({
        formData: formData as FormRPartB,
        isQuiet,
        isSubmit
      })
    );
  } else if (formName === "ltft") {
    await store.dispatch(
      updateLtft({
        formData: formData as LtftObjNew,
        isQuiet,
        isSubmit,
        showFailToastOnly
      })
    );
  }
}

async function saveForm(
  formName: string,
  formData: FormData,
  isQuiet: boolean,
  isSubmit: boolean,
  showFailToastOnly: boolean
) {
  if (formName === "formA") {
    await store.dispatch(
      saveFormA({
        formData: formData as FormRPartA,
        isQuiet,
        isSubmit
      })
    );
  } else if (formName === "formB") {
    await store.dispatch(
      saveFormB({ formData: formData as FormRPartB, isQuiet, isSubmit })
    );
  } else if (formName === "ltft")
    await store.dispatch(
      saveLtft({
        formData: formData as LtftObjNew,
        isQuiet,
        isSubmit,
        showFailToastOnly
      })
    );
}

export const getDraftFormId = (
  formData: FormDataType,
  formName: string
): string | null => {
  if (formName === "formA") {
    return formData?.id ?? store.getState().formA?.newFormId ?? null;
  } else if (formName === "formB") {
    return formData?.id ?? store.getState().formB?.newFormId ?? null;
  } else if (formName === "ltft")
    return formData?.id ?? store.getState().ltft?.newFormId ?? null;
  return null;
};

const getSaveStatus = (formName: string) => {
  if (formName === "formA") {
    return store.getState().formA.saveStatus;
  } else if (formName === "formB") {
    return store.getState().formB.saveStatus;
  } else if (formName === "ltft") return store.getState().ltft.saveStatus;
  return "idle";
};

export type FormDataType = FormRPartA | FormRPartB | LtftObjNew;

export function saveDraftForm(...args: Parameters<typeof sendDraftForm>) {
  return queueSave(() => sendDraftForm(...args));
}

async function sendDraftForm(
  jsonForm: Form,
  formData: FormDataType,
  isQuiet: boolean = false,
  isSubmit: boolean = false,
  showFailToastOnly: boolean = false,
  shouldRedirect: boolean = true
) {
  const formName = jsonForm.name;
  const draftFormId = getDraftFormId(formData, formName);
  const isFormR = formName === "formA" || formName === "formB";
  const preppedFormData = isFormR
    ? prepFormRData(
        formData as Extract<FormDataType, FormRPartA | FormRPartB>,
        isSubmit,
        jsonForm
      )
    : prepLtftFormData(formData as LtftObjNew);

  if (draftFormId) {
    await updateForm(
      formName,
      { ...preppedFormData, id: draftFormId },
      isQuiet,
      isSubmit,
      showFailToastOnly
    );
  } else {
    await saveForm(
      formName,
      preppedFormData as FormData,
      isQuiet,
      isSubmit,
      showFailToastOnly
    );
  }
  handleSaveRedirect(formName, shouldRedirect);
}

export async function saveFormQuietly(
  jsonForm: Form,
  formData: FormDataType
): Promise<boolean> {
  try {
    await saveDraftForm(jsonForm, formData, true, false, false, false);
  } catch (error) {
    console.error("Error saving form:", error);
    return false;
  }
  return getSaveStatus(jsonForm.name) === "succeeded";
}

const savedFormToastText: Record<FormName, string> = {
  formA: toastSuccessText.saveFormA,
  formB: toastSuccessText.saveFormB,
  ltft: toastSuccessText.saveLtft
};

export function exitSavedForm(formName: FormName) {
  showToast(savedFormToastText[formName], ToastType.SUCCESS);
  history.push(`/${mapFormNameToUrl(formName)}`);
}

export function mapFormNameToUrl(formName: FormName): string {
  switch (formName) {
    case "formA":
      return "formr-a";
    case "formB":
      return "formr-b";
    default:
      return formName;
  }
}

export function handleSaveRedirect(
  formName: FormName,
  shouldRedirect: boolean
) {
  const saveStatus = getSaveStatus(formName);
  if (saveStatus === "succeeded" && shouldRedirect) {
    history.push(`/${mapFormNameToUrl(formName)}`);
  }
}

// Bug fix to also reset the option to empty string where no match against filtered curriculum data e.g. programmeSpecialty field.
export function isValidOption(
  key: "curriculum" | "localOffice" | "gender",
  option: string | null | undefined,
  refData?: any,
  filteredCurriculumData?: any
): string {
  const searchedArray = refData ? refData[key] : filteredCurriculumData;
  const result = searchedArray?.some(
    (item: { label: string | null | undefined }) => item.label === option
  );
  return result ? (option as string) : "";
}
