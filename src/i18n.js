export function t(dict, key, lang) {
  if (!Object.hasOwn(dict?.en ?? {}, key)) throw new Error(`Missing English key: ${key}`);
  return dict[lang]?.[key] ?? dict.en[key];
}

export function pick(field, lang) {
  return field?.[lang] ?? field?.en;
}
