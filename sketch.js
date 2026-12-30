const projects = [
  {
    name: "Unnormal Love",
    url: "projects/unnormal-love.html",
    keywords: "love, anxiety, and philosophy."
  },
  {
    name: "Love is fragile",
    url: "projects/love-is-fragile.html",
    keywords: "fragility, intimacy, and vulnerability."
  },
  {
    name: "Love Repair Lab",
    url: "projects/love-repair-lab.html",
    keywords: "vulnerability, love, and boredom."
  },
  {
    name: "Meet & Grow 2024",
    url: "projects/meet-and-grow.html",
    keywords: "connection, belonging, and geometry."
  },
  {
    name: "Co-existence (Human & AI)",
    url: "projects/co-existence.html",
    keywords: "boundaries, empathy, and identity."
  },
  {
    name: "LEFT (OUT)",
    url: "projects/left-out.html",
    keywords: "belonging, exclusion, and perception."
  }
];

const PINK = "#f02a9b";
const NODE_COUNT = projects.length;
const DOT_SPACING = 12;

const BASE_NODE_SIZE = 51;
const HOVER_NODE_SIZE = 60;

const MAX_MOVEMENT = 40;
const INFLUENCE_RADIUS = 150;

const graphX = [0.09, 0.25, 0.37, 0.57, 0.71, 0.92];
const graphShape = [0.51, 0.41, 0.73, 0.46, 0.84, 0.36];
const mobileGraphShape = [0.52, 0.68, 0.30, 0.86, 0.19, 0.58];
const graphPhases = [0, 0.6, 1.2, 2.4, 3.6, 4.8];

let nodes = [];
let hoveredNode = -1;
let animationTime = 0;

/* Original PNG */

const circleImage = new Image();
let circleImageReady = false;

circleImage.onload = () => {
  circleImageReady = true;
};

circleImage.onerror = () => {
  console.error("circle.png failed to load");
};

circleImage.src = "circle.png";

/* Pointer position */

const pointer = {
  x: -1000,
  y: -1000,
  clientX: -1000,
  clientY: -1000,
  active: false
};

/* Text interaction */

const ORIGINAL_INSPIRATION =
  "philosophy and primal emotions such as love, boredom, and anxiety.";

const TYPING_INTERVAL = 35;
const HOVER_DELAY = 200;
const FADE_DURATION = 250;

let pendingHoverNode = -1;
let pendingHoverStart = 0;

let activeKeywordNode = -1;
let displayedKeywordNode = -1;

let keywordCharacterCount = 0;
let lastTypingTime = 0;

let textTransitionTimer = null;
let textTransitionVersion = 0;

let earlyGraphRemoved = false;

/* ========================================
   SETUP
======================================== */

function setup() {
  const container = document.getElementById("canvas-container");

  const canvas = createCanvas(
    container.clientWidth,
    container.clientHeight
  );

  canvas.parent("canvas-container");

  pixelDensity(Math.min(window.devicePixelRatio || 1, 2));

  createNodes();
  setupNavigation();
  setupPointerInteraction();
  setupIntroLayout();
  setupInstagramLink();
  setupWorksGallery();
}

/* Create nodes */

function createNodes() {
  nodes = [];

  const safeWidth = width > 0 ? width : windowWidth;
  const safeHeight = height > 0 ? height : windowHeight;

  for (let i = 0; i < NODE_COUNT; i++) {
    const x = graphX[i] * safeWidth;
    const baseY = window.innerWidth <= 650
  ? safeHeight * (0.40 + mobileGraphShape[i] * 0.50)
  : graphShape[i] * safeHeight;

    nodes.push({
      x: x,
      baseY: baseY,
      y: baseY,
      targetY: baseY,
      phase: graphPhases[i],
      projectIndex: i
    });
  }
}

/* ========================================
   MAIN ANIMATION
======================================== */

function draw() {
  clear();

  animationTime += 0.018;

  updateNodes();

  hoveredNode = findHoveredNode();

  drawDottedLine();
  drawNodes();
  updateLabel();
  updateIntroKeywords();

  if (!earlyGraphRemoved) {
    earlyGraphRemoved = true;

    if (typeof window.removeEarlyGraph === "function") {
      window.removeEarlyGraph();
    }
  }
}

/* ========================================
   POINTER INTERACTION
======================================== */

function updatePointerPosition() {
  const container = document.getElementById("canvas-container");

  if (!container) return;

  const rect = container.getBoundingClientRect();

  pointer.x = pointer.clientX - rect.left;
  pointer.y = pointer.clientY - rect.top;
}

function setupPointerInteraction() {
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;

    pointer.clientX = event.clientX;
    pointer.clientY = event.clientY;
    pointer.active = true;

    updatePointerPosition();
  });

  window.addEventListener("scroll", () => {
    updatePointerPosition();
  }, { passive: true });

  document.addEventListener("pointerleave", () => {
    pointer.active = false;
    hoveredNode = -1;
  });

  window.addEventListener("blur", () => {
    pointer.active = false;
    hoveredNode = -1;
  });

  window.addEventListener("click", (event) => {
    if (
      event.target.closest(
        "a, button, .designer-name, .info-panel, .works-panel"
      )
    ) {
      return;
    }

    if (!event.target.closest(".hero")) return;

    if (document.body.classList.contains("panel-open")) {
      return;
    }

    pointer.clientX = event.clientX;
    pointer.clientY = event.clientY;

    updatePointerPosition();

    const nodeIndex = findHoveredNode();

    if (nodeIndex !== -1) {
      openProject(nodeIndex);
    }
  });

  let touchStartX = 0;
  let touchStartY = 0;

  window.addEventListener("touchstart", (event) => {
    if (!event.touches.length) return;

    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
  }, { passive: true });

  window.addEventListener("touchend", (event) => {
    if (
      event.target.closest(
        "a, button, .info-panel, .works-panel"
      )
    ) {
      return;
    }

    if (!event.target.closest(".hero")) return;

    if (document.body.classList.contains("panel-open")) {
      return;
    }

    if (!event.changedTouches.length) return;

    const touch = event.changedTouches[0];

    const movement = Math.hypot(
      touch.clientX - touchStartX,
      touch.clientY - touchStartY
    );

    if (movement > 12) return;

    const container = document.getElementById("canvas-container");

    if (!container) return;

    const rect = container.getBoundingClientRect();

    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    const nodeIndex = findNodeAt(x, y, 28);

    if (nodeIndex !== -1) {
      event.preventDefault();
      openProject(nodeIndex);
    }

  }, { passive: false });
}

/* ========================================
   NODE MOVEMENT
======================================== */

function updateNodes() {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];

    const dx = pointer.x - node.x;
    const dy = pointer.y - node.y;

    const distanceToCurrent = Math.sqrt(dx * dx + dy * dy);

    const idleMotion = Math.sin(animationTime + node.phase) * 6;

    let cursorMotion = 0;

    if (distanceToCurrent < 50) {
      cursorMotion = 0;

    } else if (
      pointer.active &&
      pointer.x >= 0 &&
      pointer.x <= width &&
      pointer.y >= 0 &&
      pointer.y <= height &&
      !document.body.classList.contains("panel-open")
    ) {

      const distToBase = dist(
        pointer.x,
        pointer.y,
        node.x,
        node.baseY
      );

      if (distToBase < INFLUENCE_RADIUS) {
        const influence = 1 - distToBase / INFLUENCE_RADIUS;

        const pullDirection =
          pointer.y > node.baseY ? 1 : -1;

        cursorMotion = pullDirection * influence * 25;
      }
    }

    const displacement = constrain(
      idleMotion + cursorMotion,
      -MAX_MOVEMENT,
      MAX_MOVEMENT
    );

    node.targetY = constrain(
      node.baseY + displacement,
      80,
      height - 80
    );

    const lerpSpeed =
      distanceToCurrent < 60 ? 0.2 : 0.08;

    node.y = lerp(
      node.y,
      node.targetY,
      lerpSpeed
    );
  }
}

/* ========================================
   DOTTED CONNECTING LINE
======================================== */

function drawDottedLine() {
  if (!nodes.length) return;

  noStroke();
  fill(PINK);

  const startY = lerp(
    nodes[0].y,
    nodes[2].y,
    -0.28
  );

  const endY = lerp(
    nodes[nodes.length - 2].y,
    nodes[nodes.length - 1].y,
    1.18
  );

  const linePoints = [
    { x: 0, y: constrain(startY, 60, height - 60) },
    ...nodes,
    { x: width, y: constrain(endY, 60, height - 60) }
  ];

  for (let i = 0; i < linePoints.length - 1; i++) {
    const a = linePoints[i];
    const b = linePoints[i + 1];

    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (isNaN(distance) || distance === 0) continue;

    const steps = Math.min(
      Math.max(1, Math.floor(distance / DOT_SPACING)),
      500
    );

    for (let j = 0; j <= steps; j++) {
      const t = j / steps;

      const x = a.x + dx * t;
      const y = a.y + dy * t;

      circle(x, y, 4);
    }
  }
}

/* ========================================
   DRAW PNG NODES
======================================== */

function drawNodes() {
  const ctx = drawingContext;

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];

    const isHovered = i === hoveredNode;

    const size = window.innerWidth <= 650
  ? (isHovered ? 32 : 28)
  : (isHovered ? HOVER_NODE_SIZE : BASE_NODE_SIZE);
    push();

    if (isHovered) {
      ctx.shadowBlur = 20;
      ctx.shadowColor = PINK;
    }

    if (
      circleImageReady &&
      circleImage.complete &&
      circleImage.naturalWidth > 0
    ) {

      ctx.drawImage(
        circleImage,
        node.x - size / 2,
        node.y - size / 2,
        size,
        size
      );

    } else {
      noStroke();
      fill(PINK);

      ellipse(
        node.x,
        node.y,
        size,
        size
      );
    }

    pop();
  }
}

/* ========================================
   NODE DETECTION
======================================== */

function findNodeAt(x, y, radius = 55) {
  let closestNode = -1;
  let closestDistance = Infinity;

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];

    const distance = dist(
      x,
      y,
      node.x,
      node.y
    );

    if (
      distance < radius &&
      distance < closestDistance
    ) {
      closestNode = i;
      closestDistance = distance;
    }
  }

  return closestNode;
}

function findHoveredNode() {
  if (!pointer.active) return -1;

  if (document.body.classList.contains("panel-open")) {
    return -1;
  }

  if (
    pointer.x < 0 ||
    pointer.x > width ||
    pointer.y < 0 ||
    pointer.y > height
  ) {
    return -1;
  }

  const element = document.elementFromPoint(
    pointer.clientX,
    pointer.clientY
  );

  if (!element || !element.closest(".hero")) {
    return -1;
  }

  if (
    element.closest(
      "a, button, .designer-name, .info-panel, .works-panel"
    )
  ) {
    return -1;
  }

  return findNodeAt(pointer.x, pointer.y, 55);
}

/* ========================================
   PROJECT HOVER LABEL
======================================== */

function updateLabel() {
  const label = document.getElementById("node-label");

  if (!label) return;

  if (hoveredNode !== -1) {
    const node = nodes[hoveredNode];
    const project = projects[node.projectIndex];

    label.textContent = project.name;
    label.style.display = "block";

    const labelWidth = label.offsetWidth || 180;

    label.style.left = constrain(
      node.x + 24,
      8,
      Math.max(8, width - labelWidth - 8)
    ) + "px";

    label.style.top = constrain(
      node.y + 28,
      70,
      height - 35
    ) + "px";

    document.body.style.cursor = "pointer";

  } else {
    label.style.display = "none";
    document.body.style.cursor = "";
  }
}

/* ========================================
   LOCK ORIGINAL TEXT HEIGHT
======================================== */

let originalIntroHTML = null;

function setupIntroLayout() {
  const intro = document.getElementById("intro-main");

  if (!intro) return;

  originalIntroHTML = intro.innerHTML;

  updateIntroHeight();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updateIntroHeight);
  }
}

function updateIntroHeight() {
  const intro = document.getElementById("intro-main");

  if (!intro || !originalIntroHTML) return;

  const clone = intro.cloneNode(false);

  clone.removeAttribute("id");

  clone.innerHTML = originalIntroHTML;

  clone.style.position = "absolute";
  clone.style.visibility = "hidden";
  clone.style.pointerEvents = "none";

  clone.style.width =
    intro.getBoundingClientRect().width + "px";

  clone.style.height = "auto";
  clone.style.minHeight = "0";

  intro.parentElement.appendChild(clone);

  const originalHeight =
    clone.getBoundingClientRect().height;

  clone.remove();

  intro.style.minHeight = originalHeight + "px";
}

/* ========================================
   SMOOTH INSPIRATION TRANSITION
======================================== */

function transitionKeywords(nodeIndex) {
  if (displayedKeywordNode === nodeIndex) return;

  const text = document.getElementById("inspiration-keywords");

  if (!text) return;

  displayedKeywordNode = nodeIndex;

  textTransitionVersion++;

  const version = textTransitionVersion;

  if (textTransitionTimer !== null) {
    clearTimeout(textTransitionTimer);
  }

  text.classList.add("is-hidden");

  textTransitionTimer = setTimeout(() => {
    if (version !== textTransitionVersion) return;

    keywordCharacterCount = 0;
    lastTypingTime = performance.now();

    if (nodeIndex === -1) {
      activeKeywordNode = -1;

      text.classList.remove("is-typing");

      text.textContent = ORIGINAL_INSPIRATION;

    } else {
      activeKeywordNode = nodeIndex;

      text.classList.add("is-typing");

      text.textContent = "";
    }

    requestAnimationFrame(() => {
      if (version !== textTransitionVersion) return;

      text.classList.remove("is-hidden");
    });

    textTransitionTimer = null;

  }, FADE_DURATION);
}

/* Hover delay and typing */

function updateIntroKeywords() {
  const text = document.getElementById("inspiration-keywords");

  if (!text) return;

  const now = performance.now();

  if (hoveredNode !== pendingHoverNode) {
    pendingHoverNode = hoveredNode;
    pendingHoverStart = now;

    if (hoveredNode === -1) {
      transitionKeywords(-1);
    }
  }

  if (
    pendingHoverNode !== -1 &&
    now - pendingHoverStart >= HOVER_DELAY
  ) {
    transitionKeywords(pendingHoverNode);
  }

  if (activeKeywordNode === -1) return;

  const keywords =
    projects[nodes[activeKeywordNode].projectIndex].keywords;

  if (
    keywordCharacterCount < keywords.length &&
    now - lastTypingTime >= TYPING_INTERVAL
  ) {
    const charactersToAdd = Math.floor(
      (now - lastTypingTime) / TYPING_INTERVAL
    );

    keywordCharacterCount = Math.min(
      keywords.length,
      keywordCharacterCount + charactersToAdd
    );

    text.textContent = keywords.slice(
      0,
      keywordCharacterCount
    );

    lastTypingTime = now;
  }
}

/* ========================================
   PROJECT NAVIGATION
======================================== */

function openProject(index) {
  if (index < 0 || index >= projects.length) return;

  window.location.href = projects[index].url;
}

/* ========================================
   SCROLL NAVIGATION AND INFO PANEL
======================================== */

function setupNavigation() {
  const infoPanel = document.getElementById("info-panel");

  const worksPanel = document.getElementById("works-panel");

  const infoBtn = document.getElementById("info-link");

  const worksBtn = document.getElementById("works-link");

  const worksInfoBtn = document.getElementById("works-info-link");

  const worksHomeBtn = document.getElementById("works-home-link");

  const worksActiveBtn = document.getElementById("works-active-link");

  const closeInfo = document.getElementById("close-info");

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  function scrollToWorks() {
    if (!worksPanel) return;

    worksPanel.scrollIntoView({
      behavior: reducedMotion.matches ? "auto" : "smooth",
      block: "start"
    });
  }

  function scrollToHome() {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion.matches ? "auto" : "smooth"
    });

    if (location.hash) {
      history.replaceState(
        null,
        "",
        location.pathname + location.search
      );
    }
  }

  function openInfo() {
    if (!infoPanel) return;

    infoPanel.classList.add("is-open");

    infoPanel.setAttribute("aria-hidden", "false");

    document.body.classList.add("panel-open");

    hoveredNode = -1;

    createFloatingCircles();
  }

  function closeInfoPanel() {
    if (!infoPanel) return;

    infoPanel.classList.remove("is-open");

    infoPanel.setAttribute("aria-hidden", "true");

    document.body.classList.remove("panel-open");

    if (location.hash === "#info") {
      history.replaceState(
        null,
        "",
        location.pathname + location.search
      );
    }

    updatePointerPosition();
  }

  if (worksBtn) {
    worksBtn.addEventListener("click", (event) => {
      event.preventDefault();

      scrollToWorks();
    });
  }

  if (worksActiveBtn) {
    worksActiveBtn.addEventListener("click", (event) => {
      event.preventDefault();

      scrollToWorks();
    });
  }

  if (worksHomeBtn) {
    worksHomeBtn.addEventListener("click", (event) => {
      event.preventDefault();

      scrollToHome();
    });
  }

  if (infoBtn) {
    infoBtn.addEventListener("click", (event) => {
      event.preventDefault();

      openInfo();
    });
  }

  if (worksInfoBtn) {
    worksInfoBtn.addEventListener("click", (event) => {
      event.preventDefault();

      openInfo();
    });
  }

  if (closeInfo) {
    closeInfo.addEventListener("click", () => {
      closeInfoPanel();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      infoPanel &&
      infoPanel.classList.contains("is-open")
    ) {
      closeInfoPanel();
    }
  });

  /* Direct links from project pages */

  if (window.location.hash === "#works") {
    requestAnimationFrame(() => {
      worksPanel?.scrollIntoView({
        behavior: "instant",
        block: "start"
      });
    });

  } else if (window.location.hash === "#info") {
    openInfo();
  }
}

/* ========================================
   INSTAGRAM NEW TAB
======================================== */

function setupInstagramLink() {
  const instagramLink =
    document.getElementById("instagram-link");

  if (!instagramLink) return;

  instagramLink.addEventListener("click", (event) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }

    event.preventDefault();

    window.open(
      instagramLink.href,
      "_blank",
      "noopener,noreferrer"
    );
  });
}

/* ========================================
   RESIZE
======================================== */

function windowResized() {
  const container = document.getElementById("canvas-container");

  if (!container) return;

  resizeCanvas(
    container.clientWidth,
    container.clientHeight
  );

  createNodes();
  updateIntroHeight();
  updatePointerPosition();
}

/* ========================================
   COPY EMAIL
======================================== */

document.addEventListener("DOMContentLoaded", () => {
  const emailLink = document.getElementById("email-link");

  if (!emailLink) return;

  emailLink.addEventListener("click", async (event) => {
    event.preventDefault();

    const email = emailLink.getAttribute("data-email");

    const originalText = "Email";

    let successful = false;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(email);

        successful = true;

      } catch (error) {
        console.warn("Clipboard API failed", error);
      }
    }

    if (!successful) {
      const textarea = document.createElement("textarea");

      textarea.value = email;

      textarea.style.position = "fixed";
      textarea.style.opacity = "0";

      document.body.appendChild(textarea);

      textarea.focus();
      textarea.select();

      try {
        successful = document.execCommand("copy");

      } catch (error) {
        successful = false;
      }

      textarea.remove();
    }

    if (successful) {
      emailLink.textContent = "Copied!";

      setTimeout(() => {
        emailLink.textContent = originalText;

      }, 1500);

    } else {
      window.location.href = "mailto:" + email;
    }
  });
});

/* ========================================
   FLOATING PNG CIRCLES AROUND INFO PHOTO
======================================== */

let circlesCreated = false;

function createFloatingCircles() {
  const imgContainer = document.getElementById(
    "profile-image-container"
  );

  if (!imgContainer || circlesCreated) return;

  circlesCreated = true;

  setTimeout(() => {
    const containerWidth = imgContainer.clientWidth;
    const containerHeight = imgContainer.clientHeight;

    for (let i = 0; i < 10; i++) {
      const circle = document.createElement("img");

      circle.src = "circle.png";

      circle.className = "random-floating-circle";

      const randomX =
        -40 + Math.random() * (containerWidth + 60);

      const randomY =
        -40 + Math.random() * (containerHeight + 60);

      circle.style.left = `${randomX}px`;

      circle.style.top = `${randomY}px`;

      const randomScale =
        30 + Math.random() * 5;

      circle.style.width = `${randomScale}px`;

      circle.style.height = `${randomScale}px`;

      imgContainer.appendChild(circle);
    }

  }, 50);
}

/* ========================================
   WORKS GALLERY
======================================== */

function setupWorksGallery() {
  document.querySelectorAll(".work-tile img").forEach(img => {
    function missing() {
      img.closest(".work-tile").classList.add("image-missing");
    }

    img.addEventListener("error", missing);

    if (
      img.complete &&
      img.naturalWidth === 0
    ) {
      missing();
    }
  });
}

/* ========================================
   HOME — WORKS FULL PAGE SCROLL
======================================== */

document.addEventListener("DOMContentLoaded", () => {
  const home = document.getElementById("home");
  const works = document.getElementById("works-panel");

  if (!home || !works) return;

  let isAnimating = false;
  let animationId = 0;
  let lastWheelTime = 0;

  function smoothScroll(target) {
    isAnimating = true;

    const start = window.scrollY;
    const distance = target - start;
    const duration = 350;
    const startTime = performance.now();

    cancelAnimationFrame(animationId);

    function animate(now) {
      const progress = Math.min(
        (now - startTime) / duration,
        1
      );

      const easing = 1 - Math.pow(1 - progress, 3);

      window.scrollTo(
        0,
        start + distance * easing
      );

      if (progress < 1) {
        animationId = requestAnimationFrame(animate);
      } else {
        window.scrollTo(0, target);

        function unlock() {
          if (performance.now() - lastWheelTime < 180) {
            setTimeout(unlock, 100);
          } else {
            isAnimating = false;
          }
        }

        unlock();
      }
    }

    animationId = requestAnimationFrame(animate);
  }

  window.addEventListener("wheel", (event) => {
    if (document.body.classList.contains("panel-open")) {
      return;
    }

    if (event.ctrlKey) return;

    if (window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches) return;

    lastWheelTime = performance.now();

    if (isAnimating) {
      event.preventDefault();
      return;
    }

    const currentY = window.scrollY;

    const worksTop =
      works.getBoundingClientRect().top + currentY;

    /* Home → Works */

    if (
      event.deltaY > 0 &&
      currentY < worksTop - 5
    ) {
      event.preventDefault();
      smoothScroll(worksTop);
      return;
    }

    /* Works → Home */

    if (
      event.deltaY < 0 &&
      currentY <= worksTop + 5 &&
      currentY > 5
    ) {
      event.preventDefault();
      smoothScroll(0);
    }

  }, { passive: false });
});