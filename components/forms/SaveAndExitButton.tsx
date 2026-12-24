import React from "react";
import { Button } from "nhsuk-react-components";
import { FormName } from "./form-builder/FormBuilder";

type SaveAndExitButtonProps = {
  onClick: (e: { preventDefault: () => void }) => void;
  isSubmitting: boolean;
  disabled: boolean;
  formName: FormName;
};

export const SaveAndExitButton = ({
  onClick,
  isSubmitting,
  disabled,
  formName
}: Readonly<SaveAndExitButtonProps>) => {
  const buttonText = isSubmitting ? "Saving..." : "Save & exit";

  return (
    <Button
      secondary
      onClick={(e: { preventDefault: () => void }) => {
        e.preventDefault();
        onClick(e);
      }}
      disabled={disabled}
      data-cy={`BtnSaveExit-${formName}`}
    >
      {buttonText}
    </Button>
  );
};
