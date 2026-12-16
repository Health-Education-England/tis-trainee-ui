import { useEffect } from "react";
import { useParams } from "react-router-dom";
import history from "../../components/navigation/history";
import { LtftObjNew } from "../../models/LtftTypes";
import { useAppDispatch, useAppSelector } from "../../redux/hooks/hooks";
import { loadSavedLtft } from "../../redux/slices/ltftSlice";
import { useSelectFormData } from "./useSelectFormData";

type LtftFormLoadStatus = "ready" | "notStarted" | "failed" | "loading";

export function useLtftFormLoad(page: "create" | "view"): {
  formData: LtftObjNew;
  loadStatus: LtftFormLoadStatus;
} {
  const dispatch = useAppDispatch();
  const { id } = useParams<{ id?: string }>();
  const formData = useSelectFormData("ltft") as LtftObjNew;
  const ltftStatus = useAppSelector(state => state.ltft.status);
  const newFormId = useAppSelector(state => state.ltft.newFormId);

  const isFormInStore = id
    ? formData?.id === id
    : !!formData?.declarations?.discussedWithTpd;

  useEffect(() => {
    if (!id && newFormId) {
      history.replace(`/ltft/${newFormId}/${page}`);
    }
  }, [id, newFormId, page]);

  useEffect(() => {
    if (id && !isFormInStore) {
      void dispatch(loadSavedLtft(id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, dispatch]);

  let loadStatus: LtftFormLoadStatus = "loading";
  if (isFormInStore) loadStatus = "ready";
  else if (!id) loadStatus = "notStarted";
  else if (ltftStatus === "failed") loadStatus = "failed";

  return { formData, loadStatus };
}
