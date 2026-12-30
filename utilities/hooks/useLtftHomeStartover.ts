import { useEffect } from "react";
import { useAppDispatch } from "../../redux/hooks/hooks";
import { useIsLtftPilot } from "./useIsLtftPilot";
import { fetchLtftSummaryList } from "../../redux/slices/ltftSummaryListSlice";
import { resetForm } from "../FormBuilderUtilities";

export const useLtftHomeStartover = () => {
  const dispatch = useAppDispatch();
  const isLtftPilot = useIsLtftPilot();

  useEffect(() => {
    if (isLtftPilot) {
      void dispatch(fetchLtftSummaryList());
      resetForm("ltft");
    }
  }, [dispatch, isLtftPilot]);
};
