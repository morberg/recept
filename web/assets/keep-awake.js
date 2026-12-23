(() => {
  const button = document.querySelector("[data-wake-lock]");
  const status = document.querySelector("[data-wake-lock-status]");

  if (!button || !status) return;

  if (!("wakeLock" in navigator)) {
    button.disabled = true;
    status.textContent = "Skärmlås stöds inte i den här webbläsaren.";
    return;
  }

  let enabled = false;
  let sentinel = null;
  let requesting = false;

  const updateButton = () => {
    button.setAttribute("aria-pressed", String(enabled));
    button.textContent = enabled
      ? "Sluta hålla skärmen tänd"
      : "Håll skärmen tänd";
  };

  const releaseLock = async (lock) => {
    try {
      await lock.release();
    } catch {
      status.textContent = "Det gick inte att avsluta skärmlåset.";
    }
  };

  const acquireLock = async () => {
    if (
      !enabled ||
      document.visibilityState !== "visible" ||
      sentinel ||
      requesting
    ) {
      return;
    }

    requesting = true;
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (!enabled || document.visibilityState !== "visible") {
        await releaseLock(lock);
        return;
      }

      sentinel = lock;
      status.textContent = "";

      lock.addEventListener("release", () => {
        if (sentinel === lock) sentinel = null;
        if (enabled && document.visibilityState === "visible") {
          void acquireLock();
        }
      });
    } catch {
      if (enabled) {
        enabled = false;
        updateButton();
        status.textContent =
          "Det gick inte att hålla skärmen tänd. Kontrollera webbläsarens behörigheter och försök igen.";
      }
    } finally {
      requesting = false;
    }
  };

  button.addEventListener("click", async () => {
    enabled = !enabled;
    updateButton();

    if (enabled) {
      await acquireLock();
      return;
    }

    const lock = sentinel;
    sentinel = null;
    status.textContent = "";
    if (lock) await releaseLock(lock);
  });

  document.addEventListener("visibilitychange", () => {
    if (!enabled) return;

    if (document.visibilityState === "visible") {
      void acquireLock();
      return;
    }

    const lock = sentinel;
    sentinel = null;
    if (lock) void releaseLock(lock);
  });
})();
