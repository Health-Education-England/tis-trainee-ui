import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { BackLink, Button, ErrorSummary } from "nhsuk-react-components";
import { FormPage } from "./FormPage";
import { useFormContext } from "./FormContext";
import { hasSameAnswers } from "./FormRunnerUtilities";
import { Form, FormData } from "./FormTypes";

export type SaveButton = {
  name: string;
  label: string;
  onSaved: () => void;
  skipChecks?: boolean;
};

export type FormRunnerFooterProps = {
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  discardChanges: () => void;
};

type FormRunnerProps = {
  options: any;
  validationSchema: any;
  contentBlocks?: Record<string, React.ReactNode>;
  pageNotices?: Record<string, React.ReactNode>;
  currentPage: number;
  onPageChange: (page: number) => void;
  initialField?: string;
  onSave: (formData: FormData) => Promise<boolean>;
  onFinish: () => void;
  buttons?: SaveButton[];
  isDisabled?: boolean;
  renderFooter?: (props: FormRunnerFooterProps) => React.ReactNode;
};

const CONTINUE_BUTTON = "navNext";

export function FormRunner({
  options,
  validationSchema,
  contentBlocks,
  pageNotices,
  currentPage,
  onPageChange,
  initialField,
  onSave,
  onFinish,
  buttons = [],
  isDisabled = false,
  renderFooter
}: Readonly<FormRunnerProps>) {
  const { formData, jsonForm } = useFormContext();
  const { pages } = jsonForm as Form;
  const [savingButton, setSavingButton] = useState<string | null>(null);
  const [failedPage, setFailedPage] = useState<number | null>(null);
  const [savedFormData, setSavedFormData] = useState(formData);
  const isSavingRef = useRef(false);
  const isMountedRef = useRef(false);
  const latestFormDataRef = useRef(formData);
  const isSaving = savingButton !== null;
  const areButtonsDisabled = isSaving || isDisabled;
  const hasSaveFailed = failedPage === currentPage;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    latestFormDataRef.current = formData;
  }, [formData]);

  const saveThen = async (buttonName: string, onSaved: () => void) => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setSavingButton(buttonName);
    setFailedPage(null);
    let isSaved = false;
    try {
      isSaved = await onSave(formData);
    } catch (error) {
      console.error("Error saving form:", error);
    }
    isSavingRef.current = false;
    if (!isMountedRef.current) return;
    flushSync(() => {
      setSavingButton(null);
      setFailedPage(isSaved ? null : currentPage);
      if (isSaved) setSavedFormData(formData);
    });
    if (isSaved && hasSameAnswers(latestFormDataRef.current, formData))
      onSaved();
  };

  const goToNextPage = () =>
    currentPage === pages.length - 1
      ? onFinish()
      : onPageChange(currentPage + 1);

  const handleContinue = (buttonName?: string) => {
    const button = buttons.find(({ name }) => name === buttonName);
    void (button
      ? saveThen(button.name, button.onSaved)
      : saveThen(CONTINUE_BUTTON, goToNextPage));
  };

  const handleBack = () => {
    if (isSaving) return;
    onPageChange(currentPage - 1);
  };

  return (
    <>
      {currentPage > 0 && (
        <BackLink
          asElement="button"
          type="button"
          className="nhsuk-u-margin-bottom-4"
          onClick={handleBack}
          data-cy="navPrevious"
        >
          {`Back to ${pages[currentPage - 1].pageName}`}
        </BackLink>
      )}
      <FormPage
        options={options}
        validationSchema={validationSchema}
        contentBlocks={contentBlocks}
        pageNotices={pageNotices}
        currentPage={currentPage}
        initialField={initialField}
        onContinue={handleContinue}
      >
        {hasSaveFailed && (
          <ErrorSummary data-cy="form-save-error">
            <ErrorSummary.Title>Oops! Something went wrong</ErrorSummary.Title>
            <p>We could not save your form. Try again.</p>
          </ErrorSummary>
        )}
        <div className="nhsuk-button-group">
          <Button
            type="submit"
            disabled={areButtonsDisabled}
            data-cy={CONTINUE_BUTTON}
          >
            {savingButton === CONTINUE_BUTTON
              ? "Saving..."
              : "Save and continue"}
          </Button>
          {buttons.map(({ name, label, onSaved, skipChecks }) => (
            <Button
              key={name}
              type={skipChecks ? "button" : "submit"}
              value={name}
              secondary
              disabled={areButtonsDisabled}
              onClick={
                skipChecks ? () => void saveThen(name, onSaved) : undefined
              }
              data-cy={name}
            >
              {savingButton === name ? "Saving..." : label}
            </Button>
          ))}
        </div>
      </FormPage>
      {renderFooter?.({
        isSaving,
        hasUnsavedChanges: !hasSameAnswers(formData, savedFormData),
        discardChanges: () => flushSync(() => setSavedFormData(formData))
      })}
    </>
  );
}
