import FormBuilder from "../../../../components/forms/form-builder/FormBuilder";
import store from "../../../../redux/store/store";
import { FormsService } from "../../../../services/FormsService";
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
    cy.get("[data-cy=navNext]").should("have.text", "Save and continue");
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
    cy.get("[data-cy=navNext]").should("have.text", "Save and continue");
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

  it("should stay on the page and list the errors when Save and continue finds a problem", () => {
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

    cy.get('[data-cy="likesTea-No-input"]').click();
    cy.get(errorSummary).should("not.exist");
    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("have.text", "Part 2 of 2 - Your history");
  });

  it("should move between pages with Save and continue and Back, and Back clears the errors", () => {
    mountBuilder({ ...validRunnerData, address: { street: "" } });

    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("have.text", "Part 2 of 2 - Your history");
    cy.get("[data-cy=navPrevious]").should("have.text", "Back to Your details");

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

describe("FormBuilder - app seams (replaced by callbacks in 1.4-1.6)", () => {
  beforeEach(resetRunnerTestState);

  it("should save the draft and go to the review page from the last page", () => {
    store.dispatch(updatedEditPageNumber(1));
    mountBuilder(validRunnerData, 1);

    cy.get("[data-cy=navNext]").click();
    cy.get("@updateFormA").should("have.been.calledWithMatch", {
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
    cy.get("@updateFormA").should("not.have.been.called");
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
    cy.get("@updateFormA").should("have.been.calledWithMatch", {
      id: "test-form-1"
    });
    cy.wrap(history)
      .its("location.pathname")
      .should("eq", "/formr-a/test-form-1/view");
  });

  it("should save and go to the form's home page on Save & exit", () => {
    mountBuilder(validRunnerData);

    cy.get("[data-cy=BtnSaveExit-formA]").click();
    cy.get("@updateFormA").should("have.been.calledWithMatch", {
      id: "test-form-1",
      fullName: "Ann Example"
    });
    cy.wrap(history).its("location.pathname").should("eq", "/formr-a");
  });
});

describe("FormBuilder - saving", () => {
  beforeEach(resetRunnerTestState);

  const saveError = "[data-cy=form-save-error]";
  const leaveModal = "dialog[open]";

  const holdSaves = () => {
    const pending: { resolve: () => void }[] = [];
    (FormsService.prototype.updateTraineeFormRPartA as any).callsFake(
      (data: FormData) =>
        new Promise(resolve => {
          pending.push({ resolve: () => resolve({ data }) });
        })
    );
    return pending;
  };
  const failSaves = () =>
    (FormsService.prototype.updateTraineeFormRPartA as any).rejects(
      new Error("save failed")
    );

  it("should save the edited answers before moving to the next page", () => {
    mountBuilder(validRunnerData);
    cy.then(() => {
      const pending = holdSaves();

      cy.get("[data-cy=fullName-input]").type("!");
      cy.get("[data-cy=navNext]").click();
      cy.get("[data-cy=navNext]")
        .should("have.text", "Saving...")
        .and("be.disabled");
      cy.get("[data-cy=BtnSaveExit-formA]")
        .should("have.text", "Save & exit")
        .and("be.disabled");
      cy.get(header).should("contain.text", "Part 1 of 2");
      cy.then(() => pending[0].resolve());
    });

    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.get("[data-cy=navNext]").should("have.text", "Save and continue");
    cy.get("@updateFormA").should("have.been.calledOnce");
    cy.get("@updateFormA").should("have.been.calledWithMatch", {
      fullName: "Ann Example!"
    });
  });

  it("should save once when Save and continue is clicked twice", () => {
    mountBuilder(validRunnerData);

    cy.get("[data-cy=navNext]").then($button => {
      $button[0].click();
      $button[0].click();
    });
    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.get("@updateFormA").should("have.been.calledOnce");
  });

  it("should not save an edit until a button is clicked", () => {
    mountBuilder(validRunnerData);

    cy.get("[data-cy=fullName-input]").type("!");
    cy.wait(2500);
    cy.get("@updateFormA").should("not.have.been.called");
  });

  it("should stay on the page with the answers and an error when a save fails, then recover", () => {
    mountBuilder(validRunnerData);
    cy.then(failSaves);

    cy.get("[data-cy=fullName-input]").type("!");
    cy.get("[data-cy=navNext]").click();
    cy.get(saveError).should("contain.text", "We could not save your form");
    cy.get(header).should("contain.text", "Part 1 of 2");
    cy.get("[data-cy=fullName-input]").should("have.value", "Ann Example!");

    cy.then(() =>
      (FormsService.prototype.updateTraineeFormRPartA as any).callsFake(
        (data: FormData) => Promise.resolve({ data })
      )
    );
    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.get(saveError).should("not.exist");
  });

  it("should stay on the page when an answer is edited during the save, then save the edit", () => {
    mountBuilder(validRunnerData);
    cy.then(() => {
      const pending = holdSaves();

      cy.get("[data-cy=navNext]").click();
      cy.get("[data-cy=navNext]").should("have.text", "Saving...");
      cy.get("[data-cy=fullName-input]").clear();
      cy.then(() => pending[0].resolve());

      cy.get("[data-cy=navNext]").should("have.text", "Save and continue");
      cy.get(header).should("contain.text", "Part 1 of 2");
      cy.get("[data-cy=navNext]").click();
      cy.get(errorSummary).should("contain.text", "Full name is required");

      cy.get("[data-cy=fullName-input]").type("Bob Example");
      cy.get("[data-cy=navNext]").click();
      cy.get("[data-cy=navNext]").should("have.text", "Saving...");
      cy.then(() => pending[1].resolve());
    });

    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.get("@updateFormA").should("have.been.calledTwice");
    cy.get("@updateFormA").should("have.been.calledWithMatch", {
      fullName: "Bob Example"
    });
  });

  it("should show an error and allow a retry when the save throws", () => {
    mountBuilder(validRunnerData);
    cy.then(() =>
      (FormsService.prototype.updateTraineeFormRPartA as any).resolves({
        data: null
      })
    );

    cy.get("[data-cy=navNext]").click();
    cy.get(saveError).should("contain.text", "We could not save your form");
    cy.get("[data-cy=navNext]")
      .should("have.text", "Save and continue")
      .and("not.be.disabled");
  });

  it("should not open the review page or leave when the save fails", () => {
    store.dispatch(updatedEditPageNumber(1));
    mountBuilder(validRunnerData, 1);
    cy.then(failSaves);

    cy.get("[data-cy=navNext]").click();
    cy.get(saveError).should("exist");
    cy.get("[data-cy=BtnSaveExit-formA]").click();
    cy.get(saveError).should("exist");
    cy.wrap(history).its("location.pathname").should("eq", "/");
  });

  it("should save a page with errors on Save & exit", () => {
    mountBuilder({ ...validRunnerData, fullName: "" });

    cy.get("[data-cy=navNext]").click();
    cy.get(errorSummary).should("exist");
    cy.get("[data-cy=BtnSaveExit-formA]").click();
    cy.get("@updateFormA").should("have.been.calledOnce");
    cy.wrap(history).its("location.pathname").should("eq", "/formr-a");
  });

  it("should keep the answers but not save them on Back", () => {
    store.dispatch(updatedEditPageNumber(1));
    mountBuilder(validRunnerData, 1);

    cy.get("[data-cy=street-input]").type("!");
    cy.get("[data-cy=navPrevious]").click();
    cy.get(header).should("contain.text", "Part 1 of 2");
    cy.get("@updateFormA").should("not.have.been.called");
    cy.get("[data-cy=navNext]").click();
    cy.get("[data-cy=street-input]").should("have.value", "1 High Street!");
  });

  it("should not let the trainee leave until a running save has finished", () => {
    history.push("/start");
    mountBuilder(validRunnerData);
    cy.then(() => {
      const pending = holdSaves();

      cy.get("[data-cy=navNext]").click();
      cy.get("[data-cy=navNext]").should("have.text", "Saving...");
      cy.then(() => history.push("/profile"));
      cy.wrap(history).its("location.pathname").should("eq", "/start");
      cy.then(() => history.goBack());
      cy.wait(300);
      cy.wrap(history).its("location.pathname").should("eq", "/start");
      cy.get(leaveModal).should("not.exist");
      cy.then(() => pending[0].resolve());
    });

    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.then(() => history.push("/profile"));
    cy.wrap(history).its("location.pathname").should("eq", "/profile");
  });

  it("should warn again before leaving once a save has failed", () => {
    mountBuilder(validRunnerData);
    cy.then(failSaves);

    cy.get("[data-cy=fullName-input]").type("!");
    cy.get("[data-cy=navNext]").click();
    cy.get(saveError).should("exist");
    cy.then(() => history.push("/profile"));
    cy.get(leaveModal).should("contain.text", "You have unsaved changes");
    cy.wrap(history).its("location.pathname").should("eq", "/");
  });

  it("should warn before leaving with unsaved answers", () => {
    mountBuilder(validRunnerData);

    cy.get("[data-cy=fullName-input]").type("!");
    cy.then(() => history.push("/profile"));
    cy.get(leaveModal).should("contain.text", "You have unsaved changes");
    cy.wrap(history).its("location.pathname").should("eq", "/");
    cy.contains("button", "Leave without saving").click();
    cy.wrap(history).its("location.pathname").should("eq", "/profile");
  });

  it("should not warn when fields were only visited, or once the answers are saved", () => {
    mountBuilder({ ...validRunnerData, notes: null, startDate: null });

    cy.get("[data-cy=notes-text-area-input]").focus().blur();
    cy.get("[data-cy=startDate-input]").focus().blur();
    cy.then(() => history.push("/profile"));
    cy.wrap(history).its("location.pathname").should("eq", "/profile");

    cy.get("[data-cy=fullName-input]").type("!");
    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.then(() => history.push("/support"));
    cy.wrap(history).its("location.pathname").should("eq", "/support");
  });

  it("should not warn when Start over deletes a form with unsaved answers", () => {
    cy.stub(FormsService.prototype, "deleteTraineeFormRPartA").resolves({});
    store.dispatch(updatedNewFormId("test-form-1"));
    mountBuilder(validRunnerData);

    cy.get("[data-cy=fullName-input]").type("!");
    cy.get("[data-cy=startOverButton]").click();
    cy.get('[data-cy="submitBtn-Start over"]').click();
    cy.wrap(history).its("location.pathname").should("eq", "/formr-a");
  });
});
