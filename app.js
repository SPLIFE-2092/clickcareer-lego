(function () {
  const activityId = document.body.dataset.activityId;
  const activity = window.CC_ACTIVITIES[activityId];
  const objectsDB = window.CC_OBJECTS;

  if (!activity) return;

  const board = document.getElementById("board");
  const boardEmpty = document.getElementById("boardEmpty");
  const stepPill = document.getElementById("stepPill");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");
  const toast = document.getElementById("toast");
  const hintBtn = document.getElementById("hintBtn");
  const hintBox = document.getElementById("hintBox");
  const resetBtn = document.getElementById("resetBtn");
  const resultCard = document.getElementById("resultCard");
  const resultObs = document.getElementById("resultObs");
  const resultSafety = document.getElementById("resultSafety");
  const promptEl = document.getElementById("promptText");

  promptEl.innerHTML = `<strong>${activity.title}:</strong> ${activity.prompt}`;
  hintBox.textContent = activity.hint;
  resultObs.textContent = activity.observation;
  resultSafety.textContent = activity.safety;

  let items = {}; // id -> { id, el, x, y }
  let selectedId = null;
  let toastTimer = null;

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

  const studentSvgNoGoggles = `<svg viewBox="0 0 70 84" fill="none">
    <path d="M16 82 C16 58, 54 58, 54 82 Z" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/>
    <path d="M29 58 L35 69 L41 58" stroke="#0284c7" stroke-width="2"/>
    <circle cx="35" cy="34" r="18" fill="#fed7aa" stroke="#9a3412" stroke-width="2.2"/>
    <path d="M17 31 C17 16, 53 16, 53 31 C48 22, 22 22, 17 31 Z" fill="#1e293b"/>
    <circle cx="29" cy="35" r="2.2" fill="#0f172a"/>
    <circle cx="41" cy="35" r="2.2" fill="#0f172a"/>
    <path d="M29 43 Q35 47 41 43" stroke="#9a3412" stroke-width="2" stroke-linecap="round"/>
  </svg>`;

  const studentSvgWithGoggles = `<svg viewBox="0 0 70 84" fill="none">
    <path d="M16 82 C16 58, 54 58, 54 82 Z" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/>
    <path d="M29 58 L35 69 L41 58" stroke="#0284c7" stroke-width="2"/>
    <circle cx="35" cy="34" r="18" fill="#fed7aa" stroke="#9a3412" stroke-width="2.2"/>
    <path d="M17 31 C17 16, 53 16, 53 31 C48 22, 22 22, 17 31 Z" fill="#1e293b"/>
    <rect x="20" y="29" width="30" height="11" rx="4.5" fill="#bae6fd" fill-opacity="0.78" stroke="#0284c7" stroke-width="2.5"/>
    <line x1="17" y1="34" x2="20" y2="34" stroke="#0f172a" stroke-width="2.2"/>
    <line x1="50" y1="34" x2="53" y2="34" stroke="#0f172a" stroke-width="2.2"/>
    <circle cx="29" cy="34.5" r="2" fill="#0f172a"/>
    <circle cx="41" cy="34.5" r="2" fill="#0f172a"/>
    <path d="M29 44 Q35 48.5 41 44" stroke="#166534" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;

  const studentEl = document.createElement("div");
  studentEl.className = "student-avatar";
  studentEl.innerHTML = `${studentSvgNoGoggles}<span class="student-badge">No goggles</span>`;
  board.appendChild(studentEl);

  function putOnGoggles() {
    if (state.gogglesOn) return;
    state.gogglesOn = true;
    studentEl.innerHTML = `${studentSvgWithGoggles}<span class="student-badge safe">Goggles ON</span>`;
    if (items["safety-goggles"]) {
      items["safety-goggles"].el.style.display = "none";
    }
    vibrate(20);
    showToast("Shabaash! Student ne safety goggles pehen liye — ab aankhein safe hain.");
  }

  studentEl.addEventListener("click", () => {
    if (selectedId === "safety-goggles" || items["safety-goggles"]) {
      putOnGoggles();
      clearSelection();
    } else if (!state.gogglesOn) {
      showToast("Search karke 'Safety Goggles' laao — phir is student ko pehnaao!");
    }
  });

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
  }

  function vibrate(ms) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  // Lightweight Web Audio API sound effects (0 KB download)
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
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(480, now + 0.06);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === "spark") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.25);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.3);
      }
    } catch (_) {}
  }

  function spawnParticles(cx, cy, color, count, mode) {
    for (let i = 0; i < count; i++) {
      const p = document.createElement("div");
      p.className = "particle";
      const size = mode === "bubble" ? 5 + Math.random() * 5 : 4 + Math.random() * 5;
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      p.style.background = mode === "bubble" ? "rgba(255,255,255,0.85)" : color;
      if (mode === "bubble") p.style.border = "1.5px solid #0284c7";
      board.appendChild(p);

      const dx = (Math.random() - 0.5) * (mode === "spark" ? 130 : 70);
      const dy =
        mode === "rise" || mode === "bubble"
          ? -(40 + Math.random() * 80)
          : mode === "fall"
          ? 40 + Math.random() * 75
          : (Math.random() - 0.5) * 110;
      const dur = 550 + Math.random() * 500;
      p.animate(
        [
          { transform: "translate(0, 0) scale(1)", opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.3)`, opacity: 0 }
        ],
        { duration: dur, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
      );
      setTimeout(() => p.remove(), dur + 40);
    }
  }

  function triggerBoardShake() {
    board.classList.remove("shake");
    void board.offsetWidth;
    board.classList.add("shake");
  }

  function triggerStudentReact() {
    studentEl.classList.remove("react");
    void studentEl.offsetWidth;
    studentEl.classList.add("react");
  }

  function centerOf(id) {
    const it = items[id];
    if (!it) return { x: 160, y: 180 };
    return { x: it.x + 48, y: it.y + 42 };
  }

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

  function updateStepUI(delayResult = false) {
    if (state.done) {
      stepPill.textContent = "Reaction complete! Observe carefully...";
      stepPill.classList.add("done");
      if (delayResult) {
        // "Aankh pehle, shabd baad me" — let the student watch the reaction first
        setTimeout(() => {
          stepPill.textContent = "Complete! Neeche Observation & Safety padho.";
          resultCard.classList.add("show");
        }, 1100);
      } else {
        stepPill.textContent = "Complete! Neeche Observation & Safety padho.";
        resultCard.classList.add("show");
      }
      return;
    }
    stepPill.classList.remove("done");
    resultCard.classList.remove("show");

    const hasAll = activity.required.every((r) => Boolean(items[r]));
    if (!hasAll) {
      const missing = activity.required.filter((r) => !items[r]).length;
      stepPill.textContent = `Search karke ${missing} aur cheez board par laao`;
      return;
    }

    if (activityId === "activity-1-1") {
      if (!state.cleaned) stepPill.textContent = "Sandpaper ko Magnesium Ribbon par drag ya tap karo";
      else if (!state.holdingRibbon) stepPill.textContent = "Ab Pair of Tongs se saaf Ribbon ko pakdo!";
      else if (!state.burned) stepPill.textContent = "Ab Tongs + Ribbon ko Burner par le jaao!";
    } else if (activityId === "activity-1-2") {
      if (!state.hasLead) stepPill.textContent = "Lead Nitrate ko Test Tube par drag/tap karo";
      else if (!state.hasKI) stepPill.textContent = "Ab Potassium Iodide ko Test Tube me daalo!";
    } else if (activityId === "activity-1-3") {
      if (!state.hasZinc) stepPill.textContent = "Zinc Granules ko Conical Flask me daalo";
      else if (!state.hasAcid) stepPill.textContent = "Ab Dilute Acid ko Conical Flask me daalo!";
      else if (!state.touchedWarm) stepPill.textContent = "Ab Conical Flask par tap karke temperature feel karo!";
    }
  }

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
    if (!e.target.closest(".search-wrap")) {
      searchResults.classList.remove("open");
    }
  });

  searchResults.addEventListener("click", (e) => {
    const btn = e.target.closest(".search-item");
    if (!btn) return;
    const id = btn.dataset.id;
    spawnObject(id);
    searchInput.value = "";
    searchResults.classList.remove("open");
    searchInput.blur();
  });

  function spawnObject(id) {
    if (items[id]) {
      showToast(`${objectsDB[id].label} pehle se board par hai!`);
      return;
    }
    const obj = objectsDB[id];
    const rect = board.getBoundingClientRect();
    const isTableItem = ["burner", "watch-glass", "test-tube", "conical-flask"].includes(id);
    const slotW = rect.width > 500 ? 118 : 104;
    const sameZone = Object.values(items).filter(
      (it) => ["burner", "watch-glass", "test-tube", "conical-flask"].includes(it.id) === isTableItem
    );
    const idx = sameZone.length;
    const maxCols = Math.max(2, Math.floor((rect.width - 24) / slotW));
    const col = idx % maxCols;
    const row = Math.floor(idx / maxCols);
    const startX = Math.max(12, (rect.width - Math.min(maxCols, idx + 1) * slotW) / 2);
    const x = Math.min(rect.width - 104, startX + col * slotW);

    let y;
    if (isTableItem) {
      // Rest neatly on the lab table bench
      y = Math.max(170, rect.height - 154 - row * 116);
    } else {
      // Tools & chemicals arranged cleanly in the upper workspace
      y = Math.min(rect.height - 260, 52 + row * 112);
    }

    const el = document.createElement("div");
    el.className = "obj";
    el.dataset.id = id;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.innerHTML = `
      <div class="obj-art">${obj.svg}</div>
      <div class="obj-label">${obj.label}</div>
      <div class="obj-state"></div>
    `;

    board.appendChild(el);
    items[id] = { id, el, x, y };
    boardEmpty.style.display = "none";

    if (id === "safety-goggles") {
      showToast("Safety Goggles aa gaye! Tap karo ya student par drag karo.");
    } else {
      showToast(`${obj.label} board par aa gaya`);
    }

    attachPointerHandlers(el, id);
    updateStepUI();
  }

  function handleInteraction(srcId, targetId) {
    if (activityId === "activity-1-1") {
      if ((srcId === "sandpaper" && targetId === "magnesium-ribbon") || (srcId === "magnesium-ribbon" && targetId === "sandpaper")) {
        if (!state.cleaned) {
          state.cleaned = true;
          const art = items["magnesium-ribbon"].el.querySelector(".obj-art");
          art.innerHTML = objectsDB["magnesium-ribbon"].svgClean;
          items["magnesium-ribbon"].el.querySelector(".obj-state").textContent = "Clean & Shiny";
          vibrate(15);
          showToast("Ribbon saaf aur shiny ho gaya!");
        }
        updateStepUI();
        return true;
      }
      if ((srcId === "tongs" && targetId === "magnesium-ribbon") || (srcId === "magnesium-ribbon" && targetId === "tongs")) {
        if (!state.cleaned) {
          showToast("Pehle sandpaper se ribbon saaf karo — ganda ribbon jalega nahi, upar oxide ki parat hai.");
          return true;
        }
        if (!state.holdingRibbon) {
          state.holdingRibbon = true;
          const tongsEl = items["tongs"].el;
          tongsEl.querySelector(".obj-art").innerHTML = objectsDB["tongs"].svgHoldingRibbon;
          tongsEl.querySelector(".obj-label").textContent = "Tongs + Ribbon";
          tongsEl.querySelector(".obj-state").textContent = "Ready to burn!";
          items["magnesium-ribbon"].el.style.display = "none";
          vibrate(18);
          showToast("Badhiya! Ab tongs se ribbon pakad liya — ise burner par le jaao!");
        }
        updateStepUI();
        return true;
      }
      if ((srcId === "magnesium-ribbon" && targetId === "burner") || (srcId === "burner" && targetId === "magnesium-ribbon") || (srcId === "tongs" && targetId === "burner") || (srcId === "burner" && targetId === "tongs")) {
        if (!state.cleaned) {
          showToast("Pehle sandpaper se ribbon saaf karo — ganda ribbon jalega nahi, upar oxide ki parat hai.");
          return true;
        }
        if (!state.holdingRibbon) {
          showToast("Pehle Tongs (chimta) se ribbon ko pakdo — magnesium bahut tej garam hota hai, haath jal sakta hai!");
          return true;
        }
        if (!state.burned) {
          state.burned = true;
          state.done = true;
          const burnArt = items["burner"].el.querySelector(".obj-art");
          burnArt.classList.add("burning");
          items["tongs"].el.querySelector(".obj-state").textContent = "Burnt!";
          if (items["watch-glass"]) {
            items["watch-glass"].el.querySelector(".obj-art").innerHTML = objectsDB["watch-glass"].svgWithAsh;
            items["watch-glass"].el.querySelector(".obj-state").textContent = "MgO Ash";
          }
          vibrate(30);
          playTone("spark");
          triggerBoardShake();
          triggerStudentReact();
          const bPos = centerOf("burner");
          spawnParticles(bPos.x, bPos.y - 12, "#fef08a", 20, "spark");
          spawnParticles(bPos.x, bPos.y, "#ffffff", 16, "fall");
          if (items["watch-glass"]) {
            const wPos = centerOf("watch-glass");
            spawnParticles(wPos.x, wPos.y - 18, "#f1f5f9", 14, "fall");
          }
          showToast("Dazzling white flame! Safed MgO ash jama hua.");
        }
        updateStepUI(true);
        return true;
      }
    }

    if (activityId === "activity-1-2") {
      if (srcId === "lead-nitrate" && targetId === "test-tube") {
        state.hasLead = true;
        items["test-tube"].el.querySelector(".obj-art").innerHTML = objectsDB["test-tube"].svgLead;
        items["test-tube"].el.querySelector(".obj-state").textContent = "Pb(NO₃)₂";
        vibrate(15);
        showToast("Lead Nitrate test tube me daal diya!");
        updateStepUI();
        return true;
      }
      if (srcId === "potassium-iodide" && targetId === "test-tube") {
        if (!state.hasLead) {
          showToast("Pehle Lead Nitrate test tube me daalo — dono solution milne par hi yellow precipitate banega.");
          return true;
        }
        state.hasKI = true;
        state.done = true;
        items["test-tube"].el.querySelector(".obj-art").innerHTML = objectsDB["test-tube"].svgYellow;
        items["test-tube"].el.querySelector(".obj-state").textContent = "Yellow PbI₂!";
        vibrate(30);
        playTone("chime");
        triggerStudentReact();
        const tPos = centerOf("test-tube");
        spawnParticles(tPos.x, tPos.y, "#facc15", 22, "fall");
        spawnParticles(tPos.x, tPos.y - 10, "#eab308", 14, "fall");
        showToast("Chamakdaar peela precipitate ban gaya!");
        updateStepUI(true);
        return true;
      }
    }

    if (activityId === "activity-1-3") {
      if (srcId === "zinc-granules" && targetId === "conical-flask") {
        state.hasZinc = true;
        items["conical-flask"].el.querySelector(".obj-art").innerHTML = objectsDB["conical-flask"].svgZinc;
        items["conical-flask"].el.querySelector(".obj-state").textContent = "Zinc added";
        vibrate(15);
        showToast("Zinc granules flask me daal diye!");
        updateStepUI();
        return true;
      }
      if (srcId === "dilute-acid" && targetId === "conical-flask") {
        if (!state.hasZinc) {
          showToast("Pehle Zinc Granules flask me daalo — acid akela bubbles nahi banata, zinc se H₂ gas nikalti hai.");
          return true;
        }
        state.hasAcid = true;
        items["conical-flask"].el.querySelector(".obj-art").innerHTML = objectsDB["conical-flask"].svgBubbles;
        items["conical-flask"].el.querySelector(".obj-state").textContent = "H₂ Bubbles ↑";
        vibrate(25);
        playTone("pop");
        triggerStudentReact();
        const fPos = centerOf("conical-flask");
        spawnParticles(fPos.x, fPos.y, "#bae6fd", 18, "bubble");
        showToast("H₂ gas ke bubbles nikal rahe hain! Ab flask tap karo.");
        updateStepUI();
        return true;
      }
    }

    return false;
  }

  function clearSelection() {
    if (selectedId && items[selectedId]) {
      items[selectedId].el.classList.remove("selected");
    }
    selectedId = null;
  }

  function attachPointerHandlers(el, id) {
    let startX = 0, startY = 0, origX = 0, origY = 0, moved = false, active = false;

    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      active = true;
      moved = false;
      el.setPointerCapture(e.pointerId);
      startX = e.clientX;
      startY = e.clientY;
      origX = items[id].x;
      origY = items[id].y;
      el.classList.add("dragging");
    });

    el.addEventListener("pointermove", (e) => {
      if (!active) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 6) moved = true;
      const rect = board.getBoundingClientRect();
      const nx = Math.min(rect.width - el.offsetWidth, Math.max(0, origX + dx));
      const ny = Math.min(rect.height - el.offsetHeight, Math.max(0, origY + dy));
      items[id].x = nx;
      items[id].y = ny;
      el.style.left = `${nx}px`;
      el.style.top = `${ny}px`;
    });

    el.addEventListener("pointerup", (e) => {
      if (!active) return;
      active = false;
      el.classList.remove("dragging");
      if (moved) {
        el.classList.remove("bounce");
        void el.offsetWidth;
        el.classList.add("bounce");
        playTone("pop");
      }

      if (!moved) {
        // Direct tap on Safety Goggles puts them straight on the student
        if (id === "safety-goggles") {
          putOnGoggles();
          clearSelection();
          return;
        }
        // Special tap on warm flask in Activity 1.3
        if (activityId === "activity-1-3" && id === "conical-flask" && state.hasAcid && !state.touchedWarm) {
          state.touchedWarm = true;
          state.done = true;
          const art = el.querySelector(".obj-art");
          art.classList.add("warm");
          const badge = document.createElement("div");
          badge.className = "temp-badge";
          badge.textContent = "WARM ↑";
          art.appendChild(badge);
          vibrate(35);
          playTone("chime");
          triggerStudentReact();
          const fPos = centerOf("conical-flask");
          spawnParticles(fPos.x, fPos.y, "#f87171", 16, "rise");
          showToast("Flask garam hai! Exothermic reaction.");
          clearSelection();
          updateStepUI(true);
          return;
        }

        // Tap-to-select -> Tap-to-combine fallback
        if (selectedId && selectedId !== id) {
          handleInteraction(selectedId, id);
          clearSelection();
        } else if (selectedId === id) {
          clearSelection();
        } else {
          clearSelection();
          selectedId = id;
          el.classList.add("selected");
        }
        return;
      }

      // Dragging Safety Goggles onto the student puts them on
      const a = el.getBoundingClientRect();
      if (id === "safety-goggles") {
        const sb = studentEl.getBoundingClientRect();
        if (!(a.right < sb.left || a.left > sb.right || a.bottom < sb.top || a.top > sb.bottom)) {
          putOnGoggles();
          clearSelection();
          return;
        }
      }
      // Drag-and-drop overlap check
      for (const otherId of Object.keys(items)) {
        if (otherId === id) continue;
        const b = items[otherId].el.getBoundingClientRect();
        const overlap = !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
        if (overlap) {
          handleInteraction(id, otherId);
          break;
        }
      }
      clearSelection();
    });
  }

  hintBtn.addEventListener("click", () => {
    hintBox.classList.toggle("show");
  });

  resetBtn.addEventListener("click", () => {
    Object.values(items).forEach((item) => item.el.remove());
    items = {};
    selectedId = null;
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
    studentEl.innerHTML = `${studentSvgNoGoggles}<span class="student-badge">No goggles</span>`;
    boardEmpty.style.display = "grid";
    hintBox.classList.remove("show");
    resultCard.classList.remove("show");
    updateStepUI();
    showToast("Board reset ho gaya!");
  });

  updateStepUI();
})();
