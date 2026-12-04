import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { Router } from "react-router-dom";
import { mount } from "cypress/react";
import day from "dayjs";
import traineeProfileReducer, {
  initialState
} from "../../../../redux/slices/traineeProfileSlice";
import { CctTraineeProgrammes } from "../../../../components/forms/cct/CctTraineeProgrammes";
import history from "../../../../components/navigation/history";
import {
  Curriculum,
  ProgrammeMembership,
  programmePanelTemplate
} from "../../../../models/ProgrammeMembership";

const fromToday = (days: number) => day().add(days, "day").format("YYYY-MM-DD");

const curriculum = (curriculumSpecialty: string) =>
  ({ curriculumSpecialty } as Curriculum);

const programme = (
  tisId: string,
  startDate: string,
  endDate: string,
  curricula: Curriculum[]
): ProgrammeMembership => ({
  ...programmePanelTemplate,
  tisId,
  programmeName: `${tisId} programme`,
  startDate,
  endDate,
  curricula
});

const programmes = [
  programme("Past", fromToday(-800), fromToday(-1), [curriculum("Foundation")]),
  programme("Current", fromToday(-30), fromToday(1000), [
    curriculum("Paediatrics"),
    curriculum("Paediatrics"),
    curriculum("Paediatric cardiology")
  ]),
  programme("Upcoming", fromToday(30), fromToday(1000), []),
  programme("Future", fromToday(200), fromToday(1500), [
    curriculum("Anaesthetics")
  ])
];

const mountProgrammes = (programmeMemberships: ProgrammeMembership[]) => {
  history.push("/cct/create");
  mount(
    <Provider
      store={configureStore({
        reducer: { traineeProfile: traineeProfileReducer },
        preloadedState: {
          traineeProfile: {
            ...initialState,
            traineeProfileData: {
              ...initialState.traineeProfileData,
              programmeMemberships
            }
          }
        }
      })}
    >
      <Router history={history}>
        <CctTraineeProgrammes />
      </Router>
    </Provider>
  );
};

const openProgrammes = () =>
  cy.contains("summary", "Your programmes on TIS Self-Service").click();

const rows = () => cy.get('[data-cy="cct-trainee-programmes-row"]');

describe("CctTraineeProgrammes", () => {
  it("shows nothing when the trainee has no programmes", () => {
    mountProgrammes([]);
    cy.get('[data-cy="cct-trainee-programmes"]').should("not.exist");
  });

  it("starts closed, then shows the current and upcoming programmes and counts each group", () => {
    mountProgrammes(programmes);
    cy.get('[data-cy="cct-trainee-programmes"]').should(
      "not.have.attr",
      "open"
    );
    openProgrammes();
    cy.get('[data-cy="cct-trainee-programmes-current"]').should("be.checked");
    cy.get('[data-cy="cct-trainee-programmes-upcoming"]').should("be.checked");
    cy.get('[data-cy="cct-trainee-programmes-future"]').should(
      "not.be.checked"
    );
    cy.get('[data-cy="cct-trainee-programmes-past"]').should("not.be.checked");
    cy.contains("label", "Past (1)");
    rows().should("have.length", 2);
    rows()
      .eq(0)
      .should("contain.text", "Current programme")
      .and("contain.text", "Paediatrics, Paediatric cardiology")
      .and("contain.text", day().add(-30, "day").format("DD/MM/YYYY"));
    rows().eq(1).should("contain.text", "Upcoming programme");
  });

  it("shows and hides each group as its box is ticked", () => {
    mountProgrammes(programmes);
    openProgrammes();
    cy.get('[data-cy="cct-trainee-programmes-past"]').check();
    cy.get('[data-cy="cct-trainee-programmes-future"]').check();
    rows().should("have.length", 4);
    rows().eq(2).should("contain.text", "Anaesthetics");
    rows().eq(3).should("contain.text", "Past programme");
    cy.get('[data-cy="cct-trainee-programmes-row"] .nhsuk-tag').then(tags =>
      expect([...tags].map(tag => tag.textContent)).to.deep.equal([
        "Current",
        "Upcoming",
        "Future",
        "Past"
      ])
    );
    cy.get('[data-cy="cct-trainee-programmes-current"]').uncheck();
    cy.get('[data-cy="cct-trainee-programmes-upcoming"]').uncheck();
    rows().should("have.length", 2);
  });

  it("says so when no ticked group has a programme", () => {
    mountProgrammes(programmes);
    openProgrammes();
    cy.get('[data-cy="cct-trainee-programmes-current"]').uncheck();
    cy.get('[data-cy="cct-trainee-programmes-upcoming"]').uncheck();
    cy.get('[data-cy="cct-trainee-programmes-table"]').should("not.exist");
    cy.get('[data-cy="cct-trainee-programmes-none"]').should(
      "have.text",
      "No programmes to show."
    );
  });

  it("links to the full programme details in the same tab", () => {
    mountProgrammes(programmes);
    openProgrammes();
    cy.get('[data-cy="cct-trainee-programmes-link"]')
      .should("have.attr", "href", "/programmes")
      .and("not.have.attr", "target");
    cy.get('[data-cy="cct-trainee-programmes-link"]').click();
    cy.wrap(history).its("location.pathname").should("eq", "/programmes");
  });
});
