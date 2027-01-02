const phone = matchMedia('(max-width: 720px), (max-height: 480px)');

/** En pantallas pequeñas, los paneles se pliegan por su título: se ve todo lo que hay sin deslizar media página. */
export class Folds {
  /** Lo que la persona ha abierto o cerrado, por pestaña y título. */
  private readonly chosen = new Map<string, boolean>();

  /** Listas con su propio deslizamiento: al redibujar se quedan donde estaban. */
  private readonly held = new Map<string, number>();
  hold(root: HTMLElement): void { this.held.clear(); for (const el of root.querySelectorAll<HTMLElement>('[data-hold]')) this.held.set(`${el.dataset.hold}${el.firstElementChild?.className ?? ''}`, el.scrollTop); }
  release(root: HTMLElement): void { for (const el of root.querySelectorAll<HTMLElement>('[data-hold]')) el.scrollTop = this.held.get(`${el.dataset.hold}${el.firstElementChild?.className ?? ''}`) ?? 0; }

  apply(root: HTMLElement, tab: string): void {
    const hub = root.querySelector('.hub');
    if (!hub || !phone.matches || hub.scrollHeight < innerHeight * 1.3) return;
    // Tumbado hay varias columnas: se abre lo primero de cada una. De pie, solo lo primero de todo.
    const columns = matchMedia('(max-height: 480px)').matches && !hub.querySelector('.halls, .skills');
    let column: Element | null = null;
    let first = tab !== 'semana';
    for (const panel of hub.querySelectorAll<HTMLElement>('.panel:not(.keep)')) {
      const head = panel.querySelector<HTMLElement>(':scope > h3');
      if (!head) continue;
      const top = [...hub.children].find((c) => c.contains(panel))!;
      if (columns && tab !== 'semana' && top !== column) { first = true; column = top; }
      const key = `${tab}:${head.firstChild?.textContent?.trim()}`;
      const show = (open: boolean) => { panel.classList.toggle('shut', !open); head.setAttribute('aria-expanded', String(open)); };
      panel.classList.add('fold');
      head.tabIndex = 0;
      head.setAttribute('role', 'button');
      show(this.chosen.get(key) ?? (first || panel.dataset.open !== undefined));
      first = false;
      head.onclick = () => { const open = panel.classList.contains('shut'); this.chosen.set(key, open); show(open); };
      head.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); head.click(); } };
    }
  }
}
