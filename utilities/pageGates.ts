import type { FormData } from "../components/forms/form-builder/FormBuilder";
import {
  formRStaleLinkageGateCancelBtn,
  formRStaleLinkageGateLabel,
  formRStaleLinkageGateProceedBtn,
  formRStaleLinkageGateSkipBtn,
  formRStaleLinkageGateSkipHint,
  formRStaleLinkageGateText
} from "./Constants";
import { clearLinkageSection, hasStaleLinkage } from "./FormRUtilities";

export type PageGateName = "formRStaleLinkage";

export type PageGate = {
  // Note: when true, the trainee is warned before the page is allowed to become the current page (see FormBuilder goToPage). Holding currentPage is enough to stop the page's fields being applied, and so stops clearHiddenFieldValues wiping values that are no longer visible under the reworked page.
  shouldGate: (formData: FormData) => boolean;
  onProceed: (formData: FormData) => FormData;
  warningLabel: string;
  warningText: string;
  proceedBtnText: string;
  skipBtnText: string;
  skipHint: string;
  cancelBtnText: string;
};

export const pageGates: Record<PageGateName, PageGate> = {
  formRStaleLinkage: {
    shouldGate: formData =>
      hasStaleLinkage(
        formData.lifecycleState,
        formData.isArcp,
        formData.programmeMembershipId
      ),
    onProceed: formData => clearLinkageSection(formData),
    warningLabel: formRStaleLinkageGateLabel,
    warningText: formRStaleLinkageGateText,
    proceedBtnText: formRStaleLinkageGateProceedBtn,
    skipBtnText: formRStaleLinkageGateSkipBtn,
    skipHint: formRStaleLinkageGateSkipHint,
    cancelBtnText: formRStaleLinkageGateCancelBtn
  }
};

export function getPageGate(gateName?: PageGateName): PageGate | undefined {
  return gateName ? pageGates[gateName] : undefined;
}
