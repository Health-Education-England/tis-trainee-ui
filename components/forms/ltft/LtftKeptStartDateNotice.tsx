import { InsetText } from "nhsuk-react-components";
import { useFormContext } from "../../form-runner/FormContext";
import { DateUtilities } from "../../../utilities/DateUtilities";

export function LtftKeptStartDateNotice() {
  const { formData } = useFormContext();

  if (formData.canGiveCompliantStartDate !== false || !formData.startDate)
    return null;

  return (
    <InsetText data-cy="keptStartDateNote">
      <p>
        Your LTFT start date is{" "}
        <strong>{DateUtilities.ToLocalDate(formData.startDate)}</strong>. This
        was set when you submitted your application. It will stay the same
        unless you change your answer about giving 16 weeks&apos; notice.
      </p>
    </InsetText>
  );
}
