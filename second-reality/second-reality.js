/*
 * Keyboard navigation for the Bowfin Second Reality Easter egg page.
 *
 * Pressing the Escape key returns the visitor to the main Bowfin home page,
 * matching the "ESC TO RETURN TO KNOWN WATERS" prompt shown in the splash art.
 */
(function () {
  "use strict";

  // Listen for key presses anywhere on the Easter egg page.
  document.addEventListener("keydown", function (event) {
    // Only navigate when Escape is pressed without modifier keys.
    if (event.key === "Escape" && !event.altKey && !event.ctrlKey && !event.metaKey) {
      window.location.assign("/");
    }
  });
})();
