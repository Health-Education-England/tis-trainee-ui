export function settleSaveRequest(
  state: { saveRequestIds: string[] },
  requestId: string
): boolean {
  if (!state.saveRequestIds.includes(requestId)) return false;
  state.saveRequestIds = state.saveRequestIds.filter(id => id !== requestId);
  return true;
}
