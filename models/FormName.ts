import type { Form } from "../components/form-runner/FormTypes";

export type FormName = "formA" | "formB" | "ltft";
export type AppForm = Form & { name: FormName };
