import * as Yup from "yup";
import dayjs from "dayjs";
import type {
  ComputedValueName,
  Field,
  FormData,
  MatcherName,
  VisibilityCondition,
  VisibilityMatcherName,
  Warning
} from "./FormBuilder";

export function isDateWithin16WeeksOfFirstDate(
  dateVal: Date | string,
  firstDate: Date | string = new Date()
): boolean {
  const subDate = dayjs(firstDate).startOf("day");
  const inputDate = dayjs(dateVal).startOf("day");
  return inputDate.isBefore(subDate.add(16, "week"));
}

export function getFieldWarningMsgs(
  inputValue: string | number,
  warnings: Warning[],
  formData?: FormData
): string[] {
  const stringTypeChecks: Partial<
    Record<MatcherName, (val: string) => boolean>
  > = {
    prevDateTest: (val: string) => {
      const testDate = dayjs().subtract(1, "day");
      return dayjs(val).isBefore(testDate);
    },
    postcodeTest: (val: string) =>
      !/^[A-Z]{1,2}\d{1,2}[A-Z]?\s?\d[A-Z]{2}$/i.test(val),
    ltft16WeeksTest: (val: string) => isDateWithin16WeeksOfFirstDate(val)
  };

  const numberTypeChecks: Partial<
    Record<MatcherName, (val: number) => boolean>
  > = {
    ltftStandardWteTest: (val: number) => {
      const standard = [100, 80, 70, 60, 50];
      return !!val && !standard.includes(val);
    }
  };

  return warnings.reduce((messages: string[], w) => {
    let valueToCheck = inputValue;
    const hasConditionalField = !!(w.conditionalField && formData);

    if (hasConditionalField) {
      valueToCheck = formData[w.conditionalField as string];
    } else if (!inputValue && inputValue !== 0) {
      return messages;
    }

    const stringCheck = stringTypeChecks[w.matcher];
    const numberCheck = numberTypeChecks[w.matcher];

    if (stringCheck) {
      const valStr =
        valueToCheck === undefined || valueToCheck === null
          ? ""
          : String(valueToCheck);
      if (stringCheck(valStr)) {
        messages.push(w.msgText);
      }
    } else if (numberCheck) {
      const numVal = Number(valueToCheck);
      if (!Number.isNaN(numVal) && numberCheck(numVal)) {
        messages.push(w.msgText);
      }
    }
    return messages;
  }, []);
}

export function setTextFieldWidth(width: number) {
  return width < 20 ? 20 : Math.floor(width / 10) * 10;
}

export function handleKeyDown(
  e: React.KeyboardEvent<
    HTMLInputElement | HTMLTextAreaElement | HTMLDivElement
  >
) {
  if (e.key === "Enter") {
    e.preventDefault();
  }
}

export function handleNumberInput(
  isNumberField: boolean | undefined,
  e: React.FormEvent<HTMLInputElement | HTMLTextAreaElement>,
  maxDigits?: number
) {
  if (isNumberField) {
    const input = e.target as HTMLInputElement;
    input.value = input.value.replaceAll(/\D/g, "");
    if (maxDigits !== undefined && input.value.length > maxDigits) {
      input.value = input.value.slice(0, maxDigits);
    }
  }
}

export function sumFieldValues(formData: FormData, fields: Field[]) {
  return fields.reduce(
    (sum, field) => sum + Number(formData[field.name] ?? 0),
    0
  );
}

export function createErrorObject(err: {
  inner: { path: string; message: string }[];
}) {
  const newErrors: unknown = {};
  const setNestedValue = (obj: any, path: string, value: string) => {
    const keys = path.split(".");
    const lastKey = keys.pop() as string;
    const lastObj = keys.reduce((obj, key, i) => {
      if (key.includes("[")) {
        const [arrayKey, arrayIndex] = key.split(/[[\]]/).filter(Boolean);
        obj[arrayKey] = obj[arrayKey] ?? [];
        obj[arrayKey][arrayIndex] = obj[arrayKey][arrayIndex] ?? {};
        return obj[arrayKey][arrayIndex];
      } else {
        obj[key] = obj[key] ?? (keys[i + 1]?.includes("[") ? [] : {});
        return obj[key];
      }
    }, obj);
    lastObj[lastKey] = value;
  };

  err.inner.forEach(({ path, message }) => {
    setNestedValue(newErrors, path, message);
  });
  return newErrors;
}

export function validateFields(
  fields: Field[],
  values: FormData,
  validationSchema: any
) {
  let finalValidationSchema = Yup.object().shape({});
  finalValidationSchema = fields.reduce((schema, field) => {
    const fieldSchema = validationSchema.fields[field.name];
    // info-type (and other schema-less) fields have nothing to validate
    if (!fieldSchema) return schema;
    const isVisible = showFormField(field, values);
    if (isVisible) {
      if (field.type === "array" && values[field.name]?.length > 0) {
        const nestedFields = Object.keys(values[field.name][0]).reduce(
          (nestedSchema: { [key: string]: any }, nestedField: string) => {
            nestedSchema[nestedField] =
              fieldSchema.innerType.fields[nestedField];
            return nestedSchema;
          },
          {}
        );
        const nestedSchema = Yup.object().shape(nestedFields);
        schema = schema.shape({
          [field.name]: Yup.array().of(nestedSchema)
        });
      } else if (field.type === "dto") {
        const dtoFields = field.objectFields ?? [];
        const visibleDtoFields = dtoFields.filter(dtoField =>
          showFormField(dtoField, values[field.name] ?? {})
        );
        const dtoSchema = visibleDtoFields.reduce((dtoSchema, dtoField) => {
          const dtoFieldSchema = fieldSchema.fields[dtoField.name];
          return dtoSchema.shape({
            [dtoField.name]: dtoFieldSchema
          });
        }, Yup.object().shape({}));
        schema = schema.shape({
          [field.name]: dtoSchema
        });
      } else {
        schema = schema.shape({
          [field.name]: fieldSchema
        });
      }
    }
    return schema;
  }, finalValidationSchema);
  return finalValidationSchema.validate(values, { abortEarly: false });
}

export function filteredOptions(optionsKey: string | undefined, options: any) {
  return optionsKey && options?.[optionsKey]?.length > 0
    ? options[optionsKey]
    : [];
}

export function formatFieldName(fieldName: string) {
  let words = fieldName.split(/(?=[A-Z])/);
  words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  return words.join(" ");
}

type VisibilityMatcher = (
  fieldValue: unknown,
  cond: VisibilityCondition
) => boolean;

const visibilityMatchers: Record<VisibilityMatcherName, VisibilityMatcher> = {
  valueInList: (fieldValue, cond) => {
    if (!cond.values) return false;
    if (Array.isArray(fieldValue)) {
      return fieldValue.some(v => cond.values!.includes(v));
    }
    return cond.values.includes(fieldValue);
  },
  lessThan16WeeksTest: fieldValue =>
    !!fieldValue && isDateWithin16WeeksOfFirstDate(fieldValue as string)
};

export function showFormField(field: Field, formData: FormData) {
  if (field.visible) return true;
  if (!field.visibleIf) return false;
  return [field.visibleIf].flat().every(cond => {
    const matcher = visibilityMatchers[cond.matcher];
    return !!matcher && matcher(formData[cond.field], cond);
  });
}

export function clearHiddenFieldValues(
  fields: Field[],
  formData: FormData
): FormData {
  const valsToClear = fields.filter(
    field =>
      !field.showInViewWhenPopulated &&
      !showFormField(field, formData) &&
      formData[field.name] != null
  );
  if (valsToClear.length === 0) return formData;

  const cleaned = { ...formData };
  for (const field of valsToClear) {
    cleaned[field.name] = null;
  }
  return cleaned;
}

const toComparableAnswers = (formData: FormData) =>
  JSON.stringify(formData, (_key, value) => {
    if (value === null || value === "") return undefined;
    if (Array.isArray(value) && value.length === 0) return undefined;
    return typeof value === "number" ? String(value) : value;
  });

export function hasSameAnswers(formData: FormData, otherFormData: FormData) {
  return toComparableAnswers(formData) === toComparableAnswers(otherFormData);
}

export const computedValueGenerators: Record<ComputedValueName, () => string> =
  {
    ltft16WeeksNoticeDate: () => dayjs().add(16, "week").format("YYYY-MM-DD")
  };

export const determineCurrentValue = (
  event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  selectedOption?: any,
  checkedStatus?: boolean
) => {
  let value: string | boolean = event.currentTarget.value;
  if (value === "Yes") value = true;
  if (value === "No") value = false;
  if (selectedOption) {
    if (Array.isArray(selectedOption)) {
      return selectedOption.map((option: any) => option.value);
    }
    return selectedOption.value;
  } else if (checkedStatus !== undefined) {
    return checkedStatus;
  } else {
    return value;
  }
};

// react-select styles
export const colourStyles = {
  option: (baseStyles: any, { isFocused }: any) => ({
    ...baseStyles,
    background: isFocused ? "#2884FF" : "none",
    color: isFocused ? "white" : undefined,
    zIndex: 1,
    fontSize: "1rem",
    "@media (min-width: 40.0625em)": {
      ...baseStyles["@media (min-width: 40.0625em)"],
      fontSize: "1.1875rem"
    },
    paddingTop: "1px",
    paddingBottom: "1px"
  }),
  control: (baseStyles: any, { isFocused }: any) => ({
    ...baseStyles,
    border: "0.0625rem solid #4C6272",
    borderColor: "#4C6272",
    "&:hover": {
      borderColor: "#4C6272"
    },
    boxShadow: isFocused ? "inset 0 0 0 2px" : "none",
    outline: isFocused ? "4px solid #ffeb3b" : "1px solid #4c6272"
  }),
  singleValue: (baseStyles: any) => ({
    ...baseStyles,
    fontSize: "1rem",
    "@media (min-width: 40.0625em)": {
      ...baseStyles["@media (min-width: 40.0625em)"],
      fontSize: "1.1875rem"
    }
  }),
  dropdownIndicator: (baseStyles: any) => ({
    ...baseStyles,
    padding: "0 2px 0 2px",
    width: "1.125rem",
    color: "#212b32"
  }),
  clearIndicator: (baseStyles: any) => ({
    ...baseStyles,
    padding: "0 2px 0 0",
    width: "1.125rem",
    color: "#212b32"
  }),
  container: (baseStyles: any) => ({
    ...baseStyles,
    width: "max-content",
    minWidth: "70%",
    maxWidth: "100%"
  })
};
