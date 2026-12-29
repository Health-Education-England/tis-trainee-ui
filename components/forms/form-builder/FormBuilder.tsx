import React, { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import "react-datepicker/dist/react-datepicker.css";
import { BackLink, Button, Card, ErrorSummary } from "nhsuk-react-components";
import {
  getEditPageNumber,
  continueToConfirm,
  exitSavedForm,
  saveFormQuietly,
  FormDataType
} from "../../../utilities/FormBuilderUtilities";
import {
  createErrorObject,
  hasSameAnswers,
  validateFields,
  formatFieldName,
  showFormField
} from "./FormRunnerUtilities";
import { useLocation } from "react-router-dom";
import { ImportantText } from "./form-sections/ImportantText";
import { StartOverButton } from "../StartOverButton";
import ScrollToTop from "../../common/ScrollToTop";
import { LeavePageGuard } from "../../common/LeavePageGuard";
import { ExpanderMsg, ExpanderNameType } from "../../common/ExpanderMsg";
import { FormFieldBuilder } from "./FormFieldBuilder";
import { useFormContext } from "./FormContext";
import { SaveAndExitButton } from "../SaveAndExitButton";
import { LifeCycleState } from "../../../models/LifeCycleState";

export type FieldType =
  | "text"
  | "textArea"
  | "radio"
  | "select"
  | "date"
  | "phone"
  | "checkbox"
  | "array"
  | "dto"
  | "info";

export type VisibilityMatcherName = "valueInList" | "lessThan16WeeksTest";

export type VisibilityCondition = {
  field: string;
  matcher: VisibilityMatcherName;
  values?: unknown[];
};

export type ComputedValueName = "ltft16WeeksNoticeDate";

export type Field = {
  name: string;
  label?: string;
  type: FieldType;
  visible: boolean;
  optionsKey?: string;
  visibleIf?: VisibilityCondition | VisibilityCondition[];
  clearsFields?: string[];
  placeholder?: string;
  warnings?: Warning[];
  canGrow?: boolean;
  hideInViewWhenEmpty?: boolean; // Note: stops the "not provided" showing in view if the field is empty.
  showInViewWhenPopulated?: boolean; // Note: overrides the input-form visibleIf to show the field in the read-only view if it has a value.
  objectFields?: Field[];
  width?: number;
  isNumberField?: boolean;
  contributesToTotal?: string;
  readOnly?: boolean;
  computedValue?: ComputedValueName; // Note: e.g. derived LTFT 16-week start date
  rows?: number;
  isMultiSelect?: boolean;
  hint?: string;
  altDisplayVal?: string;
  maxDigits?: number;
  maxLength?: number;
  conditionalField?: string;
};
export type FormData = {
  [key: string]: any;
};
type Page = {
  pageName: string;
  importantTxtName?: string;
  expanderLinkName?: string;
  sections: Section[];
};
type Section = {
  sectionHeader: string;
  fields: Field[];
  objectFields?: Field[];
};
export type FormName = "formA" | "formB" | "ltft";
export type FormDeclaration = {
  name: string;
  label: string;
};
export type Form = {
  name: FormName;
  pages: Page[];
  declarations: FormDeclaration[];
};
type FormBuilderProps = {
  options: any;
  validationSchema: any;
  pageNotices?: Record<string, React.ReactNode>;
};
export type MatcherName =
  | "prevDateTest"
  | "postcodeTest"
  | "ltft16WeeksTest"
  | "ltftStandardWteTest";

export type Warning = {
  matcher: MatcherName;
  msgText: string;
  conditionalField?: string;
};

export type ReturnedWidthData = {
  fieldName: string;
  width: number;
};
export type FieldErrorType =
  | string
  | { [key: string]: FieldErrorType }
  | FieldErrorType[];
export type FormErrorsType = { [key: string]: FieldErrorType };

type LocationState = {
  fieldName?: string;
};

type SavingButton = "continue" | "review" | "exit";

export default function FormBuilder({
  options,
  validationSchema,
  pageNotices
}: Readonly<FormBuilderProps>) {
  const {
    formData,
    isFormDirty,
    setIsFormDirty,
    currentPageFields,
    setCurrentPageFields,
    jsonForm
  } = useFormContext();

  const conditionalChildNames = new Set(
    currentPageFields
      .filter(field => field.type === "checkbox" && field.conditionalField)
      .map(field => field.conditionalField as string)
  );

  // Note: a form (e.g. CCT) with no draft-save endpoint provides no jsonForm so does not use the FormBuilder engine.
  const builderForm = jsonForm as Form;
  const jsonFormName = builderForm.name;
  const pages = builderForm.pages;
  const lastPage = pages.length - 1;
  const initialPageValue = getEditPageNumber(jsonFormName);
  const [currentPage, setCurrentPage] = useState(initialPageValue);
  const [formErrors, setFormErrors] = useState<any>({});
  const [savingButton, setSavingButton] = useState<SavingButton | null>(null);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const [savedFormData, setSavedFormData] = useState(formData);
  const isSavingRef = useRef(false);
  const isMountedRef = useRef(false);
  const latestFormDataRef = useRef(formData);
  const isSaving = savingButton !== null;
  const hasFormErrors = Object.keys(formErrors).length > 0;
  const location = useLocation<LocationState>();

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    latestFormDataRef.current = formData;
  }, [formData]);

  useEffect(() => {
    setCurrentPageFields(
      pages[currentPage].sections.flatMap((section: Section) => section.fields)
    );
  }, [currentPage, pages, formData, setCurrentPageFields]);

  useEffect(() => {
    if (isFormDirty) {
      validateFields(currentPageFields, formData, validationSchema)
        .then(() => {
          setFormErrors({});
        })
        .catch((err: { inner: { path: string; message: string }[] }) => {
          setFormErrors(() => {
            const newErrors = createErrorObject(err);
            return newErrors;
          });
        });
    }
  }, [formData, currentPageFields, validationSchema, isFormDirty]);

  const saveThen = async (button: SavingButton, onSaved: () => void) => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setSavingButton(button);
    setHasSaveFailed(false);
    const isSaved = await saveFormQuietly(
      builderForm,
      formData as FormDataType
    );
    isSavingRef.current = false;
    if (!isMountedRef.current) return;
    flushSync(() => {
      setSavingButton(null);
      setHasSaveFailed(!isSaved);
      if (isSaved) setSavedFormData(formData);
    });
    if (isSaved && hasSameAnswers(latestFormDataRef.current, formData))
      onSaved();
  };

  const handlePageChange = (
    e: { preventDefault: () => void },
    isShortcut?: boolean
  ) => {
    e.preventDefault();
    setIsFormDirty(false);
    validateFields(currentPageFields, formData, validationSchema)
      .then(() => {
        const isReviewNext = currentPage === lastPage || isShortcut;
        void saveThen(isShortcut ? "review" : "continue", () =>
          isReviewNext
            ? continueToConfirm(jsonFormName)
            : setCurrentPage(currentPage + 1)
        );
      })
      .catch((err: { inner: { path: string; message: string }[] }) => {
        setFormErrors(() => {
          const newErrors = createErrorObject(err);
          return newErrors;
        });
      });
  };

  const handleBack = () => {
    if (isSaving) return;
    setIsFormDirty(false);
    setFormErrors({});
    setHasSaveFailed(false);
    setCurrentPage(currentPage - 1);
  };

  return (
    <form onSubmit={handlePageChange} acceptCharset="UTF-8" noValidate>
      <ScrollToTop
        errors={formErrors}
        page={currentPage}
        isPageDirty={isFormDirty}
      />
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
      {pages && (
        <div data-cy="progress-header">
          {pages[currentPage].pageName && (
            <h3>{`Part ${currentPage + 1} of ${pages.length} - ${
              pages[currentPage].pageName
            }`}</h3>
          )}
          {pages[currentPage].importantTxtName && (
            <ImportantText
              txtName={pages[currentPage].importantTxtName ?? ""}
            />
          )}
          {pages[currentPage].expanderLinkName && (
            <ExpanderMsg
              expanderName={
                pages[currentPage].expanderLinkName as ExpanderNameType
              }
            />
          )}
          {pageNotices?.[pages[currentPage].pageName]}
          {pages[currentPage]?.sections.map((section: Section) => (
            <React.Fragment key={section.sectionHeader}>
              <Card feature>
                <Card.Heading>{section.sectionHeader}</Card.Heading>
                {section.fields.map((field: Field) => {
                  if (conditionalChildNames.has(field.name)) return null;

                  const fieldValue = formData[field.name];
                  // Note: this is to hide empty read-only field
                  const isEmptyReadOnly =
                    !!field.readOnly &&
                    (fieldValue === null ||
                      fieldValue === undefined ||
                      fieldValue === "");

                  const fieldComponent = (
                    <FormFieldBuilder
                      field={field}
                      value={formData[field.name] ?? ""}
                      error={formErrors[field.name] ?? ""}
                      options={options}
                      formErrors={formErrors}
                    />
                  );
                  return (
                    <div key={field.name} className="nhsuk-form-group">
                      {showFormField(field, formData) && !isEmptyReadOnly
                        ? fieldComponent
                        : null}
                    </div>
                  );
                })}
              </Card>
            </React.Fragment>
          ))}
        </div>
      )}
      {hasFormErrors && <FormErrors formErrors={formErrors} />}
      {hasSaveFailed && (
        <ErrorSummary data-cy="form-save-error">
          <ErrorSummary.Title>Oops! Something went wrong</ErrorSummary.Title>
          <p>We could not save your form. Try again.</p>
        </ErrorSummary>
      )}
      <div className="nhsuk-button-group">
        <Button type="submit" disabled={isSaving} data-cy="navNext">
          {savingButton === "continue" ? "Saving..." : "Save and continue"}
        </Button>
        {(location.state?.fieldName ||
          formData.status?.current?.state === "UNSUBMITTED" ||
          formData.lifecycleState === LifeCycleState.Unsubmitted) && (
          <Button
            secondary
            onClick={(e: { preventDefault: () => void }) =>
              handlePageChange(e, true)
            }
            data-cy="BtnShortcutToConfirm"
            disabled={isSaving || hasFormErrors}
          >
            {savingButton === "review"
              ? "Saving..."
              : "Return to Review & submit"}
          </Button>
        )}
        <SaveAndExitButton
          onClick={() =>
            void saveThen("exit", () => exitSavedForm(jsonFormName))
          }
          isSubmitting={savingButton === "exit"}
          disabled={isSaving}
          formName={jsonFormName}
        />
      </div>
      {formData.status?.current?.state != "UNSUBMITTED" ? (
        <StartOverButton
          formName={jsonFormName}
          btnLocation="form"
          disabled={isSaving}
          onDeleted={() => flushSync(() => setSavedFormData(formData))}
        />
      ) : null}
      <LeavePageGuard
        hasUnsavedChanges={!hasSameAnswers(formData, savedFormData)}
        isSaving={isSaving}
      />
    </form>
  );
}

export function FormErrors({
  formErrors
}: Readonly<{ formErrors: FormErrorsType }>) {
  return (
    <ErrorSummary
      aria-labelledby="errorSummaryTitle"
      role="alert"
      tabIndex={-1}
      disableAutoFocus
    >
      <div className="error-summary" data-cy="errorSummary">
        <h2 id="errorSummaryTitle" className="nhsuk-error-summary__title">
          There is a problem
        </h2>
        <FormErrorsList formErrors={formErrors} />
      </div>
    </ErrorSummary>
  );
}

type FormErrorsListProps = {
  formErrors: FormErrorsType;
};

function FormErrorsList({ formErrors }: Readonly<FormErrorsListProps>) {
  const scrollToField = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    const element =
      document.getElementById(id) || document.getElementById(`${id}--input`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.focus({ preventScroll: true });
    }
  };
  const renderErrors = (
    errors: FormErrorsType,
    parentKey: string = "",
    itemLabel: string = ""
  ): React.ReactNode[] =>
    Object.keys(errors).flatMap(key => {
      const error = errors[key];
      const uniqueId = parentKey ? `${parentKey}-${key}` : key;
      if (typeof error === "string") {
        return (
          <li key={uniqueId}>
            <a
              href={`#${uniqueId}-error`}
              data-cy={`error-txt-${error}`}
              onClick={e => {
                e.preventDefault();
                scrollToField(e, uniqueId);
              }}
            >
              {itemLabel ? `${itemLabel}: ${error}` : error}
            </a>
          </li>
        );
      }
      if (Array.isArray(error)) {
        return error.flatMap((itemError: any, index: number) =>
          itemError
            ? renderErrors(
                itemError,
                `${uniqueId}-${index}`,
                `${formatFieldName(key)} ${index + 1}`
              )
            : []
        );
      }
      return renderErrors(error, uniqueId, itemLabel);
    });

  return (
    <ul className="nhsuk-list nhsuk-error-summary__list">
      {renderErrors(formErrors)}
    </ul>
  );
}
