(() => {
  const toggle = document.querySelector("[data-wake-lock]");
  const controls = document.querySelector(".recipe-controls");
  const status = document.querySelector("[data-wake-lock-status]");

  if (!toggle || !controls || !status) return;

  const content = document.querySelector("#main-content main") ||
    document.querySelector("main");
  const title = content?.querySelector("h1");
  const ingredientLists = content?.querySelectorAll("ul");
  const lastIngredientList = ingredientLists?.[ingredientLists.length - 1];

  if (lastIngredientList) {
    const nextBlock = [...content.querySelectorAll("h2, h3, p, ol, ul")].find(
      (element) =>
        !lastIngredientList.contains(element) &&
        (lastIngredientList.compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING),
    );
    if (nextBlock) {
      nextBlock.insertAdjacentElement("beforebegin", controls);
    } else {
      lastIngredientList.insertAdjacentElement("afterend", controls);
    }
  } else if (title) {
    title.insertAdjacentElement("afterend", controls);
  }

  if (!("wakeLock" in navigator)) {
    toggle.disabled = true;
    status.textContent = "Skärmlås stöds inte i den här webbläsaren.";
    return;
  }

  let enabled = false;
  let sentinel = null;
  let requesting = false;

  const updateToggle = () => {
    toggle.checked = enabled;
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
        updateToggle();
        status.textContent =
          "Det gick inte att hålla skärmen tänd. Kontrollera webbläsarens behörigheter och försök igen.";
      }
    } finally {
      requesting = false;
    }
  };

  toggle.addEventListener("change", async () => {
    enabled = toggle.checked;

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
