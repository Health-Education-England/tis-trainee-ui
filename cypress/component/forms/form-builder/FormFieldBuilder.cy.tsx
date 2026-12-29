import { FormFieldBuilder } from "../../../../components/forms/form-builder/FormFieldBuilder";
import { useFormContext } from "../../../../components/forms/form-builder/FormContext";
import {
  Field,
  FormData
} from "../../../../components/forms/form-builder/FormBuilder";
import {
  FormDataProbe,
  mountInRunner,
  resetRunnerTestState,
  runnerTestForm,
  runnerTestOptions
} from "./runnerTestForm";

const allFields = runnerTestForm.pages.flatMap(page =>
  page.sections.flatMap(section => section.fields)
);
const fieldNamed = (name: string) =>
  allFields.find(field => field.name === name) as Field;

function FieldUnderTest({
  field,
  error = ""
}: Readonly<{ field: Field; error?: string }>) {
  const { formData } = useFormContext();
  return (
    <FormFieldBuilder
      field={field}
      value={formData[field.name] ?? ""}
      error={error}
      options={runnerTestOptions}
    />
  );
}

const mountField = (
  field: Field,
  initialData: FormData = {},
  error?: string
) => {
  const pageIndex = runnerTestForm.pages.findIndex(page =>
    page.sections.some(section =>
      section.fields.some(pageField => pageField.name === field.name)
    )
  );
  mountInRunner(
    <>
      <FormDataProbe names={[field.name]} />
      <FieldUnderTest field={field} error={error} />
    </>,
    initialData,
    Math.max(pageIndex, 0)
  );
};

const probe = (name: string) => cy.get(`[data-cy=probe-${name}]`);

describe("FormFieldBuilder - simple fields", () => {
  beforeEach(resetRunnerTestState);

  it("should write a text field to formData and trim it on blur", () => {
    mountField(fieldNamed("fullName"));

    cy.get("[data-cy=fullName-label]").should("have.text", "Full name");
    cy.get("[data-cy=fullName-input]").type("  Ann  ");
    probe("fullName").should("have.text", '"  Ann  "');
    cy.get("[data-cy=fullName-input]").blur();
    probe("fullName").should("have.text", '"Ann"');
  });

  it("should show the error it is given", () => {
    mountField(fieldNamed("fullName"), {}, "Full name is required");

    cy.get("#fullName-error").should("contain.text", "Full name is required");
    cy.get("[data-cy=fullName-input]")
      .should("have.class", "nhsuk-input--error")
      .and("have.attr", "aria-describedby", "fullName-error");
  });

  it("should write a text area to formData", () => {
    mountField(fieldNamed("notes"));

    cy.get("[data-cy=notes-label]").should("have.text", "Notes");
    cy.get("[data-cy=notes-text-area-input]").type("Some notes");
    probe("notes").should("have.text", '"Some notes"');
  });

  it("should write a date as YYYY-MM-DD", () => {
    mountField(fieldNamed("startDate"));

    cy.get("[data-cy=startDate-input]").type("2026-01-31");
    probe("startDate").should("have.text", '"2026-01-31"');
  });

  it("should store Yes/No radio answers as booleans and check the saved one", () => {
    mountField(fieldNamed("likesTea"), { likesTea: true });

    cy.get('[data-cy="likesTea-Yes-input"]').should("be.checked");
    cy.get('[data-cy="likesTea-No-input"]').click();
    probe("likesTea").should("have.text", "false");
    cy.get('[data-cy="likesTea-Yes-input"]').click();
    probe("likesTea").should("have.text", "true");
  });

  it("should offer a select's options from its optionsKey and store the value", () => {
    mountField(fieldNamed("teaType"), { likesTea: true });

    cy.get('[data-cy="teaType"] .react-select__control').click();
    cy.get(".react-select__option").should("have.length", 2);
    cy.get(".react-select__option").contains("Black tea").click();
    probe("teaType").should("have.text", '"black"');
    cy.get('[data-cy="teaType"] .react-select__single-value').should(
      "have.text",
      "Black tea"
    );
  });

  it("should offer no options when the optionsKey has none", () => {
    mountField({ ...fieldNamed("teaType"), optionsKey: "none" });

    cy.get('[data-cy="teaType"] .react-select__control').click();
    cy.get(".react-select__menu").should("contain.text", "No options");
  });

  it("should store a checkbox as a boolean", () => {
    mountField(fieldNamed("hasPet"));

    cy.get("[data-cy=hasPet-checkbox]").click();
    probe("hasPet").should("have.text", "true");
    cy.get("[data-cy=hasPet-checkbox]").click();
    probe("hasPet").should("have.text", "false");
  });

  it("should show an info field's label as inset text", () => {
    mountField(fieldNamed("helpNote"));

    cy.get("[data-cy=helpNote-info]").should("contain.text", "Some help text");
  });

  it("should load and show a phone field", () => {
    mountField({
      name: "mobile",
      label: "Mobile",
      type: "phone",
      visible: true
    });

    cy.get("[data-cy=mobile-label]").should("have.text", "Mobile");
    cy.get("[data-cy=mobile-input]").should("exist");
  });
});

describe("FormFieldBuilder - array and dto fields", () => {
  beforeEach(resetRunnerTestState);

  it("should add, fill and remove array panels", () => {
    mountField(fieldNamed("previousRoles"));

    cy.get('[data-cy="add-Previous Roles-button"]').click();
    probe("previousRoles").should(
      "have.text",
      '[{"roleTitle":"","roleStart":""}]'
    );
    cy.get("#previousRoles-0-roleTitle--input").type("Registrar");
    probe("previousRoles").should(
      "have.text",
      '[{"roleTitle":"Registrar","roleStart":""}]'
    );

    cy.get('[data-cy="add-Previous Roles-button"]').click();
    cy.get("#previousRoles-1-roleTitle--input").should("exist");
    cy.get('[data-cy="remove-Previous Roles-2-button"]').click();
    probe("previousRoles").should(
      "have.text",
      '[{"roleTitle":"Registrar","roleStart":""}]'
    );
    cy.get('[data-cy="remove-Previous Roles-1-button"]').click();
    probe("previousRoles").should("have.text", "[]");
  });

  it("should keep a text area's answer inside its dto on blur", () => {
    const address: Field = {
      ...fieldNamed("address"),
      objectFields: [
        {
          name: "directions",
          label: "Directions",
          type: "textArea",
          visible: true
        }
      ]
    };
    mountInRunner(
      <>
        <FormDataProbe names={["address", "directions"]} />
        <FieldUnderTest field={address} />
      </>,
      { address: { directions: "Left" } },
      1
    );

    cy.get("[data-cy=directions-text-area-input]").type(" turn  ");
    cy.get("[data-cy=directions-text-area-input]").blur();
    probe("address").should("have.text", '{"directions":"Left turn"}');
    probe("directions").should("have.text", "undefined");
  });

  it("should write a dto's fields into its object", () => {
    mountField(fieldNamed("address"), {
      address: { street: "", postcode: "" }
    });

    cy.get("[data-cy=street-input]").type("1 High Street");
    probe("address").should(
      "have.text",
      '{"street":"1 High Street","postcode":""}'
    );
  });
});
