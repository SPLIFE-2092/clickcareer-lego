(function () {
  const activityId = document.body.dataset.activityId;
  const activity = window.CC_ACTIVITIES[activityId];
  const objectsDB = window.CC_OBJECTS;
  if (!activity || !window.Phaser) return;

  // DOM refs (untouched shell)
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

  // Keep mobile keyboard CLOSED unless student explicitly taps Type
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

  // Web Audio API SFX (0 KB, optional mute)
  let audioCtx = null;
  let muted = false;
  function playTone(type) {
    if (muted) return;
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
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.16);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.start(now);
        osc.stop(now + 0.38);
      } else if (type === "pour") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.18);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.24);
      } else if (type === "fizz") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(700, now);
        osc.frequency.exponentialRampToValueAtTime(1400, now + 0.12);
        gain.gain.setValueAtTime(0.025, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (type === "crackle") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.28);
        gain.gain.setValueAtTime(0.045, now);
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
      }
    } catch (_) {}
  }

  let toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3600);
  }

  function vibrate(ms) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  // Activity state
  const CHEMICALS = ["lead-nitrate", "potassium-iodide", "dilute-acid"];
  let state = {
    cleaned: false,
    holdingRibbon: false,
    gogglesOn: false,
    burnerOn: false,
    burned: false,
    hasLead: false,
    hasKI: false,
    hasZinc: false,
    hasAcid: false,
    touchedWarm: false,
    tempC: 25,
    done: false
  };

  let sceneRef = null;
  let items = {}; // id -> Phaser Container (with Arcade body)

  function updateStepUI(delayResult = false) {
    if (state.done) {
      stepPill.textContent = "Reaction dekho! Observation aa raha hai...";
      stepPill.classList.add("done");
      if (delayResult) {
        setTimeout(() => {
          stepPill.textContent = "Complete! Neeche Observation & Safety padho.";
          resultCard.classList.add("show");
        }, 1400);
      } else {
        stepPill.textContent = "Complete! Neeche Observation & Safety padho.";
        resultCard.classList.add("show");
      }
      return;
    }
    stepPill.classList.remove("done");
    resultCard.classList.remove("show");

    if (!state.gogglesOn) {
      stepPill.textContent = "Pehle Safety Goggles student ko pehnao!";
      return;
    }

    const missing = activity.required.filter((r) => !items[r]);
    if (missing.length > 0) {
      stepPill.textContent = `Search karke ${missing.length} aur cheez lab table par laao`;
      return;
    }

    if (activityId === "activity-1-1") {
      if (!state.cleaned) stepPill.textContent = "Sandpaper ko Magnesium Ribbon par drag karo";
      else if (!state.holdingRibbon) stepPill.textContent = "Ab Pair of Tongs se saaf Ribbon ko pakdo!";
      else if (!state.burnerOn) stepPill.textContent = "Ab Burner ka switch ON karo!";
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

  // Search dropdown (unchanged)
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
      burnerOn: false,
      burned: false,
      hasLead: false,
      hasKI: false,
      hasZinc: false,
      hasAcid: false,
      touchedWarm: false,
      tempC: 25,
      done: false
    };
    items = {};
    hintBox.classList.remove("show");
    resultCard.classList.remove("show");
    if (sceneRef) sceneRef.scene.restart();
    updateStepUI();
    showToast("Lab table reset ho gaya!");
  });

  // Strict depth constants
  const D_WALL = 0;
  const D_STUDENT = 10;
  const D_TABLE = 20;
  const D_SHADOW = 25;
  const D_OBJ = 30;
  const D_FX = 60;

  class LabScene extends Phaser.Scene {
    constructor() {
      super("LabScene");
    }

    create() {
      sceneRef = this;
      items = {};
      const W = this.scale.width;
      const H = this.scale.height;
      this.tableTopY = Math.round(H * 0.68);
      this.studentX = Math.round(W * 0.44);
      this.studentY = this.tableTopY + 12; // Waist-down hidden behind table!

      this.makeParticleTexture();
      this.drawBackWall(W, H);
      this.buildStudent();
      this.buildTableCollider(W, H);
      this.buildMuteButton(W);

      // Physics group for draggable table objects
      this.itemGroup = this.physics.add.group();
      this.physics.add.collider(this.itemGroup, this.tableStatic);
      this.physics.add.collider(this.itemGroup, this.itemGroup);

      // Main apparatus on the bench (burner is now movable!)
      if (activityId === "activity-1-1") {
        this.spawnItem("burner", true, false);
        this.spawnItem("safety-goggles", true);
      } else if (activityId === "activity-1-2") {
        this.spawnItem("test-tube", true, true);
        this.spawnItem("safety-goggles", true);
      } else if (activityId === "activity-1-3") {
        this.spawnItem("conical-flask", true, true);
        this.spawnItem("safety-goggles", true);
      }

      // Continuous flame particles on fixed burner (only when ON!)
      this.time.addEvent({
        delay: 85,
        loop: true,
        callback: () => {
          if (items["burner"] && state.burnerOn) {
            const b = items["burner"];
            const isDazzling = state.burned;
            const col = isDazzling ? 0xffffff : Math.random() > 0.4 ? 0xfbbf24 : 0xf97316;
            this.burstParticles(b.x, b.y - 32, col, isDazzling ? 5 : 2, -62, isDazzling ? 26 : 12, isDazzling ? 460 : 340, isDazzling ? 1.25 : 0.72);
          }
        }
      });

      // Continuous bubbles for 1.3 once acid is added
      this.time.addEvent({
        delay: 160,
        loop: true,
        callback: () => {
          if (activityId === "activity-1-3" && state.hasAcid && items["conical-flask"]) {
            const f = items["conical-flask"];
            this.burstParticles(f.x + Phaser.Math.Between(-15, 15), f.y + 8, 0xe0f2fe, 2, -72, 16, 680, 0.7);
          }
        }
      });

      // Temperature readout for 1.3
      if (activityId === "activity-1-3") {
        this.tempText = this.add.text(W - 14, this.tableTopY - 22, "Temp: 25°C", {
          fontSize: "12px",
          fontStyle: "bold",
          color: "#0f172a",
          backgroundColor: "rgba(255,255,255,0.92)",
          padding: { x: 8, y: 4 },
          fontFamily: "system-ui, sans-serif"
        }).setOrigin(1, 1).setDepth(D_FX);
      }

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

    // Layer 1: Back wall (depth 0)
    drawBackWall(W, H) {
      const g = this.add.graphics().setDepth(D_WALL);
      const tY = this.tableTopY;

      g.fillGradientStyle(0xe8f1f8, 0xe8f1f8, 0xf8fafc, 0xf8fafc, 1);
      g.fillRect(0, 0, W, tY);

      // Subtle light tiles
      g.lineStyle(1, 0xd8e4ef, 0.8);
      for (let x = 0; x < W; x += 48) g.lineBetween(x, 0, x, tY);
      for (let y = 0; y < tY; y += 38) g.lineBetween(0, y, W, y);

      // Left wooden shelf with reagent bottles
      const shelfW = Math.min(200, Math.round(W * 0.3));
      const shelfX = 16;
      const shelfY = Math.round(H * 0.28);
      g.fillStyle(0x94a3b8, 0.22);
      g.fillRoundedRect(shelfX + 4, shelfY + 6, shelfW, 12, 4);
      g.fillStyle(0x8b5a2b, 1);
      g.fillRoundedRect(shelfX, shelfY, shelfW, 12, 4);
      g.fillStyle(0x6d4520, 1);
      g.fillRect(shelfX + 14, shelfY + 12, 8, 16);
      g.fillRect(shelfX + shelfW - 22, shelfY + 12, 8, 16);

      const bottleColors = [0x0284c7, 0xdc2626, 0x16a34a, 0xd97706];
      const count = Math.max(2, Math.floor((shelfW - 20) / 36));
      for (let i = 0; i < count; i++) {
        const bx = shelfX + 18 + i * 36;
        g.fillStyle(bottleColors[i % bottleColors.length], 0.88);
        g.fillRoundedRect(bx, shelfY - 34, 22, 34, 5);
        g.fillStyle(0x475569, 1);
        g.fillRect(bx + 5, shelfY - 40, 12, 6);
        g.fillStyle(0xffffff, 0.88);
        g.fillRect(bx + 3, shelfY - 22, 16, 10);
      }

      // Right REAL Periodic Table poster (18-column standard layout)
      const pW = Math.min(252, Math.round(W * 0.34));
      const pH = Math.round(pW * 0.56);
      const pX = W - pW - 14;
      const pY = Math.round(H * 0.11);
      g.fillStyle(0xffffff, 1);
      g.lineStyle(2.5, 0x334155, 1);
      g.fillRoundedRect(pX, pY, pW, pH, 6);
      g.strokeRoundedRect(pX, pY, pW, pH, 6);

      this.add.text(pX + pW / 2, pY + 9, "PERIODIC TABLE OF ELEMENTS", {
        fontSize: Math.max(7, Math.round(pW * 0.036)) + "px",
        fontStyle: "bold",
        color: "#0f172a",
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(0.5).setDepth(D_WALL + 1);

      const ptRows = [
        ["H","","","","","","","","","","","","","","","","","He"],
        ["Li","Be","","","","","","","","","","","B","C","N","O","F","Ne"],
        ["Na","Mg","","","","","","","","","","","Al","Si","P","S","Cl","Ar"],
        ["K","Ca","Sc","Ti","V","Cr","Mn","Fe","Co","Ni","Cu","Zn","Ga","Ge","As","Se","Br","Kr"],
        ["Rb","Sr","Y","Zr","Nb","Mo","Tc","Ru","Rh","Pd","Ag","Cd","In","Sn","Sb","Te","I","Xe"],
        ["Cs","Ba","*","Hf","Ta","W","Re","Os","Ir","Pt","Au","Hg","Tl","Pb","Bi","Po","At","Rn"],
        ["Fr","Ra","**","Rf","Db","Sg","Bh","Hs","Mt","Ds","Rg","Cn","Nh","Fl","Mc","Lv","Ts","Og"]
      ];
      const cols = 18;
      const rows = 7;
      const cw = (pW - 12) / cols;
      const ch = (pH - 24) / rows;
      const showText = cw >= 10;
      const symFont = Math.max(5, Math.floor(cw * 0.48)) + "px";

      const getElemColor = (c, sym) => {
        if (sym === "H") return 0xbbf7d0;
        if (c === 17) return 0xe9d5ff; // noble gases
        if (c === 16) return 0xfef08a; // halogens
        if (c === 0) return 0xfecaca;  // alkali
        if (c === 1) return 0xfed7aa;  // alkaline earth
        if (c >= 2 && c <= 11) return 0xbae6fd; // transition
        if (c >= 12 && c <= 15) return 0xbbf7d0; // post-transition / nonmetals
        return 0xe2e8f0;
      };

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const sym = ptRows[r][c];
          if (!sym) continue;
          const ex = pX + 6 + c * cw;
          const ey = pY + 18 + r * ch;
          g.fillStyle(getElemColor(c, sym), 1);
          g.fillRect(ex, ey, cw - 1, ch - 1);
          g.lineStyle(0.5, 0x94a3b8, 0.7);
          g.strokeRect(ex, ey, cw - 1, ch - 1);
          if (showText) {
            this.add.text(ex + (cw - 1) / 2, ey + (ch - 1) / 2, sym, {
              fontSize: symFont,
              fontStyle: "bold",
              color: "#0f172a",
              fontFamily: "system-ui, sans-serif"
            }).setOrigin(0.5).setDepth(D_WALL + 1);
          }
        }
      }
    }

    // Layer 2: Large Student behind the table (depth 10)
    buildStudent() {
      const c = this.add.container(this.studentX, this.studentY).setDepth(D_STUDENT);
      const s = this.scale.height < 520 ? 0.92 : 1.18;
      c.setScale(s);
      this.studentBaseScale = s;

      // White lab coat / torso
      const body = this.add.graphics();
      body.fillStyle(0xffffff, 1);
      body.lineStyle(3, 0x0284c7, 1);
      body.fillRoundedRect(-58, -108, 116, 120, 28);
      body.strokeRoundedRect(-58, -108, 116, 120, 28);
      body.fillStyle(0x0284c7, 1);
      body.fillTriangle(-17, -108, 17, -108, 0, -68);
      body.lineStyle(2, 0x94a3b8, 1);
      body.lineBetween(0, -68, 0, 12);

      // Head group (for head shake on wrong step!)
      const headGrp = this.add.container(0, -142);
      const head = this.add.graphics();
      head.fillStyle(0xfed7aa, 1);
      head.lineStyle(3, 0x9a3412, 1);
      head.fillCircle(0, 0, 38);
      head.strokeCircle(0, 0, 38);
      head.fillStyle(0x1e293b, 1);
      head.beginPath();
      head.arc(0, -6, 39, Math.PI, Math.PI * 2);
      head.closePath();
      head.fillPath();

      const leftEye = this.add.circle(-13, 2, 4.2, 0x0f172a);
      const rightEye = this.add.circle(13, 2, 4.2, 0x0f172a);

      const mouth = this.add.graphics();
      mouth.lineStyle(3, 0x9a3412, 1);
      mouth.beginPath();
      mouth.arc(0, 12, 10, 0.2, Math.PI - 0.2);
      mouth.strokePath();

      const goggles = this.add.graphics();
      goggles.fillStyle(0x7dd3fc, 0.72);
      goggles.lineStyle(3.5, 0x0284c7, 1);
      goggles.fillRoundedRect(-29, -9, 58, 21, 8);
      goggles.strokeRoundedRect(-29, -9, 58, 21, 8);
      goggles.lineStyle(3, 0x0f172a, 1);
      goggles.lineBetween(-37, 1, -29, 1);
      goggles.lineBetween(29, 1, 37, 1);
      goggles.setVisible(state.gogglesOn);

      headGrp.add([head, leftEye, rightEye, mouth, goggles]);

      // Raiseable hand (near face during reaction!)
      const hand = this.add.graphics();
      hand.fillStyle(0xfed7aa, 1);
      hand.lineStyle(2.5, 0x9a3412, 1);
      hand.fillCircle(46, -54, 14);
      hand.strokeCircle(46, -54, 14);
      hand.setVisible(false);

      c.add([body, headGrp, hand]);

      // Idle breathing
      this.tweens.add({
        targets: c,
        y: this.studentY - 4,
        scaleY: s * 1.02,
        duration: 1850,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut"
      });

      // Idle blinking
      this.time.addEvent({
        delay: 3100,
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

      this.student = { container: c, headGrp, goggles, hand };
    }

    // Layer 3: Solid Lab Tabletop Physics Collider (depth 20)
    buildTableCollider(W, H) {
      const tY = this.tableTopY;
      const g = this.add.graphics().setDepth(D_TABLE);
      g.fillStyle(0x475569, 1);
      g.fillRect(0, tY - 8, W, 16);
      g.fillStyle(0x334155, 1);
      g.fillRect(0, tY + 8, W, 10);
      g.fillGradientStyle(0x1e293b, 0x1e293b, 0x0f172a, 0x0f172a, 1);
      g.fillRect(0, tY + 18, W, H - (tY + 18));
      g.lineStyle(2, 0x334155, 0.85);
      for (let x = W / 4; x < W; x += W / 4) g.lineBetween(x, tY + 26, x, H - 10);
      g.lineStyle(2, 0x94a3b8, 0.7);
      g.lineBetween(0, tY - 8, W, tY - 8);

      // Static Arcade Physics collider along tabletop
      this.tableStatic = this.physics.add.staticGroup();
      const tableZone = this.add.zone(W / 2, tY + 42, W, 100);
      this.physics.add.existing(tableZone, true);
      this.tableStatic.add(tableZone);
    }

    buildMuteButton(W) {
      const btn = this.add.text(W - 14, 14, muted ? "🔇" : "🔊", {
        fontSize: "18px",
        backgroundColor: "rgba(255,255,255,0.88)",
        padding: { x: 7, y: 4 },
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(1, 0).setDepth(D_FX + 10).setInteractive({ useHandCursor: true });

      btn.on("pointerdown", () => {
        muted = !muted;
        btn.setText(muted ? "🔇" : "🔊");
      });
    }

    // Student expressive animations
    studentHappyBounce() {
      const c = this.student.container;
      this.tweens.add({
        targets: c,
        y: this.studentY - 12,
        duration: 160,
        yoyo: true,
        ease: "Quad.easeOut"
      });
    }

    studentHeadShake() {
      const h = this.student.headGrp;
      this.tweens.add({
        targets: h,
        x: 9,
        duration: 75,
        yoyo: true,
        repeat: 2,
        onComplete: () => { h.x = 0; }
      });
    }

    studentReactionSequence() {
      const c = this.student.container;
      const hand = this.student.hand;
      hand.setVisible(true);
      hand.setPosition(46, -54);
      // Raise hand near face & step back
      this.tweens.add({
        targets: hand,
        y: -115,
        x: 28,
        duration: 240,
        ease: "Back.easeOut"
      });
      this.tweens.add({
        targets: c,
        x: this.studentX - 24,
        y: this.studentY - 10,
        duration: 260,
        ease: "Quad.easeOut",
        onComplete: () => {
          // Then lean in to look!
          this.tweens.add({
            targets: c,
            x: this.studentX + 8,
            y: this.studentY + 4,
            duration: 380,
            delay: 420,
            ease: "Sine.easeInOut",
            onComplete: () => {
              hand.setVisible(false);
              this.tweens.add({ targets: c, x: this.studentX, y: this.studentY, duration: 300 });
            }
          });
        }
      });
    }

    putOnGoggles() {
      if (state.gogglesOn) return;
      state.gogglesOn = true;
      const gItem = items["safety-goggles"];
      const targetX = this.studentX;
      const targetY = this.studentY - 142 * this.studentBaseScale;
      if (gItem) {
        gItem.body.setAllowGravity(false);
        this.tweens.add({
          targets: gItem,
          x: targetX,
          y: targetY,
          scale: 0.72,
          duration: 360,
          ease: "Back.easeIn",
          onComplete: () => {
            gItem.destroy();
            delete items["safety-goggles"];
            this.student.goggles.setVisible(true);
            this.studentHappyBounce();
            playTone("chime");
            vibrate(20);
            showToast("Shabaash! Student ne safety goggles pehen liye — ab aankhein safe hain.");
            updateStepUI();
          }
        });
      } else {
        this.student.goggles.setVisible(true);
        this.studentHappyBounce();
        updateStepUI();
      }
    }

    drawItemGraphic(id) {
      const g = this.add.graphics();
      if (id === "burner") {
        // Real Bunsen burner matching reference photo
        // Hexagonal tripod base
        g.fillStyle(0x64748b, 1);
        g.lineStyle(2, 0x1e293b, 1);
        g.fillRoundedRect(-26, 20, 52, 9, 4);
        g.strokeRoundedRect(-26, 20, 52, 9, 4);
        g.fillStyle(0x334155, 1);
        g.fillEllipse(0, 23, 28, 6);
        // Tripod support legs
        g.lineStyle(4, 0x94a3b8, 1);
        g.lineBetween(-16, 21, -7, 10);
        g.lineBetween(16, 21, 7, 10);
        // Side gas inlet nozzle
        g.fillStyle(0x94a3b8, 1);
        g.lineStyle(1.5, 0x334155, 1);
        g.fillRect(6, 10, 22, 6);
        g.strokeRect(6, 10, 22, 6);
        // Air collar ring
        g.fillStyle(0x64748b, 1);
        g.fillRect(-8, 2, 16, 10);
        g.fillStyle(0x1e293b, 1);
        g.fillRect(-5, 5, 10, 4);
        // Vertical steel barrel
        g.fillStyle(0xcbd5e1, 1);
        g.lineStyle(1.5, 0x475569, 1);
        g.fillRect(-6, -24, 12, 26);
        g.strokeRect(-6, -24, 12, 26);
        // Heat-tinted copper/bronze nozzle tip
        g.fillStyle(0x92400e, 1);
        g.fillRect(-7, -34, 14, 11);
        g.strokeRect(-7, -34, 14, 11);
        // Physical ON/OFF toggle switch pill on base
        g.fillStyle(state.burnerOn ? 0x16a34a : 0x64748b, 1);
        g.fillRoundedRect(-12, 21, 24, 7, 3.5);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(state.burnerOn ? 6 : -6, 24.5, 2.8);
        // Realistic blue-base, tall white-yellow flame when ON
        if (state.burnerOn) {
          // Outer soft blue cone
          g.fillStyle(0x3b82f6, 0.85);
          g.fillEllipse(0, -39, 14, 12);
          // Tall luminous flame
          g.fillStyle(state.burned ? 0xffffff : 0xfef3c7, 0.96);
          g.fillTriangle(-6, -38, 6, -38, -2, state.burned ? -72 : -66);
          g.fillStyle(state.burned ? 0xffffff : 0xfde047, 0.7);
          g.fillEllipse(0, -49, 8, 22);
        }
      } else if (id === "magnesium-ribbon") {
        const col = state.cleaned ? 0xf8fafc : 0x64748b;
        g.lineStyle(9, col, 1);
        g.beginPath();
        g.moveTo(-24, 10);
        g.lineTo(-6, -10);
        g.lineTo(10, 8);
        g.lineTo(24, -12);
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
          const rLen = state.burned ? 10 : 34;
          g.lineStyle(state.burned ? 4 : 7, 0xf1f5f9, 1);
          g.lineBetween(14, -16, 14 + rLen, -24);
        }
      } else if (id === "watch-glass") {
        g.fillStyle(0xbae6fd, 0.58);
        g.lineStyle(3, 0x475569, 1);
        g.fillEllipse(0, 12, 66, 22);
        g.strokeEllipse(0, 12, 66, 22);
        if (state.burned) {
          g.fillStyle(0xf8fafc, 1);
          g.fillEllipse(0, 10, 38, 12);
        }
      } else if (id === "safety-goggles") {
        g.fillStyle(0x7dd3fc, 0.85);
        g.lineStyle(3, 0x0284c7, 1);
        g.fillRoundedRect(-28, -12, 56, 24, 9);
        g.strokeRoundedRect(-28, -12, 56, 24, 9);
        g.lineStyle(3, 0x0f172a, 1);
        g.lineBetween(-34, 0, -28, 0);
        g.lineBetween(28, 0, 34, 0);
      } else if (id === "test-tube") {
        g.fillStyle(0xffffff, 0.9);
        g.lineStyle(3, 0x334155, 1);
        g.fillRoundedRect(-17, -36, 34, 68, 14);
        g.strokeRoundedRect(-17, -36, 34, 68, 14);
        if (state.hasKI) {
          g.fillStyle(0xfef08a, 1);
          g.fillRoundedRect(-14, -6, 28, 36, 10);
          g.fillStyle(0xeab308, 1);
          g.fillRoundedRect(-14, 18, 28, 12, 8);
        } else if (state.hasLead) {
          g.fillStyle(0xbae6fd, 0.92);
          g.fillRoundedRect(-14, 2, 28, 28, 10);
        }
      } else if (id === "conical-flask") {
        g.fillStyle(0xffffff, 0.92);
        g.lineStyle(3, 0x334155, 1);
        g.beginPath();
        g.moveTo(-10, -34);
        g.lineTo(10, -34);
        g.lineTo(10, -14);
        g.lineTo(30, 28);
        g.lineTo(-30, 28);
        g.lineTo(-10, -14);
        g.closePath();
        g.fillPath();
        g.strokePath();
        if (state.hasAcid) {
          g.fillStyle(0xbae6fd, 0.9);
          g.fillTriangle(-24, 24, 24, 24, 0, -4);
        }
        if (state.hasZinc) {
          g.fillStyle(0x475569, 1);
          g.fillCircle(-10, 21, 4.5);
          g.fillCircle(0, 22, 5);
          g.fillCircle(10, 20, 4.5);
        }
        if (state.touchedWarm) {
          g.lineStyle(4, 0xef4444, 0.85);
          g.strokeCircle(0, 6, 36);
        }
      } else if (CHEMICALS.includes(id)) {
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

    spawnItem(id, silent = false, isFixed = false) {
      if (items[id]) {
        if (!silent) showToast(`${objectsDB[id].label} pehle se lab table par hai!`);
        return;
      }
      const obj = objectsDB[id];
      const W = this.scale.width;

      let x;
      if (isFixed) {
        x = activityId === "activity-1-1" ? Math.round(W * 0.72) : Math.round(W * 0.62);
      } else if (id === "watch-glass") {
        x = Math.round(W * 0.72) + 88;
        if (x > W - 52) x = Math.round(W * 0.56);
      } else if (id === "safety-goggles") {
        x = Math.max(64, Math.round(W * 0.16));
      } else {
        const trayIdx = Object.keys(items).filter((k) => !["burner", "test-tube", "conical-flask", "watch-glass", "safety-goggles"].includes(k)).length;
        x = Math.min(W - 64, Math.max(70, Math.round(W * 0.16) + trayIdx * 82));
      }

      const startY = isFixed ? this.tableTopY - 40 : this.tableTopY - 125;
      const c = this.add.container(x, startY).setDepth(D_OBJ);
      const art = this.drawItemGraphic(id);
      const label = this.add.text(0, 38, obj.label, {
        fontSize: "10.5px",
        fontStyle: "bold",
        color: "#0f172a",
        backgroundColor: "rgba(255,255,255,0.92)",
        padding: { x: 5, y: 2 },
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(0.5);

      // Soft table shadow ellipse (visible while dragging!)
      const shadow = this.add.ellipse(x, this.tableTopY - 4, 52, 12, 0x0f172a, 0.22).setDepth(D_SHADOW).setVisible(false);

      c.add([art, label]);
      c.artObj = art;
      c.labelObj = label;
      c.shadowObj = shadow;
      c.itemId = id;
      c.isFixed = isFixed;
      c.setSize(68, 66);

      // Arcade Physics body
      this.physics.world.enable(c);
      c.body.setSize(60, 62);
      c.body.setOffset(-30, -31);
      c.body.setCollideWorldBounds(true);
      c.body.setBounce(isFixed ? 0 : 0.24);
      if (isFixed) {
        c.body.setImmovable(true);
        c.body.setAllowGravity(false);
        c.y = this.tableTopY - 40;
      } else {
        this.itemGroup.add(c);
      }

      c.setInteractive({ draggable: !isFixed });
      if (!isFixed) this.input.setDraggable(c);

      if (!silent) {
        playTone("pop");
        showToast(`${obj.label} table par aa gaya`);
      }

      let prevDragX = x;
      let startDragX = x;
      let startDragY = startY;
      let wasDragged = false;
      c.on("dragstart", () => {
        c.setDepth(D_OBJ + 15);
        c.body.setAllowGravity(false);
        c.body.setVelocity(0, 0);
        c.shadowObj.setVisible(true);
        prevDragX = c.x;
        startDragX = c.x;
        startDragY = c.y;
        wasDragged = false;
        this.tweens.add({ targets: c, scale: 1.09, duration: 90 });
      });

      c.on("drag", (pointer, dragX, dragY) => {
        const dx = dragX - prevDragX;
        prevDragX = dragX;
        if (Math.hypot(dragX - startDragX, dragY - startDragY) > 8) wasDragged = true;
        c.x = Phaser.Math.Clamp(dragX, 34, this.scale.width - 34);
        c.y = Phaser.Math.Clamp(dragY, 34, this.tableTopY - 34);
        c.angle = Phaser.Math.Clamp(dx * 1.4, -14, 14);
        c.shadowObj.setPosition(c.x, this.tableTopY - 4);
      });

      c.on("dragend", () => {
        c.setDepth(D_OBJ);
        c.angle = 0;
        c.shadowObj.setVisible(false);
        this.tweens.add({ targets: c, scale: 1, duration: 130 });
        c.body.setAllowGravity(true);
        this.checkCombine(c);
      });

      c.on("pointerup", () => {
        if (wasDragged) { wasDragged = false; return; }
        if (id === "safety-goggles") {
          this.putOnGoggles();
        } else if (id === "burner") {
          state.burnerOn = !state.burnerOn;
          this.refreshItem("burner");
          c.labelObj.setText(state.burnerOn ? "Burner: ON" : "Burner: OFF");
          playTone("pop");
          vibrate(12);
          showToast(state.burnerOn ? "Burner ON ho gaya! Flame jal rahi hai." : "Burner OFF ho gaya.");
          updateStepUI();
        } else if (activityId === "activity-1-3" && id === "conical-flask" && state.hasAcid && !state.touchedWarm) {
          state.touchedWarm = true;
          state.done = true;
          this.refreshItem("conical-flask");
          this.burstParticles(c.x, c.y - 10, 0xf87171, 24, -95, 50, 800, 0.95);
          if (this.tempText) {
            this.tweens.addCounter({
              from: 25,
              to: 42,
              duration: 900,
              onUpdate: (tw) => {
                this.tempText.setText(`Temp: ${Math.round(tw.getValue())}°C ↑`);
                this.tempText.setStyle({ color: "#b91c1c", backgroundColor: "#fee2e2" });
              }
            });
          }
          this.studentReactionSequence();
          playTone("chime");
          vibrate(35);
          showToast("Flask garam hai! Exothermic reaction — temperature badh gaya.");
          updateStepUI(true);
        }
      });

      items[id] = c;
      updateStepUI();
    }

    checkCombine(src) {
      const sid = src.itemId;
      if (sid === "safety-goggles") {
        if (Phaser.Math.Distance.Between(src.x, src.y, this.studentX, this.studentY - 120) < 120) {
          this.putOnGoggles();
          return;
        }
      }

      for (const tid of Object.keys(items)) {
        if (tid === sid) continue;
        const tgt = items[tid];
        if (!tgt.active || !tgt.visible) continue;
        if (Phaser.Math.Distance.Between(src.x, src.y, tgt.x, tgt.y) < 76) {
          this.handleInteraction(sid, tid);
          break;
        }
      }
    }

    handleInteraction(a, b) {
      // Safety gate: chemicals & flame require goggles!
      if (!state.gogglesOn && (CHEMICALS.includes(a) || CHEMICALS.includes(b) || a === "burner" || b === "burner")) {
        this.studentHeadShake();
        showToast("Pehle Safety Goggles student ko pehnao — bina chashme ke chemical/flame aankhon ko nuksaan pahuncha sakta hai!");
        return;
      }

      // Activity 1.1
      if (activityId === "activity-1-1") {
        if ((a === "sandpaper" && b === "magnesium-ribbon") || (a === "magnesium-ribbon" && b === "sandpaper")) {
          if (!state.cleaned) {
            state.cleaned = true;
            this.refreshItem("magnesium-ribbon");
            this.burstParticles(items["magnesium-ribbon"].x, items["magnesium-ribbon"].y, 0xfef08a, 16, -45, 48, 460, 0.72);
            this.studentHappyBounce();
            playTone("pop");
            vibrate(15);
            showToast("Ribbon saaf aur shiny ho gaya! Ab Pair of Tongs se pakdo.");
            updateStepUI();
          }
          return;
        }
        if ((a === "tongs" && b === "magnesium-ribbon") || (a === "magnesium-ribbon" && b === "tongs")) {
          if (!state.cleaned) {
            this.studentHeadShake();
            showToast("Pehle sandpaper se ribbon saaf karo — ganda ribbon jalega nahi, upar oxide ki parat hai.");
            return;
          }
          if (!state.holdingRibbon) {
            state.holdingRibbon = true;
            this.refreshItem("tongs");
            items["tongs"].labelObj.setText("Tongs + Ribbon");
            items["magnesium-ribbon"].setVisible(false);
            items["magnesium-ribbon"].body.enable = false;
            this.studentHappyBounce();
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
            this.studentHeadShake();
            showToast("Pehle sandpaper se ribbon saaf karo — ganda ribbon jalega nahi, upar oxide ki parat hai.");
            return;
          }
          if (!state.holdingRibbon) {
            this.studentHeadShake();
            showToast("Pehle Tongs (chimta) se ribbon pakdo — magnesium bahut tej garam hota hai, haath jal sakta hai!");
            return;
          }
          if (!state.burnerOn) {
            this.studentHeadShake();
            showToast("Pehle burner par tap karke switch ON karo — bina flame ke ribbon nahi jalega!");
            return;
          }
          if (!state.burned) {
            state.burned = true;
            state.done = true;
            this.refreshItem("tongs");
            const br = items["burner"];
            this.cameras.main.shake(320, 0.01);
            this.burstParticles(br.x, br.y - 34, 0xffffff, 38, -110, 120, 780, 1.3);
            this.burstParticles(br.x, br.y - 24, 0xfef08a, 24, -85, 95, 680, 1.0);
            if (items["watch-glass"]) {
              this.refreshItem("watch-glass");
              const wg = items["watch-glass"];
              this.burstParticles(wg.x, wg.y - 26, 0xf1f5f9, 20, 62, 34, 850, 0.85);
            }
            this.studentReactionSequence();
            playTone("crackle");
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
          this.burstParticles(tt.x, tt.y - 14, 0xbae6fd, 14, -40, 22, 520, 0.72);
          this.studentHappyBounce();
          playTone("pour");
          vibrate(15);
          showToast("Lead Nitrate test tube me bhar gaya!");
          updateStepUI();
          return;
        }
        if ((a === "potassium-iodide" && b === "test-tube") || (a === "test-tube" && b === "potassium-iodide")) {
          if (!state.hasLead) {
            this.studentHeadShake();
            showToast("Pehle Lead Nitrate test tube me daalo — dono solution milne par hi yellow precipitate banega.");
            return;
          }
          if (!state.hasKI) {
            state.hasKI = true;
            state.done = true;
            this.refreshItem("test-tube");
            const tt = items["test-tube"];
            this.burstParticles(tt.x, tt.y - 12, 0xfacc15, 32, 74, 24, 920, 0.9);
            this.burstParticles(tt.x, tt.y, 0xeab308, 22, 56, 22, 1050, 0.78);
            this.studentReactionSequence();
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
          this.studentHappyBounce();
          playTone("pop");
          vibrate(15);
          showToast("Zinc granules flask me daal diye!");
          updateStepUI();
          return;
        }
        if ((a === "dilute-acid" && b === "conical-flask") || (a === "conical-flask" && b === "dilute-acid")) {
          if (!state.hasZinc) {
            this.studentHeadShake();
            showToast("Pehle Zinc Granules flask me daalo — acid akela bubbles nahi banata, zinc se H₂ gas nikalti hai.");
            return;
          }
          if (!state.hasAcid) {
            state.hasAcid = true;
            this.refreshItem("conical-flask");
            const fl = items["conical-flask"];
            this.burstParticles(fl.x, fl.y, 0xe0f2fe, 24, -95, 38, 780, 0.85);
            this.studentReactionSequence();
            playTone("fizz");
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
        p.setTint(tint).setScale(scaleStart * Phaser.Math.FloatBetween(0.55, 1.15)).setDepth(D_FX);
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
    physics: {
      default: "arcade",
      arcade: {
        gravity: { y: 850 },
        debug: false
      }
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [LabScene]
  });
})();
