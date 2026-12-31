import { AppForm } from "../../models/FormName";
import { FormRPartA } from "../../models/FormRPartA";
import { FormRPartB } from "../../models/FormRPartB";
import { useAppSelector } from "../../redux/hooks/hooks";
import { useSelectFormData } from "./useSelectFormData";
import formAJson from "../../components/forms/form-r/part-a/formA.json";
import { formAValidationSchema } from "../../components/forms/form-r/part-a/formAValidationSchema";
import formBJson from "../../components/forms/form-r/part-b/formB.json";
import { getFormBValidationSchema } from "../../components/forms/form-r/part-b/formBValidationSchema";
import formAJsonPH from "../../components/forms/form-r/part-a-ph/formA.json";
import { formAValidationSchema as formAValidationSchemaPH } from "../../components/forms/form-r/part-a-ph/formAValidationSchema";
import formBJsonPH from "../../components/forms/form-r/part-b-ph/formB.json";
import { getFormBValidationSchema as getFormBValidationSchemaPH } from "../../components/forms/form-r/part-b-ph/formBValidationSchema";
import { useIsPhNonMedic } from "./useIsPhNonMedic";
import { useLinkageOptions } from "./useLinkageOptions";

export const useFormRViewConfig = (formType: "A" | "B") => {
  const activeCovid = useAppSelector(state => state.formB.displayCovid);
  const isPHnonMed = useIsPhNonMedic();

  let formJson: AppForm;
  let validationSchemaForView: any;

  if (formType === "A") {
    formJson = isPHnonMed ? (formAJsonPH as AppForm) : (formAJson as AppForm);
    validationSchemaForView = isPHnonMed
      ? formAValidationSchemaPH
      : formAValidationSchema;
  } else {
    const baseFormJson = isPHnonMed
      ? (formBJsonPH as AppForm)
      : (formBJson as AppForm);
    validationSchemaForView = isPHnonMed
      ? getFormBValidationSchemaPH(activeCovid)
      : getFormBValidationSchema(activeCovid);

    formJson = activeCovid
      ? baseFormJson
      : {
          ...baseFormJson,
          pages: baseFormJson.pages.filter(
            page => page.pageName !== "COVID 19 self-assessment & declarations"
          )
        };
  }

  const formData = useSelectFormData(formJson.name) as FormRPartA | FormRPartB;
  const formOptions = useLinkageOptions(formData?.isArcp);

  return {
    formData,
    formJson,
    validationSchemaForView,
    formOptions
  };
};
