import { useEffect, useRef } from "react";
import { Button } from "nhsuk-react-components";
import { FormErrors } from "../../form-runner/FormErrors";
import { FormData } from "../../form-runner/FormTypes";
import { FormProvider, useFormContext } from "../../form-runner/FormContext";
import { CctSpecialty } from "../../../models/CctTypes";
import {
  findCctSpecialty,
  isCctLengthOverridden,
  isCctStartGradeOverridden
} from "../../../utilities/CctUtilities";
import { useCctFormErrors } from "../../../utilities/hooks/useCctFormErrors";
import { useReportCctFormDirty } from "../../../utilities/hooks/useReportCctFormDirty";
import { CctFields } from "./CctFields";
import {
  cctFieldOptions,
  cctProgrammeDetailsFields,
  cctProgrammeRemainingFields,
  cctSpecialtyFields
} from "./cctFormFields";
import { cctProgrammeDetailsValidationSchema } from "./cctValidationSchema";

type CctProgrammeDetailsFormProps = {
  initialData: FormData;
  specialties: CctSpecialty[];
  submitLabel: string;
  onSubmit: (formData: FormData) => void;
  onCancel?: () => void;
  onDirtyChange: (isDirty: boolean) => void;
};

export function CctProgrammeDetailsForm({
  initialData,
  specialties,
  submitLabel,
  onSubmit,
  onCancel,
  onDirtyChange
}: Readonly<CctProgrammeDetailsFormProps>) {
  return (
    <FormProvider
      initialData={initialData}
      initialPageFields={cctProgrammeDetailsFields}
    >
      <CctProgrammeDetailsFormBody
        specialties={specialties}
        submitLabel={submitLabel}
        onSubmit={onSubmit}
        onCancel={onCancel}
        onDirtyChange={onDirtyChange}
      />
    </FormProvider>
  );
}

type CctProgrammeDetailsFormBodyProps = Omit<
  CctProgrammeDetailsFormProps,
  "initialData"
>;

function CctProgrammeDetailsFormBody({
  specialties,
  submitLabel,
  onSubmit,
  onCancel,
  onDirtyChange
}: Readonly<CctProgrammeDetailsFormBodyProps>) {
  const { formData, setFormData } = useFormContext();
  const { specialty, lengthMonths, startGrade } = formData;
  const selectedSpecialty = findCctSpecialty(specialties, specialty);
  const options = {
    ...cctFieldOptions,
    specialties: specialties.map(({ name }) => ({
      value: name,
      label: name
    }))
  };
  const { errors, isValidOnSubmit } = useCctFormErrors(
    selectedSpecialty ? cctProgrammeDetailsFields : cctSpecialtyFields,
    cctProgrammeDetailsValidationSchema
  );
  useReportCctFormDirty(onDirtyChange);

  const lastSpecialtyRef = useRef(specialty);

  // Note: prog length and start grade are both defaulted from the specialty, so they are reconciled together in one effect.
  useEffect(() => {
    const isSpecialtyChanged = specialty !== lastSpecialtyRef.current;
    lastSpecialtyRef.current = specialty;
    const matchedSpecialty = findCctSpecialty(specialties, specialty);
    if (!matchedSpecialty) return;
    setFormData(prevFormData => {
      const defaultedLengthMonths =
        isSpecialtyChanged || !prevFormData.lengthOverrideNotes
          ? String(matchedSpecialty.lengthMonths)
          : prevFormData.lengthMonths;
      const defaultedStartGrade = isSpecialtyChanged
        ? matchedSpecialty.entryGrade
        : prevFormData.startGrade;
      if (
        prevFormData.lengthMonths === defaultedLengthMonths &&
        prevFormData.startGrade === defaultedStartGrade
      )
        return prevFormData;
      return {
        ...prevFormData,
        lengthMonths: defaultedLengthMonths,
        startGrade: defaultedStartGrade
      };
    });
  }, [specialties, specialty, setFormData]);

  // Note: this reveals the reason fields by comparing the length and grade against the specialty defaults ie. there's no checkbox to leave unchecked to dodge them. Kept apart from the defaults effect above because that one must not react to lengthMonths or startGrade.
  useEffect(() => {
    const matchedSpecialty = findCctSpecialty(specialties, specialty);
    setFormData(prevFormData => {
      const lengthOverridden = isCctLengthOverridden(
        matchedSpecialty,
        lengthMonths
      );
      const startGradeOverridden = isCctStartGradeOverridden(
        matchedSpecialty,
        startGrade
      );
      if (
        prevFormData.lengthOverridden === lengthOverridden &&
        prevFormData.startGradeOverridden === startGradeOverridden
      )
        return prevFormData;
      return { ...prevFormData, lengthOverridden, startGradeOverridden };
    });
  }, [specialties, specialty, lengthMonths, startGrade, setFormData]);

  return (
    <form
      id="cct-programme-details-form"
      data-cy="cct-programme-details-form"
      noValidate
      onSubmit={e => {
        e.preventDefault();
        if (isValidOnSubmit()) onSubmit(formData);
      }}
    >
      <CctFields
        fields={cctSpecialtyFields}
        options={options}
        errors={errors}
      />
      {selectedSpecialty && (
        <CctFields
          fields={cctProgrammeRemainingFields}
          options={options}
          errors={errors}
        />
      )}
      {Object.keys(errors).length > 0 && <FormErrors formErrors={errors} />}
      {selectedSpecialty && (
        <div className="nhsuk-button-group">
          <Button type="submit" data-cy="cct-programme-details-submit">
            {submitLabel}
          </Button>
          {onCancel && (
            <Button
              secondary
              type="button"
              onClick={onCancel}
              data-cy="cct-programme-details-cancel"
            >
              Cancel
            </Button>
          )}
        </div>
      )}
    </form>
  );
}
