import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../../redux/hooks/hooks";
import { useIsLtftPilot } from "./useIsLtftPilot";
import {
  fetchLtftSummaryList,
  updatedLtftFormsRefreshNeeded
} from "../../redux/slices/ltftSummaryListSlice";
import { resetFormAfterSaves } from "../FormBuilderUtilities";

export const useLtftHomeStartover = () => {
  const dispatch = useAppDispatch();
  const isLtftPilot = useIsLtftPilot();
  const needLtftFormsRefresh = useAppSelector(
    state => state.ltftSummaryList?.ltftFormsRefreshNeeded
  );

  useEffect(() => {
    if (isLtftPilot) {
      void dispatch(fetchLtftSummaryList());
      updatedLtftFormsRefreshNeeded(false);
      return resetFormAfterSaves("ltft");
    }
  }, [dispatch, isLtftPilot, needLtftFormsRefresh]);
};
