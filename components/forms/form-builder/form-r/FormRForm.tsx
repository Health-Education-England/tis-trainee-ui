import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAppSelector } from "../../../../redux/hooks/hooks";
import { FormProvider } from "../FormContext";
import { FormRBuilder } from "./FormRBuilder";
import Loading from "../../../common/Loading";
import ErrorPage from "../../../common/ErrorPage";
import { LifeCycleState } from "../../../../models/LifeCycleState";
import history from "../../../navigation/history";
import { useFormLoad } from "../../../../utilities/hooks/useFormLoad";
import { useFormRConfig } from "../../../../utilities/hooks/useFormRConfig";
import {
  FormRPrefillResult,
  FormRUtilities,
  makeWarningText
} from "../../../../utilities/FormRUtilities";
import { selectAllSubmittedforms } from "../../../../redux/slices/formsSlice";
import { ActionModal } from "../../../common/ActionModal";

type UnifiedFormRFormProps = {
  formType: "A" | "B";
};

export function FormRForm({ formType }: Readonly<UnifiedFormRFormProps>) {
  const loadStatus = useFormLoad(
    formType === "A" ? "formA" : "formB",
    "create"
  );
  const isNewForm = loadStatus === "new";
  const basePath = formType === "A" ? "/formr-a" : "/formr-b";
  const locationState = useLocation<{
    prefillResult?: FormRPrefillResult;
    returnPath?: string;
  }>().state;
  const prefillResult = locationState?.prefillResult;
  const returnPath = locationState?.returnPath ?? basePath;

  const { formJson, validationSchema, formOptions, initialData } =
    useFormRConfig(formType);

  const traineeProfileData = useAppSelector(
    state => state.traineeProfile.traineeProfileData
  );

  const submittedForms = useAppSelector(selectAllSubmittedforms);

  const latestSubDate = submittedForms?.length
    ? submittedForms[0].submissionDate
    : null;

  const [hasConfirmedNewForm, setHasConfirmedNewForm] = useState(false);

  const recentSubmissionWarning = isNewForm
    ? makeWarningText("new", latestSubDate)
    : null;

  const showRecentSubmissionModal =
    !!recentSubmissionWarning && !hasConfirmedNewForm;

  const isInitialisedRef = useRef(false);

  useEffect(() => {
    if (
      isNewForm &&
      !showRecentSubmissionModal &&
      !isInitialisedRef.current &&
      traineeProfileData?.traineeTisId
    ) {
      isInitialisedRef.current = true;
      FormRUtilities.loadNewForm(
        basePath,
        traineeProfileData,
        prefillResult?.outcome === "prefilled"
          ? prefillResult.prefill
          : undefined
      );
    }
  }, [
    isNewForm,
    basePath,
    traineeProfileData,
    showRecentSubmissionModal,
    prefillResult
  ]);

  if (loadStatus === "loading") return <Loading />;

  if (loadStatus === "failed") {
    return (
      <ErrorPage
        message={`Failed to load your Form R Part ${formType}. Please try again.`}
      />
    );
  }

  if (initialData?.lifecycleState === LifeCycleState.Submitted) {
    return (
      <ErrorPage
        message={`This Form R Part ${formType} has already been submitted and cannot be edited.`}
      />
    );
  }

  if (showRecentSubmissionModal) {
    return (
      <ActionModal
        onSubmit={() => setHasConfirmedNewForm(true)}
        isOpen={true}
        onClose={() => history.push(returnPath)}
        cancelBtnText="Cancel"
        warningLabel="Important"
        warningText={recentSubmissionWarning}
        submittingBtnText=""
        isSubmitting={false}
      />
    );
  }

  if (isNewForm && !initialData?.traineeTisId) return <Loading />;

  const initialPageFields = formJson.pages[0].sections.flatMap(
    section => section.fields
  );

  return (
    <FormProvider
      initialData={initialData}
      initialPageFields={initialPageFields}
      jsonForm={formJson}
    >
      <FormRBuilder
        options={formOptions}
        validationSchema={validationSchema}
        prefillResult={prefillResult}
      />
    </FormProvider>
  );
}
