const root = './.pet-work/miso/';
const heroPet = document.querySelector('.pet-art img');
const idleFrames = Array.from({ length: 6 }, (_, i) => `${root}qa/frames/idle/${String(i).padStart(2, '0')}.png`);
let idleFrame = 0;
let idleTimer;
function playIdle() {
  clearInterval(idleTimer);
  heroPet.src = idleFrames[0];
  idleFrame = 0;
  idleTimer = setInterval(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    idleFrame = (idleFrame + 1) % idleFrames.length;
    heroPet.src = idleFrames[idleFrame];
  }, 180);
}
playIdle();

const petStage = document.querySelector('.pet-art');
petStage.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return;
  const bounds = petStage.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  heroPet.style.setProperty('--pet-x', `${x * 16}px`);
  heroPet.style.setProperty('--pet-y', `${y * 12}px`);
});
petStage.addEventListener('pointerleave', () => {
  heroPet.style.setProperty('--pet-x', '0px');
  heroPet.style.setProperty('--pet-y', '0px');
});
const states = [
  ['idle', 'A quiet moment', 'idle.gif'], ['waving', 'A little hello', 'waving.gif'],
  ['jumping', 'Feeling playful', 'jumping.gif'], ['running', 'On the move', 'running.gif'],
  ['waiting', 'Here for you', 'waiting.gif'], ['review', 'All done!', 'review.gif'],
  ['running-left', 'Off to the left', 'running-left.gif'], ['running-right', 'Off to the right', 'running-right.gif'],
  ['failed', 'Oops, try again', 'failed.gif'], ['look-loop', 'Looking around', 'look-loop.gif'],
];
const stateGrid = document.querySelector('#stateGrid');
stateGrid.innerHTML = states.map(([name, caption, file], i) => `<button class="state-card${i===0?' selected':''}" data-state="${name}" aria-label="Preview Miso ${name} animation"><div class="state-preview"><span class="state-number">0${i+1}</span><img src="${root}qa/final-previews/${file}" alt="" loading="lazy"></div><div class="state-label">${name.replaceAll('-', ' ')} <small>${caption}</small></div></button>`).join('');
const files = [
  ['spritesheet-extended.png','Extended sprite atlas','Final assets · 1536 × 2288','PNG','3.7 MB','final/spritesheet-extended.png','▧'],
  ['spritesheet-final.png','Final sprite atlas','Final assets · 1536 × 2288','PNG','3.7 MB','final/spritesheet-final.png','▧'],
  ['standard-atlas.png','Standard sprite atlas','Final assets · 1536 × 1872','PNG','2.9 MB','final/standard-atlas.png','▧'],
  ['all-states.gif','All states preview','Animated preview','GIF','738 KB','qa/final-previews/all-states.gif','▶'],
  ['all-states.mp4','All states video','Animated preview','MP4','615 KB','qa/final-previews/all-states.mp4','▶'],
  ['pet_request.json','Pet configuration','Pet details & sprite layout','JSON','8 KB','pet_request.json','{}'],
  ['manifest.json','Sprite manifest','Atlas layout & look directions','JSON','2 KB','final/manifest.json','{}'],
  ['pet-quality.json','Quality report','Validation · passed','JSON','2 KB','qa/pet-quality.json','✓'],
  ['base-pet.md','Character prompt','Original character description','MD','1 KB','prompts/base-pet.md','≡'],
  ['contact-sheet-final.png','Final contact sheet','Animation review','PNG','3.2 MB','qa/contact-sheet-final.png','▧'],
  ['look-cardinals.png','Look directions','16 direction preview','PNG','2 MB','decoded/look-cardinals.png','▧'],
  ['direction-qa.png','Direction QA','Quality review','PNG','1.1 MB','qa/direction-qa.png','▧'],
];
document.querySelector('#fileList').innerHTML = files.map(([name,desc,sub,kind,size,path,icon])=>`<div class="file-row"><div class="file-icon">${icon}</div><div><div class="file-name">${name}</div><div class="file-path">${desc} · ${sub}</div></div><div class="file-kind">${kind}</div><div class="file-size"><a class="file-open" href="${root}${path}" target="_blank" rel="noopener" aria-label="Open ${name}">${size} ↗</a></div></div>`).join('');
stateGrid.addEventListener('click', e => {
  const card = e.target.closest('.state-card'); if (!card) return;
  document.querySelectorAll('.state-card').forEach(el=>el.classList.toggle('selected', el===card));
  clearInterval(idleTimer);
  heroPet.src = `${root}qa/final-previews/${states.find(s=>s[0]===card.dataset.state)[2]}`;
  heroPet.alt = `Miso ${card.dataset.state.replaceAll('-', ' ')} animation`;
  document.querySelector('.pet-art').scrollIntoView({behavior:'smooth',block:'center'});
  const toast=document.querySelector('#toast');toast.textContent=`Miso is ${card.dataset.state.replaceAll('-', ' ')}.`;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1600);
});
