import dayjs from "dayjs";
import ltftJson from "../ltft.json";
import { Form } from "../../../form-runner/FormTypes";
import { clearHiddenFieldValues } from "../../../form-runner/FormRunnerUtilities";

describe("LTFT No-path startDate", () => {
  const startDatePage = (ltftJson as Form).pages.find(
    page => page.pageName === "Start date"
  );
  const startDateFields = startDatePage
    ? startDatePage.sections.flatMap(section => section.fields)
    : [];

  it("keeps a stamped startDate when a No-path form revisits the Start date page", () => {
    const stamped = dayjs().add(16, "week").format("YYYY-MM-DD");
    const result = clearHiddenFieldValues(startDateFields, {
      canGiveCompliantStartDate: false,
      startDate: stamped,
      exceptionalReasonsDate: dayjs().add(8, "week").format("YYYY-MM-DD")
    });
    expect(result.startDate).toBe(stamped);
    expect(result.exceptionalReasonsDate).not.toBeNull();
  });

  it("keeps startDate on the Yes path, where its visibleIf passes", () => {
    const entered = dayjs().add(20, "week").format("YYYY-MM-DD");
    const result = clearHiddenFieldValues(startDateFields, {
      canGiveCompliantStartDate: true,
      startDate: entered
    });
    expect(result.startDate).toBe(entered);
  });
});
