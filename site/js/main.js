import { loadContent } from "./content.js";
import { initializeSupabaseAuth } from "./services/supabase.js";
import { initContactChat } from "./components/contactChat.js";
import { initializeCharacter } from "./character/characterController.js";
import { initializeCursorHUD } from "./components/cursorHUD.js";
import { initializeHeaderNavigation } from "./components/headerNavigation.js";
import { initializeTextGlitch } from "./components/textGlitch.js";

async function initializeSite() {
  let visitorSession = null;

  try {
    try {
      visitorSession = await initializeSupabaseAuth();
      console.info("Supabase visitor session established.");
    } catch (error) {
      console.error("Unable to initialize Supabase authentication:", error);
    }

    await loadContent();

    try {
      await initContactChat({
        authenticated: Boolean(visitorSession),
      });
    } catch (error) {
      console.error("Unable to initialize contact chat:", error);
    }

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
