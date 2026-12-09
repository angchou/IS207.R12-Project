/**
 * Smoothly scroll to the top of a paginated list/table section (accounting for the fixed 72px navbar),
 * ONLY when the section's top edge is currently scrolled out of view above the viewport.
 * Prevents jumping to top-of-page, jumping under the navbar, or jarring scroll on short lists.
 */
export function scrollToSectionTop(element, topOffset = 88) {
  if (!element || typeof window === "undefined") return;

  const rect = element.getBoundingClientRect();
  if (rect.top < topOffset) {
    const targetTop = Math.max(0, window.scrollY + rect.top - topOffset);
    window.scrollTo({ top: targetTop, behavior: "smooth" });
  }
}
