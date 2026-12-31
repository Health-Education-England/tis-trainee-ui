import { mount } from "cypress/react";
import { Provider } from "react-redux";
import { Router } from "react-router-dom";
import store from "../../../redux/store/store";
import history from "../../../components/navigation/history";
import { EditFieldLink } from "../../../components/forms/EditFieldLink";
import { resetRunnerTestState } from "../form-runner/runnerTestForm";

describe("EditFieldLink", () => {
  beforeEach(resetRunnerTestState);

  it("should go to the field's page in the form when clicked", () => {
    mount(
      <Provider store={store}>
        <Router history={history}>
          <EditFieldLink
            formName="formA"
            fieldName="street"
            pageSlug="your-history"
            className="nhsuk-link--no-visited-state"
            style={{ fontSize: "19px" }}
            data-cy="edit-street"
          >
            Change
          </EditFieldLink>
        </Router>
      </Provider>
    );

    cy.get("[data-cy=edit-street]")
      .should("have.text", "Change")
      .and("have.attr", "href", "/formr-a/new/create/your-history")
      .click();
    cy.wrap(history)
      .its("location")
      .should("deep.include", {
        pathname: "/formr-a/new/create/your-history",
        state: { fieldName: "street" }
      });
  });
});
