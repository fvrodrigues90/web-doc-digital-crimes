const words = value => String(value ?? '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

// Each query term must be supported by the official model name, ID, tags or categories.
// For example, "standing" alone cannot justify a result for "standing soldier".
export function matchPolyHavenModels(catalog, query) {
  const terms = [...new Set(words(query))];
  if (!terms.length) return [];
  return Object.entries(catalog).flatMap(([id, model]) => {
    if (model.type !== 2) return [];
    const title = words(model.name).join(' ');
    const identity = new Set([...words(id), ...words(model.name)]);
    const vocabulary = new Set([...identity, ...[...(model.tags ?? []), ...(model.categories ?? [])].flatMap(words)]);
    if (!terms.every(term => vocabulary.has(term))) return [];
    const rank = title === terms.join(' ') ? terms.length + 1 : terms.filter(term => identity.has(term)).length;
    return [{id, title:model.name, type:model.type, categories:model.categories ?? [], rank}];
  }).sort((a,b) => b.rank-a.rank || a.id.localeCompare(b.id))
    .slice(0,15).map(({rank,...result}) => result);
}
