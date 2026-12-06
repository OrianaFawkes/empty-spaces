export function initializeHeaderNavigation() {
  const header = document.querySelector(".site-header");
  const menuButton = document.querySelector(".site-menu-toggle");
  const navigation = document.querySelector(".site-navigation");

  if (!header || !navigation) return;

  const links = [...navigation.querySelectorAll('a[href^="#"]')];
  const sectionLinks = links
    .map((link) => {
      const id = link.getAttribute("href").slice(1);
      const section = document.getElementById(id);
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  if (sectionLinks.length === 0) return;

  let scrollFrame = 0;

  function setActiveSection(activeSection) {
    sectionLinks.forEach(({ link, section }) => {
      if (section === activeSection) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function updateActiveSection() {
    const documentElement = document.documentElement;
    const atPageBottom =
      window.scrollY + window.innerHeight >= documentElement.scrollHeight - 2;

    if (atPageBottom) {
      setActiveSection(sectionLinks[sectionLinks.length - 1].section);
      return;
    }

    const headerBottom = header.getBoundingClientRect().bottom;
    const activationLine = Math.min(
      Math.max(headerBottom + 24, 96),
      window.innerHeight * 0.45,
    );

    let activeSection = sectionLinks[0].section;

    for (const { section } of sectionLinks) {
      if (section.getBoundingClientRect().top <= activationLine) {
        activeSection = section;
      } else {
        break;
      }
    }

    setActiveSection(activeSection);
  }

  function scheduleActiveSectionUpdate() {
    if (scrollFrame) return;

    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      updateActiveSection();
    });
  }

  function setMenuOpen(open) {
    if (!menuButton) return;

    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute(
      "aria-label",
      open ? "Close navigation menu" : "Open navigation menu",
    );
    header.classList.toggle("is-menu-open", open);
  }

  if (menuButton) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      setMenuOpen(!isOpen);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;

      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      if (!isOpen) return;

      setMenuOpen(false);
      menuButton.focus();
    });

    document.addEventListener("click", (event) => {
      if (!header.contains(event.target)) setMenuOpen(false);
    });

    window.addEventListener("resize", () => {
      if (window.matchMedia("(min-width: 768px)").matches) {
        setMenuOpen(false);
      }
    });
  }

  sectionLinks.forEach(({ link, section }) => {
    link.addEventListener("click", () => {
      setMenuOpen(false);
      setActiveSection(section);
    });
  });

  window.addEventListener("scroll", scheduleActiveSectionUpdate, {
    passive: true,
  });
  window.addEventListener("resize", scheduleActiveSectionUpdate, {
    passive: true,
  });
  window.addEventListener("hashchange", scheduleActiveSectionUpdate);
  window.addEventListener("load", scheduleActiveSectionUpdate, { once: true });

  const main = document.querySelector("main");
  if (main && "ResizeObserver" in window) {
    const layoutObserver = new ResizeObserver(scheduleActiveSectionUpdate);
    layoutObserver.observe(main);
  }

  if (document.fonts?.ready) {
    document.fonts.ready.then(scheduleActiveSectionUpdate, () => {});
  }

  header.classList.toggle("is-scrolled", window.scrollY > 24);
  updateActiveSection();
}
