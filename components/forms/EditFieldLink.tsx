import { Link } from "react-router-dom";
import { getFormPagePath } from "../../utilities/FormBuilderUtilities";
import { FormName } from "../../models/FormName";
import { ChangeLinkProps } from "../form-runner/FormReview";

export function EditFieldLink({
  formName,
  fieldName,
  pageSlug,
  ...linkProps
}: Readonly<ChangeLinkProps & { formName: FormName }>) {
  return (
    <Link
      {...linkProps}
      to={{
        pathname: getFormPagePath(formName, pageSlug),
        state: { fieldName }
      }}
    />
  );
}
