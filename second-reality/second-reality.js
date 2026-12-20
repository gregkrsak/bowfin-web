/*
 * Keyboard navigation for the Bowfin /second-reality splash page.
 *
 * Pressing Escape returns the visitor to the main Bowfin home page,
 * matching the "ESC TO RETURN TO KNOWN WATERS" prompt on screen.
 */
(function () {
  "use strict";

  // Listen for key presses anywhere on the page.
  document.addEventListener("keydown", function (event) {
    // Only navigate when Escape is pressed without modifier keys.
    if (
      event.key === "Escape" &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey
    ) {
      window.location.assign("/");
    }
  });
})();
