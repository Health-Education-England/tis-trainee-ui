import React from "react";
import { render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { useLtftHomeStartover } from "../useLtftHomeStartover";
import { fetchLtftSummaryList } from "../../../redux/slices/ltftSummaryListSlice";
import { resetForm } from "../../FormBuilderUtilities";

jest.mock("../../FormBuilderUtilities", () => ({
  resetForm: jest.fn()
}));

// Mock action creators with proper return values
jest.mock("../../../redux/slices/ltftSummaryListSlice", () => ({
  fetchLtftSummaryList: jest.fn(() => ({
    type: "ltftSummaryList/fetchLtftSummaryList"
  }))
}));

jest.mock("../useIsLtftPilot", () => ({
  __esModule: true,
  useIsLtftPilot: jest.fn(() => true)
}));

const TestComponent = () => {
  useLtftHomeStartover();
  return null;
};

describe("useLtftHomeStartover", () => {
  const testStore = configureStore({ reducer: () => ({}) });

  it("should dispatch actions and call resetForm when isLtftPilot is true", async () => {
    render(
      <Provider store={testStore}>
        <TestComponent />
      </Provider>
    );

    await waitFor(() => {
      expect(fetchLtftSummaryList).toHaveBeenCalled();
      expect(resetForm).toHaveBeenCalledWith("ltft");
    });
  });
});
