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
