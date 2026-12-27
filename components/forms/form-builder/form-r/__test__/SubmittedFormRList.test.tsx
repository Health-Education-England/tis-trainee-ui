import React from "react";
import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { Router } from "react-router-dom";
import SubmittedFormRList from "../SubmittedFormRList";
import store from "../../../../../redux/store/store";
import history from "../../../../navigation/history";
import { IFormR } from "../../../../../models/IFormR";
import { LifeCycleState } from "../../../../../models/LifeCycleState";

const buildForms = (count: number): IFormR[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `form-${index}`,
    lifecycleState: LifeCycleState.Submitted,
    submissionDate: `2024-03-${String(index + 1).padStart(2, "0")}`,
    lastModifiedDate: `2024-03-${String(index + 1).padStart(2, "0")}`
  }));

const renderList = (formRList: IFormR[]) =>
  render(
    <Provider store={store}>
      <Router history={history}>
        <SubmittedFormRList
          formRList={formRList}
          path="/formr-a"
          latestSubDate="2024-03-01"
        />
      </Router>
    </Provider>
  );

describe("SubmittedFormRList table", () => {
  it("should render every row when there are more than 10 submitted forms", () => {
    const forms = buildForms(12);
    const { container } = renderList(forms);

    const rows = container.querySelectorAll('tr[data-cy^="formr-row-"]');
    expect(rows).toHaveLength(forms.length);
    forms.forEach(form => {
      expect(container).toHaveTextContent(form.id as string);
    });
  });

  it("should set the datetime attribute to the submission date", () => {
    const forms = buildForms(3);
    const { container } = renderList(forms);

    const times = Array.from(container.querySelectorAll("time"));
    expect(times).toHaveLength(forms.length);
    const dateTimes = times.map(time => time.getAttribute("datetime"));
    expect(dateTimes).not.toContain("props.renderValue()");
    expect(dateTimes.sort()).toEqual(
      forms.map(form => form.submissionDate as string).sort()
    );
  });
});
