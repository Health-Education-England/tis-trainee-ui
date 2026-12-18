import React from "react";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import LtftSummary from "../LtftSummary";
import {
  mockLtftDraftList,
  mockLtftsList1
} from "../../../../mock-data/mock-ltft-data";
import history from "../../../../components/navigation/history";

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

describe("LtftSummary Row Interactions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("CURRENT type row interactions", () => {
    beforeEach(() => {
      render(
        <Provider store={store}>
          <MemoryRouter>
            <LtftSummary
              ltftSummaryType="CURRENT"
              ltftSummaryStatus="succeeded"
              ltftSummaryList={mockLtftDraftList}
            />
          </MemoryRouter>
        </Provider>
      );
    });

    it.each([
      { row: 0, status: "DRAFT", page: "create" },
      { row: 1, status: "DRAFT", page: "create" },
      { row: 2, status: "UNSUBMITTED", page: "view" }
    ])(
      "should open row $row ($status) on its $page page",
      async ({ row, status, page }) => {
        const user = userEvent.setup();
        const form = mockLtftDraftList[row];
        expect(form.status).toBe(status);

        await user.click(
          document.querySelector(`[data-cy="ltft-row-${row}"]`) as HTMLElement
        );

        expect(history.push).toHaveBeenCalledTimes(1);
        expect(history.push).toHaveBeenCalledWith(`/ltft/${form.id}/${page}`);
      }
    );
  });

  describe("PREVIOUS type row interactions", () => {
    beforeEach(() => {
      render(
        <Provider store={store}>
          <MemoryRouter>
            <LtftSummary
              ltftSummaryType="PREVIOUS"
              ltftSummaryStatus="succeeded"
              ltftSummaryList={mockLtftsList1}
            />
          </MemoryRouter>
        </Provider>
      );
    });

    it("should open a submitted row on its view page", async () => {
      const user = userEvent.setup();

      const submittedRow = document.querySelector('[data-cy="ltft-row-2"]');
      expect(submittedRow).not.toBeNull();
      await user.click(submittedRow as HTMLElement);

      expect(history.push).toHaveBeenCalledWith(
        `/ltft/${mockLtftsList1[2].id}/view`
      );
    });
  });
});
