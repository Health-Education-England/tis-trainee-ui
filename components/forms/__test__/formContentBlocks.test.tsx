import { formContentBlocks } from "../formContentBlocks";
import { Form } from "../../form-runner/FormTypes";
import formA from "../form-r/part-a/formA.json";
import formAPh from "../form-r/part-a-ph/formA.json";
import formB from "../form-r/part-b/formB.json";
import formBPh from "../form-r/part-b-ph/formB.json";
import ltft from "../ltft/ltft.json";

describe("formContentBlocks", () => {
  it.each([
    ["Form R Part A", formA],
    ["Form R Part A (public health)", formAPh],
    ["Form R Part B", formB],
    ["Form R Part B (public health)", formBPh],
    ["LTFT", ltft]
  ])("should have every content block that %s lists", (_name, form) => {
    const listed = (form as Form).pages.flatMap(page => page.content ?? []);

    expect(listed).not.toHaveLength(0);
    expect(Object.keys(formContentBlocks)).toEqual(
      expect.arrayContaining(listed)
    );
  });
});
