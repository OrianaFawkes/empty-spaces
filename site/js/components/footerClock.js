const TARGET_TIMEZONE = "Asia/Manila";

export function initFooterClock() {
  const clock = document.querySelector("#local-clock-time");
  const year = document.querySelector("#current-year");

  if (!clock) return;

  const timeFormatter = new Intl.DateTimeFormat(undefined, {
    timeZone: TARGET_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  function updateClock() {
    const now = new Date();
    clock.textContent = timeFormatter.format(now);
    clock.dateTime = now.toISOString();

    if (year) year.textContent = String(now.getFullYear());
  }

  updateClock();
  window.setInterval(updateClock, 1000);
}
