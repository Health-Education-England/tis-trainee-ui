import { Form } from "../../form-runner/FormTypes";
import formA from "../form-r/part-a/formA.json";
import formAPh from "../form-r/part-a-ph/formA.json";
import formB from "../form-r/part-b/formB.json";
import formBPh from "../form-r/part-b-ph/formB.json";
import ltft from "../ltft/ltft.json";

describe("form page slugs", () => {
  it.each([
    ["Form R Part A", formA],
    ["Form R Part A (public health)", formAPh],
    ["Form R Part B", formB],
    ["Form R Part B (public health)", formBPh],
    ["LTFT", ltft]
  ])("gives every %s page its own URL-friendly slug", (_name, form) => {
    const slugs = (form as Form).pages.map(page => page.slug);

    slugs.forEach(slug => expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/));
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
