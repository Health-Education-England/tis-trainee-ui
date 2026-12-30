import { InsetText } from "nhsuk-react-components";
import FormBuilder from "../../form-runner/FormBuilder";
import { useFormContext } from "../../form-runner/FormContext";
import { useAppSelector } from "../../../redux/hooks/hooks";
import { selectPmsNotPast } from "../../../redux/slices/traineeProfileSlice";
import { findLtftRotationWindowUrl } from "../../../utilities/ltftUtilities";
import { DateUtilities } from "../../../utilities/DateUtilities";
import {
  LTFT_PROGRAMME_PAGE_NAME,
  LTFT_START_DATE_PAGE_NAME
} from "../../../utilities/Constants";
import { LtftRotationWindowNotice } from "./LtftRotationWindowNotice";

type LtftFormBuilderProps = {
  options: any;
  validationSchema: any;
};

// Note: the rotation window notice reacts to the selected programme, so it has to be derived inside the FormProvider i.e. options built in LtftForm won't see the latest formData.
export function LtftFormBuilder({
  options,
  validationSchema
}: Readonly<LtftFormBuilderProps>) {
  const { formData } = useFormContext();
  const pmsNotPast = useAppSelector(selectPmsNotPast);
  const rotationWindowUrl = findLtftRotationWindowUrl(
    formData.pmId,
    pmsNotPast
  );

  const hasKeptStartDate =
    formData.canGiveCompliantStartDate === false && !!formData.startDate;

  return (
    <FormBuilder
      options={options}
      validationSchema={validationSchema}
      pageNotices={{
        [LTFT_PROGRAMME_PAGE_NAME]: rotationWindowUrl && (
          <LtftRotationWindowNotice rotationWindowUrl={rotationWindowUrl} />
        ),
        [LTFT_START_DATE_PAGE_NAME]: hasKeptStartDate && (
          <InsetText data-cy="keptStartDateNote">
            <p>
              Your LTFT start date is{" "}
              <strong>{DateUtilities.ToLocalDate(formData.startDate)}</strong>.
              This was set when you submitted your application. It will stay the
              same unless you change your answer about giving 16 weeks&apos;
              notice.
            </p>
          </InsetText>
        )
      }}
    />
  );
}
