import { mount } from "cypress/react";
import { Provider } from "react-redux";
import { Router } from "react-router-dom";
import store from "../../../../redux/store/store";
import history from "../../../../components/navigation/history";
import FormA from "../../../../components/forms/form-r/part-a/FormRPartA";
import { FormsService } from "../../../../services/FormsService";
import { stubFormSaves } from "../../../support/stubFormSaves";
import {
  resetToInitFormA,
  updatedFormA
} from "../../../../redux/slices/formASlice";
import { updatedReference } from "../../../../redux/slices/referenceSlice";
import { updatedTraineeProfileData } from "../../../../redux/slices/traineeProfileSlice";
import { FormRPartA } from "../../../../models/FormRPartA";
import { mockedCombinedReference } from "../../../../mock-data/combinedReferenceData";
import { formASavedDraft } from "../../../../mock-data/draft-formr-parta";
import {
  mockPersonalDetails,
  mockProgrammesForLinkerTest
} from "../../../../mock-data/trainee-profile";

const savedId = formASavedDraft.id as string;
const unsavedDraft = { ...formASavedDraft, id: undefined };

const mountAt = (path: string) => {
  history.push(path);
  mount(
    <Provider store={store}>
      <Router history={history}>
        <FormA />
      </Router>
    </Provider>
  );
};

const shouldBeAt = (path: string) =>
  cy.wrap(history).its("location.pathname").should("eq", path);

describe("Form R routes", () => {
  beforeEach(() => {
    store.dispatch(resetToInitFormA());
    store.dispatch(updatedReference(mockedCombinedReference));
    store.dispatch(
      updatedTraineeProfileData({
        traineeTisId: "testid",
        personalDetails: mockPersonalDetails,
        programmeMemberships: mockProgrammesForLinkerTest,
        placements: [],
        qualifications: []
      })
    );
    cy.intercept("GET", "/api/forms/formr-partas", []);
    cy.stub(FormsService.prototype, "getTraineeFormRPartAByFormId")
      .as("load")
      .resolves({ data: formASavedDraft });
  });

  const editDraftAtCreate = () => {
    store.dispatch(
      updatedFormA({
        ...formASavedDraft,
        programmeSpecialty: "Acute medicine",
        completionDate: "2099-12-31"
      })
    );
    history.push(`/formr-a/${savedId}/create/personal-details`, {
      fieldName: "forename"
    });
    mount(
      <Provider store={store}>
        <Router history={history}>
          <FormA />
        </Router>
      </Provider>
    );
    cy.clearAndType('[data-cy="forename-input"]', "Edited");
    cy.get('[data-cy="BtnShortcutToConfirm"]').click();
  };

  it("takes saved answers from the form to review without another load", () => {
    stubFormSaves();
    editDraftAtCreate();

    shouldBeAt(`/formr-a/${savedId}/view`);
    cy.get('[data-cy="forename-value"]').should("contain.text", "Edited");
    cy.get("@load").should("not.have.been.called");
  });

  it("stays on the form with its answers when the save before review fails", () => {
    cy.stub(FormsService.prototype, "updateTraineeFormRPartA").rejects(
      new Error("save failed")
    );
    editDraftAtCreate();

    cy.get('[data-cy="form-save-error"]').should("exist");
    shouldBeAt(`/formr-a/${savedId}/create/personal-details`);
    cy.get('[data-cy="forename-input"]').should("have.value", "Edited");
  });

  it("loads a saved form once when review is refreshed and then edited", () => {
    mountAt(`/formr-a/${savedId}/view`);

    cy.get('[data-cy="edit-forename"]').click();

    shouldBeAt(`/formr-a/${savedId}/create/personal-details`);
    cy.get('[data-cy="progress-header"]').should("exist");
    cy.get("@load").should("have.been.calledOnce");
  });

  it("restores a saved form on the page in the URL when it's refreshed", () => {
    mountAt(`/formr-a/${savedId}/create/programme-declarations`);

    cy.get("h3").contains("Part 3 of 4 - Programme Declarations");
    shouldBeAt(`/formr-a/${savedId}/create/programme-declarations`);
    cy.get("@load").should("have.been.calledOnce");
  });

  it("keeps the form on screen when Start over fails", () => {
    cy.stub(FormsService.prototype, "deleteTraineeFormRPartA").rejects(
      new Error("delete failed")
    );
    mountAt(`/formr-a/${savedId}/create`);

    cy.get('[data-cy="startOverButton"]').click();
    cy.get('[data-cy="submitBtn-Start over"]').click();

    cy.wrap(store)
      .invoke("getState")
      .its("formA.status")
      .should("eq", "failed");
    cy.get('[data-cy="progress-header"]').should("exist");
    cy.contains("Failed to load your Form R").should("not.exist");
  });

  it("doesn't let the trainee save or submit from review while Start over is deleting the form", () => {
    let finishDelete: () => void;
    cy.stub(FormsService.prototype, "deleteTraineeFormRPartA").returns(
      new Promise(resolve => {
        finishDelete = () => resolve({});
      })
    );
    store.dispatch(
      updatedFormA({
        ...formASavedDraft,
        programmeSpecialty: "my specialty",
        completionDate: "2030-12-31",
        isArcp: false,
        programmeMembershipId: "pm-id-123"
      })
    );
    mountAt(`/formr-a/${savedId}/view`);
    cy.get('[data-cy="isCorrect"]').check();
    cy.get('[data-cy="willKeepInformed"]').check();
    cy.get('[data-cy="BtnSubmit"]').should("not.be.disabled");

    cy.get('[data-cy="startOverButton"]').click();
    cy.get('[data-cy="submitBtn-Start over"]').click();
    ["BtnSubmit", "BtnSaveDraft", "startOverButton"].forEach(button =>
      cy.get(`[data-cy="${button}"]`).should("be.disabled")
    );
    cy.then(() => finishDelete());
    shouldBeAt("/formr-a");
  });

  it("doesn't offer Start over on review during a save", () => {
    cy.stub(FormsService.prototype, "updateTraineeFormRPartA").returns(
      new Promise(() => {})
    );
    mountAt(`/formr-a/${savedId}/view`);

    cy.get('[data-cy="BtnSaveDraft"]').click();
    cy.get('[data-cy="startOverButton"]').should("be.disabled");
  });

  it("returns home after saving a new form for the first time from review", () => {
    cy.stub(FormsService.prototype, "saveTraineeFormRPartA")
      .as("save")
      .callsFake((form: FormRPartA) =>
        Promise.resolve({ data: { ...form, id: savedId } })
      );
    store.dispatch(updatedFormA(unsavedDraft as FormRPartA));
    mountAt("/formr-a/new/view");

    cy.get('[data-cy="BtnSaveDraft"]').click();

    cy.get("@save").should("have.been.calledOnce");
    cy.get('[data-cy="formraInfo"]').should("exist");
    shouldBeAt("/formr-a");
    cy.get("@load").should("not.have.been.called");
  });
});
