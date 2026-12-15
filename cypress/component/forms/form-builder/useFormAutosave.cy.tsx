import { useState } from "react";
import { mount } from "cypress/react";
import useFormAutosave, {
  AUTOSAVE_DELAY_MS
} from "../../../../components/forms/form-builder/useFormAutosave";
import { FormData } from "../../../../components/forms/form-builder/FormBuilder";

type Deferred = { resolve: () => void; reject: (error: Error) => void };

function AutosaveHarness({
  onAutosave
}: Readonly<{ onAutosave?: (formData: FormData) => Promise<unknown> }>) {
  const [formData, setFormData] = useState<FormData>({ edits: 0 });
  const isAutosaving = useFormAutosave(formData, onAutosave);
  return (
    <>
      <button
        type="button"
        data-cy="edit"
        onClick={() => setFormData(data => ({ edits: data.edits + 1 }))}
      >
        Edit
      </button>
      <output data-cy="isAutosaving">{String(isAutosaving)}</output>
    </>
  );
}

const isAutosaving = '[data-cy="isAutosaving"]';

describe("useFormAutosave", () => {
  let saves: Deferred[];

  const mountWithDeferredSaves = () => {
    saves = [];
    const onAutosave = cy
      .stub()
      .as("onAutosave")
      .callsFake(
        () =>
          new Promise<void>((resolve, reject) => {
            saves.push({ resolve, reject });
          })
      );
    mount(<AutosaveHarness onAutosave={onAutosave} />);
  };

  beforeEach(() => {
    cy.clock();
  });

  it("should not save the initial data", () => {
    mountWithDeferredSaves();

    cy.tick(AUTOSAVE_DELAY_MS * 2);
    cy.get("@onAutosave").should("not.have.been.called");
    cy.get(isAutosaving).should("have.text", "false");
  });

  it("should save edits once, after a pause", () => {
    mountWithDeferredSaves();

    cy.get("[data-cy=edit]").click();
    cy.get(isAutosaving).should("have.text", "true");
    cy.tick(AUTOSAVE_DELAY_MS / 2);
    cy.get("[data-cy=edit]").click();
    cy.tick(AUTOSAVE_DELAY_MS - 1);
    cy.get("@onAutosave").should("not.have.been.called");

    cy.tick(1);
    cy.get("@onAutosave")
      .should("have.been.calledOnce")
      .and("have.been.calledWith", { edits: 2 });
    cy.get(isAutosaving).should("have.text", "true");

    cy.then(() => saves[0].resolve());
    cy.get(isAutosaving).should("have.text", "false");
  });

  it("should wait for a save to finish before sending the next, then send only the latest data", () => {
    mountWithDeferredSaves();

    cy.get("[data-cy=edit]").click();
    cy.tick(AUTOSAVE_DELAY_MS);
    cy.get("@onAutosave").should("have.been.calledOnce");

    cy.get("[data-cy=edit]").click();
    cy.tick(AUTOSAVE_DELAY_MS);
    cy.get("[data-cy=edit]").click();
    cy.tick(AUTOSAVE_DELAY_MS);
    cy.get("@onAutosave").should("have.been.calledOnce");

    cy.then(() => saves[0].resolve());
    cy.get("@onAutosave")
      .should("have.been.calledTwice")
      .its("secondCall.args.0")
      .should("deep.equal", { edits: 3 });
    cy.get(isAutosaving).should("have.text", "true");

    cy.then(() => saves[1].resolve());
    cy.get(isAutosaving).should("have.text", "false");
  });

  it("should drop a waiting save when a newer edit replaces it", () => {
    mountWithDeferredSaves();

    cy.get("[data-cy=edit]").click();
    cy.tick(AUTOSAVE_DELAY_MS);
    cy.get("[data-cy=edit]").click();
    cy.tick(AUTOSAVE_DELAY_MS);
    cy.get("[data-cy=edit]").click();

    cy.then(() => saves[0].resolve());
    cy.wait(100);
    cy.get("@onAutosave").should("have.been.calledOnce");
    cy.get(isAutosaving).should("have.text", "true");

    cy.tick(AUTOSAVE_DELAY_MS);
    cy.get("@onAutosave")
      .should("have.been.calledTwice")
      .its("secondCall.args.0")
      .should("deep.equal", { edits: 3 });
    cy.then(() => saves[1].resolve());
    cy.get(isAutosaving).should("have.text", "false");
  });

  it("should stay saving when a save finishes while a newer edit waits", () => {
    mountWithDeferredSaves();

    cy.get("[data-cy=edit]").click();
    cy.tick(AUTOSAVE_DELAY_MS);
    cy.get("[data-cy=edit]").click();

    cy.then(() => saves[0].resolve());
    cy.wait(100);
    cy.get(isAutosaving).should("have.text", "true");

    cy.tick(AUTOSAVE_DELAY_MS);
    cy.get("@onAutosave")
      .should("have.been.calledTwice")
      .its("secondCall.args.0")
      .should("deep.equal", { edits: 2 });
    cy.then(() => saves[1].resolve());
    cy.get(isAutosaving).should("have.text", "false");
  });

  it("should stop saving without an unhandled rejection when a save fails", () => {
    mountWithDeferredSaves();

    cy.get("[data-cy=edit]").click();
    cy.tick(AUTOSAVE_DELAY_MS);
    cy.then(() => saves[0].reject(new Error("save failed")));
    cy.get(isAutosaving).should("have.text", "false");
  });

  it("should stop saving when autosave is turned off during a countdown", () => {
    const onAutosave = cy.stub().as("onAutosave").resolves();
    mount(<AutosaveHarness onAutosave={onAutosave} />).then(({ rerender }) => {
      cy.get("[data-cy=edit]").click();
      cy.get(isAutosaving).should("have.text", "true");
      cy.then(() => rerender(<AutosaveHarness />));
    });

    cy.get(isAutosaving).should("have.text", "false");
    cy.tick(AUTOSAVE_DELAY_MS);
    cy.get("@onAutosave").should("not.have.been.called");
  });

  it("should do nothing without an onAutosave callback", () => {
    mount(<AutosaveHarness />);

    cy.get("[data-cy=edit]").click();
    cy.get(isAutosaving).should("have.text", "false");
    cy.tick(AUTOSAVE_DELAY_MS);
    cy.get(isAutosaving).should("have.text", "false");
  });
});
