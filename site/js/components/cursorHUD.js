export function initializeCursorHUD() {
  const hud = document.querySelector("#cursor-hud");
  const label = document.querySelector("#cursor-hud-label");
  const readout = document.querySelector("#cursor-hud-readout");

  if (!hud || !label || !readout) return;

  const finePointer = window.matchMedia("(pointer: fine)");

  if (!finePointer.matches) return;

  const character = document.querySelector(".hero-character-sprite");

  let characterAlpha = null;

  function prepareCharacterAlpha() {
    if (!character?.naturalWidth || !character?.naturalHeight) return;

    const canvas = document.createElement("canvas");
    canvas.width = character.naturalWidth;
    canvas.height = character.naturalHeight;

    const context = canvas.getContext("2d", {
      willReadFrequently: true,
    });

    try {
      context.drawImage(character, 0, 0);

      const pixels = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height,
      ).data;

      characterAlpha = new Uint8Array(canvas.width * canvas.height);

      for (let i = 0; i < characterAlpha.length; i++) {
        characterAlpha[i] = pixels[i * 4 + 3];
      }
    } catch (error) {
      console.warn("Unable to inspect character transparency:", error);
    }
  }

  if (character?.complete) {
    prepareCharacterAlpha();
  } else {
    character?.addEventListener("load", prepareCharacterAlpha, {
      once: true,
    });
  }

  function isOverCharacterPixel(event) {
    if (!character || event.target !== character) return false;

    // If alpha inspection failed, retain the previous hover behaviour.
    if (!characterAlpha) return true;

    const boxWidth = character.clientWidth;
    const boxHeight = character.clientHeight;

    const scale = Math.min(
      boxWidth / character.naturalWidth,
      boxHeight / character.naturalHeight,
    );

    const renderedWidth = character.naturalWidth * scale;
    const renderedHeight = character.naturalHeight * scale;

    // Matches object-position: center top.
    const offsetX = (boxWidth - renderedWidth) / 2;
    const offsetY = 0;

    const imageX = Math.floor((event.offsetX - offsetX) / scale);
    const imageY = Math.floor((event.offsetY - offsetY) / scale);

    if (
      imageX < 0 ||
      imageY < 0 ||
      imageX >= character.naturalWidth ||
      imageY >= character.naturalHeight
    ) {
      return false;
    }

    const index = imageY * character.naturalWidth + imageX;

    return characterAlpha[index] > 24;
  }

  let frame = null;
  let idleTimeout = null;
  let clickTimeout = null;
  let lastTarget = null;
  let isClicking = false;

  const IDLE_DELAY = 1800;

  function setState(state, mainText) {
    hud.dataset.state = state;
    label.textContent = mainText;
  }

  function updateReadout(x, y) {
    const normalizedX = x / window.innerWidth;
    const normalizedY = y / window.innerHeight;

    readout.textContent =
      `X.${normalizedX.toFixed(4).slice(2)} ` +
      `Y.${normalizedY.toFixed(4).slice(2)}`;
  }

  function classifyTarget(target, event = null) {
    if (!(target instanceof Element)) {
      return {
        state: "idle",
        label: "SCANNING / SPACE",
      };
    }

    if (target.closest("#cursor-hud")) {
      return {
        state: "idle",
        label: "SCANNING / SPACE",
      };
    }

    if (
      character &&
      target === character &&
      event &&
      isOverCharacterPixel(event)
    ) {
      return {
        state: "subject",
        label: "SUBJECT / ORI",
        readout: character.dataset.artist
          ? `ARTIST / ${character.dataset.artist}`
          : "ILLUSTRATION / ORI",
      };
    }

    const link = target.closest("a");

    if (link) {
      return {
        state: "interactive",
        label: "LINK / DETECTED",
      };
    }

    const button = target.closest('button, [role="button"], summary');

    if (button) {
      return {
        state: "interactive",
        label: "CONTROL / DETECTED",
      };
    }

    const control = target.closest(
      'input, textarea, select, [role="checkbox"], [role="switch"]',
    );

    if (control) {
      return {
        state: "interactive",
        label: "INPUT / DETECTED",
      };
    }

    const text = target.closest("h1, h2, h3, p, li, blockquote, label");

    if (text) {
      return {
        state: "text",
        label: "TEXT / OBSERVED",
      };
    }

    return {
      state: "idle",
      label: "SCANNING / SPACE",
    };
  }

  function updateTarget(event) {
    lastTarget = event;

    if (isClicking) return;

    const result = classifyTarget(event.target, event);

    setState(result.state, result.label);

    if (result.readout) {
      readout.textContent = result.readout;
    } else {
      updateReadout(event.clientX, event.clientY);
    }
  }

  function showHUD() {
    hud.classList.add("is-visible");

    clearTimeout(idleTimeout);

    idleTimeout = setTimeout(() => {
      hud.classList.remove("is-visible");
    }, IDLE_DELAY);
  }

  function hideHUD() {
    hud.classList.remove("is-visible");

    clearTimeout(idleTimeout);
    clearTimeout(clickTimeout);

    isClicking = false;
  }

  function updatePosition(event) {
    if (frame !== null) {
      cancelAnimationFrame(frame);
    }

    frame = requestAnimationFrame(() => {
      hud.style.setProperty("--hud-x", `${event.clientX}px`);
      hud.style.setProperty("--hud-y", `${event.clientY}px`);

      const result = classifyTarget(event.target);

      if (!result.readout) {
        updateReadout(event.clientX, event.clientY);
      }

      showHUD();

      frame = null;
    });
  }

  function handlePointerMove(event) {
    if (event.pointerType === "touch") return;

    updatePosition(event);

    updateTarget(event);
  }

  function handleClick(event) {
    const result = classifyTarget(event.target, event);

    isClicking = true;

    hud.dataset.state = "click";

    if (result.state === "subject") {
      label.textContent = "SUBJECT / RECORDED";
    } else if (result.state === "interactive") {
      label.textContent = "INPUT / ACTIVATED";
    } else if (result.state === "text") {
      label.textContent = "TEXT / SELECTED";
    } else {
      label.textContent = "CAPTURE / REGISTERED";
    }

    clearTimeout(clickTimeout);

    clickTimeout = setTimeout(() => {
      isClicking = false;
      if (lastTarget) {
        updateTarget(lastTarget);
      }
    }, 550);

    showHUD();
  }

  document.addEventListener("pointermove", handlePointerMove);
  document.addEventListener("pointerover", (event) => {
    updateTarget(event);
  });
  document.addEventListener("pointerdown", handleClick);

  document.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget) {
      hideHUD();
    }
  });

  window.addEventListener("blur", hideHUD);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hideHUD();
  });
}
