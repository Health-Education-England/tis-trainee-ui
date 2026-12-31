import { useState } from "react";
import { mount } from "cypress/react";
import { FormProvider } from "../../../components/form-runner/FormContext";
import { FormRunner } from "../../../components/form-runner/FormRunner";
import { FormData } from "../../../components/form-runner/FormTypes";
import {
  runnerTestForm,
  runnerTestOptions,
  runnerTestSchema,
  validRunnerData
} from "./runnerTestForm";

type TestRunnerProps = Partial<React.ComponentProps<typeof FormRunner>>;

function TestRunner(props: Readonly<TestRunnerProps>) {
  const [currentPage, setCurrentPage] = useState(props.currentPage ?? 0);
  return (
    <>
      <FormRunner
        options={runnerTestOptions}
        validationSchema={runnerTestSchema}
        onSave={cy.stub()}
        onFinish={cy.stub()}
        {...props}
        currentPage={currentPage}
        onPageChange={setCurrentPage}
      />
      <button data-cy="goToPage2" onClick={() => setCurrentPage(1)}>
        Go to page 2
      </button>
    </>
  );
}

// Note: no Redux store or router here, so these tests fail if FormRunner starts to need either.
const mountRunner = (
  props: TestRunnerProps = {},
  initialData: FormData = validRunnerData
) =>
  mount(
    <FormProvider
      initialData={initialData}
      initialPageFields={runnerTestForm.pages[
        props.currentPage ?? 0
      ].sections.flatMap(section => section.fields)}
      jsonForm={runnerTestForm}
    >
      <TestRunner
        onSave={cy.stub().as("onSave").resolves(true)}
        onFinish={cy.stub().as("onFinish")}
        {...props}
      />
    </FormProvider>
  );

const header = "[data-cy=progress-header] h3";
const errorSummary = "[data-cy=errorSummary]";
const saveError = "[data-cy=form-save-error]";

describe("FormRunner", () => {
  it("should save each page, then call onFinish after the last one", () => {
    mountRunner();

    cy.get(header).should("have.text", "Part 1 of 2 - Your details");
    cy.get("[data-cy=navPrevious]").should("not.exist");
    cy.get("[data-cy=fullName-input]").type("!");
    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("have.text", "Part 2 of 2 - Your history");
    cy.get("@onSave").should("have.been.calledOnce");
    cy.get("@onSave").should("have.been.calledWithMatch", {
      fullName: "Ann Example!"
    });
    cy.get("@onFinish").should("not.have.been.called");

    cy.get("[data-cy=navNext]").click();
    cy.get("@onFinish").should("have.been.calledOnce");
    cy.get("@onSave").should("have.been.calledTwice");
  });

  it("should open on the current page and go back without saving", () => {
    mountRunner({ currentPage: 1 });

    cy.get(header).should("have.text", "Part 2 of 2 - Your history");
    cy.get("[data-cy=navPrevious]").click();
    cy.get(header).should("have.text", "Part 1 of 2 - Your details");
    cy.get("@onSave").should("not.have.been.called");
  });

  it("should stay on the page with an error when the save fails or throws", () => {
    const onSave = cy.stub();
    onSave.onFirstCall().resolves(false);
    onSave.onSecondCall().rejects(new Error("save failed"));
    onSave.onThirdCall().resolves(true);
    mountRunner({ onSave });

    cy.get("[data-cy=navNext]").click();
    cy.get(saveError).should("contain.text", "We could not save your form");
    cy.get("[data-cy=navNext]").click();
    cy.wrap(onSave).should("have.been.calledTwice");
    cy.get(saveError).should("exist");
    cy.get(header).should("contain.text", "Part 1 of 2");
    cy.get("[data-cy=navNext]").should("not.be.disabled").click();
    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.get(saveError).should("not.exist");
  });

  it("should let the user try again when onSave throws straight away", () => {
    const onSave = cy.stub();
    onSave.onFirstCall().throws(new Error("save failed"));
    onSave.onSecondCall().resolves(true);
    mountRunner({ onSave });

    cy.get("[data-cy=navNext]").click();
    cy.get(saveError).should("contain.text", "We could not save your form");
    cy.get("[data-cy=navNext]").should("not.be.disabled").click();
    cy.get(header).should("contain.text", "Part 2 of 2");
  });
  it("should clear the errors when the page is changed from outside", () => {
    mountRunner({ onSave: cy.stub().resolves(false) });

    cy.get("[data-cy=navNext]").click();
    cy.get(saveError).should("exist");
    cy.get("[data-cy=fullName-input]").clear();
    cy.get("[data-cy=navNext]").click();
    cy.get(errorSummary).should("exist");
    cy.get("[data-cy=goToPage2]").click();
    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.get(saveError).should("not.exist");
    cy.get(errorSummary).should("not.exist");
  });

  it("should check the page before saving, unless the button skips the checks", () => {
    mountRunner(
      {
        buttons: [
          {
            name: "checked",
            label: "Go to summary",
            onSaved: cy.stub().as("onCheckedSaved")
          },
          {
            name: "unchecked",
            label: "Save for later",
            onSaved: cy.stub().as("onUncheckedSaved"),
            skipChecks: true
          }
        ]
      },
      { ...validRunnerData, fullName: "" }
    );

    cy.get("[data-cy=checked]").should("have.text", "Go to summary").click();
    cy.get(errorSummary).should("contain.text", "Full name is required");
    cy.get("@onSave").should("not.have.been.called");

    cy.get("[data-cy=unchecked]").click();
    cy.get("@onUncheckedSaved").should("have.been.calledOnce");
    cy.get("@onSave").should("have.been.calledOnce");

    cy.get("[data-cy=fullName-input]").type("Ann");
    cy.get("[data-cy=checked]").click();
    cy.get("@onCheckedSaved").should("have.been.calledOnce");
    cy.get("@onFinish").should("not.have.been.called");
    cy.get(header).should("contain.text", "Part 1 of 2");
  });

  it("should show Saving... only on the button that was clicked, and disable them all", () => {
    let finishSave: (isSaved: boolean) => void;
    mountRunner({
      onSave: () =>
        new Promise(resolve => {
          finishSave = resolve;
        }),
      buttons: [
        {
          name: "later",
          label: "Save for later",
          onSaved: cy.stub(),
          skipChecks: true
        }
      ]
    });

    cy.get("[data-cy=later]").click();
    cy.get("[data-cy=later]")
      .should("have.text", "Saving...")
      .and("be.disabled");
    cy.get("[data-cy=navNext]")
      .should("have.text", "Save and continue")
      .and("be.disabled");
    cy.then(() => finishSave(true));
    cy.get("[data-cy=later]")
      .should("have.text", "Save for later")
      .and("not.be.disabled");
  });

  it("should disable every button when isDisabled is set", () => {
    mountRunner({
      isDisabled: true,
      buttons: [{ name: "later", label: "Save for later", onSaved: cy.stub() }]
    });

    cy.get("[data-cy=navNext]")
      .should("have.text", "Save and continue")
      .and("be.disabled");
    cy.get("[data-cy=later]").should("be.disabled");
  });

  it("should tell the footer about unsaved changes, and let it discard them", () => {
    mountRunner({
      renderFooter: ({ isSaving, hasUnsavedChanges, discardChanges }) => (
        <button
          data-cy="footer"
          type="button"
          disabled={isSaving}
          onClick={discardChanges}
        >
          {hasUnsavedChanges ? "Unsaved" : "Saved"}
        </button>
      )
    });

    cy.get("[data-cy=footer]").should("have.text", "Saved");
    cy.get("[data-cy=fullName-input]").type("!");
    cy.get("[data-cy=footer]").should("have.text", "Unsaved").click();
    cy.get("[data-cy=footer]").should("have.text", "Saved");

    cy.get("[data-cy=fullName-input]").type("?");
    cy.get("[data-cy=footer]").should("have.text", "Unsaved");
    cy.get("[data-cy=navNext]").click();
    cy.get(header).should("contain.text", "Part 2 of 2");
    cy.get("[data-cy=footer]").should("have.text", "Saved");
  });
});
