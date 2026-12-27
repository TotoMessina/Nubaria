/** Dibujos de 16 × 16 para el mapa y la brújula. Un lugar elige el suyo con `signo`; si no existe, sale un punto. */
const SIGNOS: Record<string, string> = {
  faro: 'M8 1 11 5H5ZM5.500 6h5l1.500 8h1v1H3v-1h1Z',
  casa: 'M8 2 1.500 8H3v6h4v-4h2v4h4V8h1.500Z',
  negocio: 'M2 2h12l1.500 4.500H.500ZM2 7.500h12V14H2ZM4 9v3h3V9Zm5 0v5h3V9Z',
  regreso: 'm8 1 2 4.500 4.800.5-3.600 3.300 1 4.700L8 11.600 3.800 14l1-4.700L1.200 6 6 5.500Z',
  pueblo: 'M3 1h1.600v14H3ZM5.500 2H14l-2.500 3L14 8H5.500Z',
  cueva: 'M1 14C1 6 4 2 8 2s7 4 7 12h-4c0-4-1-6-3-6s-3 2-3 6Z',
  cofre: 'M2 7c0-3 1-4 3-4h6c2 0 3 1 3 4ZM2 8h5v2h2V8h5v5.500H2Z',
  corral: 'm2 4 1.500-2L5 4v1.500h6V4l1.500-2L14 4v10h-3v-2.500H5V14H2Zm3 3.500v2h6v-2Z',
  barco: 'M6.500 1H8v9H6.500ZM9 2l4.500 7H9ZM1.500 11h13L12 15H4Z',
  persona: 'M8 1.500a3.200 3.200 0 1 1 0 6.400 3.200 3.200 0 0 1 0-6.400ZM2.500 15c0-4 2-6 5.500-6s5.500 2 5.500 6Z',
  animal: 'M8 8c2.500 0 4.500 2 4.500 4.200S10.500 14 8 14s-4.500 0-4.500-1.800S5.500 8 8 8ZM3 5a1.500 2 0 1 1 0 4 1.500 2 0 0 1 0-4Zm10 0a1.500 2 0 1 1 0 4 1.500 2 0 0 1 0-4ZM6 2a1.500 2.200 0 1 1 0 4.400A1.500 2.200 0 0 1 6 2Zm4 0a1.500 2.200 0 1 1 0 4.400A1.500 2.200 0 0 1 10 2Z',
  mar: 'M1 5c2 0 2-2 4-2s2 2 4 2 2-2 4-2 1.500 1 2 1.500v2.500C14 7 14 5.500 13 5.500s-2 2-4 2-2-2-4-2-2 2-4 2Zm0 6c2 0 2-2 4-2s2 2 4 2 2-2 4-2 1.500 1 2 1.500V13c-1 0-1-1.500-2-1.500s-2 2-4 2-2-2-4-2-2 2-4 2Z',
  marca: 'M8 1a5 5 0 0 1 5 5c0 4-5 9-5 9S3 10 3 6a5 5 0 0 1 5-5Zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  teletransporte: 'M8 1a7 3 0 1 1 0 6 7 3 0 0 1 0-6Zm0 1.800a4 1.200 0 1 0 0 2.400 4 1.200 0 0 0 0-2.400ZM7 8h2v3h2.500L8 15l-3.500-4H7Z',
  pozo: 'M1 10h14v5H1ZM4 8c0-3 3-3 3-6 2 1 3 2 2.500 3.500 1-.2 1.500-.8 1.500-1.500 1.500 2 1.500 3 1 4Z',
  fortaleza: 'M1 2h3v2h2V2h4v2h2V2h3v5h-1.500v7.500H10V11a2 2 0 0 0-4 0v3.500H2.500V7H1Z',
  maravilla: 'M8 0 9.800 5.200 15.500 5.300 11 8.700 12.600 14.200 8 11 3.400 14.200 5 8.700.500 5.300 6.200 5.200Z',
  mision: 'M8 .500 15.500 8 8 15.500.500 8ZM7 4v5h2V4ZM7 10.300v2h2v-2Z',
  punto: 'M8 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',
};

export function signo(cual: string, color: string): HTMLElement {
  const e = document.createElement('i');
  e.className = 'signo';
  e.style.setProperty('--suyo', color);
  e.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="${SIGNOS[cual] ?? SIGNOS.punto}"/></svg>`;
  return e;
}
