import React, { useState } from "react";
import { Button } from "nhsuk-react-components";
import {
  BtnLocation,
  checkPush,
  getDraftFormId,
  isFormDeleted
} from "../../utilities/FormBuilderUtilities";
import { useAppSelector } from "../../redux/hooks/hooks";
import store from "../../redux/store/store";
import { FormName } from "../../models/FormName";
import { ActionModal } from "../common/ActionModal";

const startOverWarningText =
  "This action will delete all the changes you have made to this form. Are you sure you want to continue?";

export type StartOverButtonProps = {
  formName: FormName;
  btnLocation: BtnLocation;
  formsListDraftId?: string;
  disabled?: boolean;
  onDeleted?: () => void;
};

export const StartOverButton = ({
  formName,
  btnLocation,
  formsListDraftId,
  disabled = false,
  onDeleted
}: Readonly<StartOverButtonProps>) => {
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const isDeleting = useAppSelector(
    state => state[formName].status === "deleting"
  );
  const formId =
    btnLocation === "formsList"
      ? formsListDraftId
      : getDraftFormId(store.getState()[formName].formData, formName);

  const handleConfirm = async () => {
    setShowConfirmModal(false);
    const shouldStartOver = formId
      ? await isFormDeleted(formName, formId)
      : btnLocation === "formView";
    if (shouldStartOver) {
      onDeleted?.();
      checkPush(formName, btnLocation);
    } else {
      console.log("startover failed");
    }
  };

  return formId || btnLocation === "formView" ? (
    <>
      <Button
        data-cy="startOverButton"
        reverse
        type="button"
        onClick={() => setShowConfirmModal(true)}
        disabled={disabled || isDeleting}
      >
        Start over
      </Button>
      {showConfirmModal && (
        <ActionModal
          onSubmit={handleConfirm}
          isOpen={showConfirmModal}
          onClose={() => setShowConfirmModal(false)}
          cancelBtnText="Cancel"
          warningLabel="Start over"
          warningText={startOverWarningText}
          submittingBtnText=""
          isSubmitting={false}
        />
      )}
    </>
  ) : null;
};
