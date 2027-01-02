import { ExpanderMsg } from "../common/ExpanderMsg";
import { displayText, ImportantText } from "../common/ImportantText";

const importantTexts = Object.fromEntries(
  Object.keys(displayText).map(name => [
    name,
    <ImportantText key={name} txtName={name} />
  ])
);

export const formContentBlocks: Record<string, React.ReactNode> = {
  ...importantTexts,
  dataSource: <ExpanderMsg expanderName="dataSource" />,
  formRDeclarationsExplained: (
    <ExpanderMsg expanderName="formRDeclarationsExplained" />
  ),
  postTypes: <ExpanderMsg expanderName="postTypes" />,
  preApproverInfo: <ExpanderMsg expanderName="preApproverInfo" />,
  ltft16WeeksNotice: <ExpanderMsg expanderName="ltft16WeeksNotice" />
};
