import { ErrorSummary } from "nhsuk-react-components";
import { formatFieldName } from "./FormRunnerUtilities";
import { FormErrorsType } from "./FormTypes";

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
