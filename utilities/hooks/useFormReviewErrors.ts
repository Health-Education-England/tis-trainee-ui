import { useEffect, useState } from "react";
import {
  Form,
  FormData,
  FormErrorsType
} from "../../components/forms/form-builder/FormBuilder";
import {
  createErrorObject,
  validateFields
} from "../../components/forms/form-builder/FormRunnerUtilities";

type FormReviewErrorsOptions = {
  formJson: Form;
  formData: FormData;
  validationSchema: any;
  isEnabled: boolean;
};

const NO_ERRORS: FormErrorsType = {};

export function useFormReviewErrors({
  formJson,
  formData,
  validationSchema,
  isEnabled
}: FormReviewErrorsOptions): FormErrorsType {
  const [errors, setErrors] = useState(NO_ERRORS);

  useEffect(() => {
    if (!isEnabled) return;
    const fields = formJson.pages.flatMap(page =>
      page.sections.flatMap(section => section.fields)
    );
    validateFields(fields, formData, validationSchema)
      .then(() => setErrors(NO_ERRORS))
      .catch((err: { inner: { path: string; message: string }[] }) => {
        setErrors(createErrorObject(err) as FormErrorsType);
      });
  }, [formJson, formData, validationSchema, isEnabled]);

  return errors;
}
