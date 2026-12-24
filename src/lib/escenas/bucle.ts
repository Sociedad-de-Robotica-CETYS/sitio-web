// Lo que comparten las escenas: corren solo mientras se ven, se pueden pausar, se ajustan al tamaño y, con "reducir
// movimiento", esperan a que alguien las inicie.
export interface Juego {
  /** Avanza la simulación; se llama con pasos fijos. */
  paso?(dt: number): void;
  /** Una vez por cuadro, con el tiempo real transcurrido: cámara y efectos. */
  cuadro?(dt: number): void;
  pintar(): void;
  medir(): void;
  /** Ya no hay nada que mover: el dibujo se detiene hasta que algo lo despierte. */
  quieto?(): boolean;
}
export const PASO = 1 / 120;
export const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function montar(raiz: HTMLElement, juego: Juego, opciones: { sola?: boolean } = {}) {
  const lienzo = raiz.querySelector('canvas')!;
  const pausa = raiz.querySelector<HTMLButtonElement>('[data-pausa]');
  const { sola = true } = opciones; // empieza sin que nadie la pida
  let corre = false;
  let empezo = false;
  let visible = false;
  let id = 0;
  let previo = 0;
  let resto = 0;

  const rotular = () => {
    if (!pausa) return;
    const d = raiz.dataset;
    pausa.dataset.estado = corre ? 'corre' : 'pausa';
    pausa.setAttribute('aria-label', corre ? d.tPausar! : empezo ? d.tSeguir! : d.tIniciar!);
  };
  const animar = (ahora: number) => {
    const dt = Math.min(0.05, Math.max(0, (ahora - previo) / 1000));
    previo = ahora;
    if (juego.paso) for (resto += dt; resto >= PASO; resto -= PASO) juego.paso(PASO);
    juego.cuadro?.(dt);
    juego.pintar();
    id = corre && visible && !juego.quieto?.() ? requestAnimationFrame(animar) : 0;
  };
  const seguir = () => {
    if (id || !corre || !visible) return;
    previo = performance.now();
    id = requestAnimationFrame(animar);
  };
  const correr = (si: boolean) => {
    corre = si;
    empezo ||= si;
    rotular();
    if (si) return seguir();
    cancelAnimationFrame(id);
    id = 0;
  };
  pausa?.addEventListener('click', () => correr(!corre));
  rotular();

  new ResizeObserver(() => {
    juego.medir();
    juego.pintar();
    lienzo.classList.add('lista');
  }).observe(lienzo);
  document.fonts.load('800 80px Archivo').then(() => juego.pintar());
  new IntersectionObserver(
    ([e]) => {
      visible = !!e?.isIntersecting;
      if (visible && !empezo && sola && !reducido() && e!.intersectionRatio > 0.35) correr(true);
      else if (visible) seguir();
      else {
        cancelAnimationFrame(id);
        id = 0;
      }
    },
    { threshold: [0, 0.4] },
  ).observe(lienzo);

  /** Posición de un evento dentro del canvas, en píxeles CSS. */
  const lugar = (e: MouseEvent) => {
    const c = lienzo.getBoundingClientRect();
    return [e.clientX - c.left, e.clientY - c.top] as const;
  };
  return { correr, seguir, lugar, lienzo, corriendo: () => corre };
}
