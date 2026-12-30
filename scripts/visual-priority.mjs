// A source category describes what the viewer sees. Both moving categories use MP4.
export const visualPriority = ['video', 'animation', 'image'];

export function chooseVisualSource(availability = {}) {
  const reasons = {};
  for (const kind of visualPriority) {
    const reason = availability[kind]?.unavailableReason;
    if (!reason?.trim() || kind === 'image') return {kind, reasons};
    reasons[kind] = reason.trim();
  }
}

export function checkRenderSource(slot, recipe, assets) {
  const kind = slot.brief.sourceKind;
  if (!kind) return;
  if (kind === 'image') throw new Error(slot.slotId + ' expects a still image.');
  if (kind === 'video' && !(recipe.kind === 'archive' && assets.some(a => a.id === recipe.assetId && a.type === 'video'))) {
    throw new Error(slot.slotId + ' expects footage. Record the reason with scenes:fallback before preparing an animation.');
  }
  if (recipe.kind === 'archive' && assets.some(a => a.id === recipe.assetId && a.type === 'image')) {
    throw new Error(slot.slotId + ' uses a photo. Select the image fallback to direct its motion and sound.');
  }
}
