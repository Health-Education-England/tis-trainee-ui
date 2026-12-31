import { useAppDispatch, useAppSelector } from "../../../redux/hooks/hooks";
import { Redirect } from "react-router-dom";
import {
  updatedLtft,
  updatedLtftSaveStatus
} from "../../../redux/slices/ltftSlice";
import { useFormLoad } from "../../../utilities/hooks/useFormLoad";
import { useSelectFormData } from "../../../utilities/hooks/useSelectFormData";
import { FormErrors } from "../../form-runner/FormErrors";
import { AppForm, FormName } from "../../../models/FormName";
import ltftJson from "./ltft.json";
import FormReview from "../../form-runner/FormReview";
import { useState } from "react";
import {
  Button,
  Card,
  Col,
  Container,
  Row,
  SummaryList,
  WarningCallout
} from "nhsuk-react-components";
import Declarations from "../Declarations";
import { StartOverButton } from "../StartOverButton";
import { EditFieldLink } from "../EditFieldLink";
import { saveDraftForm } from "../../../utilities/FormBuilderUtilities";
import { useFormReviewErrors } from "../../../utilities/hooks/useFormReviewErrors";
import { useSubmitting } from "../../../utilities/hooks/useSubmitting";
import TextInputField from "../TextInputField";
import { Form, Formik } from "formik";
import Loading from "../../common/Loading";
import ErrorPage from "../../common/ErrorPage";
import { ActionModal } from "../../common/ActionModal";
import { useActionState } from "../../../utilities/hooks/useActionState";
import ScrollToTop from "../../common/ScrollToTop";
import { downloadLtftPdf } from "../../../utilities/FileUtilities";
import InfoTooltip from "../../common/InfoTooltip";
import { LtftObjNew } from "../../../models/LtftTypes";
import FormBackLink from "../../common/FormBackLink";
import dayjs from "dayjs";
import { LtftCctSnapshotCard } from "./LtftCctSnapshotCard";
import { LtftStatusDetails } from "./LtftStatusDetails";
import store from "../../../redux/store/store";
import { isLtftEditable } from "../../../utilities/ltftUtilities";
import { ltftValidationSchema } from "./ltftValidationSchema";

export const LtftFormView = () => {
  const dispatch = useAppDispatch();
  const { currentAction, resetAction, setAction } = useActionState();

  const { isSubmitting, startSubmitting, stopSubmitting } = useSubmitting();
  const formData = useSelectFormData(ltftJson.name as FormName) as LtftObjNew;
  const loadStatus = useFormLoad("ltft");
  const isDeleting = useAppSelector(state => state.ltft.status === "deleting");
  const canEditStatus = isLtftEditable(formData);

  const formJson = ltftJson as AppForm;
  const [canSubmit, setCanSubmit] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const errors = useFormReviewErrors({
    formJson,
    formData,
    validationSchema: ltftValidationSchema,
    isEnabled: canEditStatus && !isSubmitting
  });
  const hasErrors = Object.keys(errors).length > 0;

  const handleSubClick = async (values: { name: string }) => {
    setAction("Submit", "", formJson.name);
    const updatedDeclarations = {
      ...formData.declarations,
      informationIsCorrect: true,
      notGuaranteed: true
    };
    store.dispatch(updatedLtftSaveStatus("idle"));
    startSubmitting();
    await saveDraftForm(
      formJson,
      {
        ...formData,
        name: values.name,
        declarations: updatedDeclarations
      },
      false,
      false,
      true,
      false
    );
    stopSubmitting();
    const newSaveStatus = store.getState().ltft.saveStatus;
    if (newSaveStatus === "succeeded") {
      setShowModal(true);
    }
  };

  const handleModalFormClose = () => {
    setShowModal(false);
    resetAction();
    stopSubmitting();
  };

  const handleModalFormSubmit = async () => {
    startSubmitting();
    await saveDraftForm(formJson, formData, false, true);
    stopSubmitting();
    setShowModal(false);
    resetAction();
  };

  if (loadStatus === "new" && !formData?.declarations?.discussedWithTpd) {
    return <Redirect to="/ltft" />;
  }

  if (loadStatus === "failed") {
    return (
      <LtftViewWrapper>
        <ErrorPage message="There was a problem loading your application." />
      </LtftViewWrapper>
    );
  }

  if (loadStatus === "loading") return <Loading />;

  return (
    <LtftViewWrapper>
      <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem" }}>
        <Button
          data-cy="savePdfBtn"
          disabled={!formData.id}
          onClick={() => {
            downloadLtftPdf(formData.id ?? "");
          }}
        >
          Save a copy as a PDF
        </Button>
        {!formData.id && (
          <InfoTooltip
            tooltipId={"pdfButtonInfo"}
            content="Please save before downloading the PDF."
          />
        )}
      </div>
      {formData.status?.current?.state !== "DRAFT" && (
        <LtftStatusDetails {...formData} />
      )}
      <h2 data-cy="reviewSubmitHeading">
        Review & submit your LTFT training application
      </h2>
      {hasErrors && <FormErrors formErrors={errors} />}
      <FormReview
        jsonForm={formJson}
        formData={formData}
        renderChangeLink={
          canEditStatus
            ? props => <EditFieldLink formName={formJson.name} {...props} />
            : undefined
        }
        formErrors={errors}
      />
      <LtftChangeSummaryCard formData={formData} />
      <LtftCctSnapshotCard
        snapshot={formData.cctSnapshot ?? null}
        canEdit={canEditStatus}
        onChange={cctSnapshot =>
          dispatch(updatedLtft({ ...formData, cctSnapshot }))
        }
      />
      <WarningCallout>
        <WarningCallout.Heading>Declarations</WarningCallout.Heading>

        <Declarations
          setCanSubmit={setCanSubmit}
          canEdit={canEditStatus}
          formDeclarations={formJson.declarations}
        />
        {canEditStatus && (
          <LtftPreSubForm
            initialName={formData.name ?? ""}
            currentState={formData.status?.current?.state}
            isSubmitting={isSubmitting}
            canSubmit={canSubmit && !isDeleting}
            hasErrors={hasErrors}
            onSubmit={handleSubClick}
          />
        )}
      </WarningCallout>
      {canEditStatus && (
        <Container>
          <Row>
            <Col width="one-quarter">
              <Button
                secondary
                onClick={async () => {
                  startSubmitting();
                  await saveDraftForm(formJson, formData);
                  stopSubmitting();
                }}
                disabled={isSubmitting || isDeleting}
                data-cy="BtnSaveDraft"
              >
                {"Save & exit"}
              </Button>
            </Col>
            {formData.status.current.state === "DRAFT" ? (
              <Col width="one-quarter">
                <StartOverButton
                  formName={formJson.name}
                  btnLocation="formView"
                  disabled={isSubmitting}
                />
              </Col>
            ) : null}
          </Row>
        </Container>
      )}
      <ActionModal
        onSubmit={handleModalFormSubmit}
        isOpen={showModal}
        onClose={handleModalFormClose}
        cancelBtnText="Cancel"
        warningLabel={currentAction.type ?? ""}
        warningText={currentAction.warningText}
        submittingBtnText={currentAction.submittingText}
        isSubmitting={isSubmitting}
        additionalInfo={currentAction.additionalInfo}
      />
    </LtftViewWrapper>
  );
};

function LtftChangeSummaryCard({
  formData
}: Readonly<{ formData: LtftObjNew }>) {
  return (
    <Card style={{ border: "4px #005eb8 solid" }}>
      <Card.Heading data-cy="completionDateChangeHeading">
        Summary of changes to your {formData.pmName} Programme
      </Card.Heading>
      <SummaryList>
        <SummaryList.Row>
          <SummaryList.Key data-cy="completionDateChangePmKey">
            Programme
          </SummaryList.Key>
          <SummaryList.Value data-cy="completionDateChangePmValue">
            {formData.pmName}
          </SummaryList.Value>
        </SummaryList.Row>
        <SummaryList.Row>
          <SummaryList.Key data-cy="completionDateChangeCurrentCompletionDateKey">
            Current completion date
          </SummaryList.Key>
          <SummaryList.Value data-cy="completionDateChangeCurrentCompletionDateValue">
            {dayjs(formData.pmEndDate).format("DD/MM/YYYY")} (Programme end date
            on TIS)
          </SummaryList.Value>
        </SummaryList.Row>
        <SummaryList.Row>
          <SummaryList.Key data-cy="completionDateChangeWtesKey">
            Working hours percentage change
          </SummaryList.Key>
          <SummaryList.Value data-cy="completionDateChangeWtesValue">
            {formData.wteBeforeChange}% → {formData.wte}%
          </SummaryList.Value>
        </SummaryList.Row>
        <SummaryList.Row>
          <SummaryList.Key data-cy="completionDateChangeStartDateKey">
            LTFT Start date
          </SummaryList.Key>
          <SummaryList.Value data-cy="completionDateChangeStartDateValue">
            <StartDateSummaryValue formData={formData} />
          </SummaryList.Value>
        </SummaryList.Row>
      </SummaryList>
      <CompletionDateChangeText
        wteBeforeChange={formData.wteBeforeChange}
        wte={formData.wte}
      />
    </Card>
  );
}

function StartDateSummaryValue({
  formData
}: Readonly<{ formData: LtftObjNew }>) {
  // Note: 16 weeks notice date that will be stamped on submission (if no compliant start date is set)
  const derivedStartDate =
    formData.canGiveCompliantStartDate === false && !formData.startDate
      ? dayjs().add(16, "week")
      : null;

  if (derivedStartDate) {
    return (
      <>
        {dayjs(derivedStartDate).format("DD/MM/YYYY")}
        {
          " (16 weeks from today - this date will be set when you submit your application)"
        }
      </>
    );
  }

  return (
    <>{formData.startDate && dayjs(formData.startDate).format("DD/MM/YYYY")}</>
  );
}

function LtftPreSubForm({
  initialName,
  currentState,
  isSubmitting,
  canSubmit,
  hasErrors,
  onSubmit
}: Readonly<{
  initialName: string;
  currentState: string | undefined;
  isSubmitting: boolean;
  canSubmit: boolean;
  hasErrors: boolean;
  onSubmit: (values: { name: string }) => Promise<void>;
}>) {
  return (
    <Formik initialValues={{ name: initialName }} onSubmit={onSubmit}>
      {({ values }) => (
        <Form>
          <TextInputField
            name="name"
            id="Name"
            label="Please give your LTFT application a name"
            placeholder="Type name here..."
            width="300px"
          />

          <Button
            type="submit"
            disabled={
              !values.name.trim() || !canSubmit || isSubmitting || hasErrors
            }
            data-cy="BtnSubmit"
          >
            {getSubmitBtnText(isSubmitting, currentState)}
          </Button>
        </Form>
      )}
    </Formik>
  );
}

function getSubmitBtnText(isSubmitting: boolean, currentState?: string) {
  if (isSubmitting) return "Saving...";
  if (currentState === "UNSUBMITTED") return "Re-submit";
  return "Submit";
}

function CompletionDateChangeText({
  wteBeforeChange,
  wte
}: Readonly<{ wteBeforeChange: number | null; wte: number | null }>) {
  const isReducingHours = Number(wteBeforeChange) > Number(wte);
  const changeDirection = isReducingHours ? "Reducing" : "Increasing";
  const completionDateEffect = isReducingHours ? "extend" : "shorten";
  return (
    <>
      <p>
        {`${changeDirection} your working hours from ${wteBeforeChange}% to ${wte}% will`}{" "}
        <strong>{completionDateEffect}</strong> your programme completion date.
      </p>
      <p>Your formal completion date will be agreed at ARCP.</p>
    </>
  );
}

function LtftViewWrapper({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <ScrollToTop />
      <FormBackLink text="Back to LTFT Home" />
      {children}
    </>
  );
}
