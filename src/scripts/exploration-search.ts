// Filters region cards and the area/place result list on the exploration overview.
export function initExplorationSearch(): void {
  const input = document.getElementById('ex-search') as HTMLInputElement | null;
  const regions = Array.from(document.querySelectorAll<HTMLElement>('.ex-region-card[data-search]'));
  const results = document.getElementById('ex-results');
  const hits = Array.from(document.querySelectorAll<HTMLElement>('#ex-results li[data-search]'));
  const count = document.getElementById('ex-search-count');
  if (!input) return;

  input.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    for (const card of regions) card.hidden = !(card.dataset.search ?? '').includes(query);
    let shown = 0;
    for (const hit of hits) {
      const match = query.length > 0 && (hit.dataset.search ?? '').includes(query);
      hit.hidden = !match;
      if (match) shown++;
    }
    if (results) results.hidden = query.length === 0;
    if (count) count.textContent = query ? `${shown} matching areas and places` : '';
  });
}
