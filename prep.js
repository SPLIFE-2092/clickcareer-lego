(function () {
  const activityId = document.body.dataset.activityId;
  const activity = window.CC_ACTIVITIES[activityId];
  if (!activity) return;

  const titleEl = document.getElementById("prepTitle");
  const promptEl = document.getElementById("prepPrompt");
  const trayEl = document.getElementById("trayList");
  const openLabBtn = document.getElementById("openLabBtn");
  const prepMsg = document.getElementById("prepMsg");
  const clearBtn = document.getElementById("clearTrayBtn");

  titleEl.textContent = activity.title;
  promptEl.textContent = activity.prompt;

  function renderTray() {
    const cart = window.CC_CART.getCart();
    if (cart.length === 0) {
      trayEl.innerHTML = `<div style="font-size:13px;color:#64748b;padding:10px 0;">Nothing on your tray yet. Pick equipment and chemicals above to begin.</div>`;
      openLabBtn.textContent = "Add items first to open lab";
      openLabBtn.classList.remove("btn-primary");
      clearBtn.style.display = "none";
      return;
    }

    clearBtn.style.display = "inline-block";
    openLabBtn.textContent = `Open Lab Bench (${cart.length} items)`;
    openLabBtn.classList.add("btn-primary");
    trayEl.innerHTML = cart
      .map((id) => {
        const obj = window.CC_OBJECTS[id];
        if (!obj) return "";
        return `
          <div style="display:flex;align-items:center;gap:6px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:5px 8px;">
            <span style="width:24px;height:24px;display:inline-flex;">${obj.svg}</span>
            <span style="font-size:12.5px;font-weight:600;color:#0f172a;">${obj.label}</span>
            <button type="button" data-remove="${id}" aria-label="Remove ${obj.label}" style="border:none;background:none;color:#64748b;font-weight:800;cursor:pointer;font-size:14px;padding:0 2px;">×</button>
          </div>
        `;
      })
      .join("");
  }

  trayEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-remove]");
    if (!btn) return;
    window.CC_CART.remove(btn.dataset.remove);
    prepMsg.textContent = "";
    renderTray();
  });

  clearBtn.addEventListener("click", () => {
    window.CC_CART.clear();
    prepMsg.textContent = "";
    renderTray();
  });

  openLabBtn.addEventListener("click", () => {
    if (window.CC_CART.count() === 0) {
      prepMsg.textContent = "Pehle Equipment aur Chemicals me se cheezein add karo, phir Lab khulegi!";
      return;
    }
    window.location.href = `../../../lab/?activity=${encodeURIComponent(activityId)}`;
  });

  renderTray();
})();
