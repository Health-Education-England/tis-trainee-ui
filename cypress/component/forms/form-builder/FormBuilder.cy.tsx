import FormBuilder from "../../../../components/forms/form-builder/FormBuilder";
import store from "../../../../redux/store/store";
import history from "../../../../components/navigation/history";
import {
  updatedEditPageNumber,
  updatedNewFormId
} from "../../../../redux/slices/formASlice";
import { LifeCycleState } from "../../../../models/LifeCycleState";
import { FormData } from "../../../../components/forms/form-builder/FormBuilder";
import {
  FormDataProbe,
  mountInRunner,
  resetRunnerTestState,
  runnerTestOptions,
  runnerTestSchema,
  validRunnerData
} from "./runnerTestForm";

const mountBuilder = (initialData: FormData, pageIndex = 0) =>
  mountInRunner(
    <>
      <FormDataProbe
        names={["likesTea", "teaType", "hasPet", "petName", "fullName"]}
      />
      <FormBuilder
        options={runnerTestOptions}
        validationSchema={runnerTestSchema}
        pageNotices={{
          "Your details": <p data-cy="detailsNotice">A page notice</p>
        }}
        onSaveAndExit={cy.stub().as("onSaveAndExit").resolves()}
      />
    </>,
    initialData,
    pageIndex
  );

const header = "[data-cy=progress-header] h3";
const errorSummary = "[data-cy=errorSummary]";

describe("FormBuilder - page layout", () => {
  beforeEach(resetRunnerTestState);

  it("should show the first page with only the visible fields", () => {
    mountBuilder({ address: {} });

    cy.get(header).should("have.text", "Part 1 of 2 - Your details");
    cy.get(".nhsuk-card__heading").should("contain.text", "About you");
    cy.get("[data-cy=detailsNotice]").should("exist");
    cy.get("[data-cy=fullName-input]").should("exist");
    cy.get("[data-cy=startDate-input]").should("exist");
    cy.get("[data-cy=notes-text-area-input]").should("exist");
    cy.get("[data-cy=helpNote-info]").should("contain.text", "Some help text");
    cy.get("[data-cy=teaType]").should("not.exist");
    cy.get("[data-cy=petName-input]").should("not.exist");
    cy.get("[data-cy=reference-input]").should("not.exist");
    cy.get("[data-cy=navPrevious]").should("not.exist");
    cy.get("[data-cy=navNext]").should("contain.text", "2. Your history");
  });

  it("should show a read-only field once it has a value", () => {
    mountBuilder({ address: {}, reference: "REF-1" });

    cy.get("[data-cy=reference-input]")
      .should("have.value", "REF-1")
      .and("have.attr", "readonly");
  });

  it("should open on the page held in the store's edit page number", () => {
    store.dispatch(updatedEditPageNumber(1));
    mountBuilder(validRunnerData, 1);

    cy.get(header).should("have.text", "Part 2 of 2 - Your history");
    cy.get("[data-cy=detailsNotice]").should("not.exist");
    cy.get("[data-cy=navNext]").should("contain.text", "Review & submit");
  });
});

describe("FormBuilder - conditional fields", () => {
  beforeEach(resetRunnerTestState);

  it("should show a visibleIf field only while its condition holds, and clear it when hidden", () => {
    mountBuilder({ address: {} });

    cy.get('[data-cy="likesTea-Yes-input"]').click();
    cy.get("[data-cy=probe-likesTea]").should("have.text", "true");
    cy.clickSelect('[data-cy="teaType"]');
    cy.get("[data-cy=probe-teaType]").should("have.text", '"green"');

    cy.get('[data-cy="likesTea-No-input"]').click();
    cy.get("[data-cy=probe-likesTea]").should("have.text", "false");
    cy.get("[data-cy=teaType]").should("not.exist");
    cy.get("[data-cy=probe-teaType]").should("have.text", "null");
  });

  it("should render a checkbox's conditional field once, inside the checkbox", () => {
    mountBuilder({ address: {} });

    cy.get("[data-cy=petName-input]").should("not.exist");
    cy.get("[data-cy=hasPet-checkbox]").click();
    cy.get("[data-cy=petName-input]").should("have.length", 1);
    cy.get(".nhsuk-checkboxes__conditional [data-cy=petName-input]").type(
      "Rex"
    );
    cy.get("[data-cy=probe-petName]").should("have.text", '"Rex"');

    cy.get("[data-cy=hasPet-checkbox]").click();
    cy.get("[data-cy=petName-input]").should("not.exist");
    cy.get("[data-cy=probe-petName]").should("have.text", "null");
  });
});

describe("FormBuilder - validation and page navigation", () => {
  beforeEach(resetRunnerTestState);

  it("should stay on the page and list the errors when Next finds a problem", () => {
    mountBuilder({ address: {} });

    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("contain.text", "Part 1 of 2");
    cy.get(errorSummary).should("contain.text", "There is a problem");
    cy.get('[data-cy="error-txt-Full name is required"]').should("exist");
    cy.get("#fullName-error").should("contain.text", "Full name is required");
  });

  it("should clear an error as soon as the field is fixed", () => {
    mountBuilder({ address: {} });

    cy.get("[data-cy=navNext]").click();
    cy.get(errorSummary).should("exist");
    cy.get("[data-cy=fullName-input]").type("Ann");
    cy.get(errorSummary).should("not.exist");
    cy.get("#fullName-error").should("not.exist");
  });

  it("should validate a visibleIf field only while it is shown", () => {
    mountBuilder(validRunnerData);

    cy.get('[data-cy="likesTea-Yes-input"]').click();
    cy.get('[data-cy="error-txt-Tea type is required"]').should("exist");
    cy.get("[data-cy=navNext]").should("have.class", "disabled-link");

    cy.get('[data-cy="likesTea-No-input"]').click();
    cy.get(errorSummary).should("not.exist");
    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("have.text", "Part 2 of 2 - Your history");
  });

  it("should move between pages with Next and Previous, and Previous clears the errors", () => {
    mountBuilder({ ...validRunnerData, address: { street: "" } });

    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("have.text", "Part 2 of 2 - Your history");
    cy.get("[data-cy=navPrevious]").should("contain.text", "1. Your details");

    cy.get("[data-cy=navNext]").click();
    cy.get('[data-cy="error-txt-Street is required"]').should("exist");
    cy.get(header).should("contain.text", "Part 2 of 2");

    cy.get("[data-cy=navPrevious]").click();
    cy.get(header).should("have.text", "Part 1 of 2 - Your details");
    cy.get(errorSummary).should("not.exist");
  });

  it("should list array item errors under a numbered heading", () => {
    store.dispatch(updatedEditPageNumber(1));
    mountBuilder(
      {
        ...validRunnerData,
        previousRoles: [
          { roleTitle: "Registrar", roleStart: "" },
          { roleTitle: "", roleStart: "" }
        ]
      },
      1
    );

    cy.get("[data-cy=navNext]").click();
    cy.get(errorSummary).should("contain.text", "Previous Roles 2");
    cy.get('[data-cy="error-txt-Role title is required"]')
      .should("have.length", 1)
      .and("have.attr", "href", "#previousRoles-1-roleTitle-error");
  });
});

describe("FormBuilder - app seams (saving by callback; the rest replaced in 1.5-1.6)", () => {
  beforeEach(resetRunnerTestState);

  it("should save the draft and go to the review page from the last page", () => {
    store.dispatch(updatedEditPageNumber(1));
    mountBuilder(validRunnerData, 1);

    cy.get("[data-cy=navNext]").click();
    cy.get("@onAutosave")
      .should("have.been.calledOnce")
      .and("have.been.calledWithMatch", {
        id: "test-form-1",
        fullName: "Ann Example"
      });
    cy.wrap(history)
      .its("location.pathname")
      .should("eq", "/formr-a/test-form-1/view");
  });

  it("should not save or leave the last page when it has errors", () => {
    store.dispatch(updatedEditPageNumber(1));
    mountBuilder({ ...validRunnerData, address: { street: "" } }, 1);

    cy.get("[data-cy=navNext]").click();
    cy.get(errorSummary).should("exist");
    cy.get("@onAutosave").should("not.have.been.called");
    cy.wrap(history).its("location.pathname").should("eq", "/");
  });

  it("should hide Return to Review & submit on a draft", () => {
    mountBuilder(validRunnerData);

    cy.get("[data-cy=BtnShortcutToConfirm]").should("not.exist");
  });

  it("should offer Start over only once the store holds a draft id", () => {
    mountBuilder(validRunnerData);
    cy.get("[data-cy=startOverButton]").should("not.exist");

    cy.then(() => store.dispatch(updatedNewFormId("new-form-1")));
    mountBuilder(validRunnerData);
    cy.get("[data-cy=startOverButton]").should("exist");
  });

  it("should let an unsubmitted form return to Review & submit from any page", () => {
    store.dispatch(updatedNewFormId("new-form-1"));
    mountBuilder({
      ...validRunnerData,
      lifecycleState: LifeCycleState.Unsubmitted,
      status: { current: { state: "UNSUBMITTED" } }
    });

    cy.get("[data-cy=startOverButton]").should("not.exist");
    cy.get("[data-cy=BtnShortcutToConfirm]").click();
    cy.get("@onAutosave").should("have.been.calledWithMatch", {
      id: "test-form-1"
    });
    cy.wrap(history)
      .its("location.pathname")
      .should("eq", "/formr-a/test-form-1/view");
  });

  it("should pass the form data to onSaveAndExit on Save & exit", () => {
    mountBuilder(validRunnerData);

    cy.get("[data-cy=BtnSaveExit-formA]").click();
    cy.get("@onSaveAndExit")
      .should("have.been.calledOnce")
      .and("have.been.calledWithMatch", {
        id: "test-form-1",
        fullName: "Ann Example"
      });
    cy.get("@onAutosave").should("not.have.been.called");
  });

  it("should autosave an edit once, after a pause", () => {
    mountBuilder(validRunnerData);

    cy.get("[data-cy=fullName-input]").type("!?");
    cy.get("@onAutosave", { timeout: 5000 })
      .should("have.been.calledOnce")
      .and("have.been.calledWithMatch", { fullName: "Ann Example!?" });
    cy.wrap(history).its("location.pathname").should("eq", "/");
  });
});
