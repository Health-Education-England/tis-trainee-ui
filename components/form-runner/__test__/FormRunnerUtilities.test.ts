import dayjs from "dayjs";
import ltftJson from "../../forms/ltft/ltft.json";
import { Field, Form } from "../FormTypes";
import {
  clearHiddenFieldValues,
  hasSameAnswers,
  showFormField
} from "../FormRunnerUtilities";

describe("showFormField", () => {
  const makeField = (overrides: Partial<Field>): Field => ({
    name: "fieldUnderTest",
    type: "text",
    visible: false,
    ...overrides
  });

  it("returns true when field.visible is true regardless of visibleIf", () => {
    const field = makeField({ visible: true });
    expect(showFormField(field, {})).toBe(true);
  });

  it("returns false when not visible and no visibleIf is set", () => {
    expect(showFormField(makeField({}), { anything: "value" })).toBe(false);
  });

  describe("valueInList matcher", () => {
    const field = makeField({
      visibleIf: {
        matcher: "valueInList",
        field: "reasonsSelected",
        values: ["other"]
      }
    });

    it("is visible when scalar parent value is in the values list", () => {
      expect(showFormField(field, { reasonsSelected: "other" })).toBe(true);
    });

    it("is hidden when scalar parent value is not in the values list", () => {
      expect(showFormField(field, { reasonsSelected: "caring" })).toBe(false);
    });

    it("is visible when an array parent value contains a match", () => {
      expect(
        showFormField(field, { reasonsSelected: ["caring", "other"] })
      ).toBe(true);
    });

    it("is hidden when an array parent value contains no match", () => {
      expect(
        showFormField(field, { reasonsSelected: ["caring", "training"] })
      ).toBe(false);
    });

    it("is hidden when values is missing", () => {
      const fieldNoValues = makeField({
        visibleIf: { matcher: "valueInList", field: "reasonsSelected" }
      });
      expect(showFormField(fieldNoValues, { reasonsSelected: "other" })).toBe(
        false
      );
    });
  });

  it("needs every condition to pass when visibleIf is a list", () => {
    const field = makeField({
      visibleIf: [
        { matcher: "valueInList", field: "first", values: [false] },
        { matcher: "valueInList", field: "second", values: [null] }
      ]
    });
    expect(showFormField(field, { first: false, second: null })).toBe(true);
    expect(showFormField(field, { first: true, second: null })).toBe(false);
    expect(showFormField(field, { first: false, second: "a" })).toBe(false);
  });
});

describe("clearHiddenFieldValues", () => {
  const makeField = (overrides: Partial<Field>): Field => ({
    name: "fieldUnderTest",
    type: "text",
    visible: false,
    ...overrides
  });

  const otherDetailField = makeField({
    name: "reasonsOtherDetail",
    visibleIf: {
      matcher: "valueInList",
      field: "reasonsSelected",
      values: ["other"]
    }
  });

  it("nulls a field that is no longer shown but still holds a value", () => {
    const result = clearHiddenFieldValues([otherDetailField], {
      reasonsSelected: "caring",
      reasonsOtherDetail: "stale detail"
    });
    expect(result.reasonsOtherDetail).toBeNull();
  });

  it("keeps the value of a field that is still shown", () => {
    const formData = {
      reasonsSelected: "other",
      reasonsOtherDetail: "keep me"
    };
    expect(clearHiddenFieldValues([otherDetailField], formData)).toEqual(
      formData
    );
  });

  it("returns the same object reference when nothing needs clearing", () => {
    const formData = { reasonsSelected: "caring", reasonsOtherDetail: null };
    expect(clearHiddenFieldValues([otherDetailField], formData)).toBe(formData);
  });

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
});

describe("hasSameAnswers", () => {
  it.each([
    ["a blank text field that was only visited", { a: null }, { a: "" }],
    ["a field that has not been set yet", {}, { a: null }],
    ["a number that a visit turned into text", { a: 80 }, { a: "80" }],
    ["an empty list that was cleared", { a: [] }, { a: null }],
    ["a blank nested field", { a: { b: null } }, { a: { b: "" } }]
  ])("should ignore %s", (_description, before, after) => {
    expect(hasSameAnswers(before, after)).toBe(true);
  });

  it.each([
    ["edited text", { a: "x" }, { a: "y" }],
    ["cleared text", { a: "x" }, { a: "" }],
    ["a first No answer", { a: null }, { a: false }],
    ["a zero", { a: null }, { a: 0 }],
    ["an added blank panel", { a: [] }, { a: [{ b: "" }] }],
    ["an edited panel", { a: [{ b: "x" }] }, { a: [{ b: "y" }] }]
  ])("should notice %s", (_description, before, after) => {
    expect(hasSameAnswers(before, after)).toBe(false);
  });
});
