import { useState } from "react";
import { mount } from "cypress/react";
import { FormProvider } from "../../../components/form-runner/FormContext";
import { FormPage } from "../../../components/form-runner/FormPage";
import {
  Field,
  Form,
  FormData
} from "../../../components/form-runner/FormTypes";
import {
  FormDataProbe,
  runnerTestForm,
  runnerTestOptions,
  runnerTestSchema,
  validRunnerData
} from "./runnerTestForm";

const testContentBlocks = {
  teaAdvice: <p>Tea advice</p>,
  petAdvice: <p>Pet advice</p>
};

const formWithContent = (content: string[]): Form => ({
  ...runnerTestForm,
  pages: [{ ...runnerTestForm.pages[0], content }, runnerTestForm.pages[1]]
});

type TestAppProps = {
  startPage?: number;
  initialField?: string;
  onContinue: (button?: string) => void;
};

function TestApp({
  startPage = 0,
  initialField,
  onContinue
}: Readonly<TestAppProps>) {
  const [currentPage, setCurrentPage] = useState(startPage);
  return (
    <>
      <FormDataProbe
        names={["likesTea", "teaType", "hasPet", "petName", "fullName"]}
      />
      <FormPage
        options={runnerTestOptions}
        validationSchema={runnerTestSchema}
        contentBlocks={testContentBlocks}
        pageNotices={{
          "Your details": <p data-cy="detailsNotice">A page notice</p>
        }}
        currentPage={currentPage}
        initialField={initialField}
        onContinue={onContinue}
      >
        <button type="submit" data-cy="continue">
          Continue
        </button>
        <button type="submit" value="review" data-cy="review">
          Review
        </button>
      </FormPage>
      <button data-cy="goToFirstPage" onClick={() => setCurrentPage(0)}>
        Go to the first page
      </button>
    </>
  );
}

// Note: no Redux store or router here, so these tests fail if FormPage starts to need either.
const mountPage = (
  initialData: FormData,
  props: Omit<TestAppProps, "onContinue"> = {},
  jsonForm: Form = runnerTestForm
) =>
  mount(
    <FormProvider
      initialData={initialData}
      initialPageFields={[]}
      jsonForm={jsonForm}
    >
      <TestApp onContinue={cy.stub().as("onContinue")} {...props} />
    </FormProvider>
  );

const header = "[data-cy=progress-header] h3";
const errorSummary = "[data-cy=errorSummary]";

describe("FormPage - page layout", () => {
  it("should show the first page with only the visible fields", () => {
    mountPage({ address: {} });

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
  });

  it("should show a read-only field once it has a value", () => {
    mountPage({ address: {}, reference: "REF-1" });

    cy.get("[data-cy=reference-input]")
      .should("have.value", "REF-1")
      .and("have.attr", "readonly");
  });
});

describe("FormPage - content blocks", () => {
  const pageParagraphs = "[data-cy=progress-header] > p";

  it("should show a page's content in the order the form lists it, above the page notice", () => {
    mountPage({ address: {} }, {}, formWithContent(["petAdvice", "teaAdvice"]));

    cy.get(pageParagraphs).should($paragraphs => {
      expect([...$paragraphs].map(p => p.textContent)).to.deep.equal([
        "Pet advice",
        "Tea advice",
        "A page notice"
      ]);
    });
  });

  it("should show no content on a page that lists none", () => {
    mountPage({ address: {} });

    cy.get(pageParagraphs).should("have.text", "A page notice");
  });

  it("should throw an error naming the valid blocks when the form lists an unknown one", () => {
    const onError = cy.stub().as("onError").returns(false);
    cy.on("uncaught:exception", err => onError(err.message));
    mountPage({ address: {} }, {}, formWithContent(["teaAdvise"]));

    cy.get("@onError").should(
      "have.been.calledWithMatch",
      '"teaAdvise" is not in the contentBlocks passed to FormRunner. Use one of: teaAdvice, petAdvice'
    );
  });
});

describe("FormPage - conditional fields", () => {
  it("should show a visibleIf field only while its condition holds, and clear it when hidden", () => {
    mountPage({ address: {} });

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
    mountPage({ address: {} });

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

describe("FormPage - validation", () => {
  it("should stay on the page and list the errors when continuing finds a problem", () => {
    mountPage({ address: {} });

    cy.get("[data-cy=continue]").click();
    cy.get(header).should("contain.text", "Part 1 of 2");
    cy.get(errorSummary).should("contain.text", "There is a problem");
    cy.get('[data-cy="error-txt-Full name is required"]').should("exist");
    cy.get("#fullName-error").should("contain.text", "Full name is required");
  });

  it("should clear an error as soon as the field is fixed", () => {
    mountPage({ address: {} });

    cy.get("[data-cy=continue]").click();
    cy.get(errorSummary).should("exist");
    cy.get("[data-cy=fullName-input]").type("Ann");
    cy.get(errorSummary).should("not.exist");
    cy.get("#fullName-error").should("not.exist");
  });

  it("should validate a visibleIf field only while it is shown", () => {
    mountPage(validRunnerData);

    cy.get('[data-cy="likesTea-Yes-input"]').click();
    cy.get('[data-cy="error-txt-Tea type is required"]').should("exist");

    cy.get('[data-cy="likesTea-No-input"]').click();
    cy.get(errorSummary).should("not.exist");
    cy.get("[data-cy=continue]").click();
    cy.get("@onContinue").should("have.been.calledOnce");
  });

  it("should list array item errors under a numbered heading", () => {
    mountPage(
      {
        ...validRunnerData,
        previousRoles: [
          { roleTitle: "Registrar", roleStart: "" },
          { roleTitle: "", roleStart: "" }
        ]
      },
      { startPage: 1 }
    );

    cy.get("[data-cy=continue]").click();
    cy.get(errorSummary).should("contain.text", "Previous Roles 2");
    cy.get('[data-cy="error-txt-Role title is required"]')
      .should("have.length", 1)
      .and("have.attr", "href", "#previousRoles-1-roleTitle-error");
  });
});

describe("FormPage - what it leaves to the app", () => {
  const invalidPageTwo = { ...validRunnerData, address: { street: "" } };

  it("should tell the app that a valid page was continued, without changing the page", () => {
    mountPage(validRunnerData);

    cy.get("[data-cy=continue]").click();
    cy.get("@onContinue").should("have.been.calledOnceWithExactly", "");
    cy.get(header).should("contain.text", "Part 1 of 2");
  });

  it("should tell the app which submit button was pressed", () => {
    mountPage(validRunnerData);

    cy.get("[data-cy=review]").click();
    cy.get("@onContinue").should("have.been.calledOnceWithExactly", "review");
  });

  it("should check the page first, whichever submit button was pressed", () => {
    mountPage({ address: {} });

    cy.get("[data-cy=review]").click();
    cy.get(errorSummary).should("contain.text", "Full name is required");
    cy.get("@onContinue").should("not.have.been.called");
  });

  it("should show the page the app asks for, without the last page's errors", () => {
    mountPage(invalidPageTwo, { startPage: 1 });
    cy.get(header).should("have.text", "Part 2 of 2 - Your history");
    cy.get("[data-cy=detailsNotice]").should("not.exist");

    cy.get("[data-cy=continue]").click();
    cy.get("[data-cy=street-input]").type("a");
    cy.get("[data-cy=street-input]").clear();
    cy.get(errorSummary).should("contain.text", "Street is required");

    cy.get("[data-cy=goToFirstPage]").click();
    cy.get(header).should("have.text", "Part 1 of 2 - Your details");
    cy.wait(300);
    cy.get(errorSummary).should("not.exist");
  });

  it("should scroll to the initial field", () => {
    cy.viewport(500, 300);
    mountPage(validRunnerData, { initialField: "notes" });

    cy.window().its("scrollY").should("be.greaterThan", 200);
    cy.get("#notes").should($field => {
      const { top, bottom } = $field[0].getBoundingClientRect();
      expect(bottom).to.be.greaterThan(0);
      expect(top).to.be.lessThan(300);
    });
  });

  it("should scroll to a phone field, which loads after the page", () => {
    const [firstPage, secondPage] = runnerTestForm.pages;
    const [section] = firstPage.sections;
    const fields: Field[] = [
      ...section.fields,
      { name: "mobile", label: "Mobile", type: "phone", visible: true }
    ];
    const formWithPhone = {
      ...runnerTestForm,
      pages: [{ ...firstPage, sections: [{ ...section, fields }] }, secondPage]
    };
    cy.viewport(500, 300);
    mountPage(validRunnerData, { initialField: "mobile" }, formWithPhone);

    cy.get("[data-cy=mobile-input]").should("exist");
    cy.wait(1000);
    cy.get("input#mobile").should($field => {
      const { top, bottom } = $field[0].getBoundingClientRect();
      expect(top).to.be.greaterThan(0);
      expect(bottom).to.be.lessThan(300);
    });
  });
});
