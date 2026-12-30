document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".work-tile").forEach(tile => {
    const video = tile.querySelector("video");

    if (!video) return;

    video.pause();
    video.removeAttribute("autoplay");

    const cover = document.createElement("img");

    cover.src = video.poster;
    cover.alt = "";
    cover.style.cssText = `
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      pointer-events: none;
      z-index: 2;
    `;

    tile.appendChild(cover);

    let active = false;

    function play() {
      active = true;

      video.play().then(() => {
        if (active) {
          cover.style.visibility = "hidden";
        }
      }).catch(() => {
        cover.style.visibility = "visible";
      });
    }

    function stop() {
      active = false;
      cover.style.visibility = "visible";
      video.pause();
      video.currentTime = 0;
    }

    tile.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch") play();
    });

    tile.addEventListener("pointerleave", stop);
    tile.addEventListener("focusin", play);
    tile.addEventListener("focusout", stop);
  });
});