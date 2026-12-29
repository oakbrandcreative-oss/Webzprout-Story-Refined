"use strict";
const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const header = one('#masthead');
const menu = one('#navigation');
const toggle = one('#menu-button');
const progress = one('#progress');
const sections = all('a', header).slice(1).map(a => [a, one(a.hash)]);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('open', open);
  if (open) one('a', menu).focus();
}
toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
matchMedia('(max-width:930px)').addEventListener('change', () => setMenu(false));

let previous = scrollY;
function updateHeader() {
  const pos = Math.max(0, scrollY);
  const height = document.documentElement.scrollHeight - innerHeight;
  const open = menu.classList.contains('open');
  if (Math.abs(pos - previous) > 5 || pos < 100) {
    header.classList.toggle('away', !open && pos > 140 && pos > previous);
    previous = pos;
  }
  header.classList.toggle('moved', pos > 10);
  progress.style.transform = 'scaleX(' + Math.min(1, pos / Math.max(1,height)) + ')';
  const active = sections.filter(([, el]) => el.getBoundingClientRect().top < innerHeight * .3).pop();
  for (const [a] of sections) {
    if (active && a === active[0]) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll', updateHeader, { passive:true });
addEventListener('resize', updateHeader);
updateHeader();

// The two edits have independent state. Returning to an edit keeps the other one.
const demo = one('#demo');
const number = one('#miller-number');
const intro = one('#miller-intro');
const original = intro.textContent;
const back = one('.back-edit');
const announce = one('#edit-status');
all('.edit-toggle').forEach(button => {
  const phoneEdit = button.id === 'edit-number';
  const changed = phoneEdit ? number : intro;
  button.addEventListener('click', () => {
    const on = button.classList.toggle('is-edited');
    const [tryIt, undo] = all('span',button);
    tryIt.hidden = on;
    undo.hidden = !on;
    if (phoneEdit) {
      number.hidden = !on;
      announce.textContent = on ? 'Added at the top. ' + number.textContent : 'Phone number removed.';
    } else {
      intro.textContent = on ? intro.dataset.new : original;
      announce.textContent = intro.textContent;
    }
    const highlight = phoneEdit && !on ? one('.miller') : changed;
    const rect = highlight.getBoundingClientRect();
    const sticky = getComputedStyle(demo).position === 'sticky';
    const top = demo.getBoundingClientRect().top;
    const outside = rect.top < header.offsetHeight + 20 || rect.bottom > innerHeight - 20;
    back.hidden = sticky && !outside;
    back.href = '#' + button.id;
    if (outside) {
      back.focus({ preventScroll:true });
      const target = Math.max(top - header.offsetHeight - 8,rect.bottom - innerHeight + 24);
      scrollBy({ top:target, behavior:reduce.matches ? 'instant' : 'smooth' });
    } else if (sticky && top < header.offsetHeight && button.getBoundingClientRect().bottom + header.offsetHeight - top < innerHeight - 20) {
      scrollBy({top:top - header.offsetHeight - 6,behavior:reduce.matches ? 'instant' : 'smooth'});
    }
    highlight.classList.remove('flash');
    void highlight.offsetWidth;
    highlight.classList.add('flash');
  });
});
back.addEventListener('click', e => {
  e.preventDefault();
  const button = one(back.hash);
  button.focus({ preventScroll:true });
  button.closest('.request').scrollIntoView({block:'center'});
});
function compareHouse(button) {
  const job = button.closest('.job');
  const before = button.dataset.house === 'before';
  const image = one('img', job);
  image.src = 'photos/' + button.dataset.house + '.webp';
  image.alt = before ? 'The same home with peeling trim and faded siding.' : 'The freshly painted green bungalow with the yellow front door.';
  all('[data-house]', job).forEach(el => el.setAttribute('aria-pressed',String(el === button)));
}
document.addEventListener('click', event => {
  const button = event.target.closest('[data-house]');
  if (button) compareHouse(button);
});

// The link in the reply opens the finished version without altering the reader's edits.
function customerView(dialog) {
  const finished = one('.site', demo).cloneNode(true);
  one('.site-bar button', finished).hidden = false;
  one('.site-body p', finished).textContent = intro.dataset.new;
  all('[id]',finished).forEach(el => el.removeAttribute('id'));
  all('.flash',finished).forEach(el => el.classList.remove('flash'));
  compareHouse(one('[data-house=after]',finished));
  one('.sent-site', dialog).replaceChildren(finished);
  dialog.addEventListener('close', () => finished.remove(), {once:true});
}

// Only newly incurred costs are included in this estimate.
const plus = one('#plus');
const domain = one('#domain');
const plusCell = one('#plus-price');
const domainCell = one('#domain-price');
const plusCost = plusCell.textContent;
const domainCost = domainCell.textContent;
function estimate() {
  plusCell.textContent = plus.checked ? '$0 additional' : plusCost;
  domainCell.textContent = domain.checked ? '$0 additional' : domainCost;
  const total = (plus.checked ? 0 : 20) + (domain.checked ? 0 : 11);
  one('#total').textContent = 'About $' + total + ' before tax';
}
[plus,domain].forEach(el => el.addEventListener('change',estimate));
addEventListener('pageshow',estimate);

{
 const rail = one('#client-quotes');
 const [prev,next] = all('.review-nav > button');
 const status = one('.review-nav .sr');
 const sets = all('.review-set',rail);
 const pages = sets.map((set,i)=>{
   const button = document.createElement('button');
   button.setAttribute('aria-controls',rail.id);
   button.setAttribute('aria-label','Show reviews '+(3*i+1)+' to '+(3*i+3));
   button.onclick = ()=>go(i);
   one('.review-pages').append(button);
   return button;
 });
 let current = 0;
 function select(index){
   current = index;
   pages.forEach((page,i)=>page.setAttribute('aria-current',String(i===index)));
   prev.disabled = index===0;
   next.disabled = index===sets.length-1;
   status.textContent = 'Reviews '+(3*index+1)+' to '+(3*index+3)+' of '+sets.length*3;
 }
 function go(index){
   if(!sets[index]) return;
   select(index);
   rail.scrollTo({left:rail.getBoundingClientRect().width*index,behavior:reduce.matches?'instant':'smooth'});
 }
 prev.onclick=()=>go(current-1);
 next.onclick=()=>go(current+1);
 rail.addEventListener('keydown',e=>{
   if(['ArrowRight','ArrowLeft'].includes(e.key)){
     e.preventDefault();
     go(current+(e.key==='ArrowRight'?1:-1));
   }
 });
 rail.addEventListener('scroll',()=>{
   const width = rail.getBoundingClientRect().width;
   const page = rail.scrollLeft/width;
   const index = Math.round(page);
   if(index!==current && Math.abs(page-index)*width<1 && sets[index]) select(index);
 },{passive:true});
 select(0);
}

// Native modal dialogs contain focus. Preserve the reader's place in the story.
function show(dialog, opener) {
  const pos = scrollY;
  dialog.addEventListener('close', () => {
    if (dialog.id === 'contact') one('#draft').value = '';
    opener.focus({preventScroll:true});
    scrollTo({top:pos,behavior:'instant'});
  }, {once:true});
  dialog.showModal();
  dialog.scrollTop = 0;
}
all('dialog').forEach(dialog => {
  all('[data-close]',dialog).forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
});
document.addEventListener('click', event => {
  const button = event.target.closest('[data-open]');
  if (!button) return;
  const dialog = document.getElementById(button.dataset.open);
  if (dialog.id === 'policy') one('h2',dialog).textContent = button.textContent;
  if (dialog.id === 'beta-check') betaStep('choose');
  if (dialog.id === 'sent-view') customerView(dialog);
  show(dialog, button);
  if (dialog.id === 'lesson-view' || dialog.id === 'guide-view') dialog.fit();
});

// Scale the actual full page in a scrollable viewport, with no network navigation.
function viewer(id, choices) {
  const dialog = document.getElementById(id);
  const pan = one('.pan', dialog);
  const img = one('img', pan);
  const zoomIn = one('[data-zoom=in]', dialog);
  const zoomOut = one('[data-zoom=out]', dialog);
  let index = 0, scale = 1;
  function zoom(value) {
    const old = scale;
    scale = Math.max(1, Math.min(4, value));
    img.style.width = scale * 100 + '%';
    zoomOut.disabled = scale === 1;
    zoomIn.disabled = scale === 4;
    pan.scrollTop = pan.scrollTop * scale / old;
    pan.scrollLeft = pan.scrollLeft * scale / old;
  }
  dialog.fit = () => {
    zoom(1);
    pan.scrollTo(0,0);
  };
  one('[data-fit]',dialog).addEventListener('click',dialog.fit);
  zoomIn.addEventListener('click', () => zoom(scale + .5));
  zoomOut.addEventListener('click', () => zoom(scale - .5));
  if (!choices) return;
  function select(i) {
    index = (i + choices.length) % choices.length;
    const button = choices[index];
    const label = button.textContent.trim();
    one('h2',dialog).textContent = label;
    img.src = one('img',button).getAttribute('src');
    img.alt = one('img',button).alt || label + ' example website, full page';
    one('.viewer-tools span',dialog).textContent = (index + 1) + ' / ' + choices.length;
    dialog.fit();
  }
  choices.forEach((opener,i) => opener.addEventListener('click', () => {
    select(i);
    show(dialog, opener);
    pan.scrollTo(0,0);
  }));
  all('[data-step]',dialog).forEach(button => button.addEventListener('click', () => select(index + Number(button.dataset.step))));
  dialog.addEventListener('keydown', event => {
    if (scale === 1 && ['ArrowLeft','ArrowRight'].includes(event.key)) {
      event.preventDefault();
      select(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
}
viewer('gallery-view',all('[data-example]'));
viewer('print-view',all('[data-print]'));
viewer('lesson-view');
viewer('guide-view');

function betaStep(id) {
  for (const name of ['choose','simulate','done']) one('#' + name).hidden = name !== id;
  if (!one('#beta-check').open) return;
  const target = id === 'choose' ? one('[data-os]') : one('#' + id + ' h3');
  target.focus();
}
all('[data-os]').forEach(button => button.addEventListener('click', () => {
  one('#simulate h3 span').textContent = button.dataset.os;
  betaStep('simulate');
}));
one('#restart').addEventListener('click', () => betaStep('choose'));
one('#confirm').addEventListener('click', () => betaStep('done'));

// Small one-time accents only. No story text depends on scroll or animation.
if (!reduce.matches && 'IntersectionObserver' in window) {
  const details = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      details.unobserve(entry.target);
    }
  }, {threshold:.65});
  all('.ring,.night blockquote,.proud blockquote').forEach(el => details.observe(el));
}

const fitDetails = one('#fit-details');
function showFit() {
  if (location.hash === '#fit-details') fitDetails.open = true;
}
one('a[href="#fit-details"]')?.addEventListener('click', () => { fitDetails.open = true; });
addEventListener('hashchange',showFit);
showFit();
