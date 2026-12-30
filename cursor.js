(() => {
  function initCursor() {
    const style = document.createElement("style");

    style.textContent = `
      html.pink-cursor-active,
      html.pink-cursor-active * {
        cursor: none !important;
      }

      .pink-cursor-layer {
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        pointer-events: none;
        overflow: hidden;
      }

      .pink-cursor-dot {
        position: absolute;
        width: 12px;
        height: 12px;
        background: #f02a9b;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        pointer-events: none;
        opacity: 0;
      }

      .pink-cursor-trail {
        position: absolute;
        width: 4px;
        height: 4px;
        background: #f02a9b;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        pointer-events: none;
        animation: cursorFade 600ms linear forwards;
      }

      @keyframes cursorFade {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
    `;

    document.head.appendChild(style);

    const layer = document.createElement("div");
    layer.className = "pink-cursor-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);

    const cursor = document.createElement("div");
    cursor.className = "pink-cursor-dot";
    layer.appendChild(cursor);

    let lastX = null;
    let lastY = null;

    function createDot(x, y) {
      const dot = document.createElement("div");

      dot.className = "pink-cursor-trail";
      dot.style.left = x + "px";
      dot.style.top = y + "px";

      layer.insertBefore(dot, cursor);

      setTimeout(() => dot.remove(), 600);
    }

    function hideCursor() {
      cursor.style.opacity = "0";

      document.documentElement.classList.remove(
        "pink-cursor-active"
      );

      lastX = null;
      lastY = null;
    }

    window.addEventListener("pointermove", (event) => {
      if (
        event.pointerType !== "mouse" ||
        window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches
      ) {
        hideCursor();
        return;
      }

      const x = event.clientX;
      const y = event.clientY;

      document.documentElement.classList.add(
        "pink-cursor-active"
      );

      cursor.style.left = x + "px";
      cursor.style.top = y + "px";
      cursor.style.opacity = "1";

      if (lastX === null || lastY === null) {
        lastX = x;
        lastY = y;
        return;
      }

      const dx = x - lastX;
      const dy = y - lastY;
      const distance = Math.hypot(dx, dy);
      const spacing = 9;

      if (distance >= spacing) {
        const steps = Math.floor(distance / spacing);
        const angle = Math.atan2(dy, dx);

        for (let i = 1; i <= steps; i++) {
          createDot(
            lastX + Math.cos(angle) * spacing * i,
            lastY + Math.sin(angle) * spacing * i
          );
        }

        lastX += Math.cos(angle) * spacing * steps;
        lastY += Math.sin(angle) * spacing * steps;
      }
    });

    document.documentElement.addEventListener(
      "pointerleave",
      hideCursor
    );

    window.addEventListener("blur", hideCursor);

    console.log("Pink cursor loaded!");
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initCursor
    );
  } else {
    initCursor();
  }
})();