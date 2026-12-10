import { useEffect } from "react";

const IGNORED_INPUT_TYPES = new Set([
  "button",
  "submit",
  "reset",
  "checkbox",
  "radio",
  "file",
  "hidden",
  "image",
  "range",
  "color",
]);

const FOCUSABLE_FIELD_SELECTOR = [
  'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="image"]):not(:disabled):not([readonly])',
  "select:not(:disabled)",
  "textarea:not(:disabled):not([readonly])",
].join(", ");

/**
 * Global keyboard helper: pressing Enter in an <input> or <select> inside a
 * form (or [data-enter-scope]) moves focus to the next editable field instead
 * of prematurely submitting, while letting Enter on the last field submit normally.
 */
export function useEnterNextField() {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        event.key !== "Enter" ||
        event.shiftKey ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.isComposing ||
        event.keyCode === 229
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (target.dataset.enterSubmit === "true" || target.closest("[data-enter-ignore]")) {
        return;
      }

      const tagName = target.tagName;
      if (tagName !== "INPUT" && tagName !== "SELECT") {
        return;
      }

      if (tagName === "INPUT") {
        const type = (target.getAttribute("type") || "text").toLowerCase();
        if (IGNORED_INPUT_TYPES.has(type)) return;
      }

      const scope = target.closest("form, [data-enter-scope]");
      if (!scope) return;

      const fields = Array.from(
        scope.querySelectorAll(FOCUSABLE_FIELD_SELECTOR),
      ).filter((el) => el instanceof HTMLElement && el.getClientRects().length > 0);

      const currentIndex = fields.indexOf(target);
      if (currentIndex === -1 || currentIndex >= fields.length - 1) {
        return;
      }

      event.preventDefault();
      fields[currentIndex + 1].focus();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
