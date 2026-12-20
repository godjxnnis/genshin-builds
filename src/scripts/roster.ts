const ROSTER_STORAGE_KEY = 'genshin_owned_characters_v1';
const CHECK_MARK = '\u2713';

export function loadOwnedSet(): Set<string> {
  try {
    const raw = localStorage.getItem(ROSTER_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

function saveOwnedSet(set: Set<string>): void {
  try {
    localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function syncMemberOwnedDots(ownedSet: Set<string>): void {
  const dots = document.querySelectorAll<HTMLElement>('.member-owned-dot[data-member-slug]');
  for (const dot of dots) {
    const memberSlug = dot.dataset.memberSlug ?? '';
    dot.hidden = !ownedSet.has(memberSlug);
  }
}

export function initIndexRoster(): void {
  const searchInput = document.getElementById('search-filter') as HTMLInputElement | null;
  const elementSelect = document.getElementById('element-filter') as HTMLSelectElement | null;
  const weaponSelect = document.getElementById('weapon-filter') as HTMLSelectElement | null;
  const rosterSelect = document.getElementById('roster-filter') as HTMLSelectElement | null;
  const resetButton = document.getElementById('reset-filters');
  const clearRosterButton = document.getElementById('clear-roster') as HTMLButtonElement | null;
  const characterList = document.getElementById('character-list');
  const items = Array.from(document.querySelectorAll<HTMLLIElement>('#character-list li'));
  const countEl = document.getElementById('result-count');
  const emptyEl = document.getElementById('empty-state');

  function syncOwnedButtons(ownedSet: Set<string>): void {
    for (const item of items) {
      const slug = item.dataset.slug ?? '';
      const isOwned = ownedSet.has(slug);
      item.dataset.owned = isOwned ? 'true' : 'false';

      const btn = item.querySelector<HTMLButtonElement>('.roster-top-roster-btn[data-roster-toggle]');
      if (!btn) continue;

      const charName = btn.dataset.charName || slug;
      const labelEl = btn.querySelector('.roster-btn-label');
      btn.setAttribute('aria-pressed', String(isOwned));
      btn.classList.toggle('is-owned', isOwned);

      const labelText = isOwned ? `${CHECK_MARK} Roster` : '+ Roster';
      if (labelEl) {
        labelEl.textContent = labelText;
      } else {
        btn.textContent = labelText;
      }

      btn.title = isOwned
        ? `Remove ${charName} from My Roster`
        : `Add ${charName} to My Roster`;
    }
  }

  function applyFilters(): void {
    const ownedSet = loadOwnedSet();
    syncOwnedButtons(ownedSet);

    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const selectedElement = elementSelect ? elementSelect.value : 'all';
    const selectedWeapon = weaponSelect ? weaponSelect.value : 'all';
    const selectedRoster = rosterSelect ? rosterSelect.value : 'all';
    let visibleCount = 0;

    for (const item of items) {
      const itemName = item.dataset.name ?? '';
      const itemElement = item.dataset.element ?? '';
      const itemWeapon = item.dataset.weapon ?? '';
      const isOwned = item.dataset.owned === 'true';

      const matchesSearch = !query || itemName.includes(query);
      const matchesElement = selectedElement === 'all' || itemElement === selectedElement;
      const matchesWeapon = selectedWeapon === 'all' || itemWeapon === selectedWeapon;
      const matchesRoster =
        selectedRoster === 'all' ||
        (selectedRoster === 'owned' && isOwned) ||
        (selectedRoster === 'missing' && !isOwned);

      const show = matchesSearch && matchesElement && matchesWeapon && matchesRoster;
      item.hidden = !show;
      if (show) visibleCount += 1;
    }

    if (countEl) {
      const label = visibleCount === 1 ? 'Character' : 'Characters';
      countEl.textContent = `${visibleCount} ${label} (${ownedSet.size} in roster)`;
    }
    if (emptyEl) {
      emptyEl.hidden = visibleCount > 0;
    }
    if (clearRosterButton) {
      clearRosterButton.disabled = ownedSet.size === 0;
    }
  }

  characterList?.addEventListener('click', (event) => {
    const rawTarget = event.target;
    if (!(rawTarget instanceof Element)) return;

    const btn = rawTarget.closest<HTMLElement>('[data-roster-toggle]');
    if (!btn) return;

    event.preventDefault();
    event.stopPropagation();

    const slug = btn.getAttribute('data-roster-toggle') ?? '';
    if (!slug) return;

    const ownedSet = loadOwnedSet();
    if (ownedSet.has(slug)) {
      ownedSet.delete(slug);
    } else {
      ownedSet.add(slug);
    }
    saveOwnedSet(ownedSet);
    applyFilters();
  });

  searchInput?.addEventListener('input', applyFilters);
  elementSelect?.addEventListener('change', applyFilters);
  weaponSelect?.addEventListener('change', applyFilters);
  rosterSelect?.addEventListener('change', applyFilters);

  resetButton?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    if (elementSelect) elementSelect.value = 'all';
    if (weaponSelect) weaponSelect.value = 'all';
    if (rosterSelect) rosterSelect.value = 'all';
    applyFilters();
  });

  clearRosterButton?.addEventListener('click', () => {
    const size = loadOwnedSet().size;
    if (size === 0) return;
    if (!window.confirm(`Remove all ${size} characters from My Roster?`)) return;
    saveOwnedSet(new Set());
    applyFilters();
  });

  window.addEventListener('storage', applyFilters);
  applyFilters();
}

export function initDetailRoster(): void {
  const toggleBtn = document.getElementById('toggle-owned-btn') as HTMLButtonElement | null;
  const toggleText = document.getElementById('toggle-owned-text');
  const currentSlug = toggleBtn?.dataset.slug ?? '';

  function refreshRosterUi(): void {
    const ownedSet = loadOwnedSet();
    const isOwned = currentSlug ? ownedSet.has(currentSlug) : false;

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(isOwned));
      toggleBtn.classList.toggle('is-owned', isOwned);
    }
    if (toggleText) {
      toggleText.textContent = isOwned ? `${CHECK_MARK} In My Roster` : '+ Add to My Roster';
    }

    syncMemberOwnedDots(ownedSet);
  }

  toggleBtn?.addEventListener('click', () => {
    if (!currentSlug) return;
    const ownedSet = loadOwnedSet();
    if (ownedSet.has(currentSlug)) {
      ownedSet.delete(currentSlug);
    } else {
      ownedSet.add(currentSlug);
    }
    saveOwnedSet(ownedSet);
    refreshRosterUi();
  });

  window.addEventListener('storage', refreshRosterUi);
  refreshRosterUi();
}

export function initMechanicsRoster(): void {
  const searchInput = document.getElementById('mechanics-search') as HTMLInputElement | null;
  const categorySelect = document.getElementById('mechanics-category') as HTMLSelectElement | null;
  const elementSelect = document.getElementById('mechanics-element') as HTMLSelectElement | null;
  const teamTypeSelect = document.getElementById('mechanics-team-type') as HTMLSelectElement | null;
  const resetButton = document.getElementById('mechanics-reset');
  const cards = Array.from(document.querySelectorAll<HTMLElement>('#mechanics-list .mechanic-card'));
  const countEl = document.getElementById('mechanics-count');
  const emptyEl = document.getElementById('mechanics-empty');

  function filterMechanics(): void {
    syncMemberOwnedDots(loadOwnedSet());

    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const category = categorySelect ? categorySelect.value : 'all';
    const element = elementSelect ? elementSelect.value : 'all';
    const teamType = teamTypeSelect ? teamTypeSelect.value : 'all';
    let visibleCards = 0;
    let visibleTeams = 0;

    for (const card of cards) {
      const cardCat = card.dataset.category ?? '';
      const cardElements = (card.dataset.elements ?? '').split(',').filter(Boolean);
      const cardText = card.dataset.search ?? '';
      const teamBoxes = Array.from(card.querySelectorAll<HTMLElement>('.team-box'));

      const okCat = category === 'all' || cardCat === category;
      const okElement = element === 'all' || cardElements.includes(element);
      const cardMatchesQuery = !query || cardText.includes(query);

      let cardVisibleTeams = 0;
      for (const box of teamBoxes) {
        const tier = box.dataset.tier ?? '';
        const teamText = box.dataset.teamSearch ?? '';
        const okTier = teamType === 'all' || tier === teamType;
        const okQuery = !query || cardMatchesQuery || teamText.includes(query);
        const showBox = okTier && okQuery;

        box.hidden = !showBox;
        if (showBox) cardVisibleTeams += 1;
      }

      const showCard = okCat && okElement && cardVisibleTeams > 0;
      card.hidden = !showCard;
      if (showCard) {
        visibleCards += 1;
        visibleTeams += cardVisibleTeams;
      }
    }

    if (countEl) {
      const reactionLabel = visibleCards === 1 ? 'Reaction' : 'Reactions';
      const teamLabel = visibleTeams === 1 ? 'Example Team' : 'Example Teams';
      countEl.textContent = `${visibleCards} ${reactionLabel} · ${visibleTeams} ${teamLabel}`;
    }

    if (emptyEl) {
      emptyEl.hidden = visibleCards > 0;
    }
  }

  searchInput?.addEventListener('input', filterMechanics);
  categorySelect?.addEventListener('change', filterMechanics);
  elementSelect?.addEventListener('change', filterMechanics);
  teamTypeSelect?.addEventListener('change', filterMechanics);
  resetButton?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    if (categorySelect) categorySelect.value = 'all';
    if (elementSelect) elementSelect.value = 'all';
    if (teamTypeSelect) teamTypeSelect.value = 'all';
    filterMechanics();
  });

  window.addEventListener('storage', filterMechanics);
  filterMechanics();
}
