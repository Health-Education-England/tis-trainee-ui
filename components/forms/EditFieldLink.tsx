import { Link } from "react-router-dom";
import {
  getEditPageLocation,
  setEditPageNumber
} from "../../utilities/FormBuilderUtilities";
import { FormName } from "../../models/FormName";
import { ChangeLinkProps } from "../form-runner/FormReview";

export function EditFieldLink({
  formName,
  fieldName,
  pageIndex,
  ...linkProps
}: Readonly<ChangeLinkProps & { formName: FormName }>) {
  return (
    <Link
      {...linkProps}
      to={getEditPageLocation(formName, fieldName)}
      onClick={() => setEditPageNumber(formName, pageIndex)}
    />
  );
}
