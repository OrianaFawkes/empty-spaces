export function initializeCursorHUD() {
  const hud = document.querySelector("#cursor-hud");
  const label = document.querySelector("#cursor-hud-label");
  const readout = document.querySelector("#cursor-hud-readout");

  if (!hud || !label || !readout) return;

  const finePointer = window.matchMedia("(pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!finePointer.matches || reducedMotion.matches) return;

  let resetTimeout = null;

  function updatePosition(event) {
    hud.style.setProperty("--hud-x", `${event.clientX}px`);
    hud.style.setProperty("--hud-y", `${event.clientY}px`);
    hud.classList.add("is-visible");
  }

  function handleClick(event) {
    const target =
      event.target instanceof Element
        ? event.target.closest(
            'a, button, input, textarea, select, summary, [role="button"]',
          )
        : null;

    hud.dataset.state = target ? "interactive" : "surface";

    label.textContent = target ? "INPUT / DETECTED" : "CAPTURE / REGISTERED";

    if (!target) {
      readout.textContent = "INPUT: SURFACE";
    } else if (target.matches("a")) {
      readout.textContent = "INPUT: LINK";
    } else if (target.matches("button")) {
      readout.textContent = "INPUT: BUTTON";
    } else {
      readout.textContent = "INPUT: CONTROL";
    }

    clearTimeout(resetTimeout);

    resetTimeout = setTimeout(() => {
      hud.dataset.state = "idle";
      label.textContent = "TRACKING / IDLE";
      readout.textContent = "INPUT: NONE";
    }, 650);
  }

  document.addEventListener("pointermove", updatePosition);
  document.addEventListener("pointerdown", handleClick);
}
