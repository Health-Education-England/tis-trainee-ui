import React from "react";
import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import LtftSummary from "../LtftSummary";
import { mockLtftDraftList } from "../../../../mock-data/mock-ltft-data";
import { LtftSummaryObj } from "../../../../models/LtftTypes";

// Mock Dialog methods that JSDOM doesn't support
HTMLDialogElement.prototype.showModal = jest.fn();
HTMLDialogElement.prototype.close = jest.fn();

jest.mock("../../../../utilities/FormBuilderUtilities", () => ({
  checkPush: jest.fn()
}));

jest.mock("../../../../components/navigation/history", () => ({
  push: jest.fn()
}));

const store = configureStore({
  reducer: () => ({
    forms: { ltft: { status: "idle" } }
  })
});

const buildDrafts = (count: number): LtftSummaryObj[] =>
  Array.from({ length: count }, (_, index) => ({
    ...mockLtftDraftList[0],
    id: `draft-${index}`,
    name: `Draft application ${index + 1}`,
    lastModified: `2025-01-${String(index + 1).padStart(2, "0")}T10:00:00.000Z`
  }));

const renderSummary = (ltftSummaryList: LtftSummaryObj[]) =>
  render(
    <Provider store={store}>
      <MemoryRouter>
        <LtftSummary
          ltftSummaryType="CURRENT"
          ltftSummaryStatus="succeeded"
          ltftSummaryList={ltftSummaryList}
        />
      </MemoryRouter>
    </Provider>
  );

describe("LtftSummary table", () => {
  it("should render every row when there are more than 10 applications", () => {
    const drafts = buildDrafts(13);
    const { container } = renderSummary(drafts);

    const rows = container.querySelectorAll('tr[data-cy^="ltft-row-"]');
    expect(rows).toHaveLength(drafts.length);
    drafts.forEach(draft => {
      expect(container).toHaveTextContent(draft.name);
    });
  });

  it("should set the datetime attribute to the last modified date", () => {
    const drafts = buildDrafts(3);
    const { container } = renderSummary(drafts);

    const times = Array.from(container.querySelectorAll("time"));
    expect(times).toHaveLength(drafts.length);
    const dateTimes = times.map(time => time.getAttribute("datetime"));
    expect(dateTimes).not.toContain("props.renderValue()");
    expect(dateTimes.sort()).toEqual(
      drafts.map(draft => draft.lastModified).sort()
    );
  });
});
