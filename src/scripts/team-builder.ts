import { loadOwnedSet } from './roster';
import { findAlternative, matchTeams, rankPulls, type CharInfo, type PoolTeam } from './team-match';

type Payload = { baseUrl: string; chars: CharInfo[]; pool: PoolTeam[] };

const TIER_LABELS = { meta: 'Meta', reworked: 'Reworked / Legacy' } as const;
const MAX_CARDS = 60; // keep the DOM small; the focus select narrows the list
const MAX_PULLS = 10;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function initTeamBuilder(): void {
  const dataEl = document.getElementById('tb-data');
  if (!dataEl?.textContent) return;
  const { baseUrl, chars: charList, pool } = JSON.parse(dataEl.textContent) as Payload;
  const chars = new Map(charList.map((c) => [c.slug, c]));

  const focusSelect = document.getElementById('tb-focus') as HTMLSelectElement | null;
  const emptyEl = document.getElementById('tb-empty');
  const resultsEl = document.getElementById('tb-results');
  const readyEl = document.getElementById('tb-ready');
  const almostEl = document.getElementById('tb-almost');
  const pullsEl = document.getElementById('tb-pulls');

  function memberCard(slug: string, missing = false): HTMLElement {
    const char = chars.get(slug);
    const name = char?.name ?? slug;
    const card = el('a', `team-member-card team-member-link${missing ? ' tb-missing' : ''}`);
    card.href = `${baseUrl}characters/${slug}/`;
    card.title = missing ? `${name} (not in your roster)` : `Open ${name} build`;
    if (char?.iconUrl) {
      const img = el('img', 'team-member-icon');
      img.src = char.iconUrl;
      img.alt = name;
      img.width = 106;
      img.height = 106;
      img.loading = 'lazy';
      card.append(img);
    } else {
      card.append(el('span', 'team-member-fallback', name.slice(0, 2).toUpperCase()));
    }
    card.append(el('span', 'team-member-name', name));
    return card;
  }

  function teamCard(team: PoolTeam, owned: Set<string>, missing?: string): HTMLElement {
    const box = el('div', 'team-box');
    const header = el('div', 'team-box-header');
    header.append(el('strong', 'team-title', team.name));
    if (team.tier) header.append(el('span', `badge badge-tier-${team.tier}`, TIER_LABELS[team.tier]));
    box.append(header);

    const members = el('div', 'team-members');
    for (const slug of team.members) members.append(memberCard(slug, slug === missing));
    box.append(members);

    if (missing) {
      const missingChar = chars.get(missing);
      box.append(el('p', 'tb-missing-line', `Missing: ${missingChar?.name ?? missing}`));
      const alt = missingChar && findAlternative(missingChar, team, owned, chars);
      if (alt) box.append(el('p', 'tb-alt-line', `Alternative from your Roster: ${alt.name}`));
    }
    if (team.note) box.append(el('p', 'rank-note', team.note));
    return box;
  }

  function fillFocusOptions(owned: Set<string>): void {
    if (!focusSelect) return;
    const current = focusSelect.value;
    focusSelect.replaceChildren(new Option('All', 'all'));
    [...owned]
      .map((slug) => chars.get(slug))
      .filter((c): c is CharInfo => Boolean(c))
      .sort((a, b) => a.name.localeCompare(b.name, 'en'))
      .forEach((c) => focusSelect.append(new Option(c.name, c.slug)));
    focusSelect.value = owned.has(current) ? current : 'all';
  }

  function setList(container: HTMLElement | null, emptyId: string, countId: string | null, nodes: HTMLElement[], total: number): void {
    container?.replaceChildren(...nodes);
    const empty = document.getElementById(emptyId);
    if (empty) empty.hidden = total > 0;
    if (countId) {
      const count = document.getElementById(countId);
      if (count) count.textContent = total > nodes.length ? `(${nodes.length} of ${total})` : `(${total})`;
    }
  }

  function render(): void {
    const owned = loadOwnedSet();
    fillFocusOptions(owned);
    const isEmpty = owned.size === 0;
    if (emptyEl) emptyEl.hidden = !isEmpty;
    if (resultsEl) resultsEl.hidden = isEmpty;
    if (isEmpty) return;

    const { ready, almost } = matchTeams(pool, owned, focusSelect?.value ?? 'all');
    setList(readyEl, 'tb-ready-empty', 'tb-ready-count', ready.slice(0, MAX_CARDS).map((t) => teamCard(t, owned)), ready.length);
    setList(
      almostEl,
      'tb-almost-empty',
      'tb-almost-count',
      almost.slice(0, MAX_CARDS).map(({ team, missing }) => teamCard(team, owned, missing)),
      almost.length
    );

    const pulls = rankPulls(almost).slice(0, MAX_PULLS).map(({ slug, count }) => {
      const card = memberCard(slug);
      card.append(el('span', 'tb-pull-count', `completes ${count} team${count === 1 ? '' : 's'}`));
      return card;
    });
    setList(pullsEl, 'tb-pulls-empty', null, pulls, pulls.length);
  }

  focusSelect?.addEventListener('change', render);
  window.addEventListener('storage', render);
  render();
}
