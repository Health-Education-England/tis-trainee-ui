import { Route } from "react-router-dom";
import { useFormContext } from "../../../components/form-runner/FormContext";
import { FormRunner } from "../../../components/form-runner/FormRunner";
import { FormData } from "../../../components/form-runner/FormTypes";
import { useDraftForm } from "../../../utilities/hooks/useDraftForm";
import store from "../../../redux/store/store";
import { FormsService } from "../../../services/FormsService";
import history from "../../../components/navigation/history";
import { updatedNewFormId } from "../../../redux/slices/formASlice";
import { LifeCycleState } from "../../../models/LifeCycleState";
import {
  mountInRunner,
  resetRunnerTestState,
  runnerTestForm,
  runnerTestOptions,
  runnerTestSchema,
  validRunnerData
} from "../form-runner/runnerTestForm";

function TestDraftForm() {
  const { formData } = useFormContext();
  const draft = useDraftForm(runnerTestForm, formData);
  return (
    <FormRunner
      {...draft}
      options={runnerTestOptions}
      validationSchema={runnerTestSchema}
      pageNotices={{
        "Your details": <p data-cy="detailsNotice">A page notice</p>
      }}
    />
  );
}

const createPath = "/formr-a/new/create";
const detailsPath = `${createPath}/your-details`;
const historyPath = `${createPath}/your-history`;

const mountForm = (initialData: FormData, pageIndex = 0, path?: string) => {
  history.push(
    path ?? `${createPath}/${runnerTestForm.pages[pageIndex].slug}`,
    history.location.state
  );
  mountInRunner(
    <Route
      path={[
        "/formr-a/new/create/:pageSlug?",
        "/formr-a/:id/create/:pageSlug?"
      ]}
    >
      <TestDraftForm />
    </Route>,
    initialData,
    pageIndex
  );
};

const shouldBeAt = (path: string) =>
  cy.wrap(history).its("location.pathname").should("eq", path);

const header = "[data-cy=progress-header] h3";
const errorSummary = "[data-cy=errorSummary]";
const leaveModal = "dialog[open]";

describe("useDraftForm - moving between pages", () => {
  beforeEach(resetRunnerTestState);

  it("should open on the page in the URL", () => {
    mountForm(validRunnerData, 1);

    cy.get(header).should("have.text", "Part 2 of 2 - Your history");
    cy.get("[data-cy=detailsNotice]").should("not.exist");
    cy.get("[data-cy=navNext]").should("have.text", "Save and continue");
  });

  it("should move between pages with Save and continue and Back, and Back clears the errors", () => {
    mountForm({ ...validRunnerData, address: { street: "" } });

    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("have.text", "Part 2 of 2 - Your history");
    cy.get("[data-cy=navPrevious]").should("have.text", "Back to Your details");

    cy.get("[data-cy=navNext]").click();
    cy.get('[data-cy="error-txt-Street is required"]').should("exist");
    cy.get(header).should("contain.text", "Part 2 of 2");

    cy.get("[data-cy=navPrevious]").click();
    cy.get(header).should("have.text", "Part 1 of 2 - Your details");
    cy.get(errorSummary).should("not.exist");
    cy.wrap(history).its("location.pathname").should("contain", "your-details");
  });

  ["", "/", "/not-a-page"].forEach(ending => {
    it(`should go to the first page from ${createPath}${ending}, keeping the location state`, () => {
      history.replace("/", { fieldName: "fullName" });
      mountForm(validRunnerData, 0, `${createPath}${ending}`);

      shouldBeAt(detailsPath);
      cy.get(header).should("contain.text", "Part 1 of 2");
      cy.wrap(history)
        .its("location.state")
        .should("deep.equal", { fieldName: "fullName" });
    });
  });

  it("should follow browser Back and Forward without warning, saving or losing answers", () => {
    store.dispatch(updatedNewFormId("test-form-1"));
    mountForm(validRunnerData, 0, "/formr-a/test-form-1/create/your-details");

    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.get("[data-cy=street-input]").type("!");
    cy.then(() => history.goBack());
    cy.get(header).should("contain.text", "Part 1 of 2");
    cy.get(leaveModal).should("not.exist");
    cy.then(() => history.goForward());
    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.get("[data-cy=street-input]").should("have.value", "1 High Street!");
    cy.get("@updateFormA").should("have.been.calledOnce");

    cy.then(() => history.push("/profile"));
    cy.get(leaveModal).should("contain.text", "You have unsaved changes");
  });

  it("should keep Return to Review & submit when moving between pages after a Change link", () => {
    history.replace("/", { fieldName: "street" });
    mountForm(validRunnerData, 1);

    cy.get("[data-cy=BtnShortcutToConfirm]").should("exist");
    cy.get("[data-cy=navPrevious]").click();
    cy.get(header).should("contain.text", "Part 1 of 2");
    cy.get("[data-cy=BtnShortcutToConfirm]").should("exist");
  });
});

describe("useDraftForm - buttons", () => {
  beforeEach(resetRunnerTestState);

  it("should save the draft and go to the review page from the last page", () => {
    mountForm(validRunnerData, 1);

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
    mountForm({ ...validRunnerData, address: { street: "" } }, 1);

    cy.get("[data-cy=navNext]").click();
    cy.get(errorSummary).should("exist");
    cy.get("@updateFormA").should("not.have.been.called");
    shouldBeAt(historyPath);
  });

  it("should hide Return to Review & submit on a draft", () => {
    mountForm(validRunnerData);

    cy.get("[data-cy=BtnShortcutToConfirm]").should("not.exist");
  });

  it("should offer Start over only once the store holds a draft id", () => {
    mountForm(validRunnerData);
    cy.get("[data-cy=startOverButton]").should("not.exist");

    cy.then(() => store.dispatch(updatedNewFormId("new-form-1")));
    mountForm(validRunnerData);
    cy.get("[data-cy=startOverButton]").should("exist");
  });

  it("should let an unsubmitted form return to Review & submit from any page", () => {
    store.dispatch(updatedNewFormId("new-form-1"));
    mountForm({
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

  it("should show the errors, and not save, when Return to Review & submit finds a problem", () => {
    mountForm({
      ...validRunnerData,
      fullName: "",
      lifecycleState: LifeCycleState.Unsubmitted
    });

    cy.get("[data-cy=BtnShortcutToConfirm]").click();
    cy.get(errorSummary).should("contain.text", "Full name is required");
    cy.get("[data-cy=BtnShortcutToConfirm]").should("not.be.disabled");
    cy.get("@updateFormA").should("not.have.been.called");
    shouldBeAt(detailsPath);
  });

  it("should save and go to the form's home page on Save & exit", () => {
    mountForm(validRunnerData);

    cy.get("[data-cy=BtnSaveExit-formA]").click();
    cy.get("@updateFormA").should("have.been.calledWithMatch", {
      id: "test-form-1",
      fullName: "Ann Example"
    });
    cy.wrap(history).its("location.pathname").should("eq", "/formr-a");
  });
});

describe("useDraftForm - saving", () => {
  beforeEach(resetRunnerTestState);

  const saveError = "[data-cy=form-save-error]";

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
    mountForm(validRunnerData);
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
    mountForm(validRunnerData);

    cy.get("[data-cy=navNext]").then($button => {
      $button[0].click();
      $button[0].click();
    });
    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.get("@updateFormA").should("have.been.calledOnce");
  });

  it("should not save an edit until a button is clicked", () => {
    mountForm(validRunnerData);

    cy.get("[data-cy=fullName-input]").type("!");
    cy.wait(2500);
    cy.get("@updateFormA").should("not.have.been.called");
  });

  it("should stay on the page with the answers and an error when a save fails, then recover", () => {
    mountForm(validRunnerData);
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
    mountForm(validRunnerData);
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
    mountForm(validRunnerData);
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
    mountForm(validRunnerData, 1);
    cy.then(failSaves);

    cy.get("[data-cy=navNext]").click();
    cy.get(saveError).should("exist");
    cy.get("[data-cy=BtnSaveExit-formA]").click();
    cy.get(saveError).should("exist");
    shouldBeAt(historyPath);
  });

  it("should save a page with errors on Save & exit", () => {
    mountForm({ ...validRunnerData, fullName: "" });

    cy.get("[data-cy=navNext]").click();
    cy.get(errorSummary).should("exist");
    cy.get("[data-cy=BtnSaveExit-formA]").click();
    cy.get("@updateFormA").should("have.been.calledOnce");
    cy.wrap(history).its("location.pathname").should("eq", "/formr-a");
  });

  it("should keep the answers but not save them on Back", () => {
    mountForm(validRunnerData, 1);

    cy.get("[data-cy=street-input]").type("!");
    cy.get("[data-cy=navPrevious]").click();
    cy.get(header).should("contain.text", "Part 1 of 2");
    cy.get("@updateFormA").should("not.have.been.called");
    cy.get("[data-cy=navNext]").click();
    cy.get("[data-cy=street-input]").should("have.value", "1 High Street!");
  });

  it("should not let the trainee leave until a running save has finished", () => {
    history.push("/start");
    mountForm(validRunnerData);
    cy.then(() => {
      const pending = holdSaves();

      cy.get("[data-cy=navNext]").click();
      cy.get("[data-cy=navNext]").should("have.text", "Saving...");
      cy.then(() => history.push("/profile"));
      shouldBeAt(detailsPath);
      cy.then(() => history.push(historyPath));
      shouldBeAt(detailsPath);
      cy.then(() => history.goBack());
      cy.wait(300);
      shouldBeAt(detailsPath);
      cy.get(leaveModal).should("not.exist");
      cy.then(() => pending[0].resolve());
    });

    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.then(() => history.push("/profile"));
    cy.wrap(history).its("location.pathname").should("eq", "/profile");
  });

  it("should warn again before leaving once a save has failed", () => {
    mountForm(validRunnerData);
    cy.then(failSaves);

    cy.get("[data-cy=fullName-input]").type("!");
    cy.get("[data-cy=navNext]").click();
    cy.get(saveError).should("exist");
    cy.then(() => history.push("/profile"));
    cy.get(leaveModal).should("contain.text", "You have unsaved changes");
    shouldBeAt(detailsPath);
  });

  it("should warn before leaving with unsaved answers", () => {
    mountForm(validRunnerData);

    cy.get("[data-cy=fullName-input]").type("!");
    cy.then(() => history.push("/profile"));
    cy.get(leaveModal).should("contain.text", "You have unsaved changes");
    shouldBeAt(detailsPath);
    cy.contains("button", "Leave without saving").click();
    cy.wrap(history).its("location.pathname").should("eq", "/profile");
  });

  it("should not warn when fields were only visited, or once the answers are saved", () => {
    mountForm({ ...validRunnerData, notes: null, startDate: null });

    cy.get("[data-cy=notes-text-area-input]").focus().blur();
    cy.get("[data-cy=startDate-input]").focus().blur();
    cy.then(() => history.push("/profile"));
    shouldBeAt("/profile");
    cy.then(() => history.goBack());

    cy.get("[data-cy=fullName-input]").type("!");
    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.then(() => history.push("/support"));
    cy.wrap(history).its("location.pathname").should("eq", "/support");
  });

  it("should not warn when Start over deletes a form with unsaved answers", () => {
    cy.stub(FormsService.prototype, "deleteTraineeFormRPartA").resolves({});
    store.dispatch(updatedNewFormId("test-form-1"));
    mountForm(validRunnerData);

    cy.get("[data-cy=fullName-input]").type("!");
    cy.get("[data-cy=startOverButton]").click();
    cy.get('[data-cy="submitBtn-Start over"]').click();
    cy.wrap(history).its("location.pathname").should("eq", "/formr-a");
  });

  it("should not let the trainee save while Start over is deleting the form", () => {
    let finishDelete: () => void;
    cy.stub(FormsService.prototype, "deleteTraineeFormRPartA").returns(
      new Promise(resolve => {
        finishDelete = () => resolve({});
      })
    );
    store.dispatch(updatedNewFormId("test-form-1"));
    mountForm(validRunnerData);

    cy.get("[data-cy=startOverButton]").click();
    cy.get('[data-cy="submitBtn-Start over"]').click();
    cy.get("[data-cy=navNext]").should("be.disabled");
    cy.get("[data-cy=BtnSaveExit-formA]").should("be.disabled");
    cy.get("[data-cy=startOverButton]").should("be.disabled");
    cy.then(() => finishDelete());
    shouldBeAt("/formr-a");
    cy.get("@updateFormA").should("not.have.been.called");
  });

  it("should let the trainee save again when Start over fails", () => {
    cy.stub(FormsService.prototype, "deleteTraineeFormRPartA").rejects(
      new Error("delete failed")
    );
    store.dispatch(updatedNewFormId("test-form-1"));
    mountForm(validRunnerData);

    cy.get("[data-cy=startOverButton]").click();
    cy.get('[data-cy="submitBtn-Start over"]').click();
    cy.get("[data-cy=navNext]").should("not.be.disabled").click();
    cy.get(header).should("contain.text", "Part 2 of 2");
  });
});
