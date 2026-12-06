export function initializeHeaderNavigation() {
  const header = document.querySelector(".site-header");
  const menuButton = document.querySelector(".site-menu-toggle");
  const navigation = document.querySelector(".site-navigation");
  const links = [...(navigation?.querySelectorAll('a[href^="#"]') ?? [])];

  if (!header || !menuButton || !navigation || links.length === 0) return;

  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  function setMenuOpen(open) {
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute(
      "aria-label",
      open ? "Close navigation menu" : "Open navigation menu",
    );
    header.classList.toggle("is-menu-open", open);
  }

  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  links.forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenuOpen(false);
  });

  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) setMenuOpen(false);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visible) return;

      links.forEach((link) => {
        const isCurrent = link.getAttribute("href") === `#${visible.target.id}`;

        if (isCurrent) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    },
    {
      rootMargin: "-25% 0px -55% 0px",
      threshold: [0, 0.15, 0.35, 0.6],
    },
  );

  sections.forEach((section) => observer.observe(section));

  const homeLink = links.find((link) => link.getAttribute("href") === "#home");
  if (homeLink && window.scrollY < 32) {
    homeLink.setAttribute("aria-current", "location");
  }

  window.addEventListener(
    "scroll",
    () => header.classList.toggle("is-scrolled", window.scrollY > 24),
    { passive: true },
  );

  window.addEventListener("resize", () => {
    if (window.matchMedia("(min-width: 768px)").matches) {
      setMenuOpen(false);
    }
  });
}
