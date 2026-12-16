import { Redirect } from "react-router-dom";
import { useLtftFormLoad } from "../../../utilities/hooks/useLtftFormLoad";
import { isLtftEditable } from "../../../utilities/ltftUtilities";
import ErrorPage from "../../common/ErrorPage";
import Loading from "../../common/Loading";
import { Form } from "../form-builder/FormBuilder";
import { FormProvider } from "../form-builder/FormContext";
import ltftJson from "./ltft.json";
import { LtftFormBuilder } from "./LtftFormBuilder";
import { ltftValidationSchema } from "./ltftValidationSchema";

type LtftFormProps = {
  pmOptions: { value: string; label: string }[];
};

export function LtftForm({ pmOptions }: LtftFormProps) {
  const { formData, loadStatus } = useLtftFormLoad("create");
  const formJson = ltftJson as Form;
  const initialPageFields = formJson.pages[0].sections.flatMap(
    section => section.fields
  );
  const yesNo = [
    { value: "Yes", label: "Yes" },
    { value: "No", label: "No" }
  ];
  const ltftReasons = [
    { value: "Caring responsibilities", label: "Caring responsibilities" },
    { value: "Disability or illness", label: "Disability or illness" },
    { value: "Non-medical development", label: "Non-medical development" },
    { value: "Religious commitment", label: "Religious commitment" },
    {
      value: "Training / career development",
      label: "Training / career development"
    },
    { value: "Unique opportunities", label: "Unique opportunities" },
    { value: "Welfare & wellbeing", label: "Welfare & wellbeing" },
    { value: "other", label: "other reason" }
  ];

  const ltftRoles = [
    { value: "Associate Dean", label: "Associate Dean" },
    { value: "Clinical Supervisor", label: "Clinical Supervisor" },
    {
      value: "Educational Supervisor (ES)",
      label: "Educational Supervisor (ES)"
    },
    { value: "LTFT champion", label: "LTFT champion" },
    { value: "Medical Staffing Manager", label: "Medical Staffing Manager" },
    { value: "Practice Manager", label: "Practice Manager" },
    {
      value: "Training Programme Director (TPD)",
      label: "Training Programme Director (TPD)"
    },
    { value: "Trust Administrator", label: "Trust Administrator" }
  ];

  if (loadStatus === "notStarted") return <Redirect to="/ltft" />;

  if (loadStatus === "failed") {
    return (
      <ErrorPage message="There was a problem loading your application." />
    );
  }

  if (loadStatus === "loading") return <Loading />;

  if (!isLtftEditable(formData)) {
    return (
      <ErrorPage message="This application has already been submitted and cannot be edited." />
    );
  }

  return (
    <div>
      <h2>Application form</h2>
      <FormProvider
        initialData={formData}
        initialPageFields={initialPageFields}
        jsonForm={ltftJson as Form}
      >
        <LtftFormBuilder
          options={{ yesNo, ltftReasons, ltftRoles, pmOptions }}
          validationSchema={ltftValidationSchema}
        />
      </FormProvider>
    </div>
  );
}
