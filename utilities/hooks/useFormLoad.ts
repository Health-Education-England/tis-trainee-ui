import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { FormName } from "../../components/forms/form-builder/FormBuilder";
import history from "../../components/navigation/history";
import { useAppDispatch, useAppSelector } from "../../redux/hooks/hooks";
import { loadSavedFormA } from "../../redux/slices/formASlice";
import { loadSavedFormB } from "../../redux/slices/formBSlice";
import { loadSavedLtft } from "../../redux/slices/ltftSlice";
import { mapFormNameToUrl } from "../FormBuilderUtilities";

type FormLoadStatus = "new" | "ready" | "failed" | "loading";

export function useFormLoad(
  formName: FormName,
  page: "create" | "view"
): FormLoadStatus {
  const dispatch = useAppDispatch();
  const { id } = useParams<{ id?: string }>();
  const storedFormId = useAppSelector(state => state[formName].formData?.id);
  const status = useAppSelector(state => state[formName].status);
  const newFormId = useAppSelector(state => state[formName].newFormId);
  const hasPendingSave = useAppSelector(
    state => state[formName].saveRequestIds.length > 0
  );
  const [isReturningMidSave, setIsReturningMidSave] = useState(
    !id && hasPendingSave
  );

  useEffect(() => {
    if (!hasPendingSave) setIsReturningMidSave(false);
  }, [hasPendingSave]);

  useEffect(() => {
    if (!id && newFormId) {
      history.replace(
        `/${mapFormNameToUrl(formName)}/${newFormId}/${page}`,
        history.location.state
      );
    }
  }, [id, newFormId, formName, page]);

  useEffect(() => {
    if (id && storedFormId !== id) {
      if (formName === "formA") {
        void dispatch(loadSavedFormA({ id }));
      } else if (formName === "formB") {
        void dispatch(loadSavedFormB({ id }));
      } else {
        void dispatch(loadSavedLtft(id));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, formName, dispatch]);

  if (!id) return isReturningMidSave ? "loading" : "new";
  if (storedFormId === id) return "ready";
  return status === "failed" ? "failed" : "loading";
}
