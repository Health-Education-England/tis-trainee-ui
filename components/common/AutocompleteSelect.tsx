import { Label } from "nhsuk-react-components";
import Select, { Theme } from "react-select";
import { colourStyles } from "../forms/form-builder/FormRunnerUtilities";
import CreatableSelect from "react-select/creatable";

type AutocompleteSelectProps = {
  value: any;
  onChange: (
    field: string,
    value: any,
    shouldValidate?: boolean | undefined
  ) => void;
  error: any;
  options: any;
  name: string;
  label: string;
  isMulti: boolean;
  closeMenuOnSelect: boolean;
  isCreatable?: boolean;
  defaultOption?: any;
};

export const AutocompleteSelect: React.FC<AutocompleteSelectProps> = ({
  value,
  onChange,
  error,
  options,
  name,
  label,
  isMulti,
  closeMenuOnSelect,
  isCreatable,
  defaultOption
}) => {
  const handleChange = (val: any) => {
    onChange(name, val ? val.value : null, true);
  };
  const handleMultiChange = (val: any) => onChange(name, val);
  const selectProps = {
    inputId: `${name}--input`,
    "aria-labelledby": `${name}--label`,
    options: options,
    onChange: isMulti ? handleMultiChange : handleChange,
    value: value?.label,
    isClearable: true,
    isMulti: isMulti,
    closeMenuOnSelect: closeMenuOnSelect,
    defaultValue: isMulti ? null : defaultOption,
    placeholder: "Select or start typing...",
    className: "autocomplete-select",
    classNamePrefix: "react-select",
    theme: (theme: Theme) => ({
      ...theme,
      borderRadius: 0
    }),
    styles: colourStyles
  };
  return (
    <div
      data-cy={name}
      className={
        error ? "nhsuk-form-group nhsuk-form-group--error" : "nhsuk-form-group"
      }
    >
      <Label
        id={`${name}--label`}
        htmlFor={`${name}--input`}
        data-cy={`${name}-label`}
      >
        {label}
      </Label>
      {error ? (
        <span className="nhsuk-error-message">
          <span className="nhsuk-u-visually-hidden">Error: </span>
          {error}
        </span>
      ) : null}
      {isCreatable ? (
        <CreatableSelect {...selectProps} />
      ) : (
        <Select {...selectProps} />
      )}
    </div>
  );
};
