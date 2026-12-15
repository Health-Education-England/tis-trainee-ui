import { useEffect, useRef, useState } from "react";
import { FormData } from "./FormBuilder";

export const AUTOSAVE_DELAY_MS = 2000;

const useFormAutosave = (
  formData: FormData,
  onAutosave?: (formData: FormData) => Promise<unknown>
) => {
  const isEnabled = !!onAutosave;
  const [isAutosaving, setIsAutosaving] = useState(false);
  const onAutosaveRef = useRef(onAutosave);
  const lastDataRef = useRef(formData);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSavingRef = useRef(false);
  const queuedDataRef = useRef<FormData | null>(null);

  useEffect(() => {
    onAutosaveRef.current = onAutosave;
  });

  useEffect(() => {
    if (!isEnabled || formData === lastDataRef.current) return;
    lastDataRef.current = formData;
    queuedDataRef.current = null;

    const save = (data: FormData) => {
      isSavingRef.current = true;
      void Promise.resolve(onAutosaveRef.current?.(data))
        .catch(() => undefined) // Note: thunk deals with this properly
        .finally(() => {
          isSavingRef.current = false;
          const queuedData = queuedDataRef.current;
          if (queuedData) {
            queuedDataRef.current = null;
            save(queuedData);
          } else if (!timerRef.current) {
            setIsAutosaving(false);
          }
        });
    };

    setIsAutosaving(true);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      if (isSavingRef.current) {
        queuedDataRef.current = formData;
      } else {
        save(formData);
      }
    }, AUTOSAVE_DELAY_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      if (!isSavingRef.current) setIsAutosaving(false);
    };
  }, [formData, isEnabled]);

  return isAutosaving;
};

export default useFormAutosave;
