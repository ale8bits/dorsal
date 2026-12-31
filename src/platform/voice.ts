interface Phone { say?(text: string, rate: number, pitch: number): void; hush?(): void; canSay?(): boolean }
const phone = (globalThis as { BallSZNApp?: Phone }).BallSZNApp;
const browser = (): SpeechSynthesis | null => (typeof speechSynthesis === 'undefined' ? null : speechSynthesis);

/** Las voces en español de cada sistema suenan muy distintas: primero las que parecen una persona. */
function rank(v: SpeechSynthesisVoice): number {
  const lang = v.lang.toLowerCase().replace('_', '-');
  if (!lang.startsWith('es')) return -1;
  return (/natural|neural/i.test(v.name) ? 100 : /google/i.test(v.name) ? 60 : /premium|enhanced|mejorada/i.test(v.name) ? 70 : 20) + (/alvaro|álvaro|jorge|dario|tomas|gonzalo|alonso|alex|pablo|raul|raúl|diego/i.test(v.name) ? 8 : 0) + (/es-(es|mx|pe|co|ar|us)/.test(lang) ? 3 : 0);
}

/**
 * Voz del aparato: la de Windows o el navegador en el ordenador, y la del teléfono en la app.
 * Una frase que empieza se dice entera: `say` no hace nada mientras hay otra sonando.
 */
export class Voice {
  off = false;
  /** Avisa al empezar y al acabar, para que la grada baje mientras habla. */
  onTalk: (on: boolean) => void = () => {};
  private talking = false;
  private guard = 0;
  /** Chrome olvida la frase a medias si nadie la guarda. */
  private line: SpeechSynthesisUtterance | null = null;
  constructor() {
    (globalThis as { ballsznVoice?: () => void }).ballsznVoice = () => this.end();
    // Las voces llegan tarde: pedirlas ya hace que estén a la hora del partido.
    browser()?.getVoices();
  }
  /** Voz elegida en los ajustes; vacía, la mejor que haya. */
  want = '';
  private list(): SpeechSynthesisVoice[] {
    const all = (browser()?.getVoices() ?? []).map((v) => ({ v, n: rank(v) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
    // Si las hay naturales, las robóticas sobran.
    return all.filter((x) => all[0]!.n < 60 || x.n >= 60).map((x) => x.v);
  }
  private pick(): SpeechSynthesisVoice | null { const list = this.list(); return list.find((v) => v.name === this.want) ?? list[0] ?? null; }
  /** Pasa a la siguiente voz y dice algo para que la oigas. */
  swap(): void {
    const list = this.list();
    if (!list.length) return;
    this.want = list[(list.findIndex((v) => v.name === this.pick()?.name) + 1) % list.length]!.name;
    this.hush();
    this.say('¡Qué parada! Esto promete, y acaba de empezar.', 0.5);
  }
  get choices(): number { return phone?.canSay ? 1 : this.list().length; }
  /** ¿Hay con qué hablar en español? */
  get able(): boolean { return phone?.canSay ? phone.canSay() : this.pick() !== null; }
  get name(): string { return phone?.canSay ? 'la voz de tu teléfono' : (this.pick()?.name ?? '').replace(/^Microsoft | Online \(Natural\)| - Spanish| Desktop/g, ''); }
  get busy(): boolean { return this.talking; }

  /** `heat`: 0 calma, 1 grito. */
  say(text: string, heat: number): boolean {
    if (this.off || this.talking) return false;
    const [rate, pitch] = [1.04 + heat * 0.14, 0.98 + heat * 0.14];
    if (phone?.say && phone.canSay?.()) phone.say(text, rate, pitch);
    else {
      const voice = this.pick();
      const synth = browser();
      if (!voice || !synth) return false;
      const u = new SpeechSynthesisUtterance(text);
      Object.assign(u, { voice, lang: voice.lang, rate, pitch, volume: 1 });
      u.onend = u.onerror = () => { if (this.line === u) this.end(); };
      this.line = u;
      synth.speak(u);
    }
    this.talking = true;
    this.onTalk(true);
    // Si el sistema no avisa de que ha acabado, no se queda mudo para siempre.
    clearTimeout(this.guard);
    this.guard = window.setTimeout(() => this.end(), 3500 + text.length * 110);
    return true;
  }
  private end(): void {
    if (!this.talking) return;
    clearTimeout(this.guard);
    this.talking = false; this.line = null;
    this.onTalk(false);
  }
  /** Solo al salir del partido o al apagarla. */
  hush(): void { phone?.hush?.(); browser()?.cancel(); this.end(); }
}
