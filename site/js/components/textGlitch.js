const GLITCH_TIMING = {
  disruption: 150,
  hold: 500,
  recovery: 250,
};

const DEFAULT_COOLDOWN = 1400;

const TOTAL_GLITCH_DURATION =
  GLITCH_TIMING.disruption + GLITCH_TIMING.hold + GLITCH_TIMING.recovery;

const GLYPH_VARIANTS = {
  A: ["A", "Á", "Ă", "Ǎ", "Â", "Ä", "Ạ", "À", "Ā", "Ą", "Å", "Ǻ", "Ã"],
  B: ["B", "Ḃ", "Ɓ", "ẞ"],
  C: ["C", "Ć", "Č", "Ç", "Ĉ", "Ċ", "Ɔ"],
  D: ["D", "Ď", "Ḑ", "Đ", "Ḋ", "Ḍ", "Ɗ", "Ɖ", "Ð"],
  E: ["E", "É", "Ĕ", "Ě", "Ê", "Ë", "Ė", "Ẹ", "È", "Ē", "Ę", "Ɛ", "Ẽ", "Ǝ"],
  F: ["F", "Ḟ", "Ƒ"],
  G: ["G", "Ğ", "Ǧ", "Ĝ", "Ģ", "Ġ", "Ɠ", "Ḡ"],
  H: ["H", "Ħ", "Ḫ", "Ȟ", "Ĥ", "Ḥ"],
  I: ["I", "Í", "Ĭ", "Ǐ", "Î", "Ï", "İ", "Ị", "Ì", "Ī", "Į", "Ɨ", "Ĩ"],
  J: ["J", "Ĳ", "Ĵ"],
  K: ["K", "Ķ", "Ḳ", "Ƙ"],
  L: ["L", "Ĺ", "Ľ", "Ļ", "Ŀ", "Ḷ", "Ł"],
  M: ["M", "Ḿ", "Ṁ"],
  N: ["N", "Ń", "Ň", "Ņ", "Ṅ", "Ǹ", "Ɲ", "Ñ", "Ŋ"],
  O: ["O", "Ó", "Ŏ", "Ǒ", "Ô", "Ö", "Ọ", "Ò", "Ő", "Ō", "Ǫ", "Ø", "Ǿ", "Õ"],
  P: ["P", "Ṗ", "Þ"],
  Q: ["Q"],
  R: ["R", "Ŕ", "Ř", "Ŗ", "Ṛ"],
  S: ["S", "Ś", "Š", "Ş", "Ŝ", "Ș", "Ṡ", "Ṣ"],
  T: ["T", "Ŧ", "Ť", "Ţ", "Ț", "Ṫ", "Ṭ"],
  U: ["U", "Ú", "Ʉ", "Ŭ", "Ǔ", "Û", "Ü", "Ụ", "Ù", "Ư", "Ű", "Ū", "Ų", "Ů"],
  V: ["V", "Ɣ", "Ṽ"],
  W: ["W", "Ẃ", "Ŵ", "Ẅ", "Ẁ"],
  X: ["X"],
  Y: ["Y", "Ý", "Ŷ", "Ÿ", "Ẏ", "Ỳ", "Ƴ", "Ȳ", "Ỹ"],
  Z: ["Z", "Ź", "Ž", "Ż", "Ẓ"],
  a: ["a", "á", "ă", "ǎ", "â", "ä", "ạ", "à", "ā", "ą", "å", "ǻ", "ã"],
  b: ["b", "ḃ", "ɓ", "ß"],
  c: ["c", "ć", "č", "ç", "ĉ", "ċ", "ɔ"],
  d: ["d", "ď", "ḑ", "đ", "ḋ", "ḍ", "ɗ", "ɖ", "ð"],
  e: ["e", "é", "ĕ", "ě", "ê", "ë", "ė", "ẹ", "è", "ē", "ę", "ɛ", "ẽ", "ǝ"],
  f: ["f", "ḟ"],
  g: ["g", "ğ", "ǧ", "ĝ", "ģ", "ġ", "ɠ", "ḡ"],
  h: ["h", "ħ", "ḫ", "ȟ", "ĥ", "ḥ"],
  i: ["i", "í", "ĭ", "ǐ", "î", "ï", "ị", "ì", "ī", "į", "ɨ", "ĩ"],
  j: ["j", "ȷ", "ĵ"],
  k: ["k", "ķ", "ḳ", "ĸ", "ƙ"],
  l: ["l", "ĺ", "ľ", "ļ", "ŀ", "ḷ", "ẛ", "ł"],
  m: ["m", "ḿ", "ṁ"],
  n: ["n", "ń", "ň", "ņ", "ṅ", "ǹ", "ɲ", "ñ", "ŋ"],
  o: ["o", "ó", "ŏ", "ǒ", "ô", "ö", "ọ", "ò", "ő", "ō", "ǫ", "ø", "ǿ", "õ"],
  p: ["p", "ṗ", "þ"],
  q: ["q"],
  r: ["r", "ŕ", "ř", "ŗ", "ṛ", "ɼ"],
  s: ["s", "ś", "š", "ş", "ŝ", "ș", "ṡ", "ṣ"],
  t: ["t", "ŧ", "ť", "ţ", "ț", "ṫ", "ṭ"],
  u: ["u", "ú", "ʉ", "ŭ", "ǔ", "û", "ü", "ụ", "ù", "ư", "ű", "ū", "ų", "ů"],
  v: ["v", "ṽ"],
  w: ["w", "ẃ", "ŵ", "ẅ", "ẁ"],
  x: ["x"],
  y: ["y", "ý", "ŷ", "ÿ", "ẏ", "ỳ", "ƴ", "ȳ", "ỹ", "ĳ"],
  z: ["z", "ź", "ž", "ż", "ẓ"],
};

const SELECTOR = "[data-text-glitch]";

function getRandomVariant(character) {
  const variants = GLYPH_VARIANTS[character];

  if (!variants?.length) return character;

  return variants[Math.floor(Math.random() * variants.length)];
}

function getDistanceToElement(x, y, rect) {
  const closestX = Math.max(rect.left, Math.min(x, rect.right));
  const closestY = Math.max(rect.top, Math.min(y, rect.bottom));

  return Math.hypot(x - closestX, y - closestY);
}

function createVisual(element) {
  if (
    element.childNodes.length !== 1 ||
    element.firstChild.nodeType !== Node.TEXT_NODE
  ) {
    return null;
  }

  const originalText = element.textContent;

  if (!originalText.trim()) return null;

  const accessibleText = document.createElement("span");
  accessibleText.className = "text-glitch-accessible";
  accessibleText.textContent = originalText;

  const visualText = document.createElement("span");
  visualText.className = "text-glitch-visual";
  visualText.setAttribute("aria-hidden", "true");

  element.replaceChildren(accessibleText, visualText);

  const state = {
    element,
    originalText,
    visualText,
    accessibleText,
    lastTriggered: 0,
    timeout: null,
    active: false,
  };

  renderText(state, 0);

  return state;
}

function renderText(state, intensity = 0) {
  const fragment = document.createDocumentFragment();

  for (const character of state.originalText) {
    const span = document.createElement("span");

    span.className = "text-glitch-character";

    let displayed = character;

    if (
      intensity > 0 &&
      GLYPH_VARIANTS[character] &&
      Math.random() < intensity
    ) {
      displayed = getRandomVariant(character);
      span.classList.add("is-distorted");
    }

    span.textContent = displayed;

    fragment.append(span);
  }

  state.visualText.replaceChildren(fragment);
}

function restoreText(state) {
  clearTimeout(state.timeout);

  state.active = false;
  state.element.classList.remove("is-glitching");

  renderText(state, 0);
}

function triggerGlitch(
  state,
  intensity = 0.4,
  cooldown = DEFAULT_COOLDOWN,
  force = false,
) {
  const now = performance.now();

  if (state.active && !force) return;

  if (!force && now - state.lastTriggered < cooldown) {
    return;
  }

  state.lastTriggered = now;
  state.active = true;

  clearTimeout(state.timeout);

  state.element.classList.add("is-glitching");

  renderText(state, intensity);

  state.timeout = window.setTimeout(() => {
    renderText(state, intensity * 0.2);

    state.timeout = window.setTimeout(() => {
      restoreText(state);
    }, GLITCH_TIMING.recovery);
  }, GLITCH_TIMING.disruption + GLITCH_TIMING.hold);

  state.element.dispatchEvent(
    new CustomEvent("textglitch", {
      bubbles: true,
      detail: {
        intensity,
        originalText: state.originalText,
      },
    }),
  );
}

export function initializeTextGlitch() {
  const elements = [...document.querySelectorAll(SELECTOR)];

  if (elements.length === 0) return;

  const states = elements
    .map((element) => {
      const state = createVisual(element);

      if (!state) {
        console.warn(
          "Text glitch requires an element containing plain text:",
          element,
        );
      }

      return state;
    })
    .filter(Boolean);

  if (states.length === 0) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const finePointer = window.matchMedia("(pointer: fine)");

  states.forEach((state) => {
    const { element } = state;

    element.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      if (reducedMotion.matches) return;

      triggerGlitch(state, 0.4, DEFAULT_COOLDOWN, true);
    });

    element.addEventListener("focus", () => {
      if (reducedMotion.matches) return;

      triggerGlitch(state, 0.45, 0, true);
    });

    element.addEventListener("pointerleave", () => {
      // Do not interrupt an active glitch.
    });
  });

  let pointerX = -Infinity;
  let pointerY = -Infinity;
  let frame = null;
  let previousNearby = new Set();

  function updateProximity() {
    frame = null;

    if (reducedMotion.matches || !finePointer.matches) return;

    const nearby = new Set();

    states.forEach((state) => {
      const { element } = state;

      const radius = Math.max(
        0,
        Number(element.dataset.glitchRadius) || DEFAULT_RADIUS,
      );

      const rect = element.getBoundingClientRect();

      const distance = getDistanceToElement(pointerX, pointerY, rect);

      if (distance > radius) return;

      nearby.add(state);

      if (!previousNearby.has(state)) {
        triggerGlitch(state, 0.22);
      }
    });

    previousNearby = nearby;
  }

  function handlePointerMove(event) {
    if (event.pointerType === "touch") return;

    pointerX = event.clientX;
    pointerY = event.clientY;

    if (frame !== null) return;

    frame = requestAnimationFrame(updateProximity);
  }

  function clearProximity() {
    pointerX = -Infinity;
    pointerY = -Infinity;
    previousNearby.clear();

    if (frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
    }
  }

  if (finePointer.matches && !reducedMotion.matches) {
    document.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });

    window.addEventListener("blur", clearProximity);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clearProximity();
    });
  }

  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) {
      clearProximity();

      states.forEach((state) => restoreText(state));
    }
  });
}
