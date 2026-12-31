import { useLocation } from "react-router-dom";
import {
  FormRunnerFooterProps,
  SaveButton
} from "../../components/form-runner/FormRunner";
import { FormData } from "../../components/form-runner/FormTypes";
import { StartOverButton } from "../../components/forms/StartOverButton";
import { LeavePageGuard } from "../../components/common/LeavePageGuard";
import { AppForm } from "../../models/FormName";
import { LifeCycleState } from "../../models/LifeCycleState";
import {
  continueToConfirm,
  exitSavedForm,
  FormDataType,
  getEditPageNumber,
  saveFormQuietly
} from "../FormBuilderUtilities";

export function useDraftForm(form: AppForm, formData?: FormData) {
  const fieldName = useLocation<{ fieldName?: string }>().state?.fieldName;
  const isUnsubmittedLtft = formData?.status?.current?.state === "UNSUBMITTED";
  const isUnsubmitted =
    isUnsubmittedLtft ||
    formData?.lifecycleState === LifeCycleState.Unsubmitted;

  const goToReview = () => continueToConfirm(form.name);

  const buttons: SaveButton[] = [
    {
      name: `BtnSaveExit-${form.name}`,
      label: "Save & exit",
      onSaved: () => exitSavedForm(form.name),
      skipChecks: true
    }
  ];
  if (fieldName || isUnsubmitted) {
    buttons.unshift({
      name: "BtnShortcutToConfirm",
      label: "Return to Review & submit",
      onSaved: goToReview
    });
  }

  return {
    initialPage: getEditPageNumber(form.name),
    initialField: fieldName,
    onSave: (data: FormData) => saveFormQuietly(form, data as FormDataType),
    onFinish: goToReview,
    buttons,
    renderFooter: ({
      isSaving,
      hasUnsavedChanges,
      discardChanges
    }: FormRunnerFooterProps) => (
      <>
        {!isUnsubmittedLtft && (
          <StartOverButton
            formName={form.name}
            btnLocation="form"
            disabled={isSaving}
            onDeleted={discardChanges}
          />
        )}
        <LeavePageGuard
          hasUnsavedChanges={hasUnsavedChanges}
          isSaving={isSaving}
        />
      </>
    )
  };
}
