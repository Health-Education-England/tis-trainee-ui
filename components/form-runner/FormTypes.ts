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

export type VisibilityMatcherName = "valueInList";

export type VisibilityCondition = {
  field: string;
  matcher: VisibilityMatcherName;
  values?: unknown[];
};

export type ComputedValue = { weeksFromToday: number };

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
  computedValue?: ComputedValue; // Note: e.g. derived LTFT 16-week start date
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
export type Section = {
  sectionHeader: string;
  fields: Field[];
  objectFields?: Field[];
};
export type FormDeclaration = {
  name: string;
  label: string;
};
export type Form = {
  name: string;
  pages: Page[];
  declarations: FormDeclaration[];
};
export type MatcherName = "prevDateTest" | "postcodeTest" | "valueNotInList";

export type Warning = {
  matcher: MatcherName;
  values?: (string | number)[];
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
