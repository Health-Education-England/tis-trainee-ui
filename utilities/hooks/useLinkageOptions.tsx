import { ARCP_OPTIONS } from "../Constants";
import { selectTraineeProfile } from "../../redux/slices/traineeProfileSlice";
import { useAppSelector } from "../../redux/hooks/hooks";
import {
  buildFormRPrefill,
  filterProgrammesForLinker,
  getLinkedProgrammeDetails,
  hasStaleLinkage,
  sortProgrammesForLinker
} from "../FormRUtilities";
import { DateUtilities } from "../DateUtilities";
import { ProgrammeMembership } from "../../models/ProgrammeMembership";
import { LifeCycleState } from "../../models/LifeCycleState";

const makeProgrammeOption = (programme: ProgrammeMembership) => ({
  label: `${programme.programmeName} (start: ${DateUtilities.ToLocalDate(
    programme.startDate
  )})`,
  value: programme.tisId
});

const buildLinkedProgrammeOptions = (
  programmesArr: ProgrammeMembership[] | undefined,
  isArcp: boolean | null | undefined,
  programmeMembershipId: string | null | undefined,
  programmeName: string | null | undefined,
  lifecycleState: LifeCycleState | undefined
) => {
  if (!programmesArr) return [];

  if (typeof isArcp !== "boolean") {
    const programme = getLinkedProgrammeDetails(
      programmesArr,
      programmeMembershipId
    );
    const isPrefilled =
      buildFormRPrefill(programmesArr, programmeMembershipId).outcome ===
      "prefilled";
    return programme && isPrefilled ? [makeProgrammeOption(programme)] : [];
  }

  const options = sortProgrammesForLinker(
    filterProgrammesForLinker(programmesArr, isArcp)
  ).map(makeProgrammeOption);

  if (
    !programmeMembershipId ||
    !hasStaleLinkage(lifecycleState, isArcp, programmeMembershipId)
  ) {
    return options;
  }

  return [
    ...options,
    {
      label: `${programmeName} (no longer available)`,
      value: programmeMembershipId
    }
  ];
};

export const useLinkageOptions = (
  isArcp?: boolean | null,
  programmeMembershipId?: string | null,
  programmeName?: string | null,
  lifecycleState?: LifeCycleState
) => {
  const programmesArr =
    useAppSelector(selectTraineeProfile).programmeMemberships;

  return {
    arcpOptions: ARCP_OPTIONS,
    linkedProgrammeOptions: buildLinkedProgrammeOptions(
      programmesArr,
      isArcp,
      programmeMembershipId,
      programmeName,
      lifecycleState
    )
  };
};
