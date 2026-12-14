import { mount } from "cypress/react";
import { Provider } from "react-redux";
import { Router } from "react-router-dom";
import * as Yup from "yup";
import store from "../../../../redux/store/store";
import history from "../../../../components/navigation/history";
import {
  FormProvider,
  useFormContext
} from "../../../../components/forms/form-builder/FormContext";
import {
  Form,
  FormData
} from "../../../../components/forms/form-builder/FormBuilder";
import { FormsService } from "../../../../services/FormsService";
import { resetToInitFormA } from "../../../../redux/slices/formASlice";

// Note: the runner still keys saving and navigation on the form name, so the test form uses "formA" for now until follow-up work looking at the FormName union.
export const runnerTestForm: Form = {
  name: "formA",
  declarations: [],
  pages: [
    {
      pageName: "Your details",
      sections: [
        {
          sectionHeader: "About you",
          fields: [
            {
              name: "fullName",
              label: "Full name",
              type: "text",
              visible: true
            },
            {
              name: "startDate",
              label: "Start date",
              type: "date",
              visible: true
            },
            {
              name: "likesTea",
              label: "Do you like tea?",
              type: "radio",
              optionsKey: "yesNo",
              visible: true
            },
            {
              name: "teaType",
              label: "Tea type",
              type: "select",
              optionsKey: "teaTypes",
              visible: false,
              visibleIf: {
                field: "likesTea",
                matcher: "valueInList",
                values: [true]
              }
            },
            { name: "notes", label: "Notes", type: "textArea", visible: true },
            {
              name: "hasPet",
              label: "I have a pet",
              type: "checkbox",
              visible: true,
              conditionalField: "petName"
            },
            {
              name: "petName",
              label: "Pet name",
              type: "text",
              visible: false,
              visibleIf: {
                field: "hasPet",
                matcher: "valueInList",
                values: [true]
              }
            },
            {
              name: "reference",
              label: "Reference",
              type: "text",
              visible: true,
              readOnly: true
            },
            {
              name: "helpNote",
              label: "Some help text",
              type: "info",
              visible: true
            }
          ]
        }
      ]
    },
    {
      pageName: "Your history",
      sections: [
        {
          sectionHeader: "Previous roles",
          fields: [
            {
              name: "previousRoles",
              label: "Previous roles",
              type: "array",
              visible: true,
              objectFields: [
                {
                  name: "roleTitle",
                  label: "Role title",
                  type: "text",
                  visible: true
                },
                {
                  name: "roleStart",
                  label: "Role start",
                  type: "date",
                  visible: true
                }
              ]
            },
            {
              name: "address",
              label: "Address",
              type: "dto",
              visible: true,
              objectFields: [
                {
                  name: "street",
                  label: "Street",
                  type: "text",
                  visible: true
                },
                {
                  name: "postcode",
                  label: "Postcode",
                  type: "text",
                  visible: true
                }
              ]
            }
          ]
        }
      ]
    }
  ]
};

export const runnerTestOptions = {
  yesNo: [
    { label: "Yes", value: "Yes" },
    { label: "No", value: "No" }
  ],
  teaTypes: [
    { label: "Green tea", value: "green" },
    { label: "Black tea", value: "black" }
  ]
};

export const runnerTestSchema = Yup.object().shape({
  fullName: Yup.string().required("Full name is required"),
  teaType: Yup.string().required("Tea type is required"),
  previousRoles: Yup.array().of(
    Yup.object().shape({
      roleTitle: Yup.string().required("Role title is required"),
      roleStart: Yup.string().nullable()
    })
  ),
  address: Yup.object().shape({
    street: Yup.string().required("Street is required"),
    postcode: Yup.string().nullable()
  })
});

export const validRunnerData: FormData = {
  id: "test-form-1",
  fullName: "Ann Example",
  likesTea: false,
  address: { street: "1 High Street", postcode: "" }
};

export function FormDataProbe({ names }: Readonly<{ names: string[] }>) {
  const { formData } = useFormContext();
  return (
    <dl>
      {names.map(name => (
        <dd key={name} data-cy={`probe-${name}`}>
          {JSON.stringify(formData[name]) ?? "undefined"}
        </dd>
      ))}
    </dl>
  );
}

export function mountInRunner(
  children: React.ReactNode,
  initialData: FormData,
  pageIndex = 0
) {
  mount(
    <Provider store={store}>
      <Router history={history}>
        <FormProvider
          initialData={initialData}
          initialPageFields={runnerTestForm.pages[pageIndex].sections.flatMap(
            section => section.fields
          )}
          jsonForm={runnerTestForm}
        >
          {children}
        </FormProvider>
      </Router>
    </Provider>
  );
}

export function resetRunnerTestState() {
  store.dispatch(resetToInitFormA());
  history.replace("/");
  cy.stub(FormsService.prototype, "saveTraineeFormRPartA")
    .as("saveFormA")
    .resolves({ data: { id: "new-form-1" } });
  cy.stub(FormsService.prototype, "updateTraineeFormRPartA")
    .as("updateFormA")
    .resolves({ data: { id: "test-form-1" } });
}
