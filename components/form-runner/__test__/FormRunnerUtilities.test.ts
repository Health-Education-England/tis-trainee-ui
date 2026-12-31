import dayjs from "dayjs";
import { Field, Warning } from "../FormTypes";
import {
  clearHiddenFieldValues,
  getComputedValue,
  getFieldWarningMsgs,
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

  it("names a matcher it does not know instead of hiding the field", () => {
    const field = makeField({
      visibleIf: { matcher: "valueInLost" as any, field: "first", values: [1] }
    });
    expect(() => showFormField(field, { first: 1 })).toThrow(
      '"valueInLost" is not a matcher in the form runner. Use one of: valueInList'
    );
  });

  it("does not accept a name that every object has, such as toString", () => {
    const field = makeField({
      visibleIf: { matcher: "toString" as any, field: "first", values: [1] }
    });
    expect(() => showFormField(field, { first: 1 })).toThrow(
      '"toString" is not a matcher in the form runner'
    );
  });
});

describe("getFieldWarningMsgs", () => {
  describe("valueNotInList matcher", () => {
    const numberWarning: Warning = {
      matcher: "valueNotInList",
      values: [50, 100],
      msgText: "not a listed number"
    };
    const textWarning: Warning = {
      matcher: "valueNotInList",
      values: ["green", "black"],
      msgText: "not a listed tea"
    };

    it.each([75, "75", "0"])("warns when %p is not in the list", value => {
      expect(getFieldWarningMsgs(value, [numberWarning])).toEqual([
        "not a listed number"
      ]);
    });

    it.each([50, "50", "050", ""])("does not warn for %p", value => {
      expect(getFieldWarningMsgs(value, [numberWarning])).toEqual([]);
    });

    it("compares text values too", () => {
      expect(getFieldWarningMsgs("red", [textWarning])).toEqual([
        "not a listed tea"
      ]);
      expect(getFieldWarningMsgs("green", [textWarning])).toEqual([]);
    });
  });

  it("names a matcher it does not know instead of skipping the warning", () => {
    const warning: Warning = { matcher: "postcodeTset" as any, msgText: "" };
    expect(() => getFieldWarningMsgs("M1 1AA", [warning])).toThrow(
      '"postcodeTset" is not a matcher in the form runner. Use one of: prevDateTest, postcodeTest, valueNotInList'
    );
  });
});

describe("getComputedValue", () => {
  it("gives the date a number of weeks from today", () => {
    expect(getComputedValue({ weeksFromToday: 3 })).toBe(
      dayjs().add(3, "week").format("YYYY-MM-DD")
    );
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
