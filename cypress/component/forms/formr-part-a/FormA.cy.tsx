/// <reference types="cypress" />
/// <reference path="../../../../cypress/support/index.d.ts" />

import { mount } from "cypress/react";
import { MemoryRouter, Route, Router, Switch } from "react-router-dom";
import dayjs from "dayjs";
import { Provider } from "react-redux";
import store from "../../../../redux/store/store";
import { FormRForm } from "../../../../components/forms/form-builder/form-r/FormRForm";
import {
  mockPersonalDetails,
  mockProgrammesForLinkerTest
} from "../../../../mock-data/trainee-profile";
import { updatedTraineeProfileData } from "../../../../redux/slices/traineeProfileSlice";
import { updatedReference } from "../../../../redux/slices/referenceSlice";
import { mockedCombinedReference } from "../../../../mock-data/combinedReferenceData";
import {
  resetToInitFormA,
  updatedFormA,
  updatedFormALifecycleState
} from "../../../../redux/slices/formASlice";
import { formASavedDraft } from "../../../../mock-data/draft-formr-parta";
import { LifeCycleState } from "../../../../models/LifeCycleState";
import { submittedFormRPartAs } from "../../../../mock-data/submitted-formr-parta";
import { fetchForms } from "../../../../redux/slices/formsSlice";
import history from "../../../../components/navigation/history";
import { FormsService } from "../../../../services/FormsService";

const defaultProfileTestData = {
  traineeTisId: "testid",
  personalDetails: mockPersonalDetails,
  programmeMemberships: mockProgrammesForLinkerTest,
  placements: [],
  qualifications: []
};

describe("FormRForm (Part A) - new form /new/create", () => {
  beforeEach(() => {
    store.dispatch(resetToInitFormA());
    store.dispatch(updatedReference(mockedCombinedReference));
    store.dispatch(updatedTraineeProfileData(defaultProfileTestData));
  });

  it("Allows direct navigation to draft form", () => {
    store.dispatch(updatedFormA(formASavedDraft));
    mount(
      <Provider store={store}>
        <MemoryRouter
          initialEntries={["/formr-a/5e972ec9b9b5781b94eb1270/create"]}
        >
          <Route path="/formr-a/:id/create">
            <FormRForm formType="A" />
          </Route>
        </MemoryRouter>
      </Provider>
    );

    cy.get('[data-cy="progress-header"] > :nth-child(1)').should(
      "have.text",
      "Part 1 of 4 - Programme Linkage"
    );
  });
});

describe("FormRForm (Part A) - prefill notice", () => {
  it("should still show after leaving page 1 and coming back", () => {
    store.dispatch(resetToInitFormA());
    store.dispatch(updatedReference(mockedCombinedReference));
    store.dispatch(updatedTraineeProfileData(defaultProfileTestData));
    store.dispatch(
      updatedFormA({
        ...formASavedDraft,
        isArcp: true,
        programmeMembershipId: "1"
      })
    );
    cy.stub(FormsService.prototype, "updateTraineeFormRPartA").resolves({
      data: {}
    });
    mount(
      <Provider store={store}>
        <MemoryRouter
          initialEntries={[
            {
              pathname: `/formr-a/${formASavedDraft.id}/create`,
              state: { prefillResult: { outcome: "unavailable" } }
            }
          ]}
        >
          <Route path="/formr-a/:id/create">
            <FormRForm formType="A" />
          </Route>
        </MemoryRouter>
      </Provider>
    );

    cy.get("[data-cy=prefillUnavailableNote]").should("exist");
    cy.get("[data-cy=navNext]").click();
    cy.get("[data-cy=progress-header] h3").should("contain.text", "Part 2");
    cy.get("[data-cy=navPrevious]").click();
    cy.get("[data-cy=progress-header] h3").should("contain.text", "Part 1");
    cy.get("[data-cy=prefillUnavailableNote]").should("exist");
  });
});

describe("FormR Part A - UNSUBMITTED form with stale prog linkage", () => {
  const unsubmittedStaleForm = {
    ...formASavedDraft,
    lifecycleState: LifeCycleState.Unsubmitted,
    isArcp: true,
    programmeMembershipId: "4",
    programmeName: "Acute medicine",
    localOfficeName: "East of England",
    programmeSpecialty: "Acute medicine"
  };

  beforeEach(() => {
    store.dispatch(resetToInitFormA());
    store.dispatch(updatedReference(mockedCombinedReference));
    store.dispatch(updatedTraineeProfileData(defaultProfileTestData));
    store.dispatch(updatedFormA(unsubmittedStaleForm));
    mount(
      <Provider store={store}>
        <MemoryRouter
          initialEntries={[`/formr-a/${unsubmittedStaleForm.id}/create`]}
        >
          <Route path="/formr-a/:id/create">
            <FormRForm formType="A" />
          </Route>
        </MemoryRouter>
      </Provider>
    );
  });

  it("should show warning before allowign Programme Linkage page edit", () => {
    cy.get('[data-cy="pageGateWarning"]').should("exist");
    cy.get('[data-cy="pageGateText"]').should(
      "contain.text",
      "the linked programme you chose is no longer available"
    );
  });

  it("prevents access to gated page until warning is actioned", () => {
    cy.get('[data-cy="progress-header"] > :nth-child(1)').should(
      "not.have.text",
      "Part 1 of 4 - Programme Linkage"
    );
    cy.get('[data-cy="programmeMembershipId"]').should("not.exist");
  });

  it("prevents access to gated page when the warning is cancelled", () => {
    cy.get('[data-cy="modal-cancel-btn"]').click();
    cy.get('[data-cy="pageGateWarning"]').should("not.exist");
    cy.get('[data-cy="progress-header"] > :nth-child(1)').should(
      "have.text",
      "Part 2 of 4 - Personal Details"
    );
    cy.get('[data-cy="localOfficeName-input"]').should("not.exist");
  });

  it("keeps the linkage as is and steps over the gated page when 'skip' is chosen", () => {
    cy.get('[data-cy="gateSkipBtn"]').click();
    cy.get('[data-cy="pageGateWarning"]').should("not.exist");
    cy.get('[data-cy="progress-header"] > :nth-child(1)').should(
      "have.text",
      "Part 2 of 4 - Personal Details"
    );
    cy.get('[data-cy="navPrevious"]').click();
    cy.get('[data-cy="pageGateWarning"]').should("exist");
  });

  it("should still display 'shortcut back to Review & submit' btn if the 'stale prog linkage' modal/gate is actioned", () => {
    cy.get('[data-cy="gateSkipBtn"]').click();
    cy.get('[data-cy="BtnShortcutToConfirm"]').should("be.visible");
  });

  it("clears the programme linkage when 'proceed' is chosen", () => {
    cy.get('[data-cy="gateProceedBtn"]').click();
    cy.get('[data-cy="pageGateWarning"]').should("not.exist");
    cy.get('[data-cy="progress-header"] > :nth-child(1)').should(
      "have.text",
      "Part 1 of 4 - Programme Linkage"
    );
    cy.get('[data-cy="localOfficeName-input"]').should("not.exist");
  });
});

describe("FormRForm (Part A) - linked programme fields", () => {
  beforeEach(() => {
    store.dispatch(resetToInitFormA());
    store.dispatch(updatedReference(mockedCombinedReference));
    store.dispatch(updatedFormALifecycleState(LifeCycleState.Draft));
    store.dispatch(updatedTraineeProfileData(defaultProfileTestData));
    mount(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/formr-a/new/create"]}>
          <FormRForm formType="A" />
        </MemoryRouter>
      </Provider>
    );
  });

  it("shows the local office only once a programme is linked", () => {
    cy.get('[data-cy="localOfficeName-input"]').should("not.exist");
    cy.get('[data-cy="isArcp-radios"] input').first().click();
    cy.clickSelect('[data-cy="programmeMembershipId"]');
    cy.get('[data-cy="localOfficeName-input"]')
      .should("have.value", "East of England")
      .and("have.attr", "readonly");
  });
});

describe("FormRForm (Part A) - GMC/GDC conditional checkboxes for Public Health Non-Medic", () => {
  beforeEach(() => {
    store.dispatch(resetToInitFormA());
    store.dispatch(updatedReference(mockedCombinedReference));
    store.dispatch(updatedFormALifecycleState(LifeCycleState.Draft));
    store.dispatch(
      updatedTraineeProfileData({
        ...defaultProfileTestData,
        personalDetails: {
          ...mockPersonalDetails,
          publicHealthNumber: "ph001",
          gmcNumber: "",
          gdcNumber: ""
        }
      })
    );
    mount(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/formr-a/new/create"]}>
          <FormRForm formType="A" />
        </MemoryRouter>
      </Provider>
    );

    cy.get('[data-cy="progress-header"]').should("exist");
  });
  it("shows check GMC/GDC conditional checkboxes for Public Health Non-Medic", () => {
    cy.get('[data-cy="isArcp-radios"] input').first().as("firstArcpOption");
    cy.get("@firstArcpOption").click();
    cy.clickSelect('[data-cy="programmeMembershipId"]');
    cy.navNext();
    cy.checkAndFillPhGmcGdc();
  });
});

describe("Form R part A - recent submit -> new form", () => {
  const mountNewForm = (latestSubDate: string, returnPath?: string) => {
    cy.intercept("GET", "/api/forms/formr-partas", [
      { ...submittedFormRPartAs[0], submissionDate: latestSubDate }
    ]).as("getForms");
    cy.then(() => store.dispatch(fetchForms("/formr-a")));
    cy.wait("@getForms");

    history.push(
      "/formr-a/new/create",
      returnPath ? { returnPath } : undefined
    );
    mount(
      <Provider store={store}>
        <Router history={history}>
          <Switch>
            <Route exact path="/formr-a/new/create">
              <FormRForm formType="A" />
            </Route>
            <Route exact path="/formr-a">
              <div data-cy="formr-a-home">Form R Part A home</div>
            </Route>
            <Route exact path="/action-summary">
              <div data-cy="action-summary">Action summary</div>
            </Route>
          </Switch>
        </Router>
      </Provider>
    );
  };

  beforeEach(() => {
    store.dispatch(resetToInitFormA());
    store.dispatch(updatedReference(mockedCombinedReference));
    store.dispatch(updatedTraineeProfileData(defaultProfileTestData));
    store.dispatch(updatedFormALifecycleState(LifeCycleState.Draft));
  });

  it("should show warning if starting new form with recent submit", () => {
    mountNewForm(dayjs().subtract(5, "day").toISOString());
    cy.get('[data-cy="warningText-Important"]').should(
      "contain.text",
      "Are you sure you want to submit another?"
    );
    cy.get('[data-cy="progress-header"]').should("not.exist");
  });

  it("should open new form on confirm", () => {
    mountNewForm(dayjs().subtract(5, "day").toISOString());
    cy.get('[data-cy="submitBtn-Important"]').click();
    cy.get('[data-cy="progress-header"] > :nth-child(1)').should(
      "have.text",
      "Part 1 of 4 - Programme Linkage"
    );
  });

  it("should fall back to the Form R home page if trainee cancels", () => {
    mountNewForm(dayjs().subtract(5, "day").toISOString());
    cy.get('[data-cy="modal-cancel-btn"]').click();
    cy.get('[data-cy="formr-a-home"]').should("exist");
  });

  it("should go back to where the trainee started if they cancel", () => {
    mountNewForm(dayjs().subtract(5, "day").toISOString(), "/action-summary");
    cy.get('[data-cy="modal-cancel-btn"]').click();
    cy.get('[data-cy="action-summary"]').should("exist");
  });

  it("should not show warning if no recent submit", () => {
    mountNewForm(dayjs().subtract(60, "day").toISOString());
    cy.get('[data-cy="warningText-Important"]').should("not.exist");
    cy.get('[data-cy="progress-header"] > :nth-child(1)').should(
      "have.text",
      "Part 1 of 4 - Programme Linkage"
    );
  });
});

describe("FormRForm (Part A) - Start over from inside the form builder", () => {
  beforeEach(() => {
    store.dispatch(resetToInitFormA());
    store.dispatch(updatedReference(mockedCombinedReference));
    store.dispatch(updatedTraineeProfileData(defaultProfileTestData));
    store.dispatch(updatedFormA(formASavedDraft));

    const deleteDraftStub = cy
      .stub(FormsService.prototype, "deleteTraineeFormRPartA")
      .resolves({ data: {} });
    cy.wrap(deleteDraftStub).as("deleteDraft");

    mount(
      <Provider store={store}>
        <MemoryRouter
          initialEntries={[`/formr-a/${formASavedDraft.id}/create`]}
        >
          <Route path="/formr-a/:id/create">
            <FormRForm formType="A" />
          </Route>
        </MemoryRouter>
      </Provider>
    );
  });

  it("deletes the draft when the confirmation is accepted", () => {
    cy.get('[data-cy="startOverButton"]').should("exist").click();
    cy.get('[data-cy="warningLabel-Start over"]').should("exist");
    cy.get('[data-cy="submitBtn-Start over"]').click();

    cy.get("@deleteDraft").should(
      "have.been.calledOnceWith",
      formASavedDraft.id
    );
  });

  it("does not delete the draft when the confirmation is cancelled", () => {
    cy.get('[data-cy="startOverButton"]').should("exist").click();
    cy.get('[data-cy="modal-cancel-btn"]:visible').click();

    cy.get("@deleteDraft").should("not.have.been.called");
    cy.get('[data-cy="startOverButton"]').should("exist");
  });
});
