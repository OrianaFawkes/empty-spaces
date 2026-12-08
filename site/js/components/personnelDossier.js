import { generateRandomArt } from "../effects/randomArt.js";

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined && text !== null) element.textContent = text;
  return element;
}

function renderCardFace(profile, faceName) {
  const card = profile.card;
  const face = createElement(
    "div",
    `dossier-card-face dossier-card-${faceName}`,
  );

  face.setAttribute("aria-hidden", "true");

  const hole = createElement("div", "dossier-card-hole");
  hole.setAttribute("aria-hidden", "true");

  const accessValue = card.access?.trim();
  const accessLabel = accessValue
    ? /\bACCESS$/i.test(accessValue)
      ? accessValue
      : `${accessValue} ACCESS`
    : "";

  const access = createElement("p", "dossier-card-access", accessLabel);
  access.dataset.textGlitch = "";

  const main = createElement("div", "dossier-card-main");
  const visual = createElement("div", "dossier-card-visual");

  if (faceName === "front") {
    const randomArt = createElement("pre", "dossier-card-randomart");
    randomArt.setAttribute("aria-hidden", "true");
    visual.append(randomArt);
  } else {
    const portrait = createElement("img", "dossier-card-portrait");

    portrait.src = new URL("../../assets/images/ori.png", import.meta.url).href;
    portrait.alt = "";
    portrait.setAttribute("aria-hidden", "true");
    portrait.draggable = false;

    visual.append(portrait);
  }

  const idRail = createElement("div", "dossier-card-id-rail");
  const id = createElement("p", "dossier-card-id", card.id);
  id.dataset.textGlitch = "";
  idRail.append(id);

  main.append(visual, idRail);

  const content = [];

  if (card.role) {
    content.push(createElement("p", "dossier-card-role", card.role));
  }

  content.push(createElement("h3", "dossier-card-name", card.name));

  if (card.institution) {
    content.push(
      createElement("p", "dossier-card-institution", card.institution),
    );
  }

  face.append(hole, access, main, ...content);

  return face;
}

function renderSupportingPanel(data, side, animate = false) {
  const panel = createElement("div", `dossier-support dossier-support-${side}`);
  if (animate) panel.classList.add("dossier-support-entering");

  const eyebrow = createElement("p", "dossier-eyebrow", data.eyebrow);
  eyebrow.dataset.textGlitch = "";

  const title = createElement("h3", "dossier-support-title", data.title);

  panel.append(eyebrow, title);

  if (side === "left") {
    (data.paragraphs ?? []).forEach((paragraph) => {
      panel.append(createElement("p", "dossier-paragraph", paragraph));
    });
  } else {
    const list = createElement("dl", "dossier-facts");
    (data.items ?? []).forEach((item) => {
      const group = createElement("div", "dossier-fact");
      group.append(
        createElement("dt", "", item.label),
        createElement("dd", "", item.value),
      );
      list.append(group);
    });
    panel.append(list);
  }

  return panel;
}

function renderSupportingContent(
  leftContainer,
  rightContainer,
  profile,
  animate = false,
) {
  leftContainer.replaceChildren(
    renderSupportingPanel(profile.left, "left", animate),
  );
  rightContainer.replaceChildren(
    renderSupportingPanel(profile.right, "right", animate),
  );
}

export function renderPersonnelDossier(data) {
  const container = document.querySelector("#personnel-dossier");
  if (!container) return;

  const fictional = data?.fictional;
  const personal = data?.personal;

  if (
    !fictional?.card ||
    !personal?.card ||
    !fictional?.left ||
    !personal?.left
  ) {
    throw new Error(
      "Personnel data must include fictional and personal profiles.",
    );
  }

  let showingPersonal = false;

  const dossier = createElement("div", "dossier-layout");
  const leftSupport = createElement("div", "dossier-left-support");
  const rightSupport = createElement("div", "dossier-right-support");
  const cardArea = createElement("div", "dossier-card-area");

  const flipButton = createElement("button", "dossier-card-toggle");
  flipButton.type = "button";
  flipButton.setAttribute("aria-pressed", "false");
  flipButton.setAttribute("aria-label", "Show developer identity");
  flipButton.setAttribute("aria-describedby", "dossier-flip-hint");

  const cardMotion = createElement("div", "dossier-card-motion");
  const cardTilt = createElement("div", "dossier-card-tilt");
  const card = createElement("div", "dossier-card");
  const frontFace = renderCardFace(fictional, "front");
  const backFace = renderCardFace(personal, "back");

  const randomArtElement = frontFace.querySelector(".dossier-card-randomart");

  let randomArtRevision = 0;
  let randomArtTimeout = null;

  async function updateRandomArt(seed) {
    const revision = ++randomArtRevision;

    randomArtElement.classList.add("is-regenerating");

    try {
      const art = await generateRandomArt(seed);

      if (revision !== randomArtRevision || !randomArtElement?.isConnected) {
        return;
      }

      const rows = art.split("\n");
      const border = `┼${"─".repeat(rows[0].length)}┼`;

      const framedArt = [border, ...rows.map((row) => `│${row}│`), border].join(
        "\n",
      );

      randomArtElement.textContent = framedArt;
    } catch (error) {
      console.error("Unable to generate personnel Randomart:", error);
    } finally {
      if (revision === randomArtRevision) {
        randomArtElement.classList.remove("is-regenerating");
      }
    }
  }

  updateRandomArt(fictional.card.name);

  cardArea.addEventListener("textglitch", (event) => {
    if (!frontFace.contains(event.target)) return;

    window.clearTimeout(randomArtTimeout);

    randomArtTimeout = window.setTimeout(() => {
      updateRandomArt(`${fictional.card.name}:${++randomArtRevision}`);
    }, 150);
  });

  const randomArtSeed = fictional.card.name;

  generateRandomArt(randomArtSeed)
    .then((art) => {
      if (randomArtElement?.isConnected) {
        const rows = art.split("\n");
        const border = `┼${"─".repeat(rows[0].length)}┼`;

        const framedArt = [
          border,
          ...rows.map((row) => `│${row}│`),
          border,
        ].join("\n");

        randomArtElement.textContent = framedArt;
      }
    })
    .catch((error) => {
      console.error("Unable to generate personnel Randomart:", error);
    });

  card.append(frontFace, backFace);
  cardTilt.append(card);
  cardMotion.append(cardTilt);
  flipButton.append(cardMotion);

  const flipHint = createElement(
    "p",
    "dossier-flip-hint",
    "SELECT CARD TO REVEAL OTHER IDENTITY",
  );
  flipHint.id = "dossier-flip-hint";

  function updateProfile(animate = false) {
    const profile = showingPersonal ? personal : fictional;
    card.classList.toggle("is-flipped", showingPersonal);
    flipButton.setAttribute("aria-pressed", String(showingPersonal));
    flipButton.setAttribute(
      "aria-label",
      showingPersonal
        ? "Show fictional identity: Oriana Fawkes"
        : "Show developer identity: Ori",
    );

    frontFace.setAttribute("aria-hidden", String(showingPersonal));
    backFace.setAttribute("aria-hidden", String(!showingPersonal));
    frontFace.inert = showingPersonal;
    backFace.inert = !showingPersonal;

    flipHint.textContent = showingPersonal
      ? "VIEW RESEARCHER RECORD"
      : "VIEW DEVELOPER PROFILE";

    renderSupportingContent(leftSupport, rightSupport, profile, animate);
  }

  flipButton.addEventListener("click", () => {
    showingPersonal = !showingPersonal;
    updateProfile(true);
  });

  const finePointer = window.matchMedia("(pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function resetCardTilt() {
    cardTilt.style.setProperty("--tilt-x", "0deg");
    cardTilt.style.setProperty("--tilt-y", "0deg");
  }

  if (finePointer.matches && !reducedMotion.matches) {
    flipButton.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const bounds = flipButton.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const normalizedX =
        ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      const normalizedY =
        ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      cardTilt.style.setProperty("--tilt-x", `${-normalizedY * 5}deg`);
      cardTilt.style.setProperty("--tilt-y", `${normalizedX * 6}deg`);
    });

    flipButton.addEventListener("pointerleave", resetCardTilt);
  }

  cardArea.append(flipButton, flipHint);
  dossier.append(leftSupport, cardArea, rightSupport);
  container.replaceChildren(dossier);
  updateProfile();
}
