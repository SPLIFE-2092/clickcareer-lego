(function(){
  const box = document.getElementById('table-eq');
  const tEl = document.getElementById('teq-title');
  const fEl = document.getElementById('teq-formula');
  const dEl = document.getElementById('teq-desc');
  function sync(){
    const rn = (document.getElementById('rn')?.textContent || '').trim();
    const rq = (document.getElementById('req')?.textContent || '').trim();
    const rd = (document.getElementById('rd')?.textContent || '').trim();
    if(rq || rn){
      tEl.textContent = rn;
      fEl.textContent = rq;
      dEl.textContent = rd;
      box.style.display = 'block';
      if(typeof window._onChallengeCheck === 'function') window._onChallengeCheck();
    } else {
      box.style.display = 'none';
    }
  }
  ['rn','req','rd'].forEach(id=>{
    const el = document.getElementById(id);
    if(el) new MutationObserver(sync).observe(el,{childList:true,characterData:true,subtree:true});
  });
  document.addEventListener('click', e=>{
    if(e.target.closest('.brst')){ setTimeout(()=>{ box.style.display='none'; }, 50); }
  });
})();

// Make "TRY ADDING" hint box toggle open/closed on tap
document.addEventListener('click', function(e){
  const hint = e.target.closest('#hint');
  if(!hint) return;
  if(e.target.closest('button') || e.target.closest('.hchip') || e.target.closest('[data-add]')) return;
  hint.classList.toggle('hint-open');
});

// ── CLASS 8 / 9 / 10 QUICK REACTIONS: WATCH + TRY YOURSELF MODES ──
(function(){
  const CLASSES = [
    {
      cls: 'Class 8 — Science',
      items: [
        { key:'c8-mg', label: 'Mg + O₂ → MgO (Burning)', title: 'Burning Magnesium Ribbon', hint: 'Search Magnesium (Mg) aur Flame ON karo!', ids: ['Mg'], heat: 65 },
        { key:'c8-fe-cu', label: 'Fe + CuSO₄ → FeSO₄ + Cu', title: 'Iron Displaces Copper', hint: 'Iron Powder (Fe) + neela Copper Sulfate (CuSO4)', ids: ['Fe', 'CuSO4'] },
        { key:'c8-na-h2o', label: 'Na + H₂O → NaOH + H₂↑', title: 'Sodium Reacts with Water', hint: 'Sodium (Na) + paani (H2O)', ids: ['Na', 'H2O'] },
        { key:'c8-zn-h2so4', label: 'Zn + H₂SO₄ → ZnSO₄ + H₂↑', title: 'Acid + Metal (H₂ Gas)', hint: 'Zinc (Zn) + Sulfuric Acid (H2SO4)', ids: ['Zn', 'H2SO4'] }
      ]
    },
    {
      cls: 'Class 9 — Science',
      items: [
        { key:'c9-neut', label: 'HCl + NaOH → NaCl + H₂O', title: 'Neutralisation Reaction', hint: 'Strong acid (HCl) + strong base (NaOH)', ids: ['HCl', 'NaOH'] },
        { key:'c9-carb', label: 'Na₂CO₃ + HCl → CO₂↑', title: 'Washing Soda Fizz', hint: 'Sodium Carbonate + Hydrochloric Acid', ids: ['Na2CO3', 'HCl'] },
        { key:'c9-caco3', label: 'CaCO₃ → CaO + CO₂↑', title: 'Limestone Thermal Decomposition', hint: 'Chalk/limestone (CaCO3) ko tez garam karo!', ids: ['CaCO3'], heat: 85 }
      ]
    },
    {
      cls: 'Class 10 — Ch 1: Reactions & Equations',
      items: [
        { key:'c10-1-1', label: '★ 1.1 Mg + O₂ → MgO (Flash)', title: 'Dazzling White Mg Flame', hint: 'Magnesium Ribbon (Mg) add karo aur Flame badhao!', ids: ['Mg'], heat: 65 },
        { key:'c10-1-2', label: '★ 1.2 Pb(NO₃)₂ + KI → PbI₂↓', title: 'Golden Rain (Yellow Precipitate)', hint: 'Lead Nitrate + Potassium Iodide', ids: ['Pb_NO3_2', 'KI'] },
        { key:'c10-1-3', label: '★ 1.3 Zn + H₂SO₄ → H₂↑', title: 'Zinc + Acid (H₂ Bubbles)', hint: 'Zinc (Zn) + Sulfuric Acid (H2SO4)', ids: ['Zn', 'H2SO4'] },
        { key:'c10-cao', label: '★ CaO + H₂O → Ca(OH)₂', title: 'Slaking of Lime', hint: 'Quicklime (CaO) + paani (H2O)', ids: ['CaO', 'H2O'] },
        { key:'c10-lime', label: '★ Ca(OH)₂ + CO₂ → CaCO₃↓', title: 'Lime Water Turns Milky', hint: 'Limewater (Ca(OH)2) + CO2 gas', ids: ['Ca_OH2', 'CO2'] },
        { key:'c10-feso4', label: '★ FeSO₄ → Fe₂O₃ + SO₂ + SO₃', title: 'Green Crystals Turn Brown', hint: 'Iron(II) Sulfate (FeSO4) add karke garam karo!', ids: ['FeSO4'], heat: 85 },
        { key:'c10-caco3', label: '★ CaCO₃ → CaO + CO₂↑', title: 'Heat Limestone (Quicklime)', hint: 'Calcium Carbonate (CaCO3) + Heat', ids: ['CaCO3'], heat: 85 },
        { key:'c10-pbno3', label: '★ Pb(NO₃)₂ → PbO + NO₂↑', title: 'Brown NO₂ Fumes', hint: 'Lead(II) Nitrate add karke garam karo!', ids: ['Pb_NO3_2'], heat: 85 },
        { key:'c10-fe-cu', label: '★ Fe + CuSO₄ → FeSO₄ + Cu', title: 'Blue Turns Green (Displacement)', hint: 'Iron Powder + Copper Sulfate', ids: ['Fe', 'CuSO4'] },
        { key:'c10-baso4', label: '★ Na₂SO₄ + BaCl₂ → BaSO₄↓', title: 'White Barium Precipitate', hint: 'Sodium Sulfate + Barium Chloride', ids: ['Na2SO4', 'BaCl2'] },
        { key:'c10-cuo-h2', label: '★ CuO + H₂ → Cu + H₂O', title: 'Black CuO Turns Brown', hint: 'Copper(II) Oxide + H2 gas + Heat', ids: ['CuO', 'H2'], heat: 65 },
        { key:'c10-mno2', label: 'MnO₂ + HCl → Cl₂↑', title: 'Greenish-Yellow Chlorine Gas', hint: 'Manganese Dioxide + HCl', ids: ['Mn_O2', 'HCl'] }
      ]
    },
    {
      cls: 'Class 10 — Ch 2: Acids, Bases & Salts',
      items: [
        { key:'c10-2-neut', label: '★ HCl + NaOH → NaCl + H₂O', title: 'Acid + Base Neutralisation', hint: 'HCl + NaOH', ids: ['HCl', 'NaOH'] },
        { key:'c10-2-carb', label: '★ Na₂CO₃ + HCl → CO₂↑', title: 'Carbonate Fizz', hint: 'Washing soda (Na2CO3) + HCl', ids: ['Na2CO3', 'HCl'] },
        { key:'c10-2-bicarb', label: '★ NaHCO₃ + HCl → CO₂↑', title: 'Baking Soda Fizz', hint: 'Baking soda (NaHCO3) + HCl', ids: ['NaHCO3', 'HCl'] },
        { key:'c10-2-cuo', label: '★ CuO + HCl → CuCl₂ + H₂O', title: 'Metal Oxide + Acid', hint: 'Copper Oxide (CuO) + HCl', ids: ['CuO', 'HCl'] },
        { key:'c10-2-bleach', label: '★ Ca(OH)₂ + Cl₂ → CaOCl₂', title: 'Make Bleaching Powder', hint: 'Slaked lime (Ca(OH)2) + Chlorine gas', ids: ['Ca_OH2', 'Cl2'] },
        { key:'c10-2-pop', label: '★ Plaster of Paris → Gypsum', title: 'Set Plaster of Paris', hint: 'Plaster of Paris (CaSO4) + Water', ids: ['CaSO4', 'H2O'] }
      ]
    },
    {
      cls: 'Class 10 — Ch 3: Metals & Non-metals',
      items: [
        { key:'c10-3-na', label: '★ Na + H₂O → NaOH + H₂↑', title: 'Vigorous Alkali + Water', hint: 'Sodium (Na) + Water (H2O)', ids: ['Na', 'H2O'] },
        { key:'c10-3-therm', label: '★ Thermite (Fe₂O₃ + Al)', title: 'Thermite Welding Reaction', hint: 'Iron(III) Oxide + Aluminium + Heat', ids: ['Fe2O3', 'Al'], heat: 85 },
        { key:'c10-3-roast', label: '★ Roasting (ZnS + O₂)', title: 'Roasting of Zinc Blende', hint: 'Zinc Sulphide (ZnS) + Oxygen + Heat', ids: ['ZnS', 'O2'], heat: 85 },
        { key:'c10-3-calc', label: '★ Calcination (ZnCO₃)', title: 'Calcination of Calamine', hint: 'Zinc Carbonate (ZnCO3) + Heat', ids: ['ZnCO3'], heat: 85 },
        { key:'c10-3-zno', label: 'ZnO + C → Zn + CO↑', title: 'Reduce Zinc Oxide with Carbon', hint: 'Zinc Oxide + Carbon + Heat', ids: ['ZnO', 'C'], heat: 85 },
        { key:'c10-3-s', label: 'S + O₂ → SO₂↑', title: 'Blue Sulphur Flame', hint: 'Sulfur (S) + Oxygen (O2) + Heat', ids: ['S', 'O2'], heat: 60 }
      ]
    },
    {
      cls: 'Class 10 — Ch 4: Carbon & Compounds',
      items: [
        { key:'c10-4-ch4', label: '★ CH₄ + O₂ → CO₂ + H₂O', title: 'Clean Blue Methane Flame', hint: 'Methane (CH4) + Oxygen (O2) + Heat', ids: ['CH4', 'O2'], heat: 60 },
        { key:'c10-4-ox', label: '★ Ethanol + KMnO₄', title: 'Purple Decolorises (Oxidation)', hint: 'Ethanol + Potassium Permanganate', ids: ['Ethanol', 'KMnO4'] },
        { key:'c10-4-na', label: '★ Ethanol + Na → H₂↑', title: 'Alcohol + Sodium Test', hint: 'Ethanol + Sodium (Na)', ids: ['Ethanol', 'Na'] },
        { key:'c10-4-deh', label: '★ Ethanol + H₂SO₄ (Dehydration)', title: 'Dehydrate Ethanol to Ethene', hint: 'Ethanol + Sulfuric Acid + Heat', ids: ['Ethanol', 'H2SO4'], heat: 80 },
        { key:'c10-4-carb', label: '★ CH₃COOH + Na₂CO₃ → CO₂↑', title: 'Carboxylic Acid Test (Carbonate)', hint: 'Acetic Acid (vinegar) + Washing Soda', ids: ['Na2CO3', 'CH3COOH'] },
        { key:'c10-4-bic', label: '★ CH₃COOH + NaHCO₃ → CO₂↑', title: 'Vinegar + Baking Soda Fizz', hint: 'Acetic Acid + Baking Soda', ids: ['NaHCO3', 'CH3COOH'] }
      ]
    }
  ];

  const ALL_ITEMS = CLASSES.flatMap(g => g.items);
  const STORAGE_KEY = 'cc_solved_challenges';
  let mode = 'watch'; // 'watch' | 'try'
  let activeChallenge = null;
  let solved = new Set();
  try { solved = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')); } catch(_){}
  function saveSolved(){ try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...solved])); } catch(_){} }

  function ensureChallengeBanner(){
    let el = document.getElementById('challenge-banner');
    if(!el){
      const scene = document.getElementById('scene');
      if(!scene) return null;
      el = document.createElement('div');
      el.id = 'challenge-banner';
      el.style.cssText = 'position:absolute;top:52px;left:50%;transform:translateX(-50%);z-index:20;display:none;background:rgba(255,255,255,0.95);border:2px solid #0284c7;border-radius:10px;padding:7px 12px;max-width:92%;box-shadow:0 4px 14px rgba(0,0,0,0.12);font-family:var(--ui,sans-serif);text-align:center;';
      scene.appendChild(el);
    }
    return el;
  }

  function renderBanner(isSolved){
    const b = ensureChallengeBanner();
    if(!b) return;
    if(!activeChallenge){ b.style.display = 'none'; return; }
    b.style.display = 'block';
    b.style.borderColor = isSolved ? '#16a34a' : '#0284c7';
    b.style.background = isSolved ? 'rgba(220,252,231,0.96)' : 'rgba(255,255,255,0.96)';
    b.innerHTML = isSolved
      ? `<div style="font-size:12px;font-weight:800;color:#166534;">✅ Solved! ${activeChallenge.title}</div>`
      : `<div style="font-size:11.5px;font-weight:700;color:#0f172a;">🎯 Try Yourself: <span style="color:#0284c7;">${activeChallenge.title}</span>
         <button type="button" id="ch-hint-btn" style="margin-left:6px;padding:2px 7px;font-size:10px;font-weight:700;border-radius:6px;border:1px solid #f59e0b;background:#fef3c7;color:#92400e;cursor:pointer;">Hint</button>
         <button type="button" id="ch-close-btn" style="margin-left:4px;padding:2px 6px;font-size:10px;font-weight:700;border-radius:6px;border:1px solid #cbd5e1;background:#f8fafc;color:#475569;cursor:pointer;">✕</button></div>
         <div id="ch-hint-txt" style="display:none;font-size:11px;color:#92400e;margin-top:4px;font-weight:600;">💡 ${activeChallenge.hint}</div>`;
    const hb = b.querySelector('#ch-hint-btn');
    if(hb) hb.onclick = ()=>{ const t = b.querySelector('#ch-hint-txt'); if(t) t.style.display = t.style.display==='none'?'block':'none'; };
    const cb = b.querySelector('#ch-close-btn');
    if(cb) cb.onclick = ()=>{ activeChallenge = null; renderBanner(false); };
  }

  window._onChallengeCheck = function(){
    if(!activeChallenge || typeof contents === 'undefined') return;
    const allIn = activeChallenge.ids.every(id => contents.includes(id));
    if(allIn){
      solved.add(activeChallenge.key);
      saveSolved();
      renderBanner(true);
      mount();
    }
  };

  function runPreset(item){
    if(typeof resetLab === 'function') resetLab();
    if(mode === 'try'){
      activeChallenge = item;
      renderBanner(false);
      const mid = document.getElementById('mid');
      if(mid) mid.scrollIntoView({ behavior:'smooth', block:'start' });
      return;
    }
    activeChallenge = null;
    renderBanner(false);
    setTimeout(()=>{
      item.ids.forEach((id, i)=>{
        setTimeout(()=>{ if(typeof addChem === 'function') addChem(id); }, i * 160);
      });
      if(item.heat && typeof setHeat === 'function'){
        setTimeout(()=>{
          const sl = document.getElementById('hslider');
          if(sl) sl.value = item.heat;
          setHeat(item.heat);
        }, item.ids.length * 180 + 100);
      }
      const mid = document.getElementById('mid');
      if(mid) mid.scrollIntoView({ behavior:'smooth', block:'start' });
    }, 120);
  }

  function mount(){
    const lp = document.getElementById('lp');
    if(!lp) return;
    const old = document.getElementById('class-rxn-bar');
    const openSet = new Set();
    if(old){
      old.querySelectorAll('details[open]').forEach(d => openSet.add(d.dataset.cls));
      old.remove();
    }
    const wrap = document.createElement('div');
    wrap.id = 'class-rxn-bar';
    wrap.style.cssText = 'padding:8px 10px;border-bottom:1.5px solid var(--bdr,#cbd5e1);background:var(--bg2,#fdf6ea);';

    const hdr = document.createElement('div');
    hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;';
    hdr.innerHTML = `
      <span style="font-size:10px;font-weight:800;letter-spacing:.7px;color:var(--txt2,#6b4f30);text-transform:uppercase;">📚 Class 8–10 Reactions · ${solved.size}/${ALL_ITEMS.length} solved</span>
      <div style="display:flex;gap:4px;">
        <button type="button" data-mode="watch" style="font-size:10.5px;font-weight:700;padding:4px 9px;border-radius:7px;cursor:pointer;border:1px solid ${mode==='watch'?'#0f172a':'#cbd5e1'};background:${mode==='watch'?'#0f172a':'#fff'};color:${mode==='watch'?'#fff':'#334155'};">Watch</button>
        <button type="button" data-mode="try" style="font-size:10.5px;font-weight:700;padding:4px 9px;border-radius:7px;cursor:pointer;border:1px solid ${mode==='try'?'#0284c7':'#cbd5e1'};background:${mode==='try'?'#0284c7':'#fff'};color:${mode==='try'?'#fff':'#334155'};">Try Yourself</button>
      </div>
    `;
    hdr.querySelectorAll('button[data-mode]').forEach(b=>{
      b.onclick = ()=>{
        mode = b.dataset.mode;
        if(mode === 'try'){
          if(typeof resetLab === 'function') resetLab();
          const teq = document.getElementById('table-eq');
          if(teq) teq.style.display = 'none';
          activeChallenge = null;
          renderBanner(false);
        }
        mount();
      };
    });
    wrap.appendChild(hdr);

    CLASSES.forEach(group=>{
      const det = document.createElement('details');
      det.dataset.cls = group.cls;
      if(openSet.has(group.cls)) det.open = true;
      det.style.cssText = 'margin-bottom:5px;border:1px solid var(--bdr,#d6c5ad);border-radius:8px;background:var(--bg,#fff);padding:4px 8px;';
      const sum = document.createElement('summary');
      sum.style.cssText = 'cursor:pointer;font-size:12px;font-weight:700;color:var(--txt,#1e293b);padding:3px 0;user-select:none;';
      sum.textContent = group.cls + ' (' + group.items.length + ')';
      det.appendChild(sum);
      const list = document.createElement('div');
      list.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;padding:6px 0 4px;';
      group.items.forEach(item=>{
        const done = solved.has(item.key);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = (done ? '✓ ' : '') + (mode === 'try' ? item.title : item.label);
        btn.style.cssText = `font-size:11px;font-weight:600;padding:5px 9px;border-radius:7px;border:1px solid ${done?'#86efac':'var(--bdr,#cbd5e1)'};background:${done?'#dcfce7':'var(--bg2,#f8fafc)'};color:${done?'#166534':'var(--txt,#0f172a)'};cursor:pointer;`;
        btn.onclick = ()=>runPreset(item);
        list.appendChild(btn);
      });
      det.appendChild(list);
      wrap.appendChild(det);
    });

    lp.parentNode.insertBefore(wrap, lp);
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
