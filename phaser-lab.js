(function () {
  const activityId = document.body.dataset.activityId;
  const activity = window.CC_ACTIVITIES[activityId];
  const objectsDB = window.CC_OBJECTS;
  if (!activity || !window.Phaser) return;

  // DOM refs
  const promptEl = document.getElementById("promptText");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");
  const stepPill = document.getElementById("stepPill");
  const toast = document.getElementById("toast");
  const hintBtn = document.getElementById("hintBtn");
  const hintBox = document.getElementById("hintBox");
  const resetBtn = document.getElementById("resetBtn");
  const resultCard = document.getElementById("resultCard");
  const resultObs = document.getElementById("resultObs");
  const resultSafety = document.getElementById("resultSafety");
  const boardEl = document.getElementById("board");
  const boardEmpty = document.getElementById("boardEmpty");
  if (boardEmpty) boardEmpty.style.display = "none";

  promptEl.innerHTML = `<strong>${activity.title}:</strong> ${activity.prompt}`;
  hintBox.textContent = activity.hint;
  resultObs.textContent = activity.observation;
  resultSafety.textContent = activity.safety;

  // Keep mobile keyboard CLOSED unless student explicitly taps the Keyboard button
  searchInput.setAttribute("inputmode", "none");
  const kbdBtn = document.createElement("button");
  kbdBtn.type = "button";
  kbdBtn.className = "kbd-btn";
  kbdBtn.textContent = "⌨ Type";
  kbdBtn.setAttribute("aria-label", "Open keyboard to type");
  searchInput.parentElement.appendChild(kbdBtn);
  searchInput.style.paddingRight = "68px";

  kbdBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isTyping = searchInput.getAttribute("inputmode") === "text";
    if (isTyping) {
      searchInput.setAttribute("inputmode", "none");
      kbdBtn.classList.remove("active");
      searchInput.blur();
    } else {
      searchInput.setAttribute("inputmode", "text");
      kbdBtn.classList.add("active");
      searchInput.focus();
      renderSearch(searchInput.value);
    }
  });

  // Web Audio API SFX (0 KB)
  let audioCtx = null;
  function playTone(type) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (type === "chime") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.36);
      } else if (type === "pop") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(460, now + 0.06);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === "spark") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.25);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.32);
      }
    } catch (_) {}
  }

  let toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
  }

  function vibrate(ms) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  // Activity state
  let state = {
    cleaned: false,
    holdingRibbon: false,
    gogglesOn: false,
    burned: false,
    hasLead: false,
    hasKI: false,
    hasZinc: false,
    hasAcid: false,
    touchedWarm: false,
    done: false
  };

  let sceneRef = null;
  let items = {}; // id -> Phaser Container

  function updateStepUI(delayResult = false) {
    if (state.done) {
      stepPill.textContent = "Reaction dekho! Observation aa raha hai...";
      stepPill.classList.add("done");
      if (delayResult) {
        setTimeout(() => {
          stepPill.textContent = "Complete! Neeche Observation & Safety padho.";
          resultCard.classList.add("show");
        }, 1200);
      } else {
        stepPill.textContent = "Complete! Neeche Observation & Safety padho.";
        resultCard.classList.add("show");
      }
      return;
    }
    stepPill.classList.remove("done");
    resultCard.classList.remove("show");

    const missing = activity.required.filter((r) => !items[r]);
    if (missing.length > 0) {
      stepPill.textContent = `Search karke ${missing.length} aur cheez lab table par laao`;
      return;
    }

    if (activityId === "activity-1-1") {
      if (!state.cleaned) stepPill.textContent = "Sandpaper ko Magnesium Ribbon par drag karo";
      else if (!state.holdingRibbon) stepPill.textContent = "Ab Pair of Tongs se saaf Ribbon ko pakdo!";
      else if (!state.burned) stepPill.textContent = "Ab Tongs + Ribbon ko Burner flame par le jaao!";
    } else if (activityId === "activity-1-2") {
      if (!state.hasLead) stepPill.textContent = "Lead Nitrate ko Test Tube par drag karo";
      else if (!state.hasKI) stepPill.textContent = "Ab Potassium Iodide ko Test Tube me daalo!";
    } else if (activityId === "activity-1-3") {
      if (!state.hasZinc) stepPill.textContent = "Zinc Granules ko Conical Flask me daalo";
      else if (!state.hasAcid) stepPill.textContent = "Ab Dilute Acid ko Conical Flask me daalo!";
      else if (!state.touchedWarm) stepPill.textContent = "Ab Conical Flask par tap karke garmi feel karo!";
    }
  }

  // Search dropdown
  function renderSearch(query) {
    const q = query.trim().toLowerCase();
    const list = Object.values(objectsDB).filter((obj) => {
      if (!q) return true;
      return (
        obj.label.toLowerCase().includes(q) ||
        obj.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
    if (list.length === 0) {
      searchResults.innerHTML = `<div style="padding:10px;font-size:12px;color:#64748b;">Kuch nahi mila. Try: ribbon, tongs, flask, acid</div>`;
    } else {
      searchResults.innerHTML = list
        .map(
          (obj) => `
          <button type="button" class="search-item" data-id="${obj.id}">
            ${obj.svg}
            <span>${obj.label}</span>
          </button>`
        )
        .join("");
    }
    searchResults.classList.add("open");
  }

  searchInput.addEventListener("focus", () => renderSearch(searchInput.value));
  searchInput.addEventListener("input", () => renderSearch(searchInput.value));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrap")) searchResults.classList.remove("open");
  });
  searchResults.addEventListener("click", (e) => {
    const btn = e.target.closest(".search-item");
    if (!btn) return;
    if (sceneRef) sceneRef.spawnItem(btn.dataset.id);
    searchInput.value = "";
    searchResults.classList.remove("open");
    searchInput.blur();
  });

  hintBtn.addEventListener("click", () => hintBox.classList.toggle("show"));
  resetBtn.addEventListener("click", () => {
    state = {
      cleaned: false,
      holdingRibbon: false,
      gogglesOn: false,
      burned: false,
      hasLead: false,
      hasKI: false,
      hasZinc: false,
      hasAcid: false,
      touchedWarm: false,
      done: false
    };
    items = {};
    hintBox.classList.remove("show");
    resultCard.classList.remove("show");
    if (sceneRef) sceneRef.scene.restart();
    updateStepUI();
    showToast("Lab table reset ho gaya!");
  });

  // --- PHASER 3 FULL CHEMISTRY LABORATORY SCENE ---
  class LabScene extends Phaser.Scene {
    constructor() {
      super("LabScene");
    }

    create() {
      sceneRef = this;
      items = {};
      const W = this.scale.width;
      const H = this.scale.height;
      this.tableTopY = Math.round(H * 0.67);
      this.studentX = Math.round(W * 0.5);
      this.studentY = this.tableTopY - 2;

      this.makeParticleTexture();
      this.drawLaboratory(W, H);
      this.buildStudent();

      // Auto-add the main bench apparatus for instant "wow" feel
      if (activityId === "activity-1-1") {
        this.spawnItem("burner", true);
      } else if (activityId === "activity-1-2") {
        this.spawnItem("test-tube", true);
      } else if (activityId === "activity-1-3") {
        this.spawnItem("conical-flask", true);
      }

      // Gentle ambient bubbles timer for 1.3 once acid is added
      this.bubbleTimer = this.time.addEvent({
        delay: 220,
        loop: true,
        callback: () => {
          if (activityId === "activity-1-3" && state.hasAcid && items["conical-flask"]) {
            const f = items["conical-flask"];
            this.burstParticles(f.x + Phaser.Math.Between(-16, 16), f.y + 8, 0xe0f2fe, 2, -65, 22, 650, 0.7);
          }
        }
      });

      // Ambient flame particles on burner
      this.flameTimer = this.time.addEvent({
        delay: 110,
        loop: true,
        callback: () => {
          if (items["burner"]) {
            const b = items["burner"];
            const color = state.burned ? 0xffffff : 0xfbbf24;
            this.burstParticles(b.x, b.y - 26, color, state.burned ? 4 : 2, -55, 18, 380, state.burned ? 1.15 : 0.75);
          }
        }
      });

      this.scale.on("resize", () => {
        if (this.scene.isActive()) this.scene.restart();
      });

      updateStepUI();
    }

    makeParticleTexture() {
      if (this.textures.exists("dot")) return;
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xffffff, 1);
      g.fillCircle(6, 6, 6);
      g.generateTexture("dot", 12, 12);
      g.destroy();
    }

    drawLaboratory(W, H) {
      const g = this.add.graphics();
      const tY = this.tableTopY;

      // Back wall (warm cream-blue chemistry lab wall)
      g.fillGradientStyle(0xe8f1f8, 0xe8f1f8, 0xf8fafc, 0xf8fafc, 1);
      g.fillRect(0, 0, W, tY);

      // Subtle lab wall tiles
      g.lineStyle(1, 0xdce6f0, 0.75);
      for (let x = 0; x < W; x += 48) g.lineBetween(x, 0, x, tY);
      for (let y = 0; y < tY; y += 40) g.lineBetween(0, y, W, y);

      // Left wooden shelf with reagent bottles
      const shelfW = Math.min(200, Math.round(W * 0.3));
      const shelfX = 16;
      const shelfY = Math.round(H * 0.25);
      g.fillStyle(0x94a3b8, 0.25);
      g.fillRoundedRect(shelfX + 4, shelfY + 6, shelfW, 12, 4);
      g.fillStyle(0x8b5a2b, 1);
      g.fillRoundedRect(shelfX, shelfY, shelfW, 12, 4);
      g.fillStyle(0x6d4520, 1);
      g.fillRect(shelfX + 14, shelfY + 12, 8, 16);
      g.fillRect(shelfX + shelfW - 22, shelfY + 12, 8, 16);

      // Colored bottles on the shelf
      const bottleColors = [0x0284c7, 0xdc2626, 0x16a34a, 0xd97706];
      const bottleCount = Math.max(2, Math.floor((shelfW - 20) / 36));
      for (let i = 0; i < bottleCount; i++) {
        const bx = shelfX + 18 + i * 36;
        g.fillStyle(bottleColors[i % bottleColors.length], 0.85);
        g.fillRoundedRect(bx, shelfY - 34, 22, 34, 5);
        g.fillStyle(0x475569, 1);
        g.fillRect(bx + 5, shelfY - 40, 12, 6);
        g.fillStyle(0xffffff, 0.88);
        g.fillRect(bx + 3, shelfY - 22, 16, 10);
      }

      // Framed Periodic Table poster on the right wall
      const pW = Math.min(180, Math.round(W * 0.26));
      const pH = Math.round(pW * 0.6);
      const pX = W - pW - 18;
      const pY = Math.round(H * 0.14);
      g.fillStyle(0xffffff, 1);
      g.lineStyle(3, 0x334155, 1);
      g.fillRoundedRect(pX, pY, pW, pH, 6);
      g.strokeRoundedRect(pX, pY, pW, pH, 6);

      this.add.text(pX + pW / 2, pY + 10, "PERIODIC TABLE", {
        fontSize: Math.max(8, Math.round(pW * 0.065)) + "px",
        fontStyle: "bold",
        color: "#1e293b",
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(0.5, 0.5);

      const cols = 9;
      const rows = 4;
      const cw = (pW - 18) / cols;
      const ch = (pH - 28) / rows;
      const elemColors = [0xfef08a, 0xbae6fd, 0xbbf7d0, 0xfecaca, 0xe9d5ff];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r === 0 && c > 0 && c < cols - 1) continue;
          g.fillStyle(elemColors[(r + c) % elemColors.length], 1);
          g.fillRect(pX + 9 + c * cw, pY + 20 + r * ch, cw - 2, ch - 2);
        }
      }

      // Foreground Lab Bench / Table
      // Table top surface (perspective strip)
      g.fillStyle(0x475569, 1);
      g.fillRect(0, tY - 12, W, 16);
      g.fillStyle(0x334155, 1);
      g.fillRect(0, tY + 4, W, 10);
      // Cabinet / lower bench front
      g.fillGradientStyle(0x1e293b, 0x1e293b, 0x0f172a, 0x0f172a, 1);
      g.fillRect(0, tY + 14, W, H - (tY + 14));
      // Subtle cabinet door lines
      g.lineStyle(2, 0x334155, 0.8);
      for (let x = W / 4; x < W; x += W / 4) {
        g.lineBetween(x, tY + 22, x, H - 10);
      }
      // Shine highlight along top edge of table
      g.lineStyle(2, 0x94a3b8, 0.65);
      g.lineBetween(0, tY - 12, W, tY - 12);
    }

    buildStudent() {
      const c = this.add.container(this.studentX, this.studentY);
      const s = this.scale.height < 520 ? 0.88 : 1.08;
      c.setScale(s);

      // Shoulders / white lab coat
      const body = this.add.graphics();
      body.fillStyle(0xffffff, 1);
      body.lineStyle(3, 0x0284c7, 1);
      body.fillRoundedRect(-54, -92, 108, 96, 26);
      body.strokeRoundedRect(-54, -92, 108, 96, 26);
      // Shirt V-neck inside coat
      body.fillStyle(0x0284c7, 1);
      body.fillTriangle(-16, -92, 16, -92, 0, -56);
      // Coat lapel lines
      body.lineStyle(2, 0x94a3b8, 1);
      body.lineBetween(0, -56, 0, 0);

      // Head
      const head = this.add.graphics();
      head.fillStyle(0xfed7aa, 1);
      head.lineStyle(3, 0x9a3412, 1);
      head.fillCircle(0, -126, 36);
      head.strokeCircle(0, -126, 36);
      // Hair
      head.fillStyle(0x1e293b, 1);
      head.beginPath();
      head.arc(0, -132, 37, Math.PI, Math.PI * 2);
      head.closePath();
      head.fillPath();

      // Eyes
      const leftEye = this.add.circle(-13, -124, 4, 0x0f172a);
      const rightEye = this.add.circle(13, -124, 4, 0x0f172a);

      // Smile
      const mouth = this.add.graphics();
      mouth.lineStyle(3, 0x9a3412, 1);
      mouth.beginPath();
      mouth.arc(0, -114, 10, 0.2, Math.PI - 0.2);
      mouth.strokePath();

      // Safety goggles overlay (hidden until worn)
      const goggles = this.add.graphics();
      goggles.fillStyle(0x7dd3fc, 0.72);
      goggles.lineStyle(3.5, 0x0284c7, 1);
      goggles.fillRoundedRect(-28, -135, 56, 20, 8);
      goggles.strokeRoundedRect(-28, -135, 56, 20, 8);
      goggles.lineStyle(3, 0x0f172a, 1);
      goggles.lineBetween(-35, -125, -28, -125);
      goggles.lineBetween(28, -125, 35, -125);
      goggles.setVisible(state.gogglesOn);

      // Status pill on coat
      const badge = this.add.text(0, -24, state.gogglesOn ? "✓ Goggles ON" : "No Goggles", {
        fontSize: "11px",
        fontStyle: "bold",
        color: state.gogglesOn ? "#166534" : "#475569",
        backgroundColor: state.gogglesOn ? "#dcfce7" : "#f1f5f9",
        padding: { x: 7, y: 3 },
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(0.5);

      c.add([body, head, leftEye, rightEye, mouth, goggles, badge]);
      c.setSize(120, 175);
      c.setInteractive(new Phaser.Geom.Rectangle(-60, -170, 120, 175), Phaser.Geom.Rectangle.Contains);

      // Idle breathing
      this.tweens.add({
        targets: c,
        y: this.studentY - 4,
        scaleY: s * 1.02,
        duration: 1800,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut"
      });

      // Blinking
      this.time.addEvent({
        delay: 3200,
        loop: true,
        callback: () => {
          this.tweens.add({
            targets: [leftEye, rightEye],
            scaleY: 0.1,
            duration: 90,
            yoyo: true
          });
        }
      });

      c.on("pointerdown", () => {
        if (items["safety-goggles"] && !state.gogglesOn) {
          this.putOnGoggles();
        } else if (!state.gogglesOn) {
          showToast("Search karke 'Safety Goggles' laao — phir student ko pehnaao!");
        }
      });

      this.student = { container: c, goggles, badge };
    }

    putOnGoggles() {
      if (state.gogglesOn) return;
      state.gogglesOn = true;
      this.student.goggles.setVisible(true);
      this.student.badge.setText("✓ Goggles ON");
      this.student.badge.setStyle({ color: "#166534", backgroundColor: "#dcfce7" });
      if (items["safety-goggles"]) {
        items["safety-goggles"].destroy();
        delete items["safety-goggles"];
      }
      this.reactStudent();
      playTone("chime");
      vibrate(20);
      showToast("Shabaash! Student ne safety goggles pehen liye — aankhein safe!");
    }

    reactStudent(stepBack = false) {
      const c = this.student.container;
      this.tweens.add({
        targets: c,
        y: this.studentY + (stepBack ? -12 : -6),
        x: this.studentX + (stepBack ? -14 : 6),
        duration: 240,
        yoyo: true,
        ease: "Quad.easeOut"
      });
    }

    drawItemGraphic(id) {
      const g = this.add.graphics();
      if (id === "burner") {
        g.fillStyle(0x475569, 1);
        g.fillRoundedRect(-24, 18, 48, 10, 4);
        g.fillStyle(0x94a3b8, 1);
        g.lineStyle(2, 0x334155, 1);
        g.fillRect(-7, -14, 14, 34);
        g.strokeRect(-7, -14, 14, 34);
        g.fillStyle(0xf97316, 1);
        g.fillCircle(0, -24, 11);
        g.fillStyle(0xfde047, 1);
        g.fillCircle(0, -21, 6);
      } else if (id === "magnesium-ribbon") {
        const col = state.cleaned ? 0xf8fafc : 0x64748b;
        g.lineStyle(9, col, 1);
        g.beginPath();
        g.moveTo(-26, 10);
        g.lineTo(-8, -10);
        g.lineTo(10, 8);
        g.lineTo(26, -12);
        g.strokePath();
      } else if (id === "sandpaper") {
        g.fillStyle(0xd97706, 1);
        g.lineStyle(3, 0x92400e, 1);
        g.fillRoundedRect(-26, -20, 52, 40, 6);
        g.strokeRoundedRect(-26, -20, 52, 40, 6);
        g.fillStyle(0xfef3c7, 0.9);
        for (let i = -14; i <= 14; i += 14) {
          g.fillCircle(i, -6, 2);
          g.fillCircle(i + 5, 8, 2);
        }
      } else if (id === "tongs") {
        g.lineStyle(5, 0x334155, 1);
        g.lineBetween(-22, 22, 18, -18);
        g.lineBetween(-12, 26, 24, -12);
        g.fillStyle(0x0f172a, 1);
        g.fillCircle(-22, 22, 5);
        g.fillCircle(-12, 26, 5);
        if (state.holdingRibbon) {
          g.lineStyle(7, 0xf1f5f9, 1);
          g.lineBetween(12, -16, 36, -26);
        }
      } else if (id === "watch-glass") {
        g.fillStyle(0xbae6fd, 0.55);
        g.lineStyle(3, 0x475569, 1);
        g.fillEllipse(0, 8, 62, 22);
        g.strokeEllipse(0, 8, 62, 22);
        if (state.burned) {
          g.fillStyle(0xf8fafc, 1);
          g.fillEllipse(0, 6, 34, 11);
        }
      } else if (id === "safety-goggles") {
        g.fillStyle(0x7dd3fc, 0.8);
        g.lineStyle(3, 0x0284c7, 1);
        g.fillRoundedRect(-28, -12, 56, 24, 9);
        g.strokeRoundedRect(-28, -12, 56, 24, 9);
        g.lineStyle(3, 0x0f172a, 1);
        g.lineBetween(-34, 0, -28, 0);
        g.lineBetween(28, 0, 34, 0);
      } else if (id === "test-tube") {
        g.fillStyle(0xffffff, 0.88);
        g.lineStyle(3, 0x334155, 1);
        g.fillRoundedRect(-16, -34, 32, 66, 14);
        g.strokeRoundedRect(-16, -34, 32, 66, 14);
        if (state.hasKI) {
          g.fillStyle(0xfef08a, 1);
          g.fillRoundedRect(-13, -4, 26, 34, 10);
          g.fillStyle(0xeab308, 1);
          g.fillRoundedRect(-13, 18, 26, 12, 8);
        } else if (state.hasLead) {
          g.fillStyle(0xbae6fd, 0.9);
          g.fillRoundedRect(-13, 2, 26, 28, 10);
        }
      } else if (id === "conical-flask") {
        g.fillStyle(0xffffff, 0.9);
        g.lineStyle(3, 0x334155, 1);
        g.beginPath();
        g.moveTo(-10, -34);
        g.lineTo(10, -34);
        g.lineTo(10, -14);
        g.lineTo(30, 26);
        g.lineTo(-30, 26);
        g.lineTo(-10, -14);
        g.closePath();
        g.fillPath();
        g.strokePath();
        if (state.hasAcid) {
          g.fillStyle(0xbae6fd, 0.9);
          g.fillTriangle(-24, 22, 24, 22, 0, -6);
        }
        if (state.hasZinc) {
          g.fillStyle(0x475569, 1);
          g.fillCircle(-10, 19, 4.5);
          g.fillCircle(0, 20, 5);
          g.fillCircle(10, 18, 4.5);
        }
        if (state.touchedWarm) {
          g.lineStyle(4, 0xef4444, 0.85);
          g.strokeCircle(0, 6, 34);
        }
      } else if (id === "lead-nitrate" || id === "potassium-iodide" || id === "dilute-acid") {
        const cap = id === "dilute-acid" ? 0xdc2626 : 0x475569;
        const fill = id === "dilute-acid" ? 0xfef3c7 : 0xe0f2fe;
        g.fillStyle(fill, 1);
        g.lineStyle(2.5, id === "dilute-acid" ? 0xb45309 : 0x0284c7, 1);
        g.fillRoundedRect(-20, -16, 40, 46, 8);
        g.strokeRoundedRect(-20, -16, 40, 46, 8);
        g.fillStyle(cap, 1);
        g.fillRoundedRect(-12, -26, 24, 12, 3);
      } else if (id === "zinc-granules") {
        g.fillStyle(0x64748b, 1);
        g.fillCircle(-10, 8, 9);
        g.fillCircle(10, 10, 10);
        g.fillCircle(0, -8, 8);
      }
      return g;
    }

    refreshItem(id) {
      const c = items[id];
      if (!c) return;
      if (c.artObj) c.artObj.destroy();
      const art = this.drawItemGraphic(id);
      c.addAt(art, 0);
      c.artObj = art;
    }

    spawnItem(id, silent = false) {
      if (items[id]) {
        if (!silent) showToast(`${objectsDB[id].label} pehle se lab table par hai!`);
        return;
      }
      const obj = objectsDB[id];
      const W = this.scale.width;
      const isCenterApparatus = ["burner", "test-tube", "conical-flask"].includes(id);

      let x, y;
      if (isCenterApparatus) {
        x = Math.round(W * 0.5);
        y = this.tableTopY - 26;
      } else if (id === "watch-glass") {
        x = Math.round(W * 0.5) + 92;
        y = this.tableTopY - 12;
      } else {
        const trayIdx = Object.keys(items).filter(
          (k) => !["burner", "test-tube", "conical-flask", "watch-glass"].includes(k)
        ).length;
        const slots = [
          { x: Math.max(66, W * 0.16), y: this.tableTopY - 22 },
          { x: Math.max(150, W * 0.29), y: this.tableTopY - 22 },
          { x: Math.min(W - 66, W * 0.84), y: this.tableTopY - 22 },
          { x: Math.min(W - 150, W * 0.72), y: this.tableTopY - 22 },
          { x: Math.round(W * 0.5) - 115, y: this.tableTopY - 118 }
        ];
        const s = slots[trayIdx % slots.length];
        x = s.x;
        y = s.y;
      }

      const c = this.add.container(x, y - 40);
      const art = this.drawItemGraphic(id);
      const label = this.add.text(0, 38, obj.label, {
        fontSize: "11px",
        fontStyle: "bold",
        color: "#0f172a",
        backgroundColor: "rgba(255,255,255,0.92)",
        padding: { x: 6, y: 2 },
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(0.5);

      c.add([art, label]);
      c.artObj = art;
      c.labelObj = label;
      c.itemId = id;
      c.setSize(76, 76);
      c.setInteractive({ draggable: true });
      this.input.setDraggable(c);

      // Smooth drop bounce onto the lab table
      this.tweens.add({
        targets: c,
        y: y,
        duration: 380,
        ease: "Bounce.easeOut"
      });

      if (!silent) {
        playTone("pop");
        showToast(`${obj.label} lab table par aa gaya`);
      }

      c.on("dragstart", () => {
        c.setDepth(50);
        this.tweens.add({ targets: c, angle: -8, scale: 1.1, duration: 100 });
      });

      c.on("drag", (pointer, dragX, dragY) => {
        c.x = Phaser.Math.Clamp(dragX, 34, this.scale.width - 34);
        c.y = Phaser.Math.Clamp(dragY, 34, this.scale.height - 34);
      });

      c.on("dragend", () => {
        c.setDepth(10);
        this.tweens.add({ targets: c, angle: 0, scale: 1, duration: 180, ease: "Bounce.easeOut" });
        playTone("pop");
        this.checkCombine(c);
      });

      c.on("pointerup", () => {
        if (id === "safety-goggles") {
          this.putOnGoggles();
        } else if (activityId === "activity-1-3" && id === "conical-flask" && state.hasAcid && !state.touchedWarm) {
          state.touchedWarm = true;
          state.done = true;
          this.refreshItem("conical-flask");
          this.burstParticles(c.x, c.y - 10, 0xf87171, 22, -90, 60, 750, 0.9);
          this.reactStudent(true);
          playTone("chime");
          vibrate(35);
          showToast("Flask garam hai! Exothermic reaction — haath ko garmi lagi.");
          updateStepUI(true);
        }
      });

      items[id] = c;
      updateStepUI();
    }

    checkCombine(src) {
      const sid = src.itemId;
      // Check drop on student for goggles
      if (sid === "safety-goggles") {
        if (Phaser.Math.Distance.Between(src.x, src.y, this.studentX, this.studentY - 100) < 110) {
          this.putOnGoggles();
          return;
        }
      }

      for (const tid of Object.keys(items)) {
        if (tid === sid) continue;
        const tgt = items[tid];
        if (!tgt.active || !tgt.visible) continue;
        if (Phaser.Math.Distance.Between(src.x, src.y, tgt.x, tgt.y) < 72) {
          this.handleInteraction(sid, tid);
          break;
        }
      }
    }

    handleInteraction(a, b) {
      // Activity 1.1
      if (activityId === "activity-1-1") {
        if ((a === "sandpaper" && b === "magnesium-ribbon") || (a === "magnesium-ribbon" && b === "sandpaper")) {
          if (!state.cleaned) {
            state.cleaned = true;
            this.refreshItem("magnesium-ribbon");
            const r = items["magnesium-ribbon"];
            this.burstParticles(r.x, r.y, 0xfef08a, 14, -40, 50, 450, 0.7);
            playTone("pop");
            vibrate(15);
            showToast("Ribbon saaf aur shiny ho gaya! Ab Pair of Tongs se pakdo.");
            updateStepUI();
          }
          return;
        }
        if ((a === "tongs" && b === "magnesium-ribbon") || (a === "magnesium-ribbon" && b === "tongs")) {
          if (!state.cleaned) {
            showToast("Pehle sandpaper se ribbon saaf karo — ganda ribbon jalega nahi, upar oxide ki parat hai.");
            return;
          }
          if (!state.holdingRibbon) {
            state.holdingRibbon = true;
            this.refreshItem("tongs");
            items["tongs"].labelObj.setText("Tongs + Ribbon");
            items["magnesium-ribbon"].setVisible(false);
            playTone("pop");
            vibrate(18);
            showToast("Shabaash! Tongs se ribbon pakad liya — ab burner flame par le jaao!");
            updateStepUI();
          }
          return;
        }
        const burnerPair =
          (a === "burner" && (b === "tongs" || b === "magnesium-ribbon")) ||
          (b === "burner" && (a === "tongs" || a === "magnesium-ribbon"));
        if (burnerPair) {
          if (!state.cleaned) {
            showToast("Pehle sandpaper se ribbon saaf karo — ganda ribbon jalega nahi, upar oxide ki parat hai.");
            return;
          }
          if (!state.holdingRibbon) {
            showToast("Pehle Tongs (chimta) se ribbon ko pakdo — magnesium bahut tej garam hota hai, haath jal sakta hai!");
            return;
          }
          if (!state.burned) {
            state.burned = true;
            state.done = true;
            const br = items["burner"];
            this.cameras.main.shake(300, 0.01);
            this.burstParticles(br.x, br.y - 28, 0xffffff, 34, -100, 120, 750, 1.25);
            this.burstParticles(br.x, br.y - 20, 0xfef08a, 24, -80, 100, 650, 1.0);
            if (items["watch-glass"]) {
              this.refreshItem("watch-glass");
              const wg = items["watch-glass"];
              this.burstParticles(wg.x, wg.y - 24, 0xf1f5f9, 18, 60, 40, 800, 0.8);
            }
            this.reactStudent(true);
            playTone("spark");
            vibrate(35);
            showToast("Dazzling white flame! Watch-glass me safed MgO ash jama hua.");
            updateStepUI(true);
          }
        }
      }

      // Activity 1.2
      if (activityId === "activity-1-2") {
        if ((a === "lead-nitrate" && b === "test-tube") || (a === "test-tube" && b === "lead-nitrate")) {
          state.hasLead = true;
          this.refreshItem("test-tube");
          const tt = items["test-tube"];
          this.burstParticles(tt.x, tt.y - 10, 0xbae6fd, 12, 40, 25, 500, 0.7);
          playTone("pop");
          vibrate(15);
          showToast("Lead Nitrate test tube me aa gaya!");
          updateStepUI();
          return;
        }
        if ((a === "potassium-iodide" && b === "test-tube") || (a === "test-tube" && b === "potassium-iodide")) {
          if (!state.hasLead) {
            showToast("Pehle Lead Nitrate test tube me daalo — dono solution milne par hi yellow precipitate banega.");
            return;
          }
          if (!state.hasKI) {
            state.hasKI = true;
            state.done = true;
            this.refreshItem("test-tube");
            const tt = items["test-tube"];
            this.burstParticles(tt.x, tt.y - 10, 0xfacc15, 28, 70, 30, 900, 0.9);
            this.burstParticles(tt.x, tt.y, 0xeab308, 18, 50, 26, 1000, 0.75);
            this.reactStudent(true);
            playTone("chime");
            vibrate(30);
            showToast("Rang badal gaya! Peela precipitate (Lead Iodide) neeche baith raha hai.");
            updateStepUI(true);
          }
        }
      }

      // Activity 1.3
      if (activityId === "activity-1-3") {
        if ((a === "zinc-granules" && b === "conical-flask") || (a === "conical-flask" && b === "zinc-granules")) {
          state.hasZinc = true;
          this.refreshItem("conical-flask");
          playTone("pop");
          vibrate(15);
          showToast("Zinc granules flask me daal diye!");
          updateStepUI();
          return;
        }
        if ((a === "dilute-acid" && b === "conical-flask") || (a === "conical-flask" && b === "dilute-acid")) {
          if (!state.hasZinc) {
            showToast("Pehle Zinc Granules flask me daalo — acid akela bubbles nahi banata, zinc se H₂ gas nikalti hai.");
            return;
          }
          if (!state.hasAcid) {
            state.hasAcid = true;
            this.refreshItem("conical-flask");
            const fl = items["conical-flask"];
            this.burstParticles(fl.x, fl.y, 0xe0f2fe, 22, -90, 40, 750, 0.85);
            this.reactStudent();
            playTone("pop");
            vibrate(25);
            showToast("H₂ gas ke bubbles uth rahe hain! Ab flask tap karke garmi feel karo.");
            updateStepUI();
          }
        }
      }
    }

    burstParticles(x, y, tint, count, dirY, spreadX, lifespan, scaleStart) {
      for (let i = 0; i < count; i++) {
        const p = this.add.image(x + Phaser.Math.Between(-spreadX * 0.4, spreadX * 0.4), y, "dot");
        p.setTint(tint).setScale(scaleStart * Phaser.Math.FloatBetween(0.55, 1.15)).setDepth(60);
        this.tweens.add({
          targets: p,
          x: p.x + Phaser.Math.Between(-spreadX, spreadX),
          y: p.y + dirY * Phaser.Math.FloatBetween(0.5, 1.25),
          alpha: 0,
          scale: 0.1,
          duration: lifespan * Phaser.Math.FloatBetween(0.65, 1.15),
          ease: "Quad.easeOut",
          onComplete: () => p.destroy()
        });
      }
    }
  }

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: boardEl,
    width: boardEl.clientWidth || 390,
    height: boardEl.clientHeight || 480,
    backgroundColor: "#e8f1f8",
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [LabScene]
  });
})();
