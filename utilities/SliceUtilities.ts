export function settleSaveRequest(
  state: { saveRequestIds: string[] },
  requestId: string
): boolean {
  if (!state.saveRequestIds.includes(requestId)) return false;
  state.saveRequestIds = state.saveRequestIds.filter(id => id !== requestId);
  return true;
}

let lastSave: Promise<void> = Promise.resolve();

export function queueSave(save: () => Promise<void>) {
  const thisSave = lastSave.then(save);
  lastSave = thisSave.catch(() => undefined);
  return thisSave;
}

export const waitForSaves = () => lastSave;
