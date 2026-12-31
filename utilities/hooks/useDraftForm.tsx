import { Redirect, useHistory, useLocation, useParams } from "react-router-dom";
import {
  FormRunnerFooterProps,
  SaveButton
} from "../../components/form-runner/FormRunner";
import { FormData } from "../../components/form-runner/FormTypes";
import { StartOverButton } from "../../components/forms/StartOverButton";
import { LeavePageGuard } from "../../components/common/LeavePageGuard";
import { useAppSelector } from "../../redux/hooks/hooks";
import { AppForm } from "../../models/FormName";
import { LifeCycleState } from "../../models/LifeCycleState";
import {
  continueToConfirm,
  exitSavedForm,
  FormDataType,
  getFormPagePath,
  saveFormQuietly
} from "../FormBuilderUtilities";

export function useDraftForm(form: AppForm, formData?: FormData) {
  const history = useHistory();
  const isDeleting = useAppSelector(
    state => state[form.name].status === "deleting"
  );
  const { state } = useLocation<{ fieldName?: string } | undefined>();
  const fieldName = state?.fieldName;
  const { pageSlug } = useParams<{ pageSlug?: string }>();
  const urlPage = form.pages.findIndex(({ slug }) => slug === pageSlug);
  const isUnsubmittedLtft = formData?.status?.current?.state === "UNSUBMITTED";
  const isUnsubmitted =
    isUnsubmittedLtft ||
    formData?.lifecycleState === LifeCycleState.Unsubmitted;

  const getPageLocation = (page: number) => ({
    pathname: getFormPagePath(form.name, form.pages[page].slug),
    state
  });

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
    currentPage: Math.max(urlPage, 0),
    onPageChange: (page: number) => history.push(getPageLocation(page)),
    initialField: fieldName,
    onSave: (data: FormData) => saveFormQuietly(form, data as FormDataType),
    onFinish: goToReview,
    buttons,
    isDisabled: isDeleting,
    renderFooter: ({
      isSaving,
      hasUnsavedChanges,
      discardChanges
    }: FormRunnerFooterProps) => (
      <>
        {urlPage < 0 && <Redirect to={getPageLocation(0)} />}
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
          allowedPath={getFormPagePath(form.name, "")}
        />
      </>
    )
  };
}
