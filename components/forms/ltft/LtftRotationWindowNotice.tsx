import { ActionLink, WarningCallout } from "nhsuk-react-components";
import { useFormContext } from "../../form-runner/FormContext";
import { useAppSelector } from "../../../redux/hooks/hooks";
import { selectPmsNotPast } from "../../../redux/slices/traineeProfileSlice";
import { findLtftRotationWindowUrl } from "../../../utilities/ltftUtilities";
import {
  ltftRotationWindowLinkText,
  ltftRotationWindowNoticeText
} from "../../../utilities/Constants";

export function LtftRotationWindowNotice() {
  const { formData } = useFormContext();
  const pmsNotPast = useAppSelector(selectPmsNotPast);
  const rotationWindowUrl = findLtftRotationWindowUrl(
    formData.pmId,
    pmsNotPast
  );

  if (!rotationWindowUrl) return null;

  return (
    <WarningCallout data-cy="rotationWindowWarning">
      <WarningCallout.Heading
        visuallyHiddenText=""
        data-cy="rotationWindowLabel"
      >
        Important
      </WarningCallout.Heading>
      <p data-cy="rotationWindowText">{ltftRotationWindowNoticeText}</p>
      <ActionLink
        data-cy="rotationWindowLink"
        href={rotationWindowUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        {`${ltftRotationWindowLinkText} (opens in a new tab)`}
      </ActionLink>
    </WarningCallout>
  );
}
