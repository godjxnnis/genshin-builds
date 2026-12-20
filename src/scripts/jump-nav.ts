// Highlights the jump-nav pill of the section currently in view.
export function initJumpNav(): void {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.jump-nav a[href^="#"]'));
  if (!links.length || !('IntersectionObserver' in window)) return;

  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  const visible = new Set<string>();

  const update = () => {
    const current = links.find((a) => visible.has(a.hash.slice(1)));
    links.forEach((a) => a.classList.toggle('is-active', a === current));
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target.id);
        else visible.delete(e.target.id);
      }
      update();
    },
    { rootMargin: '-140px 0px -55% 0px' }
  );

  byId.forEach((_, id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}
