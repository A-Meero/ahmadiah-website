/** True only when the site was configured to honour the OS "reduce motion" setting AND the visitor has it on (see layout + .env). */
export const reduceMotion = () => typeof document !== "undefined" && document.documentElement.classList.contains("reduce-motion");
