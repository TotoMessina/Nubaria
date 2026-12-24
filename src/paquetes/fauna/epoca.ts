/** Lo que otros paquetes les cambian a los animales según la época: qué tan rápido vuelven a tener cría y cuánto encuentran las abejas. 1 es lo normal. */
export const epoca: { crias: () => number; flores: () => number } = { crias: () => 1, flores: () => 1 };
