import React, { useEffect, useRef, useState } from "react";
import "react-datepicker/dist/react-datepicker.css";
import { Card } from "nhsuk-react-components";
import {
  createErrorObject,
  validateFields,
  showFormField
} from "./FormRunnerUtilities";
import { ImportantText } from "./form-sections/ImportantText";
import ScrollToTop from "../common/ScrollToTop";
import { ExpanderMsg, ExpanderNameType } from "../common/ExpanderMsg";
import { FormFieldBuilder } from "./FormFieldBuilder";
import { useFormContext } from "./FormContext";
import { FormErrors } from "./FormErrors";
import { Field, Form, Section } from "./FormTypes";

type FormPageProps = {
  options: any;
  validationSchema: any;
  pageNotices?: Record<string, React.ReactNode>;
  currentPage: number;
  initialField?: string;
  onContinue: (button?: string) => void;
  children: React.ReactNode;
};

export function FormPage({
  options,
  validationSchema,
  pageNotices,
  currentPage,
  initialField,
  onContinue,
  children
}: Readonly<FormPageProps>) {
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

  // Note: a form (e.g. CCT) with no draft-save endpoint provides no jsonForm so does not use the FormRunner.
  const { pages } = jsonForm as Form;
  const [formErrors, setFormErrors] = useState<any>({});
  const hasFormErrors = Object.keys(formErrors).length > 0;
  const shownPageRef = useRef(currentPage);

  useEffect(() => {
    if (!initialField) return;
    document
      .getElementById(initialField)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [initialField]);

  useEffect(() => {
    setCurrentPageFields(
      pages[currentPage].sections.flatMap((section: Section) => section.fields)
    );
  }, [currentPage, pages, formData, setCurrentPageFields]);

  useEffect(() => {
    if (shownPageRef.current !== currentPage) {
      shownPageRef.current = currentPage;
      setIsFormDirty(false);
      setFormErrors({});
    } else if (isFormDirty) {
      validateFields(currentPageFields, formData, validationSchema)
        .then(() => {
          setFormErrors({});
        })
        .catch((err: { inner: { path: string; message: string }[] }) => {
          setFormErrors(createErrorObject(err));
        });
    }
  }, [
    currentPage,
    formData,
    currentPageFields,
    validationSchema,
    isFormDirty,
    setIsFormDirty
  ]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { submitter } = e.nativeEvent as SubmitEvent;
    setIsFormDirty(false);
    validateFields(currentPageFields, formData, validationSchema)
      .then(() => onContinue((submitter as HTMLButtonElement | null)?.value))
      .catch((err: { inner: { path: string; message: string }[] }) => {
        setFormErrors(createErrorObject(err));
      });
  };

  return (
    <form onSubmit={handleSubmit} acceptCharset="UTF-8" noValidate>
      <ScrollToTop
        errors={formErrors}
        page={currentPage}
        isPageDirty={isFormDirty}
      />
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
      {children}
    </form>
  );
}
