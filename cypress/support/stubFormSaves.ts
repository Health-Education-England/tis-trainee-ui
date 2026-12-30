import { FormsService } from "../../services/FormsService";

// Note: like the backend, the stubs return the form they were sent, as each response replaces the form in the store.
export const stubFormSaves = (newId = "new-form-1") => {
  const echo = (formData: any) => Promise.resolve({ data: formData });
  const create = (formData: any) =>
    Promise.resolve({ data: { ...formData, id: newId } });
  const { prototype } = FormsService;

  cy.stub(prototype, "saveLtft").as("saveLtft").callsFake(create);
  cy.stub(prototype, "updateLtft").as("updateLtft").callsFake(echo);
  cy.stub(prototype, "saveTraineeFormRPartA").as("saveFormA").callsFake(create);
  cy.stub(prototype, "updateTraineeFormRPartA")
    .as("updateFormA")
    .callsFake(echo);
  cy.stub(prototype, "saveTraineeFormRPartB").as("saveFormB").callsFake(create);
  cy.stub(prototype, "updateTraineeFormRPartB")
    .as("updateFormB")
    .callsFake(echo);
};
