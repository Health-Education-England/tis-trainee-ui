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
            pageIndex={1}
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
      .and("have.attr", "href", "/formr-a/new/create")
      .click();
    cy.wrap(history)
      .its("location")
      .should("deep.include", {
        pathname: "/formr-a/new/create",
        state: { fieldName: "street" }
      });
    cy.wrap(store)
      .invoke("getState")
      .its("formA.editPageNumber")
      .should("eq", 1);
  });
});
