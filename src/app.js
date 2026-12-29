import { WALLPAPERS, BLANK_CANVASES, BRUSH_FONTS, PIGMENTS, QUOTE_PRESETS } from "./data.js";
import { renderImpasto4K } from "./paintEngine.js";

/* ---------------- Hero Stage & Live Device Previewer ---------------- */
let activeWall = WALLPAPERS[0];
let activeStageMode = "macbook";
let activeCategory = "all";
let customStageOverride = null; // Holds dataURL when user sends custom 4K creation to hardware stage

const stageTitleEl = document.getElementById("stage-title");
const stageResTagEl = document.getElementById("stage-res-tag");
const stageDlLaptop = document.getElementById("stage-dl-laptop");
const stageDlPhone = document.getElementById("stage-dl-phone");
const macbookImg = document.getElementById("macbook-img");
const iphoneImg = document.getElementById("iphone-img");
const loupeImg = document.getElementById("loupe-img");
const loupeContainer = document.getElementById("loupe-container");
const loupeLens = document.getElementById("loupe-lens");

const viewMacbook = document.getElementById("view-macbook");
const viewIphone = document.getElementById("view-iphone");
const viewLoupe = document.getElementById("view-loupe");

function updateStageUI() {
  if (customStageOverride) {
    stageTitleEl.textContent = customStageOverride.title;
    stageResTagEl.textContent = customStageOverride.isPhone ? "2160 × 3840 · CUSTOM 4K" : "3840 × 2160 · CUSTOM 4K";
    macbookImg.src = customStageOverride.url;
    iphoneImg.src = customStageOverride.url;
    loupeImg.src = customStageOverride.url;
    stageDlLaptop.href = customStageOverride.url;
    stageDlLaptop.download = customStageOverride.filename;
    stageDlLaptop.textContent = `Download Custom 4K (${customStageOverride.isPhone ? "Phone" : "Laptop"})`;
    stageDlPhone.classList.add("hidden");
  } else {
    stageTitleEl.textContent = activeWall.title;
    const showingPhone = activeStageMode === "iphone" && activeWall.phoneUrl;
    stageResTagEl.textContent = showingPhone ? "2160 × 3840 · 4K UHD" : "3840 × 2160 · 4K UHD";

    macbookImg.src = activeWall.laptopUrl;
    loupeImg.src = activeWall.laptopUrl;
    iphoneImg.src = activeWall.phoneUrl || activeWall.laptopUrl;

    stageDlLaptop.href = activeWall.laptopUrl;
    stageDlLaptop.download = activeWall.laptopUrl.split("/").pop();
    stageDlLaptop.textContent = "Download Laptop 4K";

    if (activeWall.phoneUrl) {
      stageDlPhone.classList.remove("hidden");
      stageDlPhone.href = activeWall.phoneUrl;
      stageDlPhone.download = activeWall.phoneUrl.split("/").pop();
    } else {
      stageDlPhone.classList.add("hidden");
    }
  }

  viewMacbook.classList.toggle("hidden", activeStageMode !== "macbook");
  viewIphone.classList.toggle("hidden", activeStageMode !== "iphone");
  viewLoupe.classList.toggle("hidden", activeStageMode !== "loupe");

  document.querySelectorAll("[data-stage-mode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.stageMode === activeStageMode);
  });

  document.querySelectorAll(".strip-item").forEach((btn) => {
    btn.classList.toggle("active", !customStageOverride && btn.dataset.wallId === activeWall.id);
  });
}

function selectWallpaperForStage(wallId, preferredMode = null, scrollToStage = false) {
  const found = WALLPAPERS.find((w) => w.id === wallId);
  if (!found) return;
  customStageOverride = null;
  activeWall = found;
  if (preferredMode) activeStageMode = preferredMode;
  if (activeStageMode === "iphone" && !found.phoneUrl) {
    activeStageMode = "macbook";
  }
  updateStageUI();
  if (scrollToStage) {
    document.getElementById("stage-section").scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

document.querySelectorAll("[data-stage-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeStageMode = btn.dataset.stageMode;
    updateStageUI();
  });
});

/* 1:1 4K Macro Magnifier Loupe */
loupeContainer.addEventListener("mousemove", (e) => {
  const rect = loupeContainer.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const xPct = Math.max(0, Math.min(1, x / rect.width));
  const yPct = Math.max(0, Math.min(1, y / rect.height));

  loupeLens.classList.remove("hidden");
  loupeLens.style.left = `${x}px`;
  loupeLens.style.top = `${y}px`;
  loupeLens.style.backgroundImage = `url("${loupeImg.src}")`;
  // True 1:1 3840x2160 native pixel zoom
  loupeLens.style.backgroundSize = "3840px 2160px";
  const bgX = xPct * 3840 - 115;
  const bgY = yPct * 2160 - 115;
  loupeLens.style.backgroundPosition = `${-bgX}px ${-bgY}px`;
});

loupeContainer.addEventListener("mouseleave", () => {
  loupeLens.classList.add("hidden");
});

/* Render Quick Thumbnail Strip */
function renderStageStrip() {
  const strip = document.getElementById("stage-strip");
  strip.innerHTML = WALLPAPERS.map(
    (w) => `
      <button class="strip-item ${w.id === activeWall.id ? "active" : ""}" data-wall-id="${w.id}" type="button" title="${w.title}">
        <img src="${w.laptopThumb}" alt="${w.title}" loading="lazy" />
      </button>
    `
  ).join("");

  strip.querySelectorAll(".strip-item").forEach((btn) => {
    btn.addEventListener("click", () => selectWallpaperForStage(btn.dataset.wallId));
  });
}

/* ---------------- Curated 4K Collection Grid ---------------- */
function renderGrid() {
  const grid = document.getElementById("wallpaper-grid");
  const filtered = activeCategory === "all" ? WALLPAPERS : WALLPAPERS.filter((w) => w.category === activeCategory);

  grid.innerHTML = filtered
    .map(
      (w) => `
      <article class="wall-card">
        <div class="wall-thumb-wrap" data-preview-id="${w.id}" title="Click to preview on MacBook / iPhone">
          <img src="${w.laptopThumb}" alt="${w.title}" loading="lazy" />
          <div class="wall-badges">
            <span class="wall-tag">${w.tag}</span>
            <span class="wall-tag">${w.phoneUrl ? "LAPTOP + PHONE" : "LAPTOP 16:9"}</span>
          </div>
        </div>
        <div class="wall-body">
          <div>
            <div class="wall-title-row">
              <h3>${w.title}</h3>
            </div>
            <p class="wall-desc">${w.description}</p>
          </div>
          <div class="wall-actions">
            <button class="btn btn-sm btn-ghost" data-preview-id="${w.id}" type="button">
              Live Preview ↑
            </button>
            <a class="btn btn-sm btn-gold" href="${w.laptopUrl}" download>
              Laptop 4K
            </a>
            ${
              w.phoneUrl
                ? `<a class="btn btn-sm btn-secondary" href="${w.phoneUrl}" download>Phone 4K</a>`
                : ""
            }
          </div>
        </div>
      </article>
    `
    )
    .join("");

  grid.querySelectorAll("[data-preview-id]").forEach((el) => {
    el.addEventListener("click", () => {
      selectWallpaperForStage(el.dataset.previewId, "macbook", true);
    });
  });
}

document.querySelectorAll("#category-filters .pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeCategory = btn.dataset.cat;
    document.querySelectorAll("#category-filters .pill").forEach((b) => b.classList.toggle("active", b === btn));
    renderGrid();
  });
});

/* ---------------- Custom 4K Impasto Quote Maker ---------------- */
const studioCanvas = document.getElementById("studio-canvas");
const safeGuideEl = document.getElementById("safe-guide-overlay");
const studioStatusText = document.getElementById("studio-status-text");
const quoteInput = document.getElementById("quote-input");
const toggleAceCard = document.getElementById("toggle-ace-card");
const toggleSafeGuide = document.getElementById("toggle-safe-guide");

const sliderScale = document.getElementById("slider-scale");
const sliderY = document.getElementById("slider-y");
const sliderImpasto = document.getElementById("slider-impasto");
const sliderLeading = document.getElementById("slider-leading");

const studioState = {
  aspect: "laptop", // 'laptop' | 'phone'
  canvasObj: BLANK_CANVASES[0],
  brushObj: BRUSH_FONTS[0],
  pigmentObj: PIGMENTS[0],
  text: "No Risk\nNo Porsche",
  showCard: false,
  scalePct: 38,
  yPct: 50,
  impastoPct: 75,
  leadingPct: 118,
  showGuide: true,
};

let renderQueued = false;
function scheduleStudioRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(async () => {
    renderQueued = false;
    studioStatusText.textContent =
      studioState.aspect === "phone"
        ? "RENDERING 2160 × 3840 NATIVE 4K BUFFER..."
        : "RENDERING 3840 × 2160 NATIVE 4K BUFFER...";
    await renderImpasto4K(studioCanvas, studioState);
    studioStatusText.textContent =
      studioState.aspect === "phone"
        ? "LIVE 2160 × 3840 NATIVE 4K BUFFER READY"
        : "LIVE 3840 × 2160 NATIVE 4K BUFFER READY";
    updateSafeGuideOverlay();
  });
}

function updateSafeGuideOverlay() {
  if (!studioState.showGuide) {
    safeGuideEl.innerHTML = "";
    return;
  }
  const rect = studioCanvas.getBoundingClientRect();
  const parentRect = document.getElementById("studio-canvas-frame").getBoundingClientRect();
  const left = rect.left - parentRect.left;
  const top = rect.top - parentRect.top;

  if (studioState.aspect === "phone") {
    safeGuideEl.innerHTML = `
      <div style="position:absolute; left:${left}px; top:${top}px; width:${rect.width}px; height:${rect.height}px; border-radius:11px; overflow:hidden;">
        <div style="position:absolute; top:7%; left:0; right:0; text-align:center; color:rgba(255,255,255,0.5); text-shadow:0 2px 10px rgba(0,0,0,0.65); font-weight:700;">
          <div style="font-size:0.7rem;">LOCK-SCREEN CLOCK ZONE</div>
          <div style="font-size:2.4rem; line-height:1;">21:44</div>
        </div>
        <div style="position:absolute; top:32%; left:8%; right:8%; border-top:1px dashed rgba(229,207,166,0.45);"></div>
      </div>
    `;
  } else {
    safeGuideEl.innerHTML = `
      <div style="position:absolute; left:${left}px; top:${top}px; width:${rect.width}px; height:${rect.height}px; border-radius:11px; overflow:hidden;">
        <div style="position:absolute; top:0; left:0; right:0; height:4%; background:rgba(0,0,0,0.28); border-bottom:1px dashed rgba(229,207,166,0.35); display:flex; align-items:center; justify-content:center; font-size:0.6rem; color:rgba(229,207,166,0.8); font-family:'JetBrains Mono',monospace;">MENU BAR SAFE ZONE</div>
        <div style="position:absolute; bottom:2.5%; left:50%; transform:translateX(-50%); width:34%; height:7%; border:1px dashed rgba(229,207,166,0.45); border-radius:8px; background:rgba(0,0,0,0.22); display:flex; align-items:center; justify-content:center; font-size:0.6rem; color:rgba(229,207,166,0.8); font-family:'JetBrains Mono',monospace;">OS DOCK / TASKBAR ZONE</div>
      </div>
    `;
  }
}

window.addEventListener("resize", updateSafeGuideOverlay);

function initStudioControls() {
  // Canvas Swatches
  const swatchWrap = document.getElementById("canvas-swatches");
  swatchWrap.innerHTML = BLANK_CANVASES.map(
    (c) => `
      <button class="canvas-swatch ${c.id === studioState.canvasObj.id ? "active" : ""}" data-canvas-id="${c.id}" type="button">
        <img class="canvas-swatch-thumb" src="${c.thumb}" alt="${c.name}" />
        <span>${c.name}</span>
      </button>
    `
  ).join("");

  swatchWrap.querySelectorAll(".canvas-swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = BLANK_CANVASES.find((x) => x.id === btn.dataset.canvasId);
      if (!c) return;
      studioState.canvasObj = c;
      studioState.showCard = c.defaultCard;
      toggleAceCard.checked = c.defaultCard;
      const defPig = PIGMENTS.find((p) => p.id === c.defaultPigment);
      if (defPig) studioState.pigmentObj = defPig;
      syncStudioControlHighlights();
      scheduleStudioRender();
    });
  });

  // Brush Pills
  const brushWrap = document.getElementById("brush-pills");
  brushWrap.innerHTML = BRUSH_FONTS.map(
    (b) => `
      <button class="chip ${b.id === studioState.brushObj.id ? "active" : ""}" data-brush-id="${b.id}" type="button">
        ${b.label}
      </button>
    `
  ).join("");

  brushWrap.querySelectorAll("[data-brush-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const b = BRUSH_FONTS.find((x) => x.id === btn.dataset.brushId);
      if (!b) return;
      studioState.brushObj = b;
      syncStudioControlHighlights();
      scheduleStudioRender();
    });
  });

  // Pigments
  const pigWrap = document.getElementById("pigment-row");
  pigWrap.innerHTML = PIGMENTS.map(
    (p) => `
      <button
        class="pigment-btn ${p.id === studioState.pigmentObj.id ? "active" : ""}"
        data-pigment-id="${p.id}"
        title="${p.name}"
        style="background:${p.swatch};"
        type="button"
      ></button>
    `
  ).join("");

  pigWrap.querySelectorAll("[data-pigment-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PIGMENTS.find((x) => x.id === btn.dataset.pigmentId);
      if (!p) return;
      studioState.pigmentObj = p;
      syncStudioControlHighlights();
      scheduleStudioRender();
    });
  });

  // Presets
  const presetWrap = document.getElementById("quote-presets");
  presetWrap.innerHTML = QUOTE_PRESETS.map(
    (pr, idx) => `<button class="chip" data-preset-idx="${idx}" type="button">${pr.label}</button>`
  ).join("");

  presetWrap.querySelectorAll("[data-preset-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pr = QUOTE_PRESETS[Number(btn.dataset.presetIdx)];
      if (!pr) return;
      studioState.text = pr.text;
      quoteInput.value = pr.text;
      studioState.canvasObj = BLANK_CANVASES.find((c) => c.id === pr.canvas) || studioState.canvasObj;
      studioState.pigmentObj = PIGMENTS.find((p) => p.id === pr.pigment) || studioState.pigmentObj;
      studioState.brushObj = BRUSH_FONTS.find((b) => b.id === pr.brush) || studioState.brushObj;
      studioState.showCard = pr.card;
      toggleAceCard.checked = pr.card;
      studioState.scalePct = studioState.aspect === "phone" ? Math.min(62, pr.scale + 16) : pr.scale;
      sliderScale.value = String(studioState.scalePct);
      document.getElementById("val-scale").textContent = `${studioState.scalePct}%`;
      syncStudioControlHighlights();
      scheduleStudioRender();
    });
  });

  // Aspect Toggle
  document.querySelectorAll("#studio-aspect-toggle .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextAspect = btn.dataset.aspect;
      if (nextAspect === studioState.aspect) return;
      studioState.aspect = nextAspect;
      if (nextAspect === "phone") {
        studioState.yPct = 55;
        studioState.scalePct = Math.min(64, studioState.scalePct + 14);
      } else {
        studioState.yPct = 50;
        studioState.scalePct = Math.max(22, studioState.scalePct - 14);
      }
      sliderY.value = String(studioState.yPct);
      sliderScale.value = String(studioState.scalePct);
      document.getElementById("val-y").textContent = `${studioState.yPct}%`;
      document.getElementById("val-scale").textContent = `${studioState.scalePct}%`;
      syncStudioControlHighlights();
      scheduleStudioRender();
    });
  });

  // Inputs & Sliders
  quoteInput.addEventListener("input", () => {
    studioState.text = quoteInput.value;
    scheduleStudioRender();
  });

  toggleAceCard.addEventListener("change", () => {
    studioState.showCard = toggleAceCard.checked;
    scheduleStudioRender();
  });

  toggleSafeGuide.addEventListener("change", () => {
    studioState.showGuide = toggleSafeGuide.checked;
    updateSafeGuideOverlay();
  });

  sliderScale.addEventListener("input", () => {
    studioState.scalePct = Number(sliderScale.value);
    document.getElementById("val-scale").textContent = `${studioState.scalePct}%`;
    scheduleStudioRender();
  });

  sliderY.addEventListener("input", () => {
    studioState.yPct = Number(sliderY.value);
    document.getElementById("val-y").textContent = `${studioState.yPct}%`;
    scheduleStudioRender();
  });

  sliderImpasto.addEventListener("input", () => {
    studioState.impastoPct = Number(sliderImpasto.value);
    document.getElementById("val-impasto").textContent = `${studioState.impastoPct}%`;
    scheduleStudioRender();
  });

  sliderLeading.addEventListener("input", () => {
    studioState.leadingPct = Number(sliderLeading.value);
    document.getElementById("val-leading").textContent = `${(studioState.leadingPct / 100).toFixed(2)}×`;
    scheduleStudioRender();
  });

  // Exports
  const triggerCanvasDownload = (mime, ext, quality) => {
    const slug =
      (studioState.text || "custom-impasto")
        .trim()
        .split(/\s+/)
        .slice(0, 4)
        .join("_")
        .replace(/[^a-zA-Z0-9_]/g, "") || "Custom_Impasto";
    const dimLabel = studioState.aspect === "phone" ? "Phone_4K_2160x3840" : "Laptop_4K_3840x2160";
    studioCanvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${slug}_${dimLabel}.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      },
      mime,
      quality
    );
  };

  document.getElementById("btn-export-jpg").addEventListener("click", () => {
    triggerCanvasDownload("image/jpeg", "jpg", 0.97);
  });

  document.getElementById("btn-export-png").addEventListener("click", () => {
    triggerCanvasDownload("image/png", "png");
  });

  document.getElementById("btn-send-stage").addEventListener("click", () => {
    studioCanvas.toBlob(
      (blob) => {
        if (!blob) return;
        if (customStageOverride && customStageOverride.url.startsWith("blob:")) {
          URL.revokeObjectURL(customStageOverride.url);
        }
        const url = URL.createObjectURL(blob);
        const isPhone = studioState.aspect === "phone";
        const firstLine = (studioState.text || "Custom Quote").split("\n")[0].slice(0, 32);
        customStageOverride = {
          title: `Custom: "${firstLine}"`,
          url,
          isPhone,
          filename: `Custom_Impasto_${isPhone ? "Phone_4K" : "Laptop_4K"}.jpg`,
        };
        activeStageMode = isPhone ? "iphone" : "macbook";
        updateStageUI();
        document.getElementById("stage-section").scrollIntoView({ behavior: "smooth", block: "start" });
      },
      "image/jpeg",
      0.97
    );
  });
}

function syncStudioControlHighlights() {
  document.querySelectorAll("#studio-aspect-toggle .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.aspect === studioState.aspect);
  });
  document.querySelectorAll(".canvas-swatch").forEach((b) => {
    b.classList.toggle("active", b.dataset.canvasId === studioState.canvasObj.id);
  });
  document.querySelectorAll("[data-brush-id]").forEach((b) => {
    b.classList.toggle("active", b.dataset.brushId === studioState.brushObj.id);
  });
  document.querySelectorAll("[data-pigment-id]").forEach((b) => {
    b.classList.toggle("active", b.dataset.pigmentId === studioState.pigmentObj.id);
  });
}

/* Boot */
renderStageStrip();
renderGrid();
updateStageUI();
initStudioControls();

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => scheduleStudioRender());
} else {
  scheduleStudioRender();
}
