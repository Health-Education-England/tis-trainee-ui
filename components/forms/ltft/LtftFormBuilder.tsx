import FormBuilder, { Form } from "../form-builder/FormBuilder";
import { useFormContext } from "../form-builder/FormContext";
import { useLocation } from "react-router-dom";
import { useAppSelector } from "../../../redux/hooks/hooks";
import { selectPmsNotPast } from "../../../redux/slices/traineeProfileSlice";
import { findLtftRotationWindowUrl } from "../../../utilities/ltftUtilities";
import { LTFT_PROGRAMME_PAGE_NAME } from "../../../utilities/Constants";
import { LtftRotationWindowNotice } from "./LtftRotationWindowNotice";
import {
  continueToConfirm,
  FormDataType,
  getEditPageNumber,
  saveDraftForm
} from "../../../utilities/FormBuilderUtilities";

type LtftFormBuilderProps = {
  options: any;
  validationSchema: any;
};

// Note: the rotation window notice reacts to the selected programme, so it has to be derived inside the FormProvider i.e. options built in LtftForm won't see the latest formData.
export function LtftFormBuilder({
  options,
  validationSchema
}: Readonly<LtftFormBuilderProps>) {
  const { formData, jsonForm } = useFormContext();
  const form = jsonForm as Form;
  const location = useLocation<{ fieldName?: string }>();
  // TODO: remove canEditStatusLtft after LTFT routes are refactored
  const canEditStatusLtft = useAppSelector(state => state.ltft.canEdit);
  const pmsNotPast = useAppSelector(selectPmsNotPast);
  const rotationWindowUrl = findLtftRotationWindowUrl(
    formData.pmId,
    pmsNotPast
  );

  return (
    <FormBuilder
      options={options}
      validationSchema={validationSchema}
      initialPage={getEditPageNumber(form.name)}
      initialField={location.state?.fieldName}
      showReturnToReview={canEditStatusLtft || !!location.state?.fieldName}
      onReview={data => {
        void saveDraftForm(
          form,
          data as FormDataType,
          true,
          false,
          false,
          false
        );
        continueToConfirm(form.name, data);
      }}
      onSaveAndExit={data => saveDraftForm(form, data as FormDataType)}
      pageNotices={
        rotationWindowUrl
          ? {
              [LTFT_PROGRAMME_PAGE_NAME]: (
                <LtftRotationWindowNotice
                  rotationWindowUrl={rotationWindowUrl}
                />
              )
            }
          : undefined
      }
    />
  );
}
