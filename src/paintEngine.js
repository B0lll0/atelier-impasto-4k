/**
 * True 4K (3840x2160 & 2160x3840) Multi-Pass Physical Impasto Paint Renderer
 */

const imageCache = new Map();

export function loadImage(url) {
  if (imageCache.has(url)) return imageCache.get(url);
  const promise = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
  imageCache.set(url, promise);
  return promise;
}

function roundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawImpastoAceCard(ctx, W, H, centerYNorm) {
  const isPhone = H > W;
  const cardH = isPhone ? H * 0.44 : H * 0.62;
  const cardW = cardH * 0.715;
  const cx = W * 0.5;
  const cy = H * centerYNorm;
  const x = cx - cardW / 2;
  const y = cy - cardH / 2;
  const radius = cardW * 0.045;

  // 1. Cast shadow from raised impasto card slab onto canvas
  ctx.save();
  ctx.shadowColor = "rgba(3, 12, 26, 0.58)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetX = 9;
  ctx.shadowOffsetY = 12;
  roundedRectPath(ctx, x, y, cardW, cardH, radius);
  ctx.fillStyle = "#EAE1CC";
  ctx.fill();
  ctx.restore();

  // 2. Tactile impasto trowel texture inside the cream card
  ctx.save();
  roundedRectPath(ctx, x, y, cardW, cardH, radius);
  ctx.clip();

  const grad = ctx.createLinearGradient(x, y, x + cardW, y + cardH);
  grad.addColorStop(0, "#F3ECD9");
  grad.addColorStop(0.5, "#EAE1CC");
  grad.addColorStop(1, "#DFD4BC");
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, cardW, cardH);

  // Subtle palette-knife plaster ridges across the card
  for (let i = 0; i < 46; i++) {
    const sx = x + ((i * 73) % 100) * 0.01 * cardW;
    const sy = y + ((i * 41) % 100) * 0.01 * cardH;
    const len = cardW * (0.18 + ((i * 19) % 25) * 0.01);
    const ang = (((i * 29) % 40) - 20) * (Math.PI / 180);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    ctx.strokeStyle = i % 2 === 0 ? "rgba(255, 255, 255, 0.42)" : "rgba(165, 150, 122, 0.24)";
    ctx.lineWidth = 3 + (i % 5);
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.lineTo(len / 2, 0);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 3. Raised impasto paint rim around card border
  ctx.save();
  roundedRectPath(ctx, x, y, cardW, cardH, radius);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(255, 253, 245, 0.72)";
  ctx.stroke();
  ctx.restore();

  // 4. Hand-painted crimson "A" + Heart corner pips
  const pipSize = Math.round(cardW * 0.105);
  const padX = cardW * 0.095;
  const padY = cardH * 0.085;

  const drawCornerPip = (px, py, flip) => {
    ctx.save();
    ctx.translate(px, py);
    if (flip) ctx.rotate(Math.PI);
    ctx.fillStyle = "#BF2222";
    ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.font = `700 ${pipSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("A", 0, 0);
    ctx.font = `${Math.round(pipSize * 0.85)}px serif`;
    ctx.fillText("♥", 0, pipSize * 0.92);
    ctx.restore();
  };

  drawCornerPip(x + padX, y + padY, false);
  drawCornerPip(x + cardW - padX, y + cardH - padY, true);

  // Subtle center painted red heart motif
  ctx.save();
  ctx.fillStyle = "rgba(196, 32, 32, 0.88)";
  ctx.font = `${Math.round(cardW * 0.22)}px serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("♥", cx, cy);
  ctx.restore();
}

export async function renderImpasto4K(canvas, state) {
  const isPhone = state.aspect === "phone";
  const W = isPhone ? 2160 : 3840;
  const H = isPhone ? 3840 : 2160;

  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }

  const ctx = canvas.getContext("2d");
  const bgUrl = isPhone ? state.canvasObj.phoneUrl : state.canvasObj.laptopUrl;
  const bgImg = await loadImage(bgUrl);

  // 1. Draw full-resolution 4K quilted impasto substrate
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(bgImg, 0, 0, W, H);

  // 2. Optional painted Ace of Hearts playing card
  if (state.showCard) {
    drawImpastoAceCard(ctx, W, H, state.yPct / 100);
  }

  // 3. Prepare multi-line quote text
  const rawText = (state.text || "").trim();
  if (!rawText) return;

  const lines = rawText
    .split("\n")
    .map((l) => (state.brushObj.uppercase ? l.toUpperCase() : l))
    .filter((l) => l.length > 0);
  if (lines.length === 0) return;

  // Compute exact font size so widest line matches state.scalePct% of 4K screen width
  const targetBlockWidth = W * (state.scalePct / 100);
  const testSize = 200;
  ctx.font = `${state.brushObj.weight} ${testSize}px ${state.brushObj.family}`;
  let maxMeasured = 1;
  for (const line of lines) {
    const m = ctx.measureText(line).width;
    if (m > maxMeasured) maxMeasured = m;
  }
  const fontSize = Math.max(42, Math.min(540, Math.round((testSize * targetBlockWidth) / maxMeasured)));
  const lineHeight = fontSize * (state.leadingPct / 100);

  const cx = W * 0.5;
  const cy = H * (state.yPct / 100);
  const totalH = (lines.length - 1) * lineHeight;
  const startY = cy - totalH / 2;

  const relief = state.impastoPct / 100; // 0.2 .. 1.0
  const pig = state.pigmentObj;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${state.brushObj.weight} ${fontSize}px ${state.brushObj.family}`;

  // Pass A: Optional Pop-Art Triad Underpaint (Cadmium Red + Yellow Ochre streaks behind Cobalt!)
  if (pig.triad) {
    ctx.save();
    ctx.fillStyle = "#C92424";
    lines.forEach((line, idx) => {
      ctx.fillText(line, cx - fontSize * 0.032, startY + idx * lineHeight + fontSize * 0.024);
    });
    ctx.fillStyle = "#E6A81E";
    lines.forEach((line, idx) => {
      ctx.fillText(line, cx + fontSize * 0.034, startY + idx * lineHeight - fontSize * 0.018);
    });
    ctx.restore();
  }

  // Pass B: Directional Raking Cast Shadow onto Canvas (+X, +Y)
  ctx.save();
  ctx.fillStyle = pig.fill;
  ctx.shadowColor = pig.shadow;
  ctx.shadowBlur = Math.round(8 + 18 * relief);
  ctx.shadowOffsetX = Math.round(4 + 7 * relief);
  ctx.shadowOffsetY = Math.round(5 + 9 * relief);
  lines.forEach((line, idx) => {
    ctx.fillText(line, cx, startY + idx * lineHeight);
  });
  ctx.restore();

  // Pass C: Multi-Bristle Loaded Paint Body
  const bristleOffsets = [
    [-1.6 * relief, -0.8 * relief],
    [1.5 * relief, 1.1 * relief],
    [0, 0],
  ];
  ctx.save();
  ctx.fillStyle = pig.fill;
  for (const [ox, oy] of bristleOffsets) {
    lines.forEach((line, idx) => {
      ctx.fillText(line, cx + ox, startY + idx * lineHeight + oy);
    });
  }
  ctx.restore();

  // Pass D: Top-Left 3D Impasto Specular Ridge & Internal Bristle Grooves
  // Uses an offscreen layer clipped strictly to the painted letter silhouettes
  const off = document.createElement("canvas");
  off.width = W;
  off.height = H;
  const octx = off.getContext("2d");
  octx.textAlign = "center";
  octx.textBaseline = "middle";
  octx.font = `${state.brushObj.weight} ${fontSize}px ${state.brushObj.family}`;

  // Build top-left rim ridge mask: draw highlight shifted (-dx, -dy) then erase shifted (+dx, +dy)
  const rimShift = Math.max(2, Math.round(fontSize * 0.018 * relief));
  octx.fillStyle = pig.highlight;
  lines.forEach((line, idx) => {
    octx.fillText(line, cx, startY + idx * lineHeight);
  });
  octx.globalCompositeOperation = "destination-out";
  lines.forEach((line, idx) => {
    octx.fillText(line, cx + rimShift, startY + idx * lineHeight + rimShift);
  });

  // Composite specular impasto ridge onto main 4K canvas
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.45 * relief;
  ctx.drawImage(off, 0, 0);
  ctx.restore();

  // Pass E: Subtle internal bristle-hair grooves clipped inside the letters
  octx.globalCompositeOperation = "source-over";
  octx.clearRect(0, 0, W, H);
  octx.fillStyle = "#000";
  lines.forEach((line, idx) => {
    octx.fillText(line, cx, startY + idx * lineHeight);
  });
  octx.globalCompositeOperation = "source-in";
  octx.strokeStyle = pig.groove;
  const grooveStep = Math.max(6, Math.round(fontSize * 0.045));
  const boxTop = Math.max(0, startY - fontSize);
  const boxBot = Math.min(H, startY + totalH + fontSize);
  for (let y = boxTop; y <= boxBot; y += grooveStep) {
    octx.lineWidth = (y / grooveStep) % 2 === 0 ? 1.6 : 0.9;
    octx.beginPath();
    octx.moveTo(cx - targetBlockWidth * 0.65, y);
    octx.bezierCurveTo(
      cx - targetBlockWidth * 0.2,
      y - 3 * relief,
      cx + targetBlockWidth * 0.2,
      y + 3 * relief,
      cx + targetBlockWidth * 0.65,
      y
    );
    octx.stroke();
  }

  ctx.save();
  ctx.globalAlpha = 0.28 + 0.45 * relief;
  ctx.drawImage(off, 0, 0);
  ctx.restore();
}
