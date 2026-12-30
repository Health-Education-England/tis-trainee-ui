import { Field } from "../../form-runner/FormBuilder";
import { FormFieldBuilder } from "../../form-runner/FormFieldBuilder";
import { useFormContext } from "../../form-runner/FormContext";
import { showFormField } from "../../form-runner/FormRunnerUtilities";

type CctFieldsProps = {
  fields: Field[];
  options: any;
  errors?: Record<string, string>;
  disabled?: boolean;
};

// Note: must be rendered inside a FormProvider - the form-runner field components all read it for their change handlers.
export function CctFields({
  fields,
  options,
  errors,
  disabled
}: Readonly<CctFieldsProps>) {
  const { formData } = useFormContext();

  const conditionalChildNames = new Set(
    fields
      .filter(field => field.type === "checkbox" && field.conditionalField)
      .map(field => field.conditionalField as string)
  );

  return (
    <>
      {fields.map(field => {
        if (conditionalChildNames.has(field.name)) return null;
        if (!showFormField(field, formData)) return null;
        return (
          <div key={field.name} className="nhsuk-form-group">
            <FormFieldBuilder
              field={field}
              value={formData[field.name] ?? ""}
              error={errors?.[field.name] ?? ""}
              options={options}
              disabled={disabled}
            />
          </div>
        );
      })}
    </>
  );
}
