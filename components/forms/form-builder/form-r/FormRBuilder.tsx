import { useEffect, useRef } from "react";
import FormBuilder, { Form } from "../FormBuilder";
import { useFormContext } from "../FormContext";
import { useLocation } from "react-router-dom";
import { LifeCycleState } from "../../../../models/LifeCycleState";
import { useAppSelector } from "../../../../redux/hooks/hooks";
import { selectTraineeProfile } from "../../../../redux/slices/traineeProfileSlice";
import {
  FormRPrefillResult,
  hasStaleLinkage,
  resolveLinkedProgrammeFields
} from "../../../../utilities/FormRUtilities";
import { useLinkageOptions } from "../../../../utilities/hooks/useLinkageOptions";
import { InsetText } from "nhsuk-react-components";
import {
  formRNoLinkageOptionsNotice,
  formRNoProgrammesNotice,
  formRPrefillAllNotice,
  formRPrefillProgrammeOnlyNotice,
  formRPrefillUnavailableNotice,
  PROG_LINK_PAGE_NAME
} from "../../../../utilities/Constants";
import {
  continueToConfirm,
  FormDataType,
  getEditPageNumber,
  saveDraftForm
} from "../../../../utilities/FormBuilderUtilities";

type FormRBuilderProps = {
  options: any;
  validationSchema: any;
  prefillResult?: FormRPrefillResult;
};

// Note: moved linkage options logic here so the filtered programme options can react to the change in isArcp i.e. options built in useFormRConfig won't see the latest formData.
export function FormRBuilder({
  options,
  validationSchema,
  prefillResult
}: Readonly<FormRBuilderProps>) {
  const { formData, setFormData, jsonForm } = useFormContext();
  const form = jsonForm as Form;
  const location = useLocation<{ fieldName?: string }>();
  const programmesArr =
    useAppSelector(selectTraineeProfile).programmeMemberships;

  const isArcp = formData.isArcp;
  const programmeMembershipId = formData.programmeMembershipId;
  const lifecycleState = formData.lifecycleState;
  const { arcpOptions, linkedProgrammeOptions } = useLinkageOptions(
    isArcp,
    programmeMembershipId
  );

  //Note: prevIsArcpRef used to 'remember' the previous value (something the useEffect doesn't), so we can clear the programme linkage fields when use changes the isArcp  radio choice.
  // Note: this won't clear a linkage via a reloaded draft - resolveLinkedProgrammeFields does his later on if no matching id i.e. prog no longer valid since form save.
  const prevIsArcpRef = useRef(isArcp);

  useEffect(() => {
    const previousIsArcp = prevIsArcpRef.current;
    prevIsArcpRef.current = isArcp;
    if (typeof isArcp !== "boolean") return;
    if (hasStaleLinkage(lifecycleState, isArcp, programmeMembershipId)) return;

    const isArcpChanged =
      typeof previousIsArcp === "boolean" && previousIsArcp !== isArcp;

    const resolvedProgFields = resolveLinkedProgrammeFields(
      programmesArr,
      isArcp,
      isArcpChanged ? "" : programmeMembershipId
    );

    // note: the nullish coalesce stops pointless draft save (null to "").
    setFormData(prevFormData => {
      const hasChanged = Object.entries(resolvedProgFields).some(
        ([key, value]) => (prevFormData[key] ?? "") !== value
      );
      return hasChanged
        ? { ...prevFormData, ...resolvedProgFields }
        : prevFormData;
    });
  }, [
    isArcp,
    programmeMembershipId,
    lifecycleState,
    programmesArr,
    setFormData
  ]);

  const linkageNotice = selectLinkageNotice(
    !!programmesArr?.length,
    linkedProgrammeOptions.length > 0,
    isArcp,
    prefillResult
  );

  return (
    <FormBuilder
      options={{ ...options, arcpOptions, linkedProgrammeOptions }}
      validationSchema={validationSchema}
      pageNotices={{ [PROG_LINK_PAGE_NAME]: linkageNotice }}
      initialPage={getEditPageNumber(form.name)}
      initialField={location.state?.fieldName}
      showReturnToReview={
        !!location.state?.fieldName ||
        lifecycleState === LifeCycleState.Unsubmitted
      }
      onReview={data => {
        void saveDraftForm(
          form,
          data as FormDataType,
          true,
          false,
          false,
          false
        );
        continueToConfirm(form.name, data);
      }}
      onSaveAndExit={data => saveDraftForm(form, data as FormDataType)}
    />
  );
}

function selectLinkageNotice(
  hasProgrammes: boolean,
  hasLinkageOptions: boolean,
  isArcp: boolean | null | undefined,
  prefillResult: FormRPrefillResult | undefined
) {
  if (!hasProgrammes) {
    return (
      <InsetText data-cy="noProgrammesNote">
        {formRNoProgrammesNotice}
      </InsetText>
    );
  }

  if (typeof isArcp === "boolean" && !hasLinkageOptions) {
    return (
      <InsetText data-cy="noLinkageOptionsNote">
        {formRNoLinkageOptionsNotice}
      </InsetText>
    );
  }

  if (!prefillResult) return null;

  if (prefillResult.outcome === "unavailable") {
    return (
      <InsetText data-cy="prefillUnavailableNote">
        {formRPrefillUnavailableNotice}
      </InsetText>
    );
  }

  return prefillResult.prefill.isArcp === null ? (
    <InsetText data-cy="prefillProgrammeOnlyNote">
      {formRPrefillProgrammeOnlyNotice}
    </InsetText>
  ) : (
    <InsetText data-cy="prefillAllNote">{formRPrefillAllNotice}</InsetText>
  );
}
