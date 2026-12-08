import { loadContent } from "./content.js";
import { initializeCharacter } from "./character/characterController.js";
import { initializeCursorHUD } from "./components/cursorHUD.js";
import { initializeHeaderNavigation } from "./components/headerNavigation.js";
import { initializeTextGlitch } from "./components/textGlitch.js";

async function initializeSite() {
  try {
    await loadContent();

    initializeHeaderNavigation();
    initializeCharacter();
    initializeCursorHUD();
    initializeTextGlitch();

    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch (error) {
    console.error("Unable to initialize the website:", error);
  } finally {
    document.body.classList.add("is-ready");
  }
}

initializeSite();
