import { mount } from "cypress/react";
import dayjs from "dayjs";
import { Provider } from "react-redux";
import { Router } from "react-router-dom";
import store from "../../../../redux/store/store";
import history from "../../../../components/navigation/history";
import { Ltft } from "../../../../components/forms/ltft/Ltft";
import { FormsService } from "../../../../services/FormsService";
import {
  resetToInitLtft,
  updatedLtft
} from "../../../../redux/slices/ltftSlice";
import { updatedTraineeProfileData } from "../../../../redux/slices/traineeProfileSlice";
import { updatedUserFeatures } from "../../../../redux/slices/userSlice";
import {
  mockLtftDraftFirstSuccessSaveResponseDto,
  mockLtftNewFormObj,
  mockLtftSubmittedFormObj
} from "../../../../mock-data/mock-ltft-data";
import {
  mockTraineeProfile,
  mockUserFeaturesLtftPilot
} from "../../../../mock-data/trainee-profile";
import { LtftDto, LtftFormStatus } from "../../../../models/LtftTypes";

const savedDto = mockLtftDraftFirstSuccessSaveResponseDto;
const savedId = savedDto.id as string;

const withState = (state: LtftFormStatus): LtftDto => ({
  ...savedDto,
  status: {
    ...savedDto.status,
    current: { ...savedDto.status.current, state }
  }
});

const mountAt = (path: string) => {
  history.push(path);
  mount(
    <Provider store={store}>
      <Router history={history}>
        <Ltft />
      </Router>
    </Provider>
  );
};

const shouldBeAt = (path: string) =>
  cy.wrap(history).its("location.pathname").should("eq", path);

describe("LTFT routes", () => {
  beforeEach(() => {
    store.dispatch(resetToInitLtft());
    store.dispatch(updatedTraineeProfileData(mockTraineeProfile));
    store.dispatch(updatedUserFeatures(mockUserFeaturesLtftPilot));
    cy.intercept("GET", "/api/trainee/cct/**", { body: [] });
    cy.stub(FormsService.prototype, "getLtftSummaryList").resolves({
      data: []
    });
  });

  const stubLoad = (dto: LtftDto) =>
    cy
      .stub(FormsService.prototype, "getLtftFormById")
      .as("load")
      .resolves({ data: dto });

  it("restores a saved draft when its form page is refreshed", () => {
    stubLoad(savedDto);
    mountAt(`/ltft/${savedId}/create`);

    cy.get("h3").contains("Part 1 of 10 - Your Programme");
    cy.get("@load").should("have.been.calledOnceWith", savedId);
    cy.get('[data-cy="BtnShortcutToConfirm"]').should("not.exist");
    shouldBeAt(`/ltft/${savedId}/create/your-programme`);
  });

  it("restores a saved draft on the page in the URL when it's refreshed", () => {
    stubLoad(savedDto);
    mountAt(`/ltft/${savedId}/create/start-date`);

    cy.get("h3").contains("Part 4 of 10 - Start date");
    shouldBeAt(`/ltft/${savedId}/create/start-date`);
  });

  it("restores an editable draft when its review page is refreshed, and edits it without another load", () => {
    stubLoad(savedDto);
    mountAt(`/ltft/${savedId}/view`);

    cy.get('[data-cy="BtnSubmit"]').should("exist");
    cy.get('[data-cy="edit-wte"]').click();
    shouldBeAt(`/ltft/${savedId}/create/proposed-working-hours`);
    cy.get('[data-cy="BtnShortcutToConfirm"]').should("exist");
    cy.get("@load").should("have.been.calledOnce");
  });

  it("blocks submission of an unfinished draft opened at its review page", () => {
    stubLoad({
      ...savedDto,
      exceptionalReasons: {
        exceptional: false,
        supportingInformation: null,
        startDate: null
      },
      change: {
        ...savedDto.change,
        startDate: dayjs().add(20, "week").format("YYYY-MM-DD")
      }
    });
    mountAt(`/ltft/${savedId}/view`);

    cy.get('[data-cy="informationIsCorrect"]').check();
    cy.get('[data-cy="notGuaranteed"]').check();
    cy.get('[data-cy="name"]').type("my unfinished application");
    cy.get('[data-cy="BtnSubmit"]').should("be.disabled");
    cy.get('[data-cy="errorSummary"]').should("exist");
    cy.get('[data-cy="BtnSaveDraft"]').should("not.be.disabled");
  });

  it("doesn't let the trainee save or submit from review while Start over is deleting the form", () => {
    let finishDelete: () => void;
    cy.stub(FormsService.prototype, "deleteLtft").returns(
      new Promise(resolve => {
        finishDelete = () => resolve({});
      })
    );
    store.dispatch(
      updatedLtft({
        ...mockLtftSubmittedFormObj,
        name: "",
        canGiveCompliantStartDate: true,
        startDate: dayjs().add(20, "week").format("YYYY-MM-DD"),
        exceptionalReasons: null,
        exceptionalReasonsDate: null,
        declarations: {
          discussedWithTpd: true,
          informationIsCorrect: null,
          notGuaranteed: null
        },
        status: savedDto.status
      })
    );
    mountAt(`/ltft/${savedId}/view`);
    cy.get('[data-cy="informationIsCorrect"]').check();
    cy.get('[data-cy="notGuaranteed"]').check();
    cy.get('[data-cy="name"]').type("my application");
    cy.get('[data-cy="BtnSubmit"]').should("not.be.disabled");

    cy.get('[data-cy="startOverButton"]').click();
    cy.get('[data-cy="submitBtn-Start over"]').click();
    ["BtnSubmit", "BtnSaveDraft", "startOverButton"].forEach(button =>
      cy.get(`[data-cy="${button}"]`).should("be.disabled")
    );
    cy.then(() => finishDelete());
    shouldBeAt("/ltft");
  });

  it("doesn't offer Start over on review during a save", () => {
    cy.stub(FormsService.prototype, "updateLtft").returns(
      new Promise(() => {})
    );
    stubLoad(savedDto);
    mountAt(`/ltft/${savedId}/view`);

    cy.get('[data-cy="BtnSaveDraft"]').click();
    cy.get('[data-cy="startOverButton"]').should("be.disabled");
  });

  it("offers the way back to review on an unsubmitted form", () => {
    stubLoad(withState("UNSUBMITTED"));
    mountAt(`/ltft/${savedId}/create`);

    cy.get('[data-cy="BtnShortcutToConfirm"]').should("exist");
    cy.get('[data-cy="startOverButton"]').should("not.exist");
  });

  const readOnlyStates: LtftFormStatus[] = [
    "SUBMITTED",
    "UNDER_REVIEW",
    "APPROVED",
    "REJECTED",
    "WITHDRAWN"
  ];
  readOnlyStates.forEach(state => {
    it(`shows a ${state} form read-only and refuses to edit it`, () => {
      stubLoad(withState(state));
      mountAt(`/ltft/${savedId}/view`);
      cy.get('[data-cy="savePdfBtn"]').should("exist");
      cy.get('[data-cy="BtnSubmit"]').should("not.exist");
      cy.get('[data-cy="edit-wte"]').should("not.exist");

      cy.then(() => history.push(`/ltft/${savedId}/create`));
      cy.get('[data-cy="error-message-text"]').should(
        "contain.text",
        "has already been submitted and cannot be edited"
      );
    });
  });

  ["create", "view"].forEach(page => {
    it(`shows an error when the form cannot be loaded on the ${page} page`, () => {
      cy.stub(FormsService.prototype, "getLtftFormById").rejects(
        new Error("not found")
      );
      mountAt(`/ltft/${savedId}/${page}`);
      cy.get('[data-cy="error-message-text"]').should(
        "contain.text",
        "There was a problem loading your application."
      );
    });

    it(`returns to LTFT home when an unsaved ${page} page is refreshed`, () => {
      mountAt(`/ltft/new/${page}`);
      shouldBeAt("/ltft");
      cy.get('[data-cy="ltft-in-progress-header"]').should("exist");
    });
  });

  it("puts the id in the URL after the first save without losing the trainee's place or answers", () => {
    cy.stub(FormsService.prototype, "saveLtft")
      .as("save")
      .callsFake((dto: LtftDto) =>
        Promise.resolve({ data: { ...dto, id: savedId } })
      );
    stubLoad(savedDto);
    store.dispatch(updatedLtft(mockLtftNewFormObj));
    mountAt("/ltft/new/create");

    cy.clickSelect('[data-cy="pmId"]');
    cy.navNext();
    cy.get('[data-cy="wteBeforeChange-input"]').type("90");
    shouldBeAt(`/ltft/${savedId}/create/working-hours-before-change`);

    cy.get("h3").contains("Part 2 of 10 - Working hours before change");
    cy.get('[data-cy="wteBeforeChange-input"]').should("have.value", "90");
    cy.get("@save").should("have.been.calledOnce");

    cy.then(() => history.goBack());
    cy.get("h3").contains("Part 1 of 10 - Your Programme");
    shouldBeAt(`/ltft/${savedId}/create/your-programme`);
    cy.get("@load").should("not.have.been.called");
  });

  ["/ltft/create", "/ltft/confirm", `/ltft/${savedId}`].forEach(path => {
    it(`no longer serves ${path}`, () => {
      mountAt(path);
      cy.contains("Page not found", { matchCase: false }).should("exist");
    });
  });
});
