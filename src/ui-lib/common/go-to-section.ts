export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Scrolls to a section of the page, which needs this id and a `tabIndex` of -1. Not a link to an
 * anchor: the router doesn't scroll again if the address already ends in it.
 */
export function goToSection(id: string) {
  const section = document.getElementById(id)
  section?.scrollIntoView({ behavior: prefersStill() ? 'instant' : 'smooth' })
  // The keyboard goes on from there
  section?.focus({ preventScroll: true })
}
