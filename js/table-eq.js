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

// ── CLASS 8 / 9 / 10 QUICK REACTION ACCORDION ──
(function(){
  const CLASSES = [
    {
      cls: 'Class 8 — Science',
      items: [
        { label: 'Mg + O₂ → MgO (Burning)', ids: ['Mg'], heat: 60 },
        { label: 'Fe + CuSO₄ → FeSO₄ + Cu', ids: ['Fe', 'CuSO4'] },
        { label: 'Na + H₂O → NaOH + H₂↑', ids: ['Na', 'H2O'] },
        { label: 'Zn + H₂SO₄ → ZnSO₄ + H₂↑', ids: ['Zn', 'H2SO4'] }
      ]
    },
    {
      cls: 'Class 9 — Science',
      items: [
        { label: 'HCl + NaOH → NaCl + H₂O', ids: ['HCl', 'NaOH'] },
        { label: 'Na₂CO₃ + HCl → CO₂↑', ids: ['Na2CO3', 'HCl'] },
        { label: 'CaCO₃ → CaO + CO₂↑', ids: ['CaCO3'], heat: 70 }
      ]
    },
    {
      cls: 'Class 10 — Ch 1: Reactions & Equations',
      items: [
        { label: '★ 1.1 Mg + O₂ → MgO (Flash)', ids: ['Mg'], heat: 65 },
        { label: '★ 1.2 Pb(NO₃)₂ + KI → PbI₂↓', ids: ['Pb_NO3_2', 'KI'] },
        { label: '★ 1.3 Zn + H₂SO₄ → H₂↑', ids: ['Zn', 'H2SO4'] },
        { label: '★ CaO + H₂O → Ca(OH)₂', ids: ['CaO', 'H2O'] },
        { label: '★ Ca(OH)₂ + CO₂ → CaCO₃↓', ids: ['Ca_OH2', 'CO2'] },
        { label: '★ FeSO₄ → Fe₂O₃ + SO₂ + SO₃', ids: ['FeSO4'], heat: 85 },
        { label: '★ CaCO₃ → CaO + CO₂↑', ids: ['CaCO3'], heat: 85 },
        { label: '★ Pb(NO₃)₂ → PbO + NO₂↑', ids: ['Pb_NO3_2'], heat: 85 },
        { label: '★ Fe + CuSO₄ → FeSO₄ + Cu', ids: ['Fe', 'CuSO4'] },
        { label: '★ Na₂SO₄ + BaCl₂ → BaSO₄↓', ids: ['Na2SO4', 'BaCl2'] },
        { label: '★ CuO + H₂ → Cu + H₂O', ids: ['CuO', 'H2'], heat: 65 },
        { label: 'MnO₂ + HCl → Cl₂↑', ids: ['Mn_O2', 'HCl'] }
      ]
    },
    {
      cls: 'Class 10 — Ch 2: Acids, Bases & Salts',
      items: [
        { label: '★ HCl + NaOH → NaCl + H₂O', ids: ['HCl', 'NaOH'] },
        { label: '★ Na₂CO₃ + HCl → CO₂↑', ids: ['Na2CO3', 'HCl'] },
        { label: '★ NaHCO₃ + HCl → CO₂↑', ids: ['NaHCO3', 'HCl'] },
        { label: '★ CuO + HCl → CuCl₂ + H₂O', ids: ['CuO', 'HCl'] },
        { label: '★ Ca(OH)₂ + Cl₂ → CaOCl₂', ids: ['Ca_OH2', 'Cl2'] },
        { label: '★ Plaster of Paris → Gypsum', ids: ['CaSO4', 'H2O'] }
      ]
    },
    {
      cls: 'Class 10 — Ch 3: Metals & Non-metals',
      items: [
        { label: '★ Na + H₂O → NaOH + H₂↑', ids: ['Na', 'H2O'] },
        { label: '★ Thermite (Fe₂O₃ + Al)', ids: ['Fe2O3', 'Al'], heat: 85 },
        { label: '★ Roasting (ZnS + O₂)', ids: ['ZnS', 'O2'], heat: 85 },
        { label: '★ Calcination (ZnCO₃)', ids: ['ZnCO3'], heat: 85 },
        { label: 'ZnO + C → Zn + CO↑', ids: ['ZnO', 'C'], heat: 85 },
        { label: 'S + O₂ → SO₂↑', ids: ['S', 'O2'], heat: 60 }
      ]
    },
    {
      cls: 'Class 10 — Ch 4: Carbon & Compounds',
      items: [
        { label: '★ CH₄ + O₂ → CO₂ + H₂O', ids: ['CH4', 'O2'], heat: 60 },
        { label: '★ Ethanol + KMnO₄', ids: ['Ethanol', 'KMnO4'] },
        { label: '★ Ethanol + Na → H₂↑', ids: ['Ethanol', 'Na'] },
        { label: '★ Ethanol + H₂SO₄ (Dehydration)', ids: ['Ethanol', 'H2SO4'], heat: 80 },
        { label: '★ CH₃COOH + Na₂CO₃ → CO₂↑', ids: ['Na2CO3', 'CH3COOH'] },
        { label: '★ CH₃COOH + NaHCO₃ → CO₂↑', ids: ['NaHCO3', 'CH3COOH'] }
      ]
    }
  ];

  function runPreset(item){
    if(typeof resetLab === 'function') resetLab();
    setTimeout(()=>{
      item.ids.forEach((id, i)=>{
        setTimeout(()=>{
          if(typeof addChem === 'function') addChem(id);
        }, i * 160);
      });
      if(item.heat && typeof setHeat === 'function'){
        setTimeout(()=>{
          const sl = document.getElementById('hslider');
          if(sl) sl.value = item.heat;
          setHeat(item.heat);
        }, item.ids.length * 180 + 100);
      }
      const mid = document.getElementById('mid');
      if(mid) mid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }

  function mount(){
    const lp = document.getElementById('lp');
    if(!lp || document.getElementById('class-rxn-bar')) return;
    const wrap = document.createElement('div');
    wrap.id = 'class-rxn-bar';
    wrap.style.cssText = 'padding:8px 10px;border-bottom:1.5px solid var(--bdr,#cbd5e1);background:var(--bg2,#fdf6ea);';
    const title = document.createElement('div');
    title.style.cssText = 'font-size:10px;font-weight:800;letter-spacing:.7px;color:var(--txt2,#6b4f30);text-transform:uppercase;margin-bottom:6px;';
    title.textContent = '📚 Quick Reactions (Class 8–10)';
    wrap.appendChild(title);

    CLASSES.forEach(group=>{
      const det = document.createElement('details');
      det.style.cssText = 'margin-bottom:5px;border:1px solid var(--bdr,#d6c5ad);border-radius:8px;background:var(--bg,#fff);padding:4px 8px;';
      const sum = document.createElement('summary');
      sum.style.cssText = 'cursor:pointer;font-size:12px;font-weight:700;color:var(--txt,#1e293b);padding:3px 0;user-select:none;';
      sum.textContent = group.cls + ' (' + group.items.length + ')';
      det.appendChild(sum);
      const list = document.createElement('div');
      list.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;padding:6px 0 4px;';
      group.items.forEach(item=>{
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = item.label;
        btn.style.cssText = 'font-size:11px;font-weight:600;padding:5px 9px;border-radius:7px;border:1px solid var(--bdr,#cbd5e1);background:var(--bg2,#f8fafc);color:var(--txt,#0f172a);cursor:pointer;';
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
