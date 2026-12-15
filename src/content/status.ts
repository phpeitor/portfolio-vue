// Copy of the error pages (features/status). Kept out of i18n/messages so the pages
// can draw their first frame without waiting for the translations file.

type Copy = { es: string; en: string };

export const statusCopy = {
  "404": {
    docTitle: { es: "Página no encontrada", en: "Page not found" },
    title: { es: "Se nos escapó el cero", en: "The zero got away" },
    body: {
      es: "La dirección cambió o tiene una errata.",
      en: "The address has changed or has a typo.",
    },
    hintMouse: {
      es: "Mueve el cursor y el elePHPant te sigue. Haz clic para saltar. Empuja el cero a su sitio.",
      en: "Move the pointer and the elePHPant follows. Click to jump. Push the zero back into place.",
    },
    hintTouch: {
      es: "Desliza para guiar al elePHPant y toca para saltar. Empuja el cero a su sitio.",
      en: "Drag to guide the elePHPant, tap to jump. Push the zero back into place.",
    },
    solved: {
      es: "¡El cero volvió! La página sigue sin existir. Toca el cero para soltarlo otra vez.",
      en: "The zero is back! The page still doesn't exist. Tap the zero to let it out again.",
    },
  },
  "403": {
    docTitle: { es: "Acceso restringido", en: "Access denied" },
    title: { es: "Por aquí no se pasa", en: "Nobody gets past" },
    body: {
      es: "Esta dirección existe, pero no es pública. El elePHPant está de guardia.",
      en: "This address exists, but it isn't public. The elePHPant is on guard.",
    },
    hintMouse: { es: "Intenta esquivarlo. Haz clic en el escudo.", en: "Try to dodge it. Click the shield." },
    hintTouch: { es: "Intenta esquivarlo. Toca el escudo.", en: "Try to dodge it. Tap the shield." },
    solved: { es: "", en: "" },
  },
} as const satisfies Record<string, Record<string, Copy>>;

export const statusLabels = {
  nothingAt: { es: "No hay nada en", en: "There is nothing at" },
  home: { es: "Volver al inicio", en: "Back to home" },
  contact: { es: "Escríbeme", en: "Message me" },
  projects: { es: "O entra a un proyecto", en: "Or open a project" },
} as const satisfies Record<string, Copy>;
