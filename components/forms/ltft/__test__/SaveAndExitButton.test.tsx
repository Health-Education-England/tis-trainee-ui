import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { SaveAndExitButton } from "../../SaveAndExitButton";
import { FormName } from "../../../form-runner/FormBuilder";

describe("SaveAndExitButton", () => {
  const mockOnClick = jest.fn();
  const defaultProps = {
    onClick: mockOnClick,
    isSubmitting: false,
    disabled: false,
    formName: "formA" as FormName
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders with 'Save & exit' text when not saving", () => {
    render(<SaveAndExitButton {...defaultProps} />);

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Save & exit");
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute("data-cy", "BtnSaveExit-formA");
  });

  it("shows 'Saving...' while its own save is running", () => {
    render(
      <SaveAndExitButton
        {...defaultProps}
        isSubmitting={true}
        disabled={true}
      />
    );

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Saving...");
    expect(button).toBeDisabled();
  });

  it("keeps its text when it is disabled by another button's save", () => {
    render(<SaveAndExitButton {...defaultProps} disabled={true} />);

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Save & exit");
    expect(button).toBeDisabled();
  });

  it("calls onClick handler when clicked", () => {
    render(<SaveAndExitButton {...defaultProps} />);

    const button = screen.getByRole("button");
    fireEvent.click(button);
    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  it("renders with correct data-cy attribute based on formName", () => {
    render(<SaveAndExitButton {...defaultProps} formName="formB" />);

    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("data-cy", "BtnSaveExit-formB");
  });
});
