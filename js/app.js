import { CHAPTERS, PUSTIKA_LETTER, PUSTIKA_PORTRAIT, STRENGTH_JAR_QUOTES } from "../data/chapters.js";
import { sanctuaryAudio } from "./audio.js";
import { SkySanctuaryScene } from "./scene3d.js";

const STORAGE_KEY = "pustika_sanctuary_v1";

const state = {
  lit: new Set(),
  doneActivities: new Set(),
  lastQuote: "",
  skyTheme: "sunset",
};

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    (raw.lit || []).forEach((id) => state.lit.add(id));
    (raw.doneActivities || []).forEach((a) => state.doneActivities.add(a));
  } catch {
    // ignore storage errors
  }
}

function saveState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      lit: Array.from(state.lit),
      doneActivities: Array.from(state.doneActivities),
    })
  );
}

const el = {
  welcome: document.getElementById("welcome-overlay"),
  hud: document.getElementById("hud"),
  btnEnter: document.getElementById("btn-enter"),
  btnWelcomeMusic: document.getElementById("btn-welcome-music"),
  btnThings: document.getElementById("btn-things"),
  thingsMenu: document.getElementById("things-menu"),
  progressLabel: document.getElementById("progress-label"),
  progressFill: document.getElementById("progress-fill"),
  btnPose: document.getElementById("btn-pose"),
  posePopover: document.getElementById("pose-popover"),
  btnDance: document.getElementById("btn-dance"),
  btnHug: document.getElementById("btn-hug"),
  btnMusic: document.getElementById("btn-music"),
  btnMenu: document.getElementById("btn-menu"),
  btnMap: document.getElementById("btn-map"),
  btnPhoto: document.getElementById("btn-photo"),
  btnLetter: document.getElementById("btn-letter"),
  actionWrap: document.getElementById("action-cta-wrap"),
  btnContext: document.getElementById("btn-context-action"),
  contextLabel: document.getElementById("context-label"),
  modalBackdrop: document.getElementById("modal-backdrop"),
  modalCard: document.getElementById("modal-card"),
  skyOverlay: document.getElementById("sky-draw-overlay"),
  skyCanvas: document.getElementById("sky-draw-canvas"),
  btnSkyClear: document.getElementById("btn-sky-clear"),
  btnSkyDone: document.getElementById("btn-sky-done"),
  toast: document.getElementById("toast"),
};

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.toast.classList.add("hidden"), 2800);
}

function updateProgressUI() {
  const count = state.lit.size;
  el.progressLabel.textContent = `${count} of ${CHAPTERS.length}`;
  el.progressFill.style.width = `${(count / CHAPTERS.length) * 100}%`;
  ["fire", "boat", "sky"].forEach((act) => {
    const badge = document.getElementById(`done-${act}`);
    if (badge) badge.classList.toggle("hidden", !state.doneActivities.has(act));
  });
}

function openModal(htmlContent) {
  el.modalCard.innerHTML = htmlContent;
  el.modalBackdrop.classList.remove("hidden");
  const closeBtn = el.modalCard.querySelector("[data-close-modal]");
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
}

function closeModal() {
  el.modalBackdrop.classList.add("hidden");
}

function openChapterModal(chapter) {
  const wasNew = !state.lit.has(chapter.id);
  state.lit.add(chapter.id);
  state.lastQuote = chapter.quote;
  saveState();
  scene.markChapterLit(chapter.id);
  updateProgressUI();

  if (chapter.propType === "gong") {
    sanctuaryAudio.playGong();
  } else {
    sanctuaryAudio.playChime();
  }

  openModal(`
    <div class="modal-header">
      <div>
        <div class="eyebrow">${chapter.shortLabel} · ${chapter.subtitle}</div>
        <h3>${chapter.title}</h3>
      </div>
      <button class="close-btn" data-close-modal>✕</button>
    </div>
    <div class="chapter-layout">
      <img class="chapter-art" src="${chapter.image}" alt="${chapter.title}" />
      <div>
        <blockquote class="chapter-quote">"${chapter.quote}"</blockquote>
        <p class="chapter-note">${chapter.note}</p>
        <div class="affirmation-chip">✨ ${chapter.affirmation}</div>
        <div style="margin-top: 20px; display:flex; gap:10px; flex-wrap:wrap;">
          <button id="btn-keep-exploring" class="btn-primary">Keep Exploring</button>
          ${
            chapter.id < CHAPTERS.length
              ? `<button id="btn-next-chapter" class="btn-ghost">Walk to Chapter ${chapter.id + 1} →</button>`
              : `<button id="btn-open-final-letter" class="btn-ghost">💌 Read Your 2027 Letter</button>`
          }
        </div>
      </div>
    </div>
  `);

  document.getElementById("btn-keep-exploring")?.addEventListener("click", closeModal);
  document.getElementById("btn-next-chapter")?.addEventListener("click", () => {
    closeModal();
    scene.walkToChapter(chapter.id + 1, ( ) => {
      const nextCh = CHAPTERS.find((c) => c.id === chapter.id + 1);
      if (nextCh) openChapterModal(nextCh);
    });
  });
  document.getElementById("btn-open-final-letter")?.addEventListener("click", openLetterModal);

  if (wasNew && state.lit.size === CHAPTERS.length) {
    showToast("🌟 All 12 chapters lit! Your 2027 dawn is shining bright, Pustika!");
  }
}

function openMapModal() {
  const cardsHtml = CHAPTERS.map((ch) => {
    const isLit = state.lit.has(ch.id);
    return `
      <button class="map-item ${isLit ? "lit" : ""}" data-map-ch="${ch.id}">
        <img class="map-thumb" src="${ch.image}" alt="${ch.title}" />
        <div>
          <div style="font-size:0.78rem; color:${isLit ? "#ffd485" : "#dbc8dd"}; font-weight:700;">
            ${ch.shortLabel} ${isLit ? "✓ Lit" : "· Unvisited"}
          </div>
          <div style="font-size:0.86rem; font-weight:600;">${ch.title.replace(/^Chapter \d+:\s*/, "")}</div>
        </div>
      </button>
    `;
  }).join("");

  openModal(`
    <div class="modal-header">
      <div>
        <div class="eyebrow">SKY SANCTUARY MAP</div>
        <h3>All 12 Chapters (${state.lit.size}/12 Lit)</h3>
      </div>
      <button class="close-btn" data-close-modal>✕</button>
    </div>
    <p style="color:#dbc8dd; font-size:0.9rem; margin-bottom:14px;">
      Tap any chapter below and Pustika &amp; her cat will walk straight to that archway.
    </p>
    <div class="map-grid">${cardsHtml}</div>
  `);

  el.modalCard.querySelectorAll("[data-map-ch]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.getAttribute("data-map-ch"));
      closeModal();
      const ch = CHAPTERS.find((c) => c.id === id);
      scene.walkToChapter(id, () => ch && openChapterModal(ch));
    });
  });
}

function openFireRitualModal() {
  state.doneActivities.add("fire");
  saveState();
  updateProgressUI();

  openModal(`
    <div class="modal-header">
      <div>
        <div class="eyebrow">CAMPFIRE RITUAL</div>
        <h3>Release What Was Heavy</h3>
      </div>
      <button class="close-btn" data-close-modal>✕</button>
    </div>
    <p style="color:#dbc8dd; font-size:0.94rem; line-height:1.6;">
      Write down any hurtful memory, self-doubt, or weight from the past you are done carrying into 2027.
      Nothing is saved anywhere—when you press <strong>Let Go into Embers</strong>, watch it rise into the sky and fade.
    </p>
    <textarea id="fire-input" class="fire-textarea" placeholder="e.g. I am letting go of blaming myself for someone else's inability to show up..."></textarea>
    <div id="fire-released-msg" class="hidden" style="padding:14px; border-radius:14px; background:rgba(255,212,133,0.12); border:1px solid rgba(255,212,133,0.35); margin-bottom:14px;">
      ✨ Released into the clouds. You are lighter already, Pustika.
    </div>
    <div style="display:flex; gap:10px; flex-wrap:wrap;">
      <button id="btn-burn-thought" class="btn-primary">🔥 Let Go into Embers</button>
      <button id="btn-stand-up" class="btn-ghost">Keep Exploring</button>
    </div>
  `);

  document.getElementById("btn-burn-thought")?.addEventListener("click", () => {
    const input = document.getElementById("fire-input");
    input.value = "";
    document.getElementById("fire-released-msg")?.classList.remove("hidden");
    scene.spawnFireEmbers(34);
    sanctuaryAudio.playChime();
    showToast("🔥 Turned into golden embers above the clouds.");
  });
  document.getElementById("btn-stand-up")?.addEventListener("click", () => {
    scene.exitSpecialMode();
    closeModal();
  });
}

function openStrengthJarModal() {
  const pick = STRENGTH_JAR_QUOTES[Math.floor(Math.random() * STRENGTH_JAR_QUOTES.length)];
  state.lastQuote = pick;
  sanctuaryAudio.playChime();
  openModal(`
    <div class="modal-header">
      <div>
        <div class="eyebrow">DAILY STRENGTH JAR</div>
        <h3>A Reminder for Right Now</h3>
      </div>
      <button class="close-btn" data-close-modal>✕</button>
    </div>
    <blockquote class="chapter-quote" style="font-size:1.6rem;">"${pick}"</blockquote>
    <div style="display:flex; gap:10px; margin-top:18px;">
      <button id="btn-another-quote" class="btn-primary">✨ Pull Another Note</button>
      <button class="btn-ghost" data-close-modal>Close</button>
    </div>
  `);
  document.getElementById("btn-another-quote")?.addEventListener("click", openStrengthJarModal);
}

function openLetterModal() {
  sanctuaryAudio.playChime();
  const bodyHtml = PUSTIKA_LETTER.paragraphs
    .map((p) => `<p style="color:#ebdceb; line-height:1.75; margin-bottom:13px; font-size:0.97rem;">${p}</p>`)
    .join("");

  openModal(`
    <div class="modal-header">
      <div style="display:flex; align-items:center; gap:14px;">
        <img src="${PUSTIKA_PORTRAIT}" alt="Pustika" style="width:62px; height:62px; border-radius:50%; object-fit:cover; border:2px solid #ffd485;" />
        <div>
          <div class="eyebrow">KEEPSAKE LETTER</div>
          <h3>${PUSTIKA_LETTER.title}</h3>
        </div>
      </div>
      <button class="close-btn" data-close-modal>✕</button>
    </div>
    <p style="font-family:'Cormorant Garamond',serif; font-size:1.35rem; color:#ffd485; margin-bottom:12px;">
      ${PUSTIKA_LETTER.salutation}
    </p>
    ${bodyHtml}
    <p style="font-family:'Caveat',cursive; font-size:1.7rem; color:#ff9ebb; margin-top:16px;">
      ${PUSTIKA_LETTER.signoff}
    </p>
  `);
}

function openMenuModal() {
  openModal(`
    <div class="modal-header">
      <div>
        <div class="eyebrow">SANCTUARY SETTINGS</div>
        <h3>Menu</h3>
      </div>
      <button class="close-btn" data-close-modal>✕</button>
    </div>
    <div style="display:grid; gap:14px;">
      <div>
        <div style="font-weight:700; margin-bottom:6px;">Sky Mood</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn-ghost" data-theme="sunset">🌅 Sunset Rose</button>
          <button class="btn-ghost" data-theme="starlight">🌌 Starlight Night</button>
          <button class="btn-ghost" data-theme="dawn">☀️ Golden Dawn</button>
        </div>
      </div>
      <div>
        <div style="font-weight:700; margin-bottom:6px;">Ambient Volume</div>
        <input id="vol-slider" type="range" min="0" max="1" step="0.05" value="${sanctuaryAudio.volume}" style="width:220px;" />
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button id="btn-menu-letter" class="btn-primary">💌 Read Letter for Pustika</button>
        <button id="btn-menu-replay" class="btn-ghost">↺ Replay Welcome</button>
      </div>
    </div>
  `);

  el.modalCard.querySelectorAll("[data-theme]").forEach((b) => {
    b.addEventListener("click", () => {
      const t = b.getAttribute("data-theme");
      state.skyTheme = t;
      scene.setSkyTheme(t);
      showToast(`Sky changed to ${b.textContent}`);
    });
  });
  document.getElementById("vol-slider")?.addEventListener("input", (e) => {
    sanctuaryAudio.setVolume(e.target.value);
  });
  document.getElementById("btn-menu-letter")?.addEventListener("click", openLetterModal);
  document.getElementById("btn-menu-replay")?.addEventListener("click", () => {
    closeModal();
    el.welcome.classList.remove("hidden");
    el.hud.classList.add("hidden");
  });
}

// Sky Draw Canvas Setup
function setupSkyDraw() {
  const ctx = el.skyCanvas.getContext("2d");
  let drawing = false;
  let lastPt = null;

  function resizeSky() {
    el.skyCanvas.width = window.innerWidth;
    el.skyCanvas.height = window.innerHeight;
  }
  resizeSky();
  window.addEventListener("resize", resizeSky);

  function drawAt(x, y) {
    if (!lastPt) lastPt = { x, y };
    ctx.strokeStyle = "rgba(255, 224, 150, 0.9)";
    ctx.shadowColor = "#ff9ebb";
    ctx.shadowBlur = 14;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(lastPt.x, lastPt.y);
    ctx.lineTo(x, y);
    ctx.stroke();

    // Occasional star sparkle
    if (Math.random() < 0.25) {
      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.arc(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 18, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    lastPt = { x, y };
  }

  el.skyCanvas.addEventListener("pointerdown", (e) => {
    drawing = true;
    lastPt = { x: e.clientX, y: e.clientY };
    drawAt(e.clientX, e.clientY);
  });
  el.skyCanvas.addEventListener("pointermove", (e) => {
    if (drawing) drawAt(e.clientX, e.clientY);
  });
  window.addEventListener("pointerup", () => {
    drawing = false;
    lastPt = null;
  });

  el.btnSkyClear.addEventListener("click", () => {
    ctx.clearRect(0, 0, el.skyCanvas.width, el.skyCanvas.height);
  });
  el.btnSkyDone.addEventListener("click", () => {
    el.skyOverlay.classList.add("hidden");
    el.hud.classList.remove("hidden");
    scene.exitSpecialMode();
  });
}

// Initialize Scene & Wire Events
loadState();
const scene = new SkySanctuaryScene(document.getElementById("scene-canvas"), {
  onInteractTargetChange: (target) => {
    if (!target) {
      el.actionWrap.classList.add("hidden");
    } else {
      el.contextLabel.textContent = `${target.verb}: ${target.label}`;
      el.actionWrap.classList.remove("hidden");
    }
  },
  onChapterActivate: (ch) => openChapterModal(ch),
  onActivityActivate: (kind) => {
    if (kind === "fire") openFireRitualModal();
    if (kind === "boat") {
      scene.goSailClouds(() => {
        state.doneActivities.add("boat");
        saveState();
        updateProgressUI();
        sanctuaryAudio.playChime();
        showToast("⛵ Sailing above the clouds! Press E or click plaza to return.");
      });
    }
  },
});

state.lit.forEach((id) => scene.markChapterLit(id));
updateProgressUI();
setupSkyDraw();

function toggleMusicUI() {
  const on = sanctuaryAudio.toggleMusic();
  el.btnMusic.textContent = on ? "🎵 Music On" : "🎵 Music Off";
  el.btnWelcomeMusic.textContent = on ? "🎵 Music Playing" : "🎵 Play Ambient Music";
}

el.btnEnter.addEventListener("click", () => {
  el.welcome.classList.add("hidden");
  el.hud.classList.remove("hidden");
  sanctuaryAudio.playChime();
});
el.btnWelcomeMusic.addEventListener("click", toggleMusicUI);
el.btnMusic.addEventListener("click", toggleMusicUI);

el.btnThings.addEventListener("click", () => {
  el.thingsMenu.classList.toggle("hidden");
});

document.getElementById("act-fire").addEventListener("click", () => {
  el.thingsMenu.classList.add("hidden");
  scene.goSitByFire(() => openFireRitualModal());
});
document.getElementById("act-boat").addEventListener("click", () => {
  el.thingsMenu.classList.add("hidden");
  scene.goSailClouds(() => {
    state.doneActivities.add("boat");
    saveState();
    updateProgressUI();
    sanctuaryAudio.playChime();
    showToast("⛵ Sailing peacefully above the clouds. Drag to look around!");
  });
});
document.getElementById("act-sky").addEventListener("click", () => {
  el.thingsMenu.classList.add("hidden");
  state.doneActivities.add("sky");
  saveState();
  updateProgressUI();
  el.hud.classList.add("hidden");
  el.skyOverlay.classList.remove("hidden");
  scene.enterSkyDrawMode();
});
document.getElementById("act-jar").addEventListener("click", () => {
  el.thingsMenu.classList.add("hidden");
  openStrengthJarModal();
});

el.btnPose.addEventListener("click", () => el.posePopover.classList.toggle("hidden"));
el.btnDance.addEventListener("click", () => {
  el.posePopover.classList.add("hidden");
  scene.triggerCelebration("dance");
  sanctuaryAudio.playChime();
});
el.btnHug.addEventListener("click", () => {
  el.posePopover.classList.add("hidden");
  scene.triggerCelebration("hug");
  sanctuaryAudio.playChime();
  showToast("🤗 Sending you the warmest virtual hug, Pustika.");
});

el.btnMap.addEventListener("click", openMapModal);
el.btnLetter.addEventListener("click", openLetterModal);
el.btnMenu.addEventListener("click", openMenuModal);

el.btnPhoto.addEventListener("click", () => {
  const dataUrl = scene.captureSnapshotDataUrl(state.lastQuote);
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = "pustika-sky-sanctuary-2027.png";
  a.click();
  showToast("📸 Postcard saved!");
});

el.btnContext.addEventListener("click", () => scene.triggerActiveTarget());
window.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "e" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
    scene.triggerActiveTarget();
  }
});
