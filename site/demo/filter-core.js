export function filterConcepts(concepts, section = 'all') {
  return section === 'all' ? concepts : concepts.filter(concept => concept.section === section);
}

export function sectionCounts(concepts) {
  return concepts.reduce((counts, concept) => ({ ...counts, [concept.section]: (counts[concept.section] ?? 0) + 1 }), {});
}

export function statusCounts(concepts) {
  return concepts.reduce((counts, concept) => ({ ...counts, [concept.demo.status]: (counts[concept.demo.status] ?? 0) + 1 }), {});
}

export function matchesQuery(concept, query) {
  const needle = String(query ?? '').toLowerCase();
  if (!needle) return true;
  const text = String(concept?.concept?.en ?? '').toLowerCase();
  const id = String(concept?.id ?? '').toLowerCase();
  return text.includes(needle) || id.includes(needle);
}

export function applyFilters(concepts, { section = 'all', query = '' } = {}) {
  return filterConcepts(concepts, section).filter(concept => matchesQuery(concept, query));
}
