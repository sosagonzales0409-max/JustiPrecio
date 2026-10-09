// Búsqueda sin distinguir mayúsculas ni acentos ("limon" encuentra "Pay de limón").
export const normalizeSearch = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function filterBySearch<T>(items: T[], search: string, getText: (item: T) => string): T[] {
  const query = normalizeSearch(search);
  return query ? items.filter((item) => normalizeSearch(getText(item)).includes(query)) : items;
}
