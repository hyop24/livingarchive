// Flipbook: shows pages as a two-page spread and turns them like a book.
// Usage: createFlipbook(containerElement, { title, subtitle, pages: [{ src, alt }] })
// Page 1 opens alone on the right (like a cover); each leaf holds two pages,
// front and back. Flip by clicking a page, the arrow buttons, arrow keys or swiping.
function createFlipbook(container, { title, subtitle, pages }) {
  const leafCount = Math.ceil(pages.length / 2);
  let flipped = 0; // number of leaves turned to the left

  container.innerHTML = `
    <div class="flipbook-head">
      <h2 class="flipbook-title"></h2>
      <p class="flipbook-subtitle"></p>
    </div>
    <div class="flipbook-stage">
      <div class="book" role="group" aria-roledescription="flipbook"></div>
    </div>
    <div class="flipbook-controls">
      <button class="flip-btn flip-prev" type="button" aria-label="Previous pages">
        <img src="assets/right-arrow.png" alt="" width="56" height="70">
      </button>
      <p class="flipbook-count" aria-live="polite"></p>
      <button class="flip-btn flip-next" type="button" aria-label="Next pages">
        <img src="assets/right-arrow.png" alt="" width="56" height="70">
      </button>
    </div>`;
  // Title and subtitle are optional; the heading row is dropped when both are missing.
  const titleEl = container.querySelector(".flipbook-title");
  const subtitleEl = container.querySelector(".flipbook-subtitle");
  if (title) titleEl.textContent = title; else titleEl.remove();
  if (subtitle) subtitleEl.textContent = subtitle; else subtitleEl.remove();
  if (!title && !subtitle) container.querySelector(".flipbook-head").remove();

  const book = container.querySelector(".book");
  const prevBtn = container.querySelector(".flip-prev");
  const nextBtn = container.querySelector(".flip-next");
  const count = container.querySelector(".flipbook-count");

  const face = (page, side, eager) => {
    const el = document.createElement("div");
    el.className = `face ${side}`;
    if (page) {
      const img = document.createElement("img");
      img.src = page.src;
      img.alt = page.alt;
      img.decoding = "async";
      if (!eager) img.loading = "lazy";
      el.appendChild(img);
    } else {
      el.classList.add("blank");
    }
    return el;
  };

  const leaves = [];
  for (let i = 0; i < leafCount; i++) {
    const leaf = document.createElement("div");
    leaf.className = "leaf";
    leaf.appendChild(face(pages[i * 2], "front", i < 2));
    leaf.appendChild(face(pages[i * 2 + 1], "back", i < 2));
    leaf.addEventListener("click", () => (leaf.classList.contains("flipped") ? prev() : next()));
    book.appendChild(leaf);
    leaves.push(leaf);
  }

  function stack() {
    // Unturned leaves: first on top. Turned leaves: last turned on top.
    leaves.forEach((leaf, i) => {
      leaf.style.zIndex = i < flipped ? i + 1 : leafCount - i;
    });
  }

  function render() {
    leaves.forEach((leaf, i) => leaf.classList.toggle("flipped", i < flipped));
    // Center a lone first or last page instead of leaving half the spread empty.
    book.classList.toggle("at-start", flipped === 0);
    book.classList.toggle("at-end", flipped === leafCount && pages.length % 2 === 0);
    prevBtn.disabled = flipped === 0;
    nextBtn.disabled = flipped === leafCount;
    const left = flipped * 2;          // page number on the left (0 = none)
    const right = flipped * 2 + 1;     // page number on the right
    const shown = [left, right].filter((n) => n >= 1 && n <= pages.length);
    count.textContent = `${shown.length > 1 ? "Pages" : "Page"} ${shown.join("–")} of ${pages.length}`;
  }

  function turn(leaf, forward) {
    leaf.style.zIndex = leafCount + 1; // keep the moving leaf above the rest
    flipped += forward ? 1 : -1;
    render();
    const settle = (e) => {
      if (e.propertyName !== "transform") return;
      leaf.removeEventListener("transitionend", settle);
      stack();
    };
    leaf.addEventListener("transitionend", settle);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) stack();
  }

  function next() { if (flipped < leafCount) turn(leaves[flipped], true); }
  function prev() { if (flipped > 0) turn(leaves[flipped - 1], false); }

  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);

  container.tabIndex = 0;
  container.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
  });

  // Swipe on touch screens
  let startX = null;
  book.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") startX = e.clientX; });
  book.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) { dx < 0 ? next() : prev(); }
  });

  stack();
  render();
}
