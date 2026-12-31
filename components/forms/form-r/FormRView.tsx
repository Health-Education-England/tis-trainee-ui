import { useState } from "react";
import FormReview from "../../form-runner/FormReview";
import ScrollTo from "../ScrollTo";
import FormSavePDF from "../FormSavePDF";
import {
  Button,
  Col,
  Container,
  InsetText,
  Row,
  WarningCallout
} from "nhsuk-react-components";
import {
  FormRUtilities,
  hasStaleLinkage,
  makeWarningText
} from "../../../utilities/FormRUtilities";
import {
  formRLegacyLinkageNotice,
  formRStaleLinkageNotice,
  PROG_LINK_PAGE_NAME
} from "../../../utilities/Constants";
import { saveDraftForm } from "../../../utilities/FormBuilderUtilities";
import { ActionModal } from "../../common/ActionModal";
import { StartOverButton } from "../StartOverButton";
import { useAppSelector } from "../../../redux/hooks/hooks";
import { EditFieldLink } from "../EditFieldLink";
import { FormErrors } from "../../form-runner/FormErrors";
import { FormData } from "../../form-runner/FormTypes";
import { AppForm } from "../../../models/FormName";
import Declarations from "../Declarations";
import { FormRPartA } from "../../../models/FormRPartA";
import { FormRPartB } from "../../../models/FormRPartB";
import { LifeCycleState } from "../../../models/LifeCycleState";
import Loading from "../../common/Loading";
import ErrorPage from "../../common/ErrorPage";
import { useFormLoad } from "../../../utilities/hooks/useFormLoad";
import { useFormReviewErrors } from "../../../utilities/hooks/useFormReviewErrors";
import { useFormRViewConfig } from "../../../utilities/hooks/useFormRViewConfig";

type UnifiedFormRViewProps = {
  formType: "A" | "B";
};

export function FormRView({ formType }: Readonly<UnifiedFormRViewProps>) {
  const loadStatus = useFormLoad(formType === "A" ? "formA" : "formB");

  const { formData, formJson, validationSchemaForView, formOptions } =
    useFormRViewConfig(formType);

  if (loadStatus === "loading") return <Loading />;

  if (loadStatus === "failed") {
    return (
      <ErrorPage
        message={`Failed to load your Form R Part ${formType}. Please try again.`}
      />
    );
  }

  if (formData?.lifecycleState === LifeCycleState.New) {
    return (
      <ErrorPage
        message={`Please return to Form R Part ${formType} home and try again.`}
      />
    );
  }

  return (
    <FormRReviewView
      formData={formData}
      formJson={formJson}
      validationSchemaForView={validationSchemaForView}
      formOptions={formOptions}
    />
  );
}

type FormReviewViewProps = {
  formData: FormData;
  formJson: AppForm;
  validationSchemaForView?: any;
  formOptions?: any;
};

const FormRReviewView = ({
  formData,
  formJson,
  validationSchemaForView,
  formOptions
}: FormReviewViewProps) => {
  const canEdit =
    formData?.lifecycleState === LifeCycleState.Draft ||
    formData?.lifecycleState === LifeCycleState.New ||
    formData?.lifecycleState === LifeCycleState.Unsubmitted;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isDeleting = useAppSelector(
    state => state[formJson.name].status === "deleting"
  );
  const [canSubmit, setCanSubmit] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const showStaleLinkageNotice =
    canEdit &&
    hasStaleLinkage(
      formData?.lifecycleState,
      formData?.isArcp,
      formData?.programmeMembershipId
    );

  const showLegacyLinkageNotice =
    !canEdit && typeof formData?.isArcp !== "boolean";

  const handleSubmitConfirm = async () => {
    setIsSubmitting(true);
    await saveDraftForm(
      formJson,
      formData as FormRPartA | FormRPartB,
      false,
      true
    );
    setIsSubmitting(false);
    setShowSubmitModal(false);
  };

  const errors = useFormReviewErrors({
    formJson,
    formData,
    validationSchema: validationSchemaForView,
    isEnabled: canEdit && !isSubmitting
  });

  let linkagePageNotice;
  if (showStaleLinkageNotice) {
    linkagePageNotice = {
      [PROG_LINK_PAGE_NAME]: (
        <WarningCallout data-cy="staleLinkageNote">
          <WarningCallout.Heading>Important</WarningCallout.Heading>
          {formRStaleLinkageNotice}
        </WarningCallout>
      )
    };
  } else if (showLegacyLinkageNotice) {
    linkagePageNotice = {
      [PROG_LINK_PAGE_NAME]: (
        <InsetText data-cy="legacyLinkageNote">
          {formRLegacyLinkageNotice}
        </InsetText>
      )
    };
  }

  return (
    <>
      <ScrollTo />
      {!canEdit && <FormSavePDF pmId="" />}
      {canEdit && <h2 data-cy="reviewSubmitHeader">Review & submit</h2>}

      {!canEdit &&
        FormRUtilities.displaySubmissionDate(
          formData.submissionDate,
          "submissionDateTop"
        )}

      {Object.keys(errors).length > 0 && <FormErrors formErrors={errors} />}

      <FormReview
        jsonForm={formJson}
        formData={formData}
        renderChangeLink={
          canEdit
            ? props => <EditFieldLink formName={formJson.name} {...props} />
            : undefined
        }
        formErrors={errors}
        options={formOptions}
        pageNotices={linkagePageNotice}
        hiddenFields={
          showLegacyLinkageNotice
            ? new Set(["isArcp", "programmeMembershipId"])
            : undefined
        }
      />

      <WarningCallout>
        <WarningCallout.Heading>Declarations</WarningCallout.Heading>
        <form>
          <Declarations
            setCanSubmit={setCanSubmit}
            canEdit={canEdit}
            formDeclarations={formJson.declarations}
          />
          {canEdit && (
            <Button
              onClick={(e: { preventDefault: () => void }) => {
                e.preventDefault();
                setShowSubmitModal(true);
              }}
              disabled={
                !canSubmit ||
                isSubmitting ||
                isDeleting ||
                Object.keys(errors).length > 0
              }
              data-cy="BtnSubmit"
            >
              Submit Form
            </Button>
          )}
        </form>
      </WarningCallout>
      {canEdit && (
        <Container>
          <Row>
            <Col width="one-quarter">
              <Button
                secondary
                onClick={async () => {
                  setIsSubmitting(true);
                  await saveDraftForm(
                    formJson,
                    formData as FormRPartA | FormRPartB
                  );
                  setIsSubmitting(false);
                }}
                disabled={isSubmitting || isDeleting}
                data-cy="BtnSaveDraft"
              >
                {"Save & exit"}
              </Button>
            </Col>
            <Col width="one-quarter">
              <StartOverButton
                formName={formJson.name}
                btnLocation="formView"
                disabled={isSubmitting}
              />
            </Col>
          </Row>
        </Container>
      )}
      {!canEdit &&
        FormRUtilities.displaySubmissionDate(
          formData.submissionDate,
          "submissionDate"
        )}
      <ActionModal
        onSubmit={handleSubmitConfirm}
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        cancelBtnText="Cancel"
        warningLabel="Submit"
        warningText={makeWarningText("preSub") ?? ""}
        submittingBtnText="Submitting"
        isSubmitting={isSubmitting}
      />
    </>
  );
};
