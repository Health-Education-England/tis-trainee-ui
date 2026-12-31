import { mount } from "cypress/react";
import FormReview, {
  ChangeLinkProps
} from "../../../components/form-runner/FormReview";
import {
  Field,
  Form,
  FormData,
  FormErrorsType
} from "../../../components/form-runner/FormTypes";
import { DateUtilities } from "../../../utilities/DateUtilities";
import { runnerTestForm, runnerTestOptions } from "./runnerTestForm";

const viewData: FormData = {
  id: "test-form-1",
  fullName: "Ann Example",
  startDate: "2026-01-31",
  likesTea: true,
  teaType: "green",
  notes: "",
  hasPet: false,
  reference: "REF-1",
  previousRoles: [{ roleTitle: "Registrar", roleStart: "2024-08-07" }],
  address: { street: "1 High Street", postcode: "" }
};

const withField = (name: string, patch: Partial<Field>): Form => ({
  ...runnerTestForm,
  pages: runnerTestForm.pages.map(page => ({
    ...page,
    sections: page.sections.map(section => ({
      ...section,
      fields: section.fields.map(field =>
        field.name === name ? { ...field, ...patch } : field
      )
    }))
  }))
});

type ViewProps = {
  formData?: FormData;
  jsonForm?: Form;
  canEdit?: boolean;
  formErrors?: FormErrorsType;
  hiddenFields?: Set<string>;
};

// Note: no Redux store or router here, so these tests fail if the runner starts to need either.
const mountView = ({
  formData = viewData,
  jsonForm = runnerTestForm,
  canEdit = true,
  formErrors = {},
  hiddenFields
}: ViewProps = {}) => {
  const onChangeClick = cy.stub().as("onChangeClick");
  const renderChangeLink = ({
    fieldName,
    pageSlug,
    ...linkProps
  }: ChangeLinkProps) => (
    <button {...linkProps} onClick={() => onChangeClick(fieldName, pageSlug)} />
  );
  return mount(
    <FormReview
      jsonForm={jsonForm}
      formData={formData}
      renderChangeLink={canEdit ? renderChangeLink : undefined}
      formErrors={formErrors}
      options={runnerTestOptions}
      pageNotices={{
        "Your history": <p data-cy="historyNotice">A page notice</p>
      }}
      hiddenFields={hiddenFields}
    />
  );
};

const value = (name: string) => cy.get(`[data-cy=${name}-value]`);

describe("FormReview - values", () => {
  it("should show each page with its fields' labels and display values", () => {
    mountView();

    cy.get("[data-cy=pageHeader-Your\\ details]").should(
      "have.text",
      "Your details"
    );
    cy.get("[data-cy=pageHeader-Your\\ history]").should(
      "have.text",
      "Your history"
    );
    cy.get("[data-cy=historyNotice]").should("exist");
    cy.get("[data-cy=fullName-label]").should("have.text", "Full name");
    value("fullName").should("have.text", "Ann Example");
    value("startDate").should(
      "have.text",
      DateUtilities.ToLocalDate("2026-01-31")
    );
    value("likesTea").should("have.text", "Yes");
    value("teaType").should("have.text", "Green tea");
    value("notes").should("have.text", "Not provided");
    value("hasPet").should("have.text", "No");
    value("reference").should("have.text", "REF-1");
    cy.get("[data-cy=helpNote-label]").should("not.exist");
  });

  it("should hide a visibleIf field whose condition fails", () => {
    mountView({
      formData: { ...viewData, hasPet: false, petName: "Rex" }
    });

    cy.get("[data-cy=petName-label]").should("not.exist");
  });

  it("should hide an empty field flagged hideInViewWhenEmpty", () => {
    mountView({ jsonForm: withField("notes", { hideInViewWhenEmpty: true }) });

    cy.get("[data-cy=notes-label]").should("not.exist");
  });

  it("should show a hidden field flagged showInViewWhenPopulated, without a Change link", () => {
    mountView({
      jsonForm: withField("teaType", { showInViewWhenPopulated: true }),
      formData: { ...viewData, likesTea: false, teaType: "black" }
    });

    value("teaType").should("have.text", "Black tea");
    cy.get("[data-cy=edit-teaType]").should("not.exist");
  });

  it("should show the altDisplayVal field's value instead", () => {
    mountView({
      jsonForm: withField("teaType", { altDisplayVal: "teaTypeName" }),
      formData: { ...viewData, teaType: "gone-id", teaTypeName: "Old tea" }
    });

    value("teaType").should("have.text", "Old tea");
  });

  it("should leave out fields named in hiddenFields", () => {
    mountView({ hiddenFields: new Set(["fullName"]) });

    cy.get("[data-cy=fullName-label]").should("not.exist");
    value("startDate").should("exist");
  });

  it("should show a field's error under its label", () => {
    mountView({ formErrors: { fullName: "Full name is required" } });

    cy.get("[data-cy=fullName-label] .nhsuk-error-message").should(
      "contain.text",
      "Full name is required"
    );
  });

  it("should show a dto field's error under its label, with the id the error summary links to", () => {
    mountView({ formErrors: { address: { street: "Street is required" } } });

    cy.get("[data-cy=street-label]")
      .should("have.attr", "id", "address-street")
      .and("contain.text", "Street is required");
  });

  it("should show an empty field flagged hideInViewWhenEmpty when it has an error", () => {
    mountView({
      jsonForm: withField("notes", { hideInViewWhenEmpty: true }),
      formErrors: { notes: "Notes are required" }
    });

    cy.get("[data-cy=notes-label]").should(
      "contain.text",
      "Notes are required"
    );
    cy.get("[data-cy=edit-notes]").should("exist");
  });

  it("should show dto fields as their own rows", () => {
    mountView();

    value("street").should("have.text", "1 High Street");
    value("postcode").should("have.text", "Not provided");
  });
});

describe("FormReview - arrays", () => {
  it("should show each array item as a numbered panel", () => {
    mountView();

    cy.get("[data-cy=previousRoles-array-panel-header]").should(
      "have.text",
      "Previous roles"
    );
    cy.get("[data-cy=array-panel-title]").should("contain.text", "1.");
    cy.get("[data-cy=roleTitle-key]").should("contain.text", "Role Title");
    value("roleTitle").should("have.text", "Registrar");
    value("roleStart").should(
      "have.text",
      DateUtilities.ToLocalDate("2024-08-07")
    );
    cy.get("[data-cy=edit-previousRoles-0]").should("exist");
  });

  it("should show Not provided and a Change link for an empty array", () => {
    mountView({ formData: { ...viewData, previousRoles: [] } });

    cy.get("[data-cy=empty-array-panel-val]").should(
      "have.text",
      "Not provided"
    );
    cy.get("[data-cy=edit-previousRoles]").should("exist");
  });

  it("should show an array item's error under its key", () => {
    mountView({
      formData: {
        ...viewData,
        previousRoles: [{ roleTitle: "", roleStart: "" }]
      },
      formErrors: { previousRoles: [{ roleTitle: "Role title is required" }] }
    });

    cy.get("[data-cy=roleTitle-key] .nhsuk-error-message").should(
      "contain.text",
      "Role title is required"
    );
  });
});

describe("FormReview - Change links", () => {
  it("should offer Change only on editable fields", () => {
    mountView();

    cy.get("[data-cy=edit-fullName]").should("have.text", "Change");
    cy.get("[data-cy=edit-reference]").should("not.exist");
  });

  it("should offer no Change links when the app doesn't provide one", () => {
    mountView({ canEdit: false });

    cy.get("[data-cy=fullName-value]").should("exist");
    cy.get("[data-cy^=edit-]").should("not.exist");
  });

  it("should tell the app which field to change, and the page it's on", () => {
    mountView();

    cy.get("[data-cy=edit-fullName]").click();
    cy.get("@onChangeClick").should(
      "have.been.calledWith",
      "fullName",
      "your-details"
    );
    cy.get("[data-cy=edit-street]").click();
    cy.get("@onChangeClick").should(
      "have.been.calledWith",
      "street",
      "your-history"
    );
    cy.get("[data-cy=edit-previousRoles-0]").click();
    cy.get("@onChangeClick").should(
      "have.been.calledWith",
      "previousRoles-0",
      "your-history"
    );
  });
});
