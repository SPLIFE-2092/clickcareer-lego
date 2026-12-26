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

  // Add "Write your observation" + Slow-Mo Replay UI inside resultCard
  const writeWrap = document.createElement("div");
  writeWrap.className = "obs-write-wrap";
  writeWrap.innerHTML = `
    <input type="text" id="studentObsInput" class="obs-input" placeholder="Apne shabdon me likho: aapne kya dekha? (e.g. yellow precipitate bana...)" />
    <div class="obs-actions">
      <button type="button" id="checkObsBtn" class="btn btn-primary" style="padding:5px 10px;font-size:12px;">Check Answer</button>
      <button type="button" id="replaySlowBtn" class="btn btn-hint" style="padding:5px 10px;font-size:12px;">Slow-Mo Replay ↺</button>
    </div>
  `;
  resultCard.insertBefore(writeWrap, resultObs);
  resultObs.style.display = "none";

  const studentObsInput = document.getElementById("studentObsInput");
  const checkObsBtn = document.getElementById("checkObsBtn");
  const replaySlowBtn = document.getElementById("replaySlowBtn");

  checkObsBtn.addEventListener("click", () => {
    resultObs.style.display = "block";
    const val = studentObsInput.value.trim();
    if (val.length > 0) {
      showToast("Shabaash! Apna jawab neeche sahi Observation se match karo.");
    } else {
      showToast("Dekho sahi Observation neeche aa gaya!");
    }
  });

  replaySlowBtn.addEventListener("click", () => {
    if (sceneRef) sceneRef.replayReaction(true);
  });

  // Keep mobile keyboard CLOSED unless student taps Type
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

  // Almirah inventories
  const EQUIPMENT_IDS = ["conical-flask", "test-tube", "tongs", "burner", "watch-glass", "safety-goggles", "safety-gloves", "sandpaper"];
  const CHEMICAL_IDS = ["magnesium-ribbon", "lead-nitrate", "potassium-iodide", "zinc-granules", "dilute-acid"];
  const CHEMICALS = ["lead-nitrate", "potassium-iodide", "dilute-acid"];

  let state = {
    cleaned: false,
    holdingRibbon: false,
    gogglesOn: false,
    glovesOn: false,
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
  let items = {}; // id -> Phaser Container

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

    const missing = activity.required.filter((r) => !items[r]);
    if (missing.length > 0) {
      stepPill.textContent = `Almirah OPEN karo aur ${missing.length} aur cheez table par laao`;
      return;
    }

    if (activityId === "activity-1-1") {
      if (!state.cleaned) stepPill.textContent = "Sandpaper ko Magnesium Ribbon par drag karo";
      else if (!state.holdingRibbon) stepPill.textContent = "Ab Pair of Tongs se saaf Ribbon ko pakdo!";
      else if (!state.burnerOn) stepPill.textContent = "Ab Burner par tap karke switch ON karo!";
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

  // Search bar opens the matching almirah & glows the searched item!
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
    const id = btn.dataset.id;
    searchInput.value = "";
    searchResults.classList.remove("open");
    searchInput.blur();
    if (sceneRef) {
      const which = EQUIPMENT_IDS.includes(id) ? "equipment" : "chemicals";
      sceneRef.openAlmirah(which, id);
    }
  });

  hintBtn.addEventListener("click", () => hintBox.classList.toggle("show"));
  resetBtn.addEventListener("click", () => {
    state = {
      cleaned: false,
      holdingRibbon: false,
      gogglesOn: false,
      glovesOn: false,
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
    resultObs.style.display = "none";
    studentObsInput.value = "";
    if (sceneRef) sceneRef.scene.restart();
    updateStepUI();
    showToast("Lab table reset ho gaya!");
  });

  // Strict depth layers
  const D_WALL = 0;
  const D_ALMIRAH = 6;
  const D_STUDENT = 12;
  const D_TABLE = 20;
  const D_SHADOW = 25;
  const D_OBJ = 30;
  const D_FX = 60;
  const D_MODAL = 90;

  class LabScene extends Phaser.Scene {
    constructor() {
      super("LabScene");
    }

    create() {
      sceneRef = this;
      items = {};
      this.openOverlay = null;
      const W = this.scale.width;
      const H = this.scale.height;

      // Slim almirah indicators so student & table get generous breathing room
      this.almW = Math.max(54, Math.min(76, Math.round(W * 0.1)));
      this.tableX = this.almW + 6;
      this.tableW = W - (this.almW + 6) * 2;
      this.tableTopY = Math.round(H * 0.8);
      this.studentX = Math.round(W * 0.5);
      this.studentY = this.tableTopY + 12;

      this.makeParticleTexture();
      this.drawBackWall(W, H);
      this.buildAlmirahs(W, H);
      this.buildStudent();
      this.buildTableCollider(W, H);
      this.buildMuteButton(W);

      this.itemGroup = this.physics.add.group();
      this.physics.add.collider(this.itemGroup, this.tableStatic);
      this.physics.add.collider(this.itemGroup, this.itemGroup);

      // Table starts ALMOST EMPTY: ONLY Safety Goggles & Lab Gloves if not already worn!
      if (!state.gogglesOn) this.spawnItem("safety-goggles", true, false, this.tableX + 52);
      if (!state.glovesOn) this.spawnItem("safety-gloves", true, false, this.tableX + this.tableW - 52);

      // Continuous flame particles on fixed burner (only when ON)
      this.time.addEvent({
        delay: 85,
        loop: true,
        callback: () => {
          if (items["burner"] && state.burnerOn) {
            const b = items["burner"];
            const isDazzling = state.burned;
            const col = isDazzling ? 0xffffff : Math.random() > 0.4 ? 0xfbbf24 : 0xf97316;
            this.burstParticles(b.x, b.y - 44, col, isDazzling ? 5 : 2, -62, isDazzling ? 24 : 10, isDazzling ? 460 : 340, isDazzling ? 1.2 : 0.7);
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
            this.burstParticles(f.x + Phaser.Math.Between(-14, 14), f.y + 8, 0xe0f2fe, 2, -72, 14, 680, 0.7);
          }
        }
      });

      if (activityId === "activity-1-3") {
        this.tempText = this.add.text(this.tableX + this.tableW - 12, this.tableTopY - 94, "Temp: 25°C", {
          fontSize: "11px",
          fontStyle: "bold",
          color: "#0f172a",
          backgroundColor: "rgba(255,255,255,0.92)",
          padding: { x: 7, y: 3 },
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

    drawBackWall(W, H) {
      const g = this.add.graphics().setDepth(D_WALL);
      g.fillGradientStyle(0xe8f1f8, 0xe8f1f8, 0xf8fafc, 0xf8fafc, 1);
      g.fillRect(0, 0, W, H);
      g.lineStyle(1, 0xd8e4ef, 0.8);
      for (let x = 0; x < W; x += 48) g.lineBetween(x, 0, x, this.tableTopY);
      for (let y = 0; y < this.tableTopY; y += 38) g.lineBetween(0, y, W, y);

      // Centered REAL 18-column Periodic Table chart on the back wall (no dummy shelf!)
      const maxPTW = Math.max(140, Math.min(270, this.tableW - 24));
      const pH = Math.round(maxPTW * 0.52);
      const pX = Math.round((W - maxPTW) / 2);
      const pY = Math.round(H * 0.08);
      g.fillStyle(0xffffff, 1);
      g.lineStyle(2, 0x334155, 1);
      g.fillRoundedRect(pX, pY, maxPTW, pH, 5);
      g.strokeRoundedRect(pX, pY, maxPTW, pH, 5);

      this.add.text(pX + maxPTW / 2, pY + 8, "PERIODIC TABLE OF ELEMENTS", {
        fontSize: Math.max(6, Math.round(maxPTW * 0.032)) + "px",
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
      const cw = (maxPTW - 10) / 18;
      const ch = (pH - 22) / 7;
      const showText = cw >= 9.5;
      const symFont = Math.max(5, Math.floor(cw * 0.46)) + "px";
      const getCol = (c, s) => {
        if (s === "H") return 0xbbf7d0;
        if (c === 17) return 0xe9d5ff;
        if (c === 16) return 0xfef08a;
        if (c === 0) return 0xfecaca;
        if (c === 1) return 0xfed7aa;
        if (c >= 2 && c <= 11) return 0xbae6fd;
        return 0xbbf7d0;
      };
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 18; c++) {
          const sym = ptRows[r][c];
          if (!sym) continue;
          const ex = pX + 5 + c * cw;
          const ey = pY + 17 + r * ch;
          g.fillStyle(getCol(c, sym), 1);
          g.fillRect(ex, ey, cw - 0.8, ch - 0.8);
          if (showText) {
            this.add.text(ex + (cw - 0.8) / 2, ey + (ch - 0.8) / 2, sym, {
              fontSize: symFont,
              fontStyle: "bold",
              color: "#0f172a",
              fontFamily: "system-ui, sans-serif"
            }).setOrigin(0.5).setDepth(D_WALL + 1);
          }
        }
      }
      // Make back-wall Periodic Table clickable -> opens interactive INL-style table
      const ptHit = this.add.zone(pX + maxPTW / 2, pY + pH / 2, maxPTW, pH).setDepth(D_WALL + 2).setInteractive({ useHandCursor: true });
      ptHit.on("pointerdown", () => this.openPeriodicTable());
      this.add.text(pX + maxPTW / 2, pY + pH + 8, "Tap to explore", {
        fontSize: "8.5px",
        fontStyle: "bold",
        color: "#0284c7",
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(0.5, 0).setDepth(D_WALL + 1);
    }

    openPeriodicTable() {
      if (this.openOverlay) {
        this.openOverlay.destroy();
        this.openOverlay = null;
      }
      const W = this.scale.width;
      const H = this.scale.height;
      // Hide top stepPill while Periodic Table modal is open
      stepPill.style.display = "none";
      const ov = this.add.container(0, 0).setDepth(D_MODAL);
      const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x0f172a, 0.82).setInteractive();
      const boxW = Math.min(W - 16, 680);
      const boxH = Math.min(H - 16, 390);
      const bx = (W - boxW) / 2;
      const by = (H - boxH) / 2;

      const panel = this.add.graphics();
      panel.fillStyle(0x0f172a, 1);
      panel.lineStyle(2.5, 0x38bdf8, 1);
      panel.fillRoundedRect(bx, by, boxW, boxH, 12);
      panel.strokeRoundedRect(bx, by, boxW, boxH, 12);

      const title = this.add.text(bx + 14, by + 12, "INTERACTIVE PERIODIC TABLE", {
        fontSize: "13px",
        fontStyle: "bold",
        color: "#e0f2fe",
        fontFamily: "system-ui, sans-serif"
      });
      const closeBtn = this.add.text(bx + boxW - 12, by + 10, "CLOSE ✕", {
        fontSize: "11px",
        fontStyle: "bold",
        color: "#0f172a",
        backgroundColor: "#38bdf8",
        padding: { x: 9, y: 4 },
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(1, 0).setInteractive({ useHandCursor: true });

      const infoBar = this.add.text(bx + boxW / 2, by + boxH - 22, "Tap any element to inspect its symbol, atomic number & group", {
        fontSize: "11px",
        fontStyle: "bold",
        color: "#f8fafc",
        backgroundColor: "#1e293b",
        padding: { x: 10, y: 6 },
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(0.5);

      ov.add([dim, panel, title, closeBtn, infoBar]);

      const elements = [
        [1,"H","Hydrogen",0,0,"Nonmetal"],[2,"He","Helium",17,0,"Noble Gas"],
        [3,"Li","Lithium",0,1,"Alkali Metal"],[4,"Be","Beryllium",1,1,"Alkaline Earth"],
        [5,"B","Boron",12,1,"Metalloid"],[6,"C","Carbon",13,1,"Nonmetal"],[7,"N","Nitrogen",14,1,"Nonmetal"],[8,"O","Oxygen",15,1,"Nonmetal"],[9,"F","Fluorine",16,1,"Halogen"],[10,"Ne","Neon",17,1,"Noble Gas"],
        [11,"Na","Sodium",0,2,"Alkali Metal"],[12,"Mg","Magnesium",1,2,"Alkaline Earth"],
        [13,"Al","Aluminium",12,2,"Post-Transition"],[14,"Si","Silicon",13,2,"Metalloid"],[15,"P","Phosphorus",14,2,"Nonmetal"],[16,"S","Sulfur",15,2,"Nonmetal"],[17,"Cl","Chlorine",16,2,"Halogen"],[18,"Ar","Argon",17,2,"Noble Gas"],
        [19,"K","Potassium",0,3,"Alkali Metal"],[20,"Ca","Calcium",1,3,"Alkaline Earth"],[21,"Sc","Scandium",2,3,"Transition"],[22,"Ti","Titanium",3,3,"Transition"],[23,"V","Vanadium",4,3,"Transition"],[24,"Cr","Chromium",5,3,"Transition"],[25,"Mn","Manganese",6,3,"Transition"],[26,"Fe","Iron",7,3,"Transition"],[27,"Co","Cobalt",8,3,"Transition"],[28,"Ni","Nickel",9,3,"Transition"],[29,"Cu","Copper",10,3,"Transition"],[30,"Zn","Zinc",11,3,"Transition"],[31,"Ga","Gallium",12,3,"Post-Transition"],[32,"Ge","Germanium",13,3,"Metalloid"],[33,"As","Arsenic",14,3,"Metalloid"],[34,"Se","Selenium",15,3,"Nonmetal"],[35,"Br","Bromine",16,3,"Halogen"],[36,"Kr","Krypton",17,3,"Noble Gas"],
        [37,"Rb","Rubidium",0,4,"Alkali Metal"],[38,"Sr","Strontium",1,4,"Alkaline Earth"],[39,"Y","Yttrium",2,4,"Transition"],[40,"Zr","Zirconium",3,4,"Transition"],[41,"Nb","Niobium",4,4,"Transition"],[42,"Mo","Molybdenum",5,4,"Transition"],[43,"Tc","Technetium",6,4,"Transition"],[44,"Ru","Ruthenium",7,4,"Transition"],[45,"Rh","Rhodium",8,4,"Transition"],[46,"Pd","Palladium",9,4,"Transition"],[47,"Ag","Silver",10,4,"Transition"],[48,"Cd","Cadmium",11,4,"Transition"],[49,"In","Indium",12,4,"Post-Transition"],[50,"Sn","Tin",13,4,"Post-Transition"],[51,"Sb","Antimony",14,4,"Metalloid"],[52,"Te","Tellurium",15,4,"Metalloid"],[53,"I","Iodine",16,4,"Halogen"],[54,"Xe","Xenon",17,4,"Noble Gas"],
        [55,"Cs","Cesium",0,5,"Alkali Metal"],[56,"Ba","Barium",1,5,"Alkaline Earth"],[72,"Hf","Hafnium",3,5,"Transition"],[73,"Ta","Tantalum",4,5,"Transition"],[74,"W","Tungsten",5,5,"Transition"],[75,"Re","Rhenium",6,5,"Transition"],[76,"Os","Osmium",7,5,"Transition"],[77,"Ir","Iridium",8,5,"Transition"],[78,"Pt","Platinum",9,5,"Transition"],[79,"Au","Gold",10,5,"Transition"],[80,"Hg","Mercury",11,5,"Transition"],[81,"Tl","Thallium",12,5,"Post-Transition"],[82,"Pb","Lead",13,5,"Post-Transition"],[83,"Bi","Bismuth",14,5,"Post-Transition"],[84,"Po","Polonium",15,5,"Metalloid"],[85,"At","Astatine",16,5,"Halogen"],[86,"Rn","Radon",17,5,"Noble Gas"],
        [87,"Fr","Francium",0,6,"Alkali Metal"],[88,"Ra","Radium",1,6,"Alkaline Earth"],[104,"Rf","Rutherfordium",3,6,"Transition"],[105,"Db","Dubnium",4,6,"Transition"],[106,"Sg","Seaborgium",5,6,"Transition"],[107,"Bh","Bohrium",6,6,"Transition"],[108,"Hs","Hassium",7,6,"Transition"],[109,"Mt","Meitnerium",8,6,"Transition"],[110,"Ds","Darmstadtium",9,6,"Transition"],[111,"Rg","Roentgenium",10,6,"Transition"],[112,"Cn","Copernicium",11,6,"Transition"],[113,"Nh","Nihonium",12,6,"Post-Transition"],[114,"Fl","Flerovium",13,6,"Post-Transition"],[115,"Mc","Moscovium",14,6,"Post-Transition"],[116,"Lv","Livermorium",15,6,"Post-Transition"],[117,"Ts","Tennessine",16,6,"Halogen"],[118,"Og","Oganesson",17,6,"Noble Gas"]
      ];
      const catColor = {
        "Alkali Metal": 0xef4444,
        "Alkaline Earth": 0xf97316,
        "Transition": 0x0ea5e9,
        "Post-Transition": 0x14b8a6,
        "Metalloid": 0xeab308,
        "Nonmetal": 0x22c55e,
        "Halogen": 0xa855f7,
        "Noble Gas": 0xec4899
      };

      const cw = (boxW - 24) / 18;
      const ch = Math.min(36, (boxH - 94) / 7);
      const startX = bx + 12;
      const startY = by + 40;

      elements.forEach(([num, sym, name, col, row, cat]) => {
        const cx = startX + col * cw + cw / 2;
        const cy = startY + row * ch + ch / 2;
        const tile = this.add.container(cx, cy);
        const bg = this.add.graphics();
        bg.fillStyle(catColor[cat] || 0x475569, 0.92);
        bg.lineStyle(1, 0x0f172a, 0.6);
        bg.fillRoundedRect(-cw / 2 + 1, -ch / 2 + 1, cw - 2, ch - 2, 3);
        bg.strokeRoundedRect(-cw / 2 + 1, -ch / 2 + 1, cw - 2, ch - 2, 3);

        const symT = this.add.text(0, 1, sym, {
          fontSize: Math.max(7, Math.floor(cw * 0.38)) + "px",
          fontStyle: "bold",
          color: "#0f172a",
          fontFamily: "system-ui, sans-serif"
        }).setOrigin(0.5);
        tile.add([bg, symT]);
        if (cw >= 24) {
          const numT = this.add.text(-cw / 2 + 3, -ch / 2 + 2, String(num), {
            fontSize: "6px",
            color: "#0f172a",
            fontFamily: "system-ui, sans-serif"
          });
          tile.add(numT);
        }
        tile.setSize(cw, ch).setInteractive({ useHandCursor: true });
        tile.on("pointerdown", () => {
          infoBar.setText(`#${num}  ${sym} — ${name}  (${cat})`);
          playTone("pop");
        });
        ov.add(tile);
      });

      closeBtn.on("pointerdown", () => {
        stepPill.style.display = "";
        ov.destroy();
        this.openOverlay = null;
      });
      this.openOverlay = ov;
    }

    replayReaction(slow = true) {
      const mult = slow ? 2.4 : 1;
      if (activityId === "activity-1-1" && items["burner"]) {
        const br = items["burner"];
        this.cameras.main.shake(slow ? 500 : 320, 0.01);
        this.burstParticles(br.x, br.y - 44, 0xffffff, 42, -120, 120, 820 * mult, 1.4);
        this.burstParticles(br.x, br.y - 34, 0xfef08a, 28, -95, 95, 720 * mult, 1.1);
        if (items["watch-glass"]) {
          const wg = items["watch-glass"];
          this.burstParticles(wg.x, wg.y - 26, 0xf1f5f9, 24, 65, 32, 900 * mult, 0.9);
        }
        this.studentReactionSequence();
        playTone("crackle");
        showToast("Slow-Mo Replay: Dazzling white flame aur safed MgO ash!");
      } else if (activityId === "activity-1-2" && items["test-tube"]) {
        const tt = items["test-tube"];
        this.burstParticles(tt.x, tt.y - 16, 0xfacc15, 36, 78, 26, 950 * mult, 1.0);
        this.burstParticles(tt.x, tt.y - 4, 0xeab308, 26, 60, 22, 1100 * mult, 0.85);
        this.studentReactionSequence();
        playTone("chime");
        showToast("Slow-Mo Replay: Rang badla aur peela Lead Iodide precipitate neeche baitha!");
      } else if (activityId === "activity-1-3" && items["conical-flask"]) {
        const fl = items["conical-flask"];
        this.burstParticles(fl.x, fl.y, 0xe0f2fe, 28, -98, 40, 850 * mult, 0.95);
        this.burstParticles(fl.x, fl.y - 8, 0xf87171, 20, -90, 44, 880 * mult, 0.9);
        this.studentReactionSequence();
        playTone("fizz");
        showToast("Slow-Mo Replay: H₂ bubbles aur flask ki garmi!");
      }
    }

    buildAlmirahs(W, H) {
      const aY = Math.round(H * 0.14);
      const aH = Math.round(H * 0.82);
      const aW = this.almW;

      const drawOne = (x, title, accent, which) => {
        const g = this.add.graphics().setDepth(D_ALMIRAH);
        // Cabinet body
        g.fillStyle(0x334155, 1);
        g.fillRoundedRect(x, aY, aW, aH, 8);
        // Double closed doors
        g.fillStyle(accent, 1);
        g.lineStyle(2, 0x1e293b, 1);
        g.fillRoundedRect(x + 5, aY + 26, aW / 2 - 7, aH - 34, 4);
        g.strokeRoundedRect(x + 5, aY + 26, aW / 2 - 7, aH - 34, 4);
        g.fillRoundedRect(x + aW / 2 + 2, aY + 26, aW / 2 - 7, aH - 34, 4);
        g.strokeRoundedRect(x + aW / 2 + 2, aY + 26, aW / 2 - 7, aH - 34, 4);
        // Handles
        g.fillStyle(0xe2e8f0, 1);
        g.fillRect(x + aW / 2 - 8, aY + aH / 2 - 14, 4, 28);
        g.fillRect(x + aW / 2 + 4, aY + aH / 2 - 14, 4, 28);

        this.add.text(x + aW / 2, aY + 13, title, {
          fontSize: aW < 70 ? "7.5px" : "8.5px",
          fontStyle: "bold",
          color: "#ffffff",
          fontFamily: "system-ui, sans-serif"
        }).setOrigin(0.5).setDepth(D_ALMIRAH + 1);

        const openBtn = this.add.text(x + aW / 2, aY + aH / 2 + 24, "OPEN", {
          fontSize: aW < 70 ? "8.5px" : "9.5px",
          fontStyle: "bold",
          color: "#0f172a",
          backgroundColor: "#ffffff",
          padding: { x: 6, y: 4 },
          fontFamily: "system-ui, sans-serif"
        }).setOrigin(0.5).setDepth(D_ALMIRAH + 2).setInteractive({ useHandCursor: true });

        openBtn.on("pointerdown", () => this.openAlmirah(which, null));
      };

      drawOne(0, "EQUIPMENT", 0x475569, "equipment");
      drawOne(W - aW, "CHEMICALS", 0x0f766e, "chemicals");
    }

    // Zoomed-in Almirah modal inside Phaser
    openAlmirah(which, highlightId = null) {
      if (this.openOverlay) {
        this.openOverlay.destroy();
        this.openOverlay = null;
      }
      const W = this.scale.width;
      const H = this.scale.height;
      const list = which === "equipment" ? EQUIPMENT_IDS : CHEMICAL_IDS;
      const selected = new Set();

      // Subtle camera zoom-in feel
      this.tweens.add({ targets: this.cameras.main, zoom: 1.04, duration: 200, ease: "Quad.easeOut" });

      // Hide top stepPill while Periodic Table modal is open
      stepPill.style.display = "none";
      const ov = this.add.container(0, 0).setDepth(D_MODAL);
      const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x0f172a, 0.72).setInteractive();
      const boxW = Math.min(W - 24, 520);
      const boxH = Math.min(H - 24, 420);
      const bx = (W - boxW) / 2;
      const by = (H - boxH) / 2;

      const panel = this.add.graphics();
      panel.fillStyle(0xf8fafc, 1);
      panel.lineStyle(3, which === "equipment" ? 0x334155 : 0x0f766e, 1);
      panel.fillRoundedRect(bx, by, boxW, boxH, 14);
      panel.strokeRoundedRect(bx, by, boxW, boxH, 14);

      const title = this.add.text(bx + 16, by + 16, which === "equipment" ? "EQUIPMENT ALMIRAH (Tap to select)" : "CHEMICALS ALMIRAH (Tap to select)", {
        fontSize: "13px",
        fontStyle: "bold",
        color: "#0f172a",
        fontFamily: "system-ui, sans-serif"
      });

      const closeBtn = this.add.text(bx + boxW - 14, by + 14, "CLOSE & TAKE →", {
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "#0284c7",
        padding: { x: 10, y: 5 },
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(1, 0).setInteractive({ useHandCursor: true });

      ov.add([dim, panel, title, closeBtn]);

      const cols = boxW > 380 ? 3 : 2;
      const pad = 14;
      const cardW = (boxW - pad * (cols + 1)) / cols;
      const cardH = 88;

      list.forEach((id, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = bx + pad + col * (cardW + pad) + cardW / 2;
        const cy = by + 56 + row * (cardH + 10) + cardH / 2;
        const isGlow = highlightId === id;

        const card = this.add.container(cx, cy);
        const bg = this.add.graphics();
        const drawBg = (sel) => {
          bg.clear();
          bg.fillStyle(sel ? 0xdcfce7 : isGlow ? 0xfef9c3 : 0xffffff, 1);
          bg.lineStyle(sel ? 3 : isGlow ? 3 : 1.5, sel ? 0x16a34a : isGlow ? 0xeab308 : 0xcbd5e1, 1);
          bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
          bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
        };
        drawBg(false);

        const art = this.drawItemGraphic(id);
        art.setScale(0.75).setPosition(0, -10);
        const lbl = this.add.text(0, 26, objectsDB[id] ? objectsDB[id].label : id, {
          fontSize: "10.5px",
          fontStyle: "bold",
          color: "#0f172a",
          align: "center",
          wordWrap: { width: cardW - 10 },
          fontFamily: "system-ui, sans-serif"
        }).setOrigin(0.5);

        card.add([bg, art, lbl]);
        card.setSize(cardW, cardH).setInteractive({ useHandCursor: true });

        if (isGlow) {
          this.tweens.add({ targets: card, scale: 1.06, duration: 400, yoyo: true, repeat: -1 });
        }

        card.on("pointerdown", () => {
          if (selected.has(id)) {
            selected.delete(id);
            drawBg(false);
          } else {
            selected.add(id);
            drawBg(true);
            playTone("pop");
          }
        });

        ov.add(card);
      });

      closeBtn.on("pointerdown", () => {
        stepPill.style.display = "";
        this.tweens.add({ targets: this.cameras.main, zoom: 1, duration: 200, ease: "Quad.easeOut" });
        ov.destroy();
        this.openOverlay = null;
        // Fly selected items to the lab table!
        selected.forEach((id) => this.spawnItem(id, false, false));
        updateStepUI();
      });

      this.openOverlay = ov;
    }

    buildStudent() {
      const c = this.add.container(this.studentX, this.studentY).setDepth(D_STUDENT);
      const s = this.scale.height < 520 ? 0.9 : 1.15;
      c.setScale(s);
      this.studentBaseScale = s;

      const body = this.add.graphics();
      body.fillStyle(0xffffff, 1);
      body.lineStyle(3, 0x0284c7, 1);
      body.fillRoundedRect(-56, -106, 112, 118, 28);
      body.strokeRoundedRect(-56, -106, 112, 118, 28);
      body.fillStyle(0x0284c7, 1);
      body.fillTriangle(-16, -106, 16, -106, 0, -66);
      body.lineStyle(2, 0x94a3b8, 1);
      body.lineBetween(0, -66, 0, 12);

      const headGrp = this.add.container(0, -140);
      const head = this.add.graphics();
      head.fillStyle(0xfed7aa, 1);
      head.lineStyle(3, 0x9a3412, 1);
      head.fillCircle(0, 0, 36);
      head.strokeCircle(0, 0, 36);
      head.fillStyle(0x1e293b, 1);
      head.beginPath();
      head.arc(0, -6, 37, Math.PI, Math.PI * 2);
      head.closePath();
      head.fillPath();

      const leftEye = this.add.circle(-12, 2, 4, 0x0f172a);
      const rightEye = this.add.circle(12, 2, 4, 0x0f172a);
      const mouth = this.add.graphics();
      mouth.lineStyle(3, 0x9a3412, 1);
      mouth.beginPath();
      mouth.arc(0, 11, 9, 0.2, Math.PI - 0.2);
      mouth.strokePath();

      const goggles = this.add.graphics();
      goggles.fillStyle(0x7dd3fc, 0.72);
      goggles.lineStyle(3.5, 0x0284c7, 1);
      goggles.fillRoundedRect(-28, -9, 56, 20, 8);
      goggles.strokeRoundedRect(-28, -9, 56, 20, 8);
      goggles.setVisible(state.gogglesOn);

      headGrp.add([head, leftEye, rightEye, mouth, goggles]);

      const hand = this.add.graphics();
      const drawHand = (gloved) => {
        hand.clear();
        hand.fillStyle(gloved ? 0x60a5fa : 0xfed7aa, 1);
        hand.lineStyle(2.5, gloved ? 0x1d4ed8 : 0x9a3412, 1);
        hand.fillCircle(44, -54, 13);
        hand.strokeCircle(44, -54, 13);
      };
      drawHand(state.glovesOn);
      hand.setVisible(false);

      c.add([body, headGrp, hand]);

      this.tweens.add({ targets: c, y: this.studentY - 4, scaleY: s * 1.02, duration: 1850, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.time.addEvent({ delay: 3100, loop: true, callback: () => this.tweens.add({ targets: [leftEye, rightEye], scaleY: 0.1, duration: 90, yoyo: true }) });

      this.student = { container: c, headGrp, goggles, hand, drawHand };
    }

    buildTableCollider(W, H) {
      const tY = this.tableTopY;
      const g = this.add.graphics().setDepth(D_TABLE);
      g.fillStyle(0x475569, 1);
      g.fillRect(this.tableX, tY - 8, this.tableW, 14);
      g.fillStyle(0x334155, 1);
      g.fillRect(this.tableX, tY + 6, this.tableW, 10);
      g.fillGradientStyle(0x1e293b, 0x1e293b, 0x0f172a, 0x0f172a, 1);
      g.fillRect(this.tableX, tY + 16, this.tableW, H - (tY + 16));
      // Real lab cabinet doors & handles along the bench apron
      const cabCount = this.tableW > 380 ? 3 : 2;
      const cabW = this.tableW / cabCount;
      for (let i = 0; i < cabCount; i++) {
        const cx = this.tableX + i * cabW;
        g.lineStyle(1.5, 0x334155, 0.9);
        g.strokeRect(cx + 6, tY + 22, cabW - 12, Math.max(12, H - tY - 28));
        g.fillStyle(0x94a3b8, 0.85);
        g.fillRoundedRect(cx + cabW / 2 - 12, tY + 30, 24, 4, 2);
      }
      g.lineStyle(2, 0x94a3b8, 0.7);
      g.lineBetween(this.tableX, tY - 8, this.tableX + this.tableW, tY - 8);

      this.tableStatic = this.physics.add.staticGroup();
      const zone = this.add.zone(this.tableX + this.tableW / 2, tY + 42, this.tableW, 100);
      this.physics.add.existing(zone, true);
      this.tableStatic.add(zone);
    }

    buildMuteButton(W) {
      const btn = this.add.text(this.tableX + this.tableW - 8, 10, muted ? "🔇" : "🔊", {
        fontSize: "17px",
        backgroundColor: "rgba(255,255,255,0.9)",
        padding: { x: 6, y: 3 },
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(1, 0).setDepth(D_FX + 10).setInteractive({ useHandCursor: true });
      btn.on("pointerdown", () => {
        muted = !muted;
        btn.setText(muted ? "🔇" : "🔊");
      });
    }

    studentHappyBounce() {
      this.tweens.add({ targets: this.student.container, y: this.studentY - 12, duration: 160, yoyo: true, ease: "Quad.easeOut" });
    }

    studentHeadShake() {
      const h = this.student.headGrp;
      this.tweens.add({ targets: h, x: 9, duration: 75, yoyo: true, repeat: 2, onComplete: () => { h.x = 0; } });
    }

    studentReactionSequence() {
      const c = this.student.container;
      const hand = this.student.hand;
      hand.setVisible(true).setPosition(44, -54);
      this.tweens.add({ targets: hand, y: -112, x: 26, duration: 240, ease: "Back.easeOut" });
      this.tweens.add({
        targets: c,
        x: this.studentX - 20,
        y: this.studentY - 10,
        duration: 260,
        onComplete: () => {
          this.tweens.add({
            targets: c,
            x: this.studentX + 8,
            y: this.studentY + 4,
            duration: 380,
            delay: 420,
            onComplete: () => {
              hand.setVisible(false);
              this.tweens.add({ targets: c, x: this.studentX, y: this.studentY, duration: 260 });
            }
          });
        }
      });
    }

    putOnGoggles() {
      if (state.gogglesOn) return;
      state.gogglesOn = true;
      const gItem = items["safety-goggles"];
      if (gItem) {
        gItem.body.setAllowGravity(false);
        this.tweens.add({
          targets: gItem,
          x: this.studentX,
          y: this.studentY - 140 * this.studentBaseScale,
          scale: 0.7,
          duration: 340,
          ease: "Back.easeIn",
          onComplete: () => {
            gItem.destroy();
            delete items["safety-goggles"];
            this.student.goggles.setVisible(true);
            this.studentHappyBounce();
            playTone("chime");
            showToast("Goggles pehen liye! Ab aankhein safe hain.");
          }
        });
      }
    }

    drawItemGraphic(id) {
      const g = this.add.graphics();
      if (id === "burner") {
        g.fillStyle(0x64748b, 1);
        g.lineStyle(2, 0x1e293b, 1);
        g.fillRoundedRect(-26, 20, 52, 9, 4);
        g.strokeRoundedRect(-26, 20, 52, 9, 4);
        g.lineStyle(4, 0x94a3b8, 1);
        g.lineBetween(-16, 21, -7, 10);
        g.lineBetween(16, 21, 7, 10);
        g.fillStyle(0x94a3b8, 1);
        g.lineStyle(1.5, 0x334155, 1);
        g.fillRect(6, 10, 20, 6);
        g.fillStyle(0xcbd5e1, 1);
        g.fillRect(-6, -24, 12, 34);
        g.strokeRect(-6, -24, 12, 34);
        g.fillStyle(0x92400e, 1);
        g.fillRect(-7, -34, 14, 11);
        g.strokeRect(-7, -34, 14, 11);
        g.fillStyle(state.burnerOn ? 0x16a34a : 0x64748b, 1);
        g.fillRoundedRect(-12, 21, 24, 7, 3.5);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(state.burnerOn ? 6 : -6, 24.5, 2.8);
        if (state.burnerOn) {
          if (!state.burned) {
            g.fillStyle(0xf97316, 0.85);
            g.fillEllipse(0, -40, 14, 14);
          } else {
            // Pure dazzling white glow for magnesium flame (no blue!)
            g.fillStyle(0xffffff, 0.95);
            g.fillCircle(0, -48, 18);
          }
          g.fillStyle(state.burned ? 0xffffff : 0xfef3c7, 0.98);
          g.fillTriangle(-7, -38, 7, -38, -1, state.burned ? -76 : -66);
          g.fillStyle(state.burned ? 0xffffff : 0xfde047, 0.85);
          g.fillEllipse(0, -49, state.burned ? 12 : 8, state.burned ? 28 : 22);
        }
      } else if (id === "magnesium-ribbon") {
        g.lineStyle(9, state.cleaned ? 0xf8fafc : 0x64748b, 1);
        g.beginPath();
        g.moveTo(-24, 10);
        g.lineTo(-6, -10);
        g.lineTo(10, 8);
        g.lineTo(24, -12);
        g.strokePath();
      } else if (id === "sandpaper") {
        g.fillStyle(0xd97706, 1);
        g.lineStyle(3, 0x92400e, 1);
        g.fillRoundedRect(-24, -18, 48, 36, 6);
        g.strokeRoundedRect(-24, -18, 48, 36, 6);
      } else if (id === "tongs") {
        g.lineStyle(5, 0x334155, 1);
        g.lineBetween(-22, 22, 16, -16);
        g.lineBetween(-12, 26, 22, -10);
        g.fillStyle(0x0f172a, 1);
        g.fillCircle(-22, 22, 4.5);
        g.fillCircle(-12, 26, 4.5);
        if (state.holdingRibbon) {
          const rLen = state.burned ? 12 : 34;
          g.lineStyle(state.burned ? 4 : 7, 0xf8fafc, 1);
          g.lineBetween(14, -14, 14 + rLen, -24);
        }
      } else if (id === "watch-glass") {
        g.fillStyle(0xbae6fd, 0.58);
        g.lineStyle(3, 0x475569, 1);
        g.fillEllipse(0, 12, 62, 20);
        g.strokeEllipse(0, 12, 62, 20);
        if (state.burned) {
          g.fillStyle(0xf8fafc, 1);
          g.fillEllipse(0, 10, 36, 11);
        }
      } else if (id === "safety-goggles") {
        g.fillStyle(0x7dd3fc, 0.85);
        g.lineStyle(3, 0x0284c7, 1);
        g.fillRoundedRect(-24, -10, 48, 20, 8);
        g.strokeRoundedRect(-24, -10, 48, 20, 8);
      } else if (id === "safety-gloves") {
        g.fillStyle(0xbfdbfe, 1);
        g.lineStyle(2.5, 0x1d4ed8, 1);
        g.fillRoundedRect(-14, -14, 28, 30, 8);
        g.strokeRoundedRect(-14, -14, 28, 30, 8);
      } else if (id === "test-tube") {
        g.fillStyle(0xffffff, 0.9);
        g.lineStyle(3, 0x334155, 1);
        g.fillRoundedRect(-16, -34, 32, 66, 14);
        g.strokeRoundedRect(-16, -34, 32, 66, 14);
        if (state.hasKI) {
          g.fillStyle(0xfef08a, 1);
          g.fillRoundedRect(-13, -6, 26, 36, 10);
          g.fillStyle(0xeab308, 1);
          g.fillRoundedRect(-13, 18, 26, 12, 8);
        } else if (state.hasLead) {
          g.fillStyle(0xbae6fd, 0.92);
          g.fillRoundedRect(-13, 2, 26, 28, 10);
        }
      } else if (id === "conical-flask") {
        g.fillStyle(0xffffff, 0.92);
        g.lineStyle(3, 0x334155, 1);
        g.beginPath();
        g.moveTo(-10, -34); g.lineTo(10, -34); g.lineTo(10, -14);
        g.lineTo(30, 28); g.lineTo(-30, 28); g.lineTo(-10, -14);
        g.closePath();
        g.fillPath();
        g.strokePath();
        if (state.hasAcid) {
          g.fillStyle(0xbae6fd, 0.9);
          g.fillTriangle(-24, 24, 24, 24, 0, -4);
        }
        if (state.hasZinc) {
          g.fillStyle(0x475569, 1);
          g.fillCircle(-10, 21, 4.5); g.fillCircle(0, 22, 5); g.fillCircle(10, 20, 4.5);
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
        g.fillRoundedRect(-18, -14, 36, 42, 7);
        g.strokeRoundedRect(-18, -14, 36, 42, 7);
        g.fillStyle(cap, 1);
        g.fillRoundedRect(-11, -24, 22, 10, 3);
      } else if (id === "zinc-granules") {
        g.fillStyle(0x64748b, 1);
        g.fillCircle(-10, 8, 9); g.fillCircle(10, 10, 10); g.fillCircle(0, -8, 8);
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

    spawnItem(id, silent = false, isFixed = false, customX = null) {
      if (items[id]) {
        if (!silent) showToast(`${objectsDB[id].label} pehle se table par hai!`);
        return;
      }
      const obj = objectsDB[id];
      const minX = this.tableX + 36;
      const maxX = this.tableX + this.tableW - 36;
      const x = customX !== null ? Phaser.Math.Clamp(customX, minX, maxX) : Phaser.Math.Between(minX + 10, maxX - 10);
      const startY = isFixed ? this.tableTopY - 40 : this.tableTopY - 140;

      const c = this.add.container(x, startY).setDepth(D_OBJ);
      const art = this.drawItemGraphic(id);
      const label = this.add.text(0, 36, obj.label, {
        fontSize: this.tableW < 340 ? "8px" : "9px",
        fontStyle: "bold",
        color: "#0f172a",
        backgroundColor: "rgba(255,255,255,0.94)",
        padding: { x: 3.5, y: 1.5 },
        wordWrap: { width: 70 },
        align: "center",
        fontFamily: "system-ui, sans-serif"
      }).setOrigin(0.5);
      const shadow = this.add.ellipse(x, this.tableTopY - 4, 48, 10, 0x0f172a, 0.22).setDepth(D_SHADOW).setVisible(false);

      c.add([art, label]);
      c.artObj = art;
      c.labelObj = label;
      c.shadowObj = shadow;
      c.itemId = id;
      c.isFixed = isFixed;
      c.setSize(62, 62);

      this.physics.world.enable(c);
      c.body.setSize(56, 58);
      c.body.setOffset(-28, -29);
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
        // Allow dragging all the way over left/right almirahs to put items back!
        c.x = Phaser.Math.Clamp(dragX, 20, this.scale.width - 20);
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
        } else if (id === "safety-gloves") {
          state.glovesOn = true;
          this.student.drawHand(true);
          c.destroy();
          delete items["safety-gloves"];
          this.studentHappyBounce();
          playTone("pop");
          showToast("Gloves pehen liye! Haath chemicals se safe hain.");
        } else if (id === "burner") {
          state.burnerOn = !state.burnerOn;
          this.refreshItem("burner");
          c.labelObj.setText(state.burnerOn ? "Burner: ON" : "Burner: OFF");
          playTone("pop");
          showToast(state.burnerOn ? "Burner ON ho gaya!" : "Burner OFF ho gaya.");
          updateStepUI();
        } else if (activityId === "activity-1-3" && id === "conical-flask" && state.hasAcid && !state.touchedWarm) {
          state.touchedWarm = true;
          state.done = true;
          this.refreshItem("conical-flask");
          this.burstParticles(c.x, c.y - 10, 0xf87171, 24, -95, 50, 800, 0.95);
          if (this.tempText) {
            this.tweens.addCounter({
              from: 25, to: 42, duration: 900,
              onUpdate: (tw) => {
                this.tempText.setText(`Temp: ${Math.round(tw.getValue())}°C ↑`);
                this.tempText.setStyle({ color: "#b91c1c", backgroundColor: "#fee2e2" });
              }
            });
          }
          this.studentReactionSequence();
          playTone("chime");
          showToast("Flask garam hai! Exothermic reaction — temperature badh gaya.");
          updateStepUI(true);
        }
      });

      items[id] = c;
      updateStepUI();
    }

    checkCombine(src) {
      const sid = src.itemId;
      const W = this.scale.width;
      const overLeft = src.x < this.almW + 12;
      const overRight = src.x > W - this.almW - 12;

      // Put items back into their matching almirah!
      if (overLeft || overRight) {
        if (sid === "safety-goggles" || sid === "safety-gloves") {
          this.tweens.add({ targets: src, x: this.tableX + (sid === "safety-goggles" ? 52 : this.tableW - 52), duration: 240, ease: "Back.easeOut" });
          showToast("Goggles aur Gloves hamesha table par rahenge!");
          return;
        }
        const isEquip = EQUIPMENT_IDS.includes(sid);
        if ((isEquip && overLeft) || (!isEquip && overRight)) {
          src.body.setAllowGravity(false);
          this.tweens.add({
            targets: src,
            x: overLeft ? this.almW / 2 : W - this.almW / 2,
            scale: 0.2,
            alpha: 0,
            duration: 240,
            onComplete: () => {
              src.shadowObj.destroy();
              src.destroy();
              delete items[sid];
              playTone("pop");
              showToast(`${objectsDB[sid].label} wapas almirah me rakh diya!`);
              updateStepUI();
            }
          });
          return;
        } else {
          this.studentHeadShake();
          this.tweens.add({ targets: src, x: Math.round(W / 2), duration: 260, ease: "Back.easeOut" });
          showToast(isEquip ? "Ye Equipment hai — left (baayi) almirah me rakho!" : "Ye Chemical hai — right (daayi) almirah me rakho!");
          return;
        }
      }

      if (sid === "safety-goggles" && Phaser.Math.Distance.Between(src.x, src.y, this.studentX, this.studentY - 120) < 120) {
        this.putOnGoggles();
        return;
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
      // Consequence, NOT a locked door!
      const risky = CHEMICALS.includes(a) || CHEMICALS.includes(b) || a === "burner" || b === "burner";
      const missingSafety = !state.gogglesOn || !state.glovesOn;

      if (activityId === "activity-1-1") {
        if ((a === "sandpaper" && b === "magnesium-ribbon") || (a === "magnesium-ribbon" && b === "sandpaper")) {
          if (!state.cleaned) {
            state.cleaned = true;
            this.refreshItem("magnesium-ribbon");
            this.burstParticles(items["magnesium-ribbon"].x, items["magnesium-ribbon"].y, 0xfef08a, 16, -45, 48, 460, 0.72);
            this.studentHappyBounce();
            playTone("pop");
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
            showToast("Tongs se ribbon pakad liya! Ab Burner ON karke flame par le jaao.");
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
            showToast("Pehle sandpaper se ribbon saaf karo — upar oxide ki parat hai.");
            return;
          }
          if (!state.holdingRibbon) {
            this.studentHeadShake();
            showToast("Pehle Tongs (chimta) se ribbon pakdo — haath jal sakta hai!");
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
            this.burstParticles(br.x, br.y - 44, 0xffffff, 38, -110, 110, 780, 1.3);
            this.burstParticles(br.x, br.y - 34, 0xfef08a, 24, -85, 90, 680, 1.0);
            if (items["watch-glass"]) {
              this.refreshItem("watch-glass");
              const wg = items["watch-glass"];
              this.burstParticles(wg.x, wg.y - 26, 0xf1f5f9, 20, 62, 30, 850, 0.85);
            }
            this.studentReactionSequence();
            playTone("crackle");
            showToast(
              missingSafety
                ? "Dazzling white flame! ⚠️ Bina goggles/gloves ke aankhein/haath ko nuksaan ho sakta hai!"
                : "Dazzling white flame! Watch-glass me safed MgO ash jama hua."
            );
            updateStepUI(true);
          }
        }
      }

      if (activityId === "activity-1-2") {
        if ((a === "lead-nitrate" && b === "test-tube") || (a === "test-tube" && b === "lead-nitrate")) {
          state.hasLead = true;
          this.refreshItem("test-tube");
          const tt = items["test-tube"];
          this.burstParticles(tt.x, tt.y - 14, 0xbae6fd, 14, -40, 22, 520, 0.72);
          this.studentHappyBounce();
          playTone("pour");
          showToast(risky && missingSafety ? "Lead Nitrate bhar gaya! (Note: asli lab me goggles/gloves pehnein)" : "Lead Nitrate test tube me bhar gaya!");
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
            showToast("Rang badal gaya! Peela precipitate (Lead Iodide) neeche baith raha hai.");
            updateStepUI(true);
          }
        }
      }

      if (activityId === "activity-1-3") {
        if ((a === "zinc-granules" && b === "conical-flask") || (a === "conical-flask" && b === "zinc-granules")) {
          state.hasZinc = true;
          this.refreshItem("conical-flask");
          this.studentHappyBounce();
          playTone("pop");
          showToast("Zinc granules flask me daal diye!");
          updateStepUI();
          return;
        }
        if ((a === "dilute-acid" && b === "conical-flask") || (a === "conical-flask" && b === "dilute-acid")) {
          if (!state.hasZinc) {
            this.studentHeadShake();
            showToast("Pehle Zinc Granules flask me daalo — acid akela bubbles nahi banata.");
            return;
          }
          if (!state.hasAcid) {
            state.hasAcid = true;
            this.refreshItem("conical-flask");
            const fl = items["conical-flask"];
            this.burstParticles(fl.x, fl.y, 0xe0f2fe, 24, -95, 38, 780, 0.85);
            this.studentReactionSequence();
            playTone("fizz");
            showToast(
              missingSafety
                ? "H₂ bubbles uth rahe hain! ⚠️ Acid ke saath goggles/gloves zaroor pehnein!"
                : "H₂ gas ke bubbles uth rahe hain! Ab flask tap karke garmi feel karo."
            );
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
