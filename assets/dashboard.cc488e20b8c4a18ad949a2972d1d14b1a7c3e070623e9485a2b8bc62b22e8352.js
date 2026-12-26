const modules={};
globalThis.__ipoModules=globalThis.__ipoModules||{};const __ipoLoadShare=(src,integrity,id)=>globalThis.__ipoModules[id]?Promise.resolve(globalThis.__ipoModules[id]):new Promise((resolve,reject)=>{const existing=document.querySelector('script[src="'+src+'"]');if(existing){existing.addEventListener('load',()=>resolve(globalThis.__ipoModules[id]));existing.addEventListener('error',()=>reject(Error('Chunk load failed')));return;}const s=document.createElement('script');s.src=src;s.integrity=integrity;s.crossOrigin='anonymous';s.onload=()=>globalThis.__ipoModules[id]?resolve(globalThis.__ipoModules[id]):reject(Error('Chunk missing export'));s.onerror=()=>reject(Error('Chunk load failed'));document.head.append(s);});
modules["src/components/research-layout.js"]=(()=>{// One shared catalogue: compact landscape selection, original portrait carousel.
function attachResearchLayout(main){
 const media=matchMedia('(min-width: 560px) and (orientation: landscape) and (pointer: fine)');
 const feed=main.querySelector('#feed-section'),catalogue=main.querySelector('#catalogue');
 const picker=document.createElement('aside');picker.id='landscape-ipo-picker';picker.setAttribute('aria-label','Choose an IPO');
 const label=document.createElement('p');label.className='picker-label';label.textContent='Choose an IPO';
 const names=document.createElement('ul');picker.append(label,names);feed.insertBefore(picker,catalogue.closest('.segment-tabpanel')||catalogue);
 let selected=null,signature='',anchor=null,changing=false,frame=0,width=innerWidth,height=innerHeight;
 try{if(location.hash.startsWith('#ipo='))selected=decodeURIComponent(location.hash.slice(5));}catch{}
 const allCards=()=>[...catalogue.querySelectorAll('.ipo-card:not(.skeleton-card)')];
 const remember=()=>{
  if(changing||width!==innerWidth||height!==innerHeight||feed.hidden||media.matches)return;
  const v=main.getBoundingClientRect();
  const reading=allCards().filter(c=>!c.hidden).map(card=>{const r=card.getBoundingClientRect();return {card,visible:Math.max(0,Math.min(r.bottom,v.bottom)-Math.max(r.top,v.top))};}).sort((a,b)=>b.visible-a.visible)[0];
  if(reading?.visible>0)anchor=reading.card.id;
 };
 function select(id,{scroll=true}={}){
  const card=allCards().find(c=>c.dataset.ipoId===id&&!c.hidden);if(!card)return;
  const changed=selected!==id;selected=id;anchor=card.id;
  for(const c of allCards())c.dataset.researchSelected=String(c===card);
  for(const button of names.querySelectorAll('button')){const active=button.dataset.ipoId===id;button.setAttribute('aria-pressed',String(active));if(active)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');}
  if(changed&&scroll)catalogue.scrollTo({top:0,behavior:'instant'});
 }
 function refresh(){
  const active=media.matches&&!feed.hidden,cards=allCards(),visible=cards.filter(c=>!c.hidden);
  const isMultiColumn=active&&window.innerHeight>520;
  main.classList.toggle('research-workspace',active);
  main.classList.toggle('compact-landscape-workspace',active&&!isMultiColumn);
  main.classList.toggle('desktop-research-workspace',active&&isMultiColumn);
  for(const card of cards)card.setResearchLayout?.(isMultiColumn);
  if(!visible.some(c=>c.dataset.ipoId===selected))selected=visible[0]?.dataset.ipoId||null;
  picker.hidden=!active||!visible.length;
  const next=visible.map(c=>c.id+'|'+c.querySelector('h3').textContent+'|'+c.querySelector('.lifecycle').textContent).join('\n');
  if(signature!==next){
   signature=next;names.replaceChildren();
   for(const card of visible){
    const row=document.createElement('li'),button=document.createElement('button'),name=document.createElement('span'),stage=document.createElement('small');
    button.type='button';button.dataset.ipoId=card.dataset.ipoId;button.setAttribute('aria-controls',card.id);
    name.textContent=card.querySelector('h3').textContent;stage.textContent=card.querySelector('.lifecycle').textContent;
    stage.dataset.status=card.dataset.lifecycle;button.append(name,stage);button.onclick=()=>select(card.dataset.ipoId);row.append(button);names.append(row);
   }
  }
  if(selected)select(selected,{scroll:false});
 }
 names.addEventListener('keydown',event=>{
  const buttons=[...names.querySelectorAll('button')],index=buttons.indexOf(event.target);if(index<0)return;
  let next=index;if(event.key==='ArrowDown')next=Math.min(index+1,buttons.length-1);else if(event.key==='ArrowUp')next=Math.max(index-1,0);else if(event.key==='Home')next=0;else if(event.key==='End')next=buttons.length-1;else return;
  event.preventDefault();buttons[next].focus({preventScroll:true});buttons[next].scrollIntoView({block:'nearest'});select(buttons[next].dataset.ipoId);
 });
 main.addEventListener('scroll',()=>{if(!changing){cancelAnimationFrame(frame);frame=requestAnimationFrame(remember);}},{passive:true});
 window.addEventListener('resize',()=>{
  changing=true;cancelAnimationFrame(frame);
  if(media.matches&&anchor){const card=document.getElementById(anchor);if(card&&!card.hidden)selected=card.dataset.ipoId;}
  refresh();
  requestAnimationFrame(()=>{
   if(!media.matches&&!feed.hidden){const card=allCards().find(c=>c.dataset.ipoId===selected&&!c.hidden);if(card)main.scrollBy({top:card.getBoundingClientRect().top-main.getBoundingClientRect().top,behavior:'instant'});}
   width=innerWidth;height=innerHeight;requestAnimationFrame(()=>{changing=false;remember();});
  });
 });
 refresh();remember();return {refresh,select};
}

return {attachResearchLayout};})();
modules["src/components/pull-to-refresh.js"]=(()=>{// Pull-to-refresh gesture controller, layout-matching skeleton cards, and ID deduplication.
const PTR_THRESHOLD_PX = 90;
const PTR_VIEWPORT_RATIO = 0.12;
const PTR_MIN_THRESHOLD_PX = 80;
const PTR_MAX_THRESHOLD_PX = 130;
const PTR_DWELL_MS = 150;
const PTR_COOLDOWN_MS = 20000;
const PTR_INDICATOR_HEIGHT_PX = 40;
const PTR_MESSAGE_OFFSET_PX = 32;
const PTR_LOCK_PX = 8;
const PTR_SNAP_MS = 220;
const PTR_MESSAGE_HOLD_MS = 700;
const PTR_MESSAGE_FADE_MS = 200;

const PTR_MESSAGES = Object.freeze({
  updated: 'Feed updated',
  unchanged: "You're all caught up",
  error: "Couldn't refresh. Try again"
});

const IGNORE_START_SELECTOR = 'input,textarea,select,[contenteditable="true"],.story-bar,header,.bottom-nav,.dev-break-toggle,dialog,.walkthrough-coach';

const ARROW_SVG = '<svg class="ptr-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="10" y1="3.5" x2="10" y2="15"/><polyline points="5.5 11 10 15.5 14.5 11"/></svg>';
const CHECK_SVG = '<svg class="ptr-msg-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="m6.5 10.2 2.4 2.4 4.6-4.8"/></svg>';
const CAUGHT_UP_SVG = '<svg class="ptr-msg-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.5 10.5 3.1 3.1 6-6.2"/></svg>';
const ERROR_SVG = '<svg class="ptr-msg-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><line x1="10" y1="6.4" x2="10" y2="10.4"/><circle cx="10" cy="13.6" r="0.7" fill="currentColor"/></svg>';

const SKELETON_CARD_HTML = [
  '<div class="sk-head">',
  '<span class="sk-block sk-avatar"></span>',
  '<div class="sk-lines"><span class="sk-block sk-title"></span><span class="sk-block sk-sub"></span></div>',
  '<span class="sk-block sk-pill"></span>',
  '<span class="sk-block sk-counter"></span>',
  '</div>',
  '<div class="sk-offer">',
  '<div class="sk-timeline-row">',
  '<span class="sk-block sk-node"></span>',
  '<span class="sk-block sk-node"></span>',
  '<span class="sk-block sk-node"></span>',
  '<span class="sk-block sk-node"></span>',
  '</div>',
  '<div class="sk-glance-grid">',
  '<span class="sk-block sk-metric"></span>',
  '<span class="sk-block sk-metric"></span>',
  '<span class="sk-block sk-metric"></span>',
  '<span class="sk-block sk-metric"></span>',
  '</div>',
  '<div class="sk-block sk-split"></div>',
  '</div>',
  '<div class="sk-controls">',
  '<span class="sk-block sk-step"></span>',
  '<div class="sk-dots"><span class="sk-block sk-dot sk-dot-active"></span><span class="sk-block sk-dot"></span><span class="sk-block sk-dot"></span><span class="sk-block sk-dot"></span><span class="sk-block sk-dot"></span></div>',
  '<span class="sk-block sk-step"></span>',
  '</div>',
  '<div class="sk-actions">',
  '<span class="sk-block sk-icon"></span>',
  '<span class="sk-block sk-icon"></span>',
  '<span class="sk-block sk-icon sk-icon-end"></span>',
  '</div>'
].join('');

function dedupeById(items) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const id = item.id;
    if (id !== undefined && id !== null) {
      if (seen.has(id)) continue;
      seen.add(id);
    }
    out.push(item);
  }
  return out;
}

function computePullThreshold(
  viewportHeight,
  { ratio = PTR_VIEWPORT_RATIO, min = PTR_MIN_THRESHOLD_PX, max = PTR_MAX_THRESHOLD_PX } = {}
) {
  if (!Number.isFinite(viewportHeight) || viewportHeight <= 0) return PTR_THRESHOLD_PX;
  return Math.round(Math.max(min, Math.min(max, viewportHeight * ratio)));
}

function dampedPullDistance(rawDelta, threshold = PTR_THRESHOLD_PX) {
  if (!Number.isFinite(rawDelta) || rawDelta <= 0) return 0;
  const clamped = Math.min(rawDelta, 280);
  const ratio = 0.5;
  const base = threshold * ratio;
  if (clamped <= threshold) return clamped * ratio;
  // Heavy rubber-band resistance past threshold so pulls feel deliberate and weighted.
  return base + Math.min(28, (clamped - threshold) * 0.22);
}

function createSkeletonCards(count = 2, doc = document) {
  const safeCount = Math.max(1, Math.min(4, Math.floor(count) || 2));
  const nodes = [];
  for (let i = 0; i < safeCount; i++) {
    const li = doc.createElement('li');
    li.className = 'ipo-card skeleton-card';
    li.setAttribute('aria-hidden', 'true');
    li.innerHTML = SKELETON_CARD_HTML;
    nodes.push(li);
  }
  if (typeof doc.createDocumentFragment === 'function') {
    const frag = doc.createDocumentFragment();
    frag.append(...nodes);
    return frag;
  }
  return nodes;
}

function getMessageIcon(status) {
  if (status === 'updated') return CHECK_SVG;
  if (status === 'error') return ERROR_SVG;
  return CAUGHT_UP_SVG;
}

function attachPullToRefresh({
  scrollContainer,
  surface,
  list,
  emptyEl = null,
  feedSection = null,
  onRefresh,
  threshold = null,
  dwellMs = PTR_DWELL_MS,
  messageHoldMs = PTR_MESSAGE_HOLD_MS,
  messageFadeMs = PTR_MESSAGE_FADE_MS,
  doc = typeof document !== 'undefined' ? document : null,
  win = typeof window !== 'undefined' ? window : null,
  isBlocked = () => false,
  vibrate = ms => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(ms); } catch {}
    }
  },
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = id => clearTimeout(id)
} = {}) {
  if (!scrollContainer || !surface || !list || typeof onRefresh !== 'function' || !doc) {
    return { destroy() {}, isRefreshing: () => false, showMessage() {}, trigger: async () => null };
  }

  surface.classList.add('ptr-surface');

  const indicator = doc.createElement('div');
  indicator.className = 'ptr-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  indicator.dataset.state = 'idle';
  indicator.innerHTML = `<span class="ptr-row">${ARROW_SVG}<span class="ptr-label">Pull to refresh</span></span>`;
  const labelEl = indicator.querySelector('.ptr-label');

  const msgEl = doc.createElement('div');
  msgEl.className = 'ptr-message';
  msgEl.setAttribute('role', 'status');
  msgEl.setAttribute('aria-live', 'polite');
  msgEl.hidden = true;

  surface.prepend(msgEl);
  surface.prepend(indicator);

  let phase = 'idle'; // idle | tracking | rejected | armed | dwelling | pulling | ready
  let refreshing = false;
  let startX = 0;
  let startY = 0;
  let gestureTarget = null;
  let activeThreshold = typeof threshold === 'number' ? threshold : PTR_THRESHOLD_PX;
  let crossedThreshold = false;
  let activated = false;
  let dwellTimer = 0;
  let snapTimer = 0;
  let holdTimer = 0;
  let fadeTimer = 0;

  const clearDwellTimer = () => {
    if (dwellTimer) { clearTimer(dwellTimer); dwellTimer = 0; }
  };

  const isScrollableAtTop = target => {
    if ((scrollContainer.scrollTop || 0) > 0) return false;
    if ((list.scrollTop || 0) > 0) return false;
    let node = target;
    while (node && node !== scrollContainer) {
      if ((node.scrollTop || 0) > 0) {
        const overflowY = win?.getComputedStyle?.(node)?.overflowY;
        if (!overflowY || overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
          if (node.scrollHeight > node.clientHeight + 1 || !win?.getComputedStyle) return false;
        }
      }
      node = node.parentElement;
    }
    return true;
  };

  const clearMessageTimers = () => {
    if (holdTimer) { clearTimer(holdTimer); holdTimer = 0; }
    if (fadeTimer) { clearTimer(fadeTimer); fadeTimer = 0; }
  };

  const clearListOffset = () => {
    surface.classList.remove('ptr-message-open', 'ptr-message-closing');
    if (phase === 'idle') {
      list.style.transform = '';
      list.style.willChange = '';
      if (emptyEl) {
        emptyEl.style.transform = '';
        emptyEl.style.willChange = '';
      }
    }
  };

  const hideMessageImmediately = () => {
    clearMessageTimers();
    msgEl.classList.remove('is-visible', 'is-fading');
    msgEl.hidden = true;
    clearListOffset();
  };

  const showMessage = (status, customText) => {
    const text = customText || PTR_MESSAGES[status] || PTR_MESSAGES.unchanged;
    clearMessageTimers();
    if (snapTimer) { clearTimer(snapTimer); snapTimer = 0; }
    surface.classList.remove('ptr-snapping', 'ptr-message-closing');
    msgEl.dataset.status = status;
    msgEl.innerHTML = `${getMessageIcon(status)}<span class="ptr-msg-text"></span>`;
    const textEl = msgEl.querySelector('.ptr-msg-text');
    if (textEl) textEl.textContent = text;
    msgEl.classList.remove('is-fading');
    msgEl.hidden = false;
    surface.classList.add('ptr-message-open');
    list.style.willChange = 'transform';
    list.style.transform = `translate3d(0, ${PTR_MESSAGE_OFFSET_PX}px, 0)`;
    if (emptyEl && !emptyEl.hidden) {
      emptyEl.style.willChange = 'transform';
      emptyEl.style.transform = `translate3d(0, ${PTR_MESSAGE_OFFSET_PX}px, 0)`;
    }
    // Force reflow only when element is connected so transition triggers cleanly.
    if (typeof msgEl.getBoundingClientRect === 'function') msgEl.getBoundingClientRect();
    msgEl.classList.add('is-visible');

    holdTimer = setTimer(() => {
      holdTimer = 0;
      msgEl.classList.remove('is-visible');
      msgEl.classList.add('is-fading');
      surface.classList.remove('ptr-message-open');
      surface.classList.add('ptr-message-closing');
      list.style.transform = 'translate3d(0, 0, 0)';
      if (emptyEl && !emptyEl.hidden) emptyEl.style.transform = 'translate3d(0, 0, 0)';
      fadeTimer = setTimer(() => {
        fadeTimer = 0;
        msgEl.classList.remove('is-fading');
        msgEl.hidden = true;
        clearListOffset();
      }, messageFadeMs);
    }, messageHoldMs);
  };

  const setDragTransforms = (rawDy, visual) => {
    const pullTransform = visual > 0 ? `translate3d(0, ${visual.toFixed(1)}px, 0)` : '';
    list.style.transform = pullTransform;
    if (emptyEl && !emptyEl.hidden) emptyEl.style.transform = pullTransform;
    const indY = Math.min(visual - PTR_INDICATOR_HEIGHT_PX, (visual - PTR_INDICATOR_HEIGHT_PX) * 0.5);
    indicator.style.transform = `translate3d(0, ${indY.toFixed(1)}px, 0)`;
    indicator.style.opacity = String(Math.min(1, rawDy / Math.max(1, activeThreshold * 0.85)).toFixed(2));
  };

  const clearSnapStyles = () => {
    if (snapTimer) { clearTimer(snapTimer); snapTimer = 0; }
    surface.classList.remove('ptr-snapping');
    list.style.transform = '';
    list.style.willChange = '';
    if (emptyEl) {
      emptyEl.style.transform = '';
      emptyEl.style.willChange = '';
    }
    indicator.style.transform = '';
    indicator.style.opacity = '';
    indicator.style.willChange = '';
    indicator.dataset.state = 'idle';
    indicator.setAttribute('aria-hidden', 'true');
  };

  const snapBack = () => {
    if (snapTimer) { clearTimer(snapTimer); snapTimer = 0; }
    surface.classList.remove('ptr-active');
    surface.classList.add('ptr-snapping');
    list.style.transform = 'translate3d(0, 0, 0)';
    if (emptyEl && !emptyEl.hidden) emptyEl.style.transform = 'translate3d(0, 0, 0)';
    indicator.style.transform = `translate3d(0, -${PTR_INDICATOR_HEIGHT_PX}px, 0)`;
    indicator.style.opacity = '0';
    indicator.dataset.state = 'idle';
    indicator.setAttribute('aria-hidden', 'true');
    if (labelEl) labelEl.textContent = 'Pull to refresh';
    snapTimer = setTimer(() => {
      clearSnapStyles();
    }, PTR_SNAP_MS + 20);
  };

  const executeRefresh = async () => {
    if (refreshing) return null;
    refreshing = true;
    hideMessageImmediately();
    try {
      const outcome = await onRefresh();
      if (outcome?.status && outcome.status !== 'busy') {
        showMessage(outcome.status, outcome.message);
      }
      return outcome;
    } catch {
      const fallback = { status: 'error', message: PTR_MESSAGES.error };
      showMessage('error', fallback.message);
      return fallback;
    } finally {
      refreshing = false;
    }
  };

  const onTouchStart = e => {
    if (refreshing || feedSection?.hidden || isBlocked()) {
      phase = 'idle';
      return;
    }
    if (!e.touches || e.touches.length !== 1) {
      phase = 'idle';
      return;
    }
    const target = e.target;
    if (target?.closest?.(IGNORE_START_SELECTOR)) {
      phase = 'idle';
      return;
    }
    if (!isScrollableAtTop(target)) {
      phase = 'idle';
      return;
    }
    const touch = e.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;
    gestureTarget = target;
    activeThreshold = typeof threshold === 'number'
      ? threshold
      : computePullThreshold(win?.innerHeight || scrollContainer.clientHeight);
    crossedThreshold = false;
    activated = false;
    clearDwellTimer();
    phase = 'tracking';
  };

  const onTouchMove = e => {
    if (phase === 'idle' || phase === 'rejected' || refreshing) return;
    if (!e.touches || e.touches.length !== 1) {
      clearDwellTimer();
      if (activated) snapBack();
      phase = 'idle';
      gestureTarget = null;
      activated = false;
      return;
    }
    const touch = e.touches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;

    if (phase === 'tracking') {
      if (Math.abs(dx) < PTR_LOCK_PX && Math.abs(dy) < PTR_LOCK_PX) return;
      if (dy <= 0 || Math.abs(dx) >= dy || !isScrollableAtTop(gestureTarget)) {
        phase = 'rejected';
        return;
      }
      // Lock vertical downward intent to prevent Safari native rubber-band/pull-to-refresh,
      // while keeping custom UI inactive until the viewport-relative threshold is reached.
      phase = 'armed';
    }

    if (dy <= 0) {
      clearDwellTimer();
      if (activated) {
        indicator.dataset.state = 'idle';
        indicator.setAttribute('aria-hidden', 'true');
        setDragTransforms(0, 0);
        phase = 'pulling';
      } else {
        phase = 'rejected';
      }
      return;
    }

    if (e.cancelable) e.preventDefault();
    const rawDy = Math.max(0, dy);

    if (!activated && rawDy < activeThreshold) {
      return;
    }

    if (!activated) {
      activated = true;
      if (snapTimer) { clearTimer(snapTimer); snapTimer = 0; }
      hideMessageImmediately();
      surface.classList.remove('ptr-snapping');
      surface.classList.add('ptr-active');
      list.style.willChange = 'transform';
      if (emptyEl && !emptyEl.hidden) emptyEl.style.willChange = 'transform';
      indicator.style.willChange = 'transform, opacity';
    }

    const pastThreshold = rawDy >= activeThreshold;
    if (pastThreshold) {
      if (phase !== 'ready' && phase !== 'dwelling') {
        phase = dwellMs > 0 ? 'dwelling' : 'ready';
        indicator.dataset.state = phase === 'ready' ? 'ready' : 'pulling';
        indicator.setAttribute('aria-hidden', 'false');
        if (labelEl) labelEl.textContent = phase === 'ready' ? 'Release to refresh' : 'Pull to refresh';
        if (phase === 'ready' && !crossedThreshold) {
          crossedThreshold = true;
          vibrate(10);
        } else if (phase === 'dwelling') {
          clearDwellTimer();
          dwellTimer = setTimer(() => {
            dwellTimer = 0;
            if (phase !== 'dwelling' || refreshing) return;
            phase = 'ready';
            indicator.dataset.state = 'ready';
            indicator.setAttribute('aria-hidden', 'false');
            if (labelEl) labelEl.textContent = 'Release to refresh';
            if (!crossedThreshold) {
              crossedThreshold = true;
              vibrate(10);
            }
          }, dwellMs);
        }
      }
    } else {
      clearDwellTimer();
      crossedThreshold = false;
      phase = 'pulling';
      indicator.dataset.state = 'pulling';
      indicator.setAttribute('aria-hidden', 'false');
      if (labelEl) labelEl.textContent = 'Pull to refresh';
    }

    // Heavy rubber-band resistance past threshold.
    const visual = pastThreshold
      ? PTR_INDICATOR_HEIGHT_PX + 6 + Math.min(28, (rawDy - activeThreshold) * 0.22)
      : (rawDy / activeThreshold) * (PTR_INDICATOR_HEIGHT_PX + 6);
    setDragTransforms(rawDy, visual);
  };

  const onTouchEnd = e => {
    const prevPhase = phase;
    const wasActivated = activated;
    clearDwellTimer();
    phase = 'idle';
    gestureTarget = null;
    crossedThreshold = false;
    activated = false;
    if (!wasActivated) return;
    snapBack();
    if (e.type === 'touchend' && prevPhase === 'ready' && !refreshing) {
      executeRefresh();
    }
  };

  surface.addEventListener('touchstart', onTouchStart, { passive: true });
  surface.addEventListener('touchmove', onTouchMove, { passive: false });
  surface.addEventListener('touchend', onTouchEnd, { passive: true });
  surface.addEventListener('touchcancel', onTouchEnd, { passive: true });

  return {
    destroy() {
      surface.removeEventListener('touchstart', onTouchStart);
      surface.removeEventListener('touchmove', onTouchMove);
      surface.removeEventListener('touchend', onTouchEnd);
      surface.removeEventListener('touchcancel', onTouchEnd);
      clearDwellTimer();
      clearMessageTimers();
      clearSnapStyles();
      surface.classList.remove('ptr-surface', 'ptr-active');
      indicator.remove();
      msgEl.remove();
    },
    isRefreshing: () => refreshing,
    showMessage,
    trigger: executeRefresh
  };
}

return {PTR_THRESHOLD_PX,PTR_VIEWPORT_RATIO,PTR_MIN_THRESHOLD_PX,PTR_MAX_THRESHOLD_PX,PTR_DWELL_MS,PTR_COOLDOWN_MS,PTR_INDICATOR_HEIGHT_PX,PTR_MESSAGE_OFFSET_PX,PTR_LOCK_PX,PTR_SNAP_MS,PTR_MESSAGE_HOLD_MS,PTR_MESSAGE_FADE_MS,PTR_MESSAGES,dedupeById,computePullThreshold,dampedPullDistance,createSkeletonCards,attachPullToRefresh};})();
modules["src/components/app-walkthrough.js"]=(()=>{// Contextual tour: actual controls stay usable; saving is always an explicit user action.
function openAppWalkthrough(){
 if(document.querySelector('.walkthrough-coach'))return;
 const $=s=>document.querySelector(s),trigger=document.activeElement;
 const originalView=$('#records-section').hidden?'feed':'records',scroll=$('#main').scrollTop;
 const evidenceWasOn=$('#evidence-toggle').getAttribute('aria-pressed')==='true';
 const originalStory=document.querySelector('.story[aria-pressed="true"]')?.id;
 const savedQuery=$('#search').value,savedStage=$('#lifecycle-filter').value;
 const root=document.createElement('div');root.className='walkthrough-layer';
 const shades=Array.from({length:4},()=>{const n=document.createElement('div');n.className='walkthrough-shade';root.append(n);return n;});
 const ring=document.createElement('div');ring.className='walkthrough-spotlight';ring.setAttribute('aria-hidden','true');root.append(ring);
 const panel=document.createElement('section');panel.className='walkthrough-coach';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','App walkthrough');
 const el=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
 const counter=el('span','','tour-counter'),exit=el('button','','tour-exit');exit.type='button';exit.setAttribute('aria-label','Exit walkthrough');exit.title='Exit walkthrough';const closeIcon=document.createElementNS('http://www.w3.org/2000/svg','svg');closeIcon.setAttribute('viewBox','0 0 24 24');closeIcon.setAttribute('aria-hidden','true');closeIcon.setAttribute('focusable','false');const closePath=document.createElementNS('http://www.w3.org/2000/svg','path');closePath.setAttribute('d','m6 6 12 12M18 6 6 18');closeIcon.append(closePath);exit.append(closeIcon);exit.onclick=close;
 const top=el('div','','tour-top');top.append(counter,exit);
 const title=el('h2','');title.tabIndex=-1;
 const text=el('p','','tour-copy'),hint=el('p','','tour-hint');
 const actions=el('div','','tour-actions'),back=el('button','Back'),skip=el('button','Next'),action=el('button','','tour-primary');
 for(const b of [back,skip,action])b.type='button';actions.append(back,skip,action);panel.append(top,title,text,hint,actions);root.append(panel);document.body.append(root);
 let index=0,target=null,removeAction=()=>{},closed=false;
 const feed=()=>{$('#feed-nav').click();};
 const firstCard=()=>[...document.querySelectorAll('#catalogue > li')].find(c=>!c.hidden);
 const saveButton=()=>firstCard()?.querySelector('.save-button');
 const applyButton=()=>firstCard()?.querySelector('.apply-quick-button');
 const steps=[
  {title:'Let’s try IPO WISE',text:'A quick, hands-on tour. We’ll point to the real buttons as you go.',hint:'Try real controls • Skip any step',label:'Show me',prepare:()=>{},target:()=>null},
  {title:'Start with these four dates',text:'Opening, closing, allotment and listing — all in Indian time. “est.” means the date may change.',hint:'These are the dates on a real IPO card.',label:'Next: explore the company',prepare:()=>{feed();$('#story-all').click();if($('#evidence-toggle').getAttribute('aria-pressed')==='true')$('#evidence-toggle').click();firstCard()?.querySelector('.carousel-dots button')?.click();},target:()=>firstCard()?.querySelector('.issue-dates')},
  {title:'There’s more behind each card',text:'Swipe left on a card, or tap a dot, to see the business, finances and subscription figures.',hint:'Try the highlighted dot to open the next slide.',label:'Show next slide',prepare:feed,target:()=>firstCard()?.querySelectorAll('.carousel-dots button')[1],activate:()=>{target?.click();advance();},listen:true},
  {title:'Want to follow this IPO?',text:'Tap the bookmark to add this company to My tracker. You can remove it anytime.',hint:'Optional: this saves the company in this browser.',label:'Save this IPO',prepare:feed,target:()=>saveButton()?.getAttribute('aria-pressed')==='true'?$('#records-nav'):saveButton(),activate:()=>{if(target?.getAttribute('aria-pressed')!=='true')target?.click();advance();},listen:true},
  {title:'Applied for this issue?',text:'Once saved, tap “Applied?” on the card to record your application on this device and monitor allotment.',hint:'Only mark if you actually applied. Save the company first with the bookmark icon.',label:'Next: see My tracker',prepare:()=>{feed();},target:()=>saveButton()?.getAttribute('aria-pressed')==='true'&&applyButton()&&!applyButton().hidden?applyButton():saveButton()},
  {title:'Your saved IPOs live here',text:'My tracker brings your saved companies together. “View IPO” takes you back to the full card.',hint:'Your saved issues and application status stay on this device.',label:'Next: check the sources',prepare:()=>{$('#records-nav').click();},target:()=>$('.record-card')||$('#records-nav')},
  {title:'Already applied through your broker?',text:'Switch on Applied for that IPO. When allotment is published, use Check allotment to open its registrar’s status page.',hint:'Only mark Applied if you really applied. This does not submit an application.',label:'Next: check the sources',prepare:()=>{$('#records-nav').click();},target:()=>$('.applied-toggle')||$('#records-nav')},
  {title:'Look beyond the numbers',text:'Facts & risks shows the sources and research limitations. Tap the highlighted switch to take a look.',hint:'Missing information is labelled. An expected date is not a confirmed result.',label:'Show facts & risks',prepare:feed,target:()=>$('#evidence-toggle'),activate:()=>{if(target?.getAttribute('aria-pressed')!=='true')target?.click();advance();},listen:true},
  {title:'You’re ready. Find a company?',text:'Tap Search, type a few letters, then pick a company from the suggestions. The circles above the feed help you filter IPOs by stage.',hint:'Your watchlist stays on this device. Replay this tour from App tour anytime.',label:'Try Search',prepare:feed,target:()=>$('#search-nav'),activate:()=>{close(false);$('#search-nav').click();}}
 ];
 function advance(){if(index<steps.length-1){index++;render();}else close();}
 back.onclick=()=>{if(index>0){index--;render();}};skip.onclick=advance;
 function position(){
  if(closed)return;
  const w=innerWidth,h=innerHeight;let r=target?.getBoundingClientRect();
  if(!r||r.width===0||r.height===0||r.bottom<0||r.top>h)r=null;
  ring.hidden=!r;
  const left=r?Math.max(4,r.left-6):0,right=r?Math.min(w-4,r.right+6):w,topY=r?Math.max(4,r.top-6):h,bottom=r?Math.min(h-4,r.bottom+6):h;
  const rect=(n,x,y,width,height)=>Object.assign(n.style,{left:x+'px',top:y+'px',width:Math.max(0,width)+'px',height:Math.max(0,height)+'px'});
  if(r){rect(ring,left,topY,right-left,bottom-topY);rect(shades[0],0,0,w,topY);rect(shades[1],0,bottom,w,h-bottom);rect(shades[2],0,topY,left,bottom-topY);rect(shades[3],right,topY,w-right,bottom-topY);}else{rect(shades[0],0,0,w,h);for(const n of shades.slice(1))rect(n,0,0,0,0);}
  const device=$('.device-mockup').getBoundingClientRect();
  panel.style.width=Math.min(370,w-24,device.width-24)+'px';panel.style.left=Math.max(12,Math.min(w-panel.offsetWidth-12,device.left+(device.width-panel.offsetWidth)/2))+'px';
  const ph=panel.offsetHeight;
  let y=!r?(h-ph)/2:topY>h-bottom?topY-ph-16:bottom+16;
  panel.style.top=Math.max(12,Math.min(h-ph-12,y))+'px';
 }
 function render(){
  removeAction();const s=steps[index];s.prepare();target=s.target();
  // Ensure a card control remains visible inside the app's independently scrolling feed.
  if(target&&$('#main').contains(target))target.scrollIntoView({block:'center',behavior:'instant'});
  counter.textContent=index===0?'QUICK START':`${index} / ${steps.length-1}`;
  title.textContent=s.title;text.textContent=s.text;hint.textContent=s.hint;
  if(index>0&&!target){text.textContent='There are no IPOs available in this feed right now. You can still learn where to find your watchlist, sources and search.';hint.textContent='Continue the tour, or exit and try again after the feed updates.';}
  if(s.title==='Your saved IPOs live here'&&$('.record-card'))hint.textContent='These are your saved companies. Your bookmarks stay on this device.';
  const alreadySaved=s.title==='Want to follow this IPO?'&&saveButton()?.getAttribute('aria-pressed')==='true';
  if(alreadySaved){text.textContent='This company is already in your watchlist. Let’s see where to find it.';hint.textContent='Your existing bookmark stays saved.';}
  const alreadyApplied=s.title==='Applied for this issue?'&&(applyButton()?.classList.contains('applied-active')||applyButton()?.textContent.includes('✓'));
  if(alreadyApplied){text.textContent='This company is already marked as applied on this device.';hint.textContent='It highlights the milestone timeline and monitors allotment.';}
  back.hidden=index===0;back.disabled=index===0;skip.hidden=index===0;skip.textContent=index===steps.length-1?'Finish':'Skip';
  action.textContent=index>0&&!target?'Continue':alreadySaved?'Continue':alreadyApplied?'Continue':s.label;
  action.onclick=()=>{if(s.activate&&target)s.activate();else advance();};
  if(s.listen&&target){const handler=()=>queueMicrotask(()=>{if(closed||steps[index]!==s)return;if(s.title==='Look beyond the numbers'){removeAction();target=firstCard()?.querySelector('.research-sources summary');target?.scrollIntoView({block:'center',behavior:'instant'});title.textContent='See where the figures come from';text.textContent='Tap Sources & observation dates to see the evidence behind this IPO. You can also open the company and offer documents here.';hint.textContent='Take a look, then continue when you’re ready.';action.textContent='Next: find a company';action.onclick=advance;position();title.focus({preventScroll:true});}else advance();});target.addEventListener('click',handler);removeAction=()=>target?.removeEventListener('click',handler);}else removeAction=()=>{};
  // A single primary action avoids accidental double advances from the highlighted control.
  if(index===steps.length-1&&target){const searchTarget=target;const finish=()=>close(false);searchTarget.addEventListener('click',finish,true);removeAction=()=>searchTarget.removeEventListener('click',finish,true);}
  if(s.listen&&target)action.onclick=()=>{if(alreadySaved||alreadyApplied)advance();else target.click();};
  position();title.focus({preventScroll:true});requestAnimationFrame(position);
 }
 function onKey(e){if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){
  const controls=[...(target?.matches('button,a,input,summary')?[target]:[]),...panel.querySelectorAll('button')].filter(n=>!n.hidden&&!n.disabled);
  const at=controls.indexOf(document.activeElement);e.preventDefault();controls[at<0?(e.shiftKey?controls.length-1:0):(at+(e.shiftKey?-1:1)+controls.length)%controls.length]?.focus();
 }}
 function close(restore=true){if(closed)return;closed=true;removeAction();root.remove();document.removeEventListener('keydown',onKey,true);window.removeEventListener('resize',position);document.removeEventListener('scroll',position,true);
  if(($('#evidence-toggle').getAttribute('aria-pressed')==='true')!==evidenceWasOn)$('#evidence-toggle').click();
  if(originalStory)document.getElementById(originalStory)?.click();
  $('#search').value=savedQuery;$('#lifecycle-filter').value=savedStage;$('#search').dispatchEvent(new Event('input',{bubbles:true}));
  document.querySelectorAll('#catalogue > li').forEach(card=>{
    if(typeof card.resetSlide==='function')card.resetSlide();
  });
  if(restore){
    if(originalView==='records')$('#records-nav').click();
    else $('#feed-nav').click();
    $('#main').scrollTo({top:scroll,behavior:'instant'});
  }
  if(trigger?.isConnected)trigger.focus({preventScroll:true});
 }
 document.addEventListener('keydown',onKey,true);window.addEventListener('resize',position);document.addEventListener('scroll',position,true);render();
}

return {openAppWalkthrough};})();
modules["src/domain/validation.js"]=(()=>{// Supports only the JSON Schema keywords used by our versioned contracts.
// Cross-field business rules run separately; this is not a general schema engine.
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isType = (value, type) => ({null: value === null, object: object(value), array: Array.isArray(value), string: typeof value === 'string', boolean: typeof value === 'boolean', number: typeof value === 'number' && Number.isFinite(value), integer: Number.isSafeInteger(value)})[type] === true;
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validTimestamp(value) {
  if (typeof value !== 'string') return false;
  const match = value.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/);
  if (!match || !validDate(match[1]) || +match[2] > 23 || +match[3] > 59 || +match[4] > 59) return false;
  if (match[5] !== 'Z' && (+match[5].slice(1, 3) > 23 || +match[5].slice(4) > 59)) return false;
  return Number.isFinite(Date.parse(value));
}
function httpsUrl(value) {
  try {
    const url = new URL(value);
    const h = (url.hostname || '').toLowerCase();
    return url.protocol === 'https:' && Boolean(h) && h.includes('.') && h !== 'localhost' && !h.endsWith('.local') && !h.endsWith('.internal') && !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(h) && !h.startsWith('[') && !h.includes(':') && !url.username && !url.password && !url.port;
  } catch { return false; }
}
function validateSchema(value, schema, path = '$') {
  const errors = [];
  const fail = text => errors.push(`${path}: ${text}`);
  if (schema.type && ![].concat(schema.type).some(type => isType(value, type))) {
    fail(`expected ${[].concat(schema.type).join(' or ')}`); return errors;
  }
  if (own(schema, 'const') && value !== schema.const) fail(`expected ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) fail('value is not allowed');
  if (value === null) return errors;
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.trim().length < schema.minLength) fail('string is empty or too short');
    if (schema.maxLength !== undefined && value.length > schema.maxLength) fail('string is too long');
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) fail('invalid identifier');
    if (schema.format === 'date' && !validDate(value)) fail('invalid calendar date');
    if (schema.format === 'date-time' && !validTimestamp(value)) fail('expected a real ISO timestamp with timezone');
    if (schema.format === 'https-url' && !httpsUrl(value)) fail('expected a credential-free HTTPS source URL');
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) fail('number must be finite');
    if (schema.minimum !== undefined && value < schema.minimum) fail('below minimum');
    if (schema.maximum !== undefined && value > schema.maximum) fail('above maximum');
    if (schema.exclusiveMinimum !== undefined && value <= schema.exclusiveMinimum) fail('must be greater than minimum');
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) fail('not enough entries');
    if (schema.uniqueItems && new Set(value.map(item => JSON.stringify(item))).size !== value.length) fail('duplicate entries');
    if (schema.items) value.forEach((item, i) => errors.push(...validateSchema(item, schema.items, `${path}[${i}]`)));
  }
  if (object(value)) {
    for (const key of schema.required || []) if (!own(value, key)) fail(`missing ${key}`);
    for (const [key, item] of Object.entries(value)) {
      if (own(schema.properties || {}, key)) errors.push(...validateSchema(item, schema.properties[key], `${path}.${key}`));
      else if (schema.additionalProperties === false) fail(`unexpected property ${key}`);
    }
  }
  return errors;
}
function duplicated(values) { return new Set(values).size !== values.length; }
function validateCatalogue(catalogue, schema) {
  const errors = validateSchema(catalogue, schema);
  if (errors.length) return errors;
  const fail = (id, text) => errors.push(`${id}: ${text}`);
  if (duplicated(catalogue.ipos.map(ipo => ipo.id))) fail('$', 'duplicate IPO IDs');
  for (const ipo of catalogue.ipos) {
    const id = ipo.id;
    if (catalogue.mode === 'demo' && (!ipo.isDemo || ipo.verification !== 'demo')) fail(id, 'demo catalogue requires demo records');
    if (catalogue.mode === 'curated' && (ipo.isDemo || ipo.verification !== 'reviewed')) fail(id, 'public catalogue requires reviewed, non-demo records');
    if (catalogue.mode === 'preview' && (ipo.isDemo || ipo.verification !== 'unverified' || !ipo.id.startsWith('preview_'))) fail(id, 'engine preview requires separate, unverified real records');
    if (duplicated(ipo.sources.map(s => s.id))) fail(id, 'duplicate source IDs');
    if (duplicated(ipo.observations.map(s => s.key))) fail(id, 'duplicate observation keys');
    const sources = new Map(ipo.sources.map(s => [s.id, s]));
    for (const entry of [ipo, ...ipo.observations, ...ipo.notes, ...(ipo.buzz ? [ipo.buzz] : [])]) {
      for (const ref of entry.sourceIds) if (!sources.has(ref)) fail(id, `unknown source reference ${ref}`);
      if (entry.observedAt && Date.parse(entry.observedAt) > Date.parse(ipo.updatedAt)) fail(id, 'observation is newer than issuer update');
    }
    for (const source of ipo.sources) {
      if (Date.parse(source.observedAt) > Date.parse(ipo.updatedAt)) fail(id, 'source is newer than issuer update');
      if (ipo.isDemo && source.kind !== 'demo') fail(id, 'demo must not imply primary verification');
      if (['curated','preview'].includes(catalogue.mode) && (source.kind !== 'primary' || source.url === null)) fail(id, 'real content requires primary source URLs');
    }
    if (Date.parse(ipo.updatedAt) > Date.parse(catalogue.updatedAt)) fail(id, 'issuer update is newer than catalogue update');
    if (ipo.priceBand && ipo.priceBand.min > ipo.priceBand.max) fail(id, 'price band is reversed');
    if (ipo.priceBand && ipo.lotSize && !Number.isSafeInteger(Math.round(ipo.priceBand.max * 100) * ipo.lotSize)) fail(id, 'application amount exceeds safe numeric range');
    if (ipo.composition && Math.abs(ipo.composition.freshPercent + ipo.composition.ofsPercent - 100) > 0.000001) fail(id, 'fresh issue and OFS must total 100%');
    if (ipo.offerTerms) {
      const t=ipo.offerTerms;
      const fresh=t.freshAmountCr===null?(Number.isSafeInteger(t.freshShares)?t.freshShares*t.upperBand/10000000:NaN):t.freshAmountCr;
      const ofs=t.ofsAmountCr===null?t.ofsShares*t.upperBand/10000000:t.ofsAmountCr;
      if(!Number.isFinite(fresh)||t.ofsAmountCr===null&&t.ofsShares===null||!Number.isFinite(ofs)||t.upperBand!==ipo.priceBand?.max||Math.abs(t.ceilingCr-fresh-ofs)>0.0000001)fail(id,'offer ceiling requires matching disclosed components and current upper band');
      if(Math.abs(t.freshPercentAtCeiling+t.ofsPercentAtCeiling-100)>0.000001||t.ceilingCr<=0||Math.abs(t.freshPercentAtCeiling-fresh/t.ceilingCr*100)>0.000001)fail(id,'offer ceiling composition is inconsistent');
      if(t.basis==='calculated_upper_band_ceiling'&&t.ofsAmountCr!==null&&t.freshAmountCr!==null||t.basis==='disclosed_aggregate_limits'&&(t.ofsAmountCr===null||t.freshAmountCr===null))fail(id,'offer ceiling basis contradicts disclosed components');
    }
    const ordered = ['opensAt', 'closesAt', 'allotmentExpectedAt', 'listingExpectedAt'];
    const dates = ordered.map(k => ipo.timeline[k]).filter(v => v !== null);
    for (let i = 1; i < dates.length; i++) if (Date.parse(dates[i]) < Date.parse(dates[i - 1])) fail(id, 'scheduled timeline is out of order');
    for (const event of ['allotmentPublishedAt', 'listedAt']) {
      const at = ipo.timeline[event];
      if (at && Date.parse(at) > Date.parse(catalogue.referenceAt)) fail(id, 'confirmed event cannot be in the future at catalogue reference time');
      if (at && ipo.timeline.closesAt && Date.parse(at) < Date.parse(ipo.timeline.closesAt)) fail(id, 'confirmed event precedes issue close');
    }
    if (ipo.timeline.listedAt && ipo.timeline.allotmentPublishedAt && Date.parse(ipo.timeline.listedAt) < Date.parse(ipo.timeline.allotmentPublishedAt)) fail(id, 'listing precedes confirmed allotment');
  }
  return errors;
}
function validateUserRecords(data, schema, catalogue = null) {
  const errors = validateSchema(data, schema);
  if (errors.length) return errors;
  if (duplicated(data.records.map(r => r.ipoId))) errors.push('$: duplicate personal record IDs');
  for (const record of data.records) {
    const fail = text => errors.push(`${record.ipoId}: ${text}`);
    if (record.savedAt && Date.parse(record.savedAt) > Date.parse(record.updatedAt)) fail('saved time is newer than update');
    const app = record.application;
    if(record.appliedAt && Date.parse(record.appliedAt)>Date.parse(record.updatedAt))fail('applied time is newer than update');
    if (!record.savedAt && !app && !record.appliedAt) fail('record must contain a bookmark or application');
    if (!app) continue;
    if (app.outcome === 'pending' && app.allottedShares !== null) fail('pending outcome requires unknown allotted quantity');
    if (app.outcome === 'not_allotted' && app.allottedShares !== 0) fail('not-allotted outcome requires zero shares');
    if (app.outcome === 'allotted' && !(app.allottedShares > 0)) fail('allotted outcome requires positive shares');
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(new Date(record.updatedAt)).map(p => [p.type, p.value]));
    const updatedDay = `${parts.year}-${parts.month}-${parts.day}`;
    if (app.appliedOn > updatedDay) fail('application date is later than record update');
    const ipo = catalogue?.ipos.find(ipo => ipo.id === record.ipoId);
    if (ipo?.lotSize && app.allottedShares > app.lots * ipo.lotSize) fail('allotment exceeds applied shares');
  }
  return errors;
}

return {validDate,validTimestamp,validateSchema,validateCatalogue,validateUserRecords};})();
modules["src/data/manifest-client.js"]=(()=>{const {validateCatalogue}=modules["src/domain/validation.js"];

// Pure-JS SHA-256 fallback for HTTP LAN previews where browsers disable Web Crypto.
function fallbackSha256(input) {
 const k=new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
 const h=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
 const blocks=Math.ceil((input.length+9)/64),padded=new Uint8Array(blocks*64);padded.set(input);padded[input.length]=0x80;const view=new DataView(padded.buffer);view.setUint32(padded.length-8,Math.floor(input.length/0x20000000),false);view.setUint32(padded.length-4,(input.length*8)>>>0,false);
 const r=(x,n)=>(x>>>n)|(x<<(32-n)),w=new Uint32Array(64);
 for(let off=0;off<padded.length;off+=64){for(let i=0;i<16;i++)w[i]=view.getUint32(off+i*4,false);for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2],s0=r(a,7)^r(a,18)^(a>>>3),s1=r(b,17)^r(b,19)^(b>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;}let [a,b,c,d,e,f,g,q]=h;for(let i=0;i<64;i++){const s1=r(e,6)^r(e,11)^r(e,25),ch=(e&f)^(~e&g),t1=(q+s1+ch+k[i]+w[i])>>>0,s0=r(a,2)^r(a,13)^r(a,22),maj=(a&b)^(a&c)^(b&c),t2=(s0+maj)>>>0;q=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}h[0]=(h[0]+a)>>>0;h[1]=(h[1]+b)>>>0;h[2]=(h[2]+c)>>>0;h[3]=(h[3]+d)>>>0;h[4]=(h[4]+e)>>>0;h[5]=(h[5]+f)>>>0;h[6]=(h[6]+g)>>>0;h[7]=(h[7]+q)>>>0;}
 return [...h].map(x=>x.toString(16).padStart(8,'0')).join('');
}

// Prepared integration contract. No import/activation in the current application.
function fetchWithTimeout(fetcher,url,options={},timeoutMs=15000){
 if(options.signal||typeof AbortController==='undefined')return fetcher(url,options);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(new Error('Request timed out')),timeoutMs);
 return Promise.resolve().then(()=>fetcher(url,{...options,signal:controller.signal})).finally(()=>clearTimeout(timer));
}
function createManifestClient(base,schema,{fetcher=fetch,cryptoProvider=globalThis.crypto,onValidated=()=>{},environment='production',now=()=>Date.now()}={}) {
 if(!['production','preview'].includes(environment))throw Error('Invalid client environment');
 const root=new URL(base);if(!['http:','https:'].includes(root.protocol)||root.search||root.hash||!root.pathname.endsWith('/'))throw Error('Invalid feed base');
 let current=null;
 async function bounded(url,cacheMode='no-store'){const response=await fetchWithTimeout(fetcher,url,{cache:cacheMode},15000);if(!response.ok||!response.body)throw Error('Feed unavailable');const reader=response.body.getReader();const chunks=[];let count=0;try{for(;;){const item=await reader.read();if(item.done)break;count+=item.value.byteLength;if(count>20*1024*1024)throw Error('Feed exceeds budget');chunks.push(item.value);}}catch(error){await reader.cancel().catch(()=>{});throw error;}const bytes=new Uint8Array(count);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}return bytes;}
 async function poll(){try{
  const manifest=JSON.parse(new TextDecoder().decode(await bounded(new URL('current.json',root))));
  if(manifest.schemaVersion!==1||manifest.environment!==environment||!/^[a-f0-9]{64}$/.test(manifest.version))throw Error('Unaccepted feed manifest');
  if(current?.manifest.version===manifest.version)return {state:'unchanged',current};
  const bytes=await bounded(new URL('versions/'+manifest.version+'/catalogue.json',root),'force-cache');
  const digest=cryptoProvider?.subtle?.digest?[...new Uint8Array(await cryptoProvider.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join(''):fallbackSha256(bytes);if(digest!==manifest.version)throw Error('Feed checksum mismatch');
  const catalogue=JSON.parse(new TextDecoder().decode(bytes));const errors=validateCatalogue(catalogue,schema);if(errors.length)throw Error(errors.join('; '));
  if(catalogue.mode!==(environment==='preview'?'preview':'curated'))throw Error('Feed environment mismatch');
  if(catalogue.updatedAt!==manifest.updatedAt||Date.parse(catalogue.updatedAt)>now()+60000)throw Error('Invalid feed clock');
  if(current&&Date.parse(catalogue.updatedAt)<Date.parse(current.catalogue.updatedAt))throw Error('Older feed requires explicit rollback');
  await onValidated(catalogue);current={manifest,catalogue};return {state:'updated',current};
 }catch(error){return {state:current?'stale':'unavailable',current,error:error.message};}}
 return {poll,getCurrent:()=>current};
}

return {fetchWithTimeout,createManifestClient};})();
modules["src/domain/data-freshness.js"]=(()=>{const valid=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
const latest=values=>values.filter(valid).sort((a,b)=>Date.parse(b)-Date.parse(a))[0]||null;
function collectionOverdue(health,now=Date.now()){
 if(!health)return false;
 return Object.values(health.jobs||{}).some(j=>j.enabled&&valid(j.nextAt)&&now>Date.parse(j.nextAt)+30*60000)||now-Date.parse(health.generatedAt)>150*60000;
}
function informationFreshness(ipo,health,now=Date.now()){
 const sources=ipo.sources||[],t=ipo.timeline||{},subscriptions=(ipo.observations||[]).filter(o=>o.key.startsWith('subscription_'));
 const job=name=>health?.ipoChecks?health.ipoChecks[ipo.id]?.[name]||{}:health?.jobs?.[name]||{},failed=name=>job(name).state==='source_unavailable';
 const companyAt=latest(sources.filter(s=>!['nse_subscription'].includes(s.id)&&!s.id.startsWith('event_')).map(s=>s.observedAt));
 const subscriptionAt=latest(subscriptions.map(o=>o.observedAt)),eventAt=latest(sources.filter(s=>s.id.startsWith('event_')).map(s=>s.observedAt));
 const day=value=>valid(value)?new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value)):null;
 const today=day(new Date(now).toISOString()),upcoming=day(t.opensAt)&&day(t.opensAt)>today,open=day(t.opensAt)&&day(t.opensAt)<=today&&day(t.closesAt)>=today;
 return {
  company:{sourceAt:companyAt,checkedAt:job('research').lastSuccessAt||job('discovery').lastSuccessAt||null,state:failed('research')?'Source temporarily unavailable; retaining available evidence':companyAt?'Available official evidence':'Official evidence unavailable'},
  subscription:{sourceAt:subscriptionAt,checkedAt:job('subscriptions').lastSuccessAt||null,state:failed('subscriptions')?(subscriptionAt?'Source temporarily unavailable; showing last confirmed data':'Source temporarily unavailable'):subscriptionAt?(open&&now-Date.parse(subscriptionAt)>60*60000?'Last confirmed data · source timestamp is over one hour old':'Last confirmed data'):upcoming?'Not published yet · bidding has not opened':'Awaiting official subscription data'},
  events:{sourceAt:eventAt,checkedAt:job('events').lastSuccessAt||null,state:failed('events')?'Source temporarily unavailable; retaining confirmed events':t.allotmentPublishedAt||t.listedAt?'Confirmed events require official evidence':'Awaiting official confirmation'}
 };
}

return {collectionOverdue,informationFreshness};})();
modules["src/data/connected-feed.js"]=(()=>{const {createManifestClient,fetchWithTimeout}=modules["src/data/manifest-client.js"];
const {collectionOverdue}=modules["src/domain/data-freshness.js"];
const {validateCatalogue}=modules["src/domain/validation.js"];

const FEED_CACHE_KEY='ipo-wise.feed-cache.v1';
const FEED_SCHEMA_CACHE_KEY='ipo-wise.feed-schema.v1';
const MAX_CACHED_FEED_BYTES=1_200_000;

// The current collector publishes partial discovery in the preview contract.
// Connection does not promote that data to fully accepted production research.
function createConnectedFeed({fetcher=fetch,cryptoProvider=globalThis.crypto,base=new URL('../../data/engine-preview/',new URL("src/data/connected-feed.js",document.baseURI).href),now=()=>Date.now(),storage=null}={}) {
 let client=null, pending=null, lastSchema=null, consecutiveFailures=0;
 function persistCache(key,value){
  if(!storage)return;
  try{const encoded=JSON.stringify(value);if(encoded.length<=MAX_CACHED_FEED_BYTES)storage.setItem(key,encoded);}catch{/* Non-fatal if storage quota is full. */}
 }
 function readCachedSchema(){
  if(!storage)return null;
  try{const raw=storage.getItem(FEED_SCHEMA_CACHE_KEY);return raw?JSON.parse(raw):null;}catch{return null;}
 }
 function saveFeedSnapshot(current){
  if(!current?.catalogue||!current?.manifest)return;
  persistCache(FEED_CACHE_KEY,{schemaVersion:1,savedAt:new Date(now()).toISOString(),manifest:current.manifest,catalogue:current.catalogue});
 }
 function readFeedSnapshot(schema){
  if(!storage)return null;
  try{
   const raw=storage.getItem(FEED_CACHE_KEY);if(!raw||raw.length>MAX_CACHED_FEED_BYTES)return null;
   const parsed=JSON.parse(raw);
   if(parsed?.schemaVersion!==1||!parsed.manifest||!parsed.catalogue||parsed.catalogue.previewScope!=='current')return null;
   if(schema&&validateCatalogue(parsed.catalogue,schema).length)return null;
   return parsed.catalogue;
  }catch{return null;}
 }
 async function fetchSchema(){
  const response=await fetchWithTimeout(fetcher,new URL('../../schemas/catalogue.schema.json',new URL("src/data/connected-feed.js",document.baseURI).href),{cache:'default'},15000);
  if(!response.ok)throw Error('Feed schema unavailable');
  const parsed=await response.json();
  lastSchema=parsed;
  persistCache(FEED_SCHEMA_CACHE_KEY,parsed);
  return parsed;
 }
 async function loadClient() {
  const schema=await fetchSchema();
  return createManifestClient(base,schema,{environment:'preview',fetcher,cryptoProvider,now,onValidated:catalogue=>{
   if(catalogue.previewScope!=='current')throw Error('Current official discovery required; historical extraction is not a live feed');
  }});
 }
 async function readHealth() {
  try{const response=await fetchWithTimeout(fetcher,new URL('health.json',base),{cache:'no-store'},10000);if(response.ok){const raw=await response.text();if(raw.length>100000)throw Error('Health receipt exceeds budget');const parsed=JSON.parse(raw);if(parsed.schemaVersion===1&&parsed.policy==='SCAN-001'&&Number.isFinite(Date.parse(parsed.generatedAt))&&Date.parse(parsed.generatedAt)<=now()+60000)return parsed;}}catch{}
  return null;
 }
 async function read() {
  if(!client){
   try{client=await loadClient();}
   catch(error){
    const cachedSchema=lastSchema||readCachedSchema();
    const cached=cachedSchema?readFeedSnapshot(cachedSchema):readFeedSnapshot(null);
    if(cached){
     consecutiveFailures++;
     const checked=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(cached.updatedAt));
     return {state:'stale',changed:false,offlineCached:true,consecutiveFailures,catalogue:cached,health:null,error:error.message,message:`Offline · Showing cached snapshot from ${checked} IST. Saved watchlist and My tracker remain available.`};
    }
    throw error;
   }
  }
  let [result,health]=await Promise.all([client.poll(),readHealth()]);
  // Refresh cached schema once if server rolled out an additive schema field while this tab stayed open.
  if(result.error&&/unexpected property/i.test(result.error)){
   try{const reloaded=await loadClient();const retry=await reloaded.poll();if(retry.current?.catalogue){client=reloaded;result=retry;}}catch{}
  }
  if(result.state==='updated'&&result.current)saveFeedSnapshot(result.current);
  let catalogue=result.current?.catalogue, offlineCached=false;
  if(!catalogue&&result.error){
   const cached=readFeedSnapshot(lastSchema||readCachedSchema());
   if(cached){catalogue=cached;offlineCached=true;}
  }
  consecutiveFailures=result.error?consecutiveFailures+1:0;
  const stale=!!catalogue&&(collectionOverdue(health,now())||!health&&now()-Date.parse(catalogue.updatedAt)>86400000);
  const checked=catalogue?new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(catalogue.updatedAt)):null;
  const state=result.error?(catalogue?'stale':'unavailable'):stale?'stale':result.state;
  return {...result,state,changed:result.state==='updated',offlineCached,consecutiveFailures,catalogue,health,message:catalogue?
   (offlineCached?`Offline · Showing cached snapshot from ${checked} IST. Live refresh paused until reconnected; saved watchlist remains available.`:
   `Connected official-source feed · Information last changed ${checked} IST. ${result.error?'Refresh failed; retaining last valid data. ':stale?(health?'Collection is overdue; retaining last valid data. ':'Source snapshot is over 24 hours old; retaining last valid data. '):''}Checking for updates every minute. Source timestamps and collection checks are shown separately; coverage remains partial.`):
   'Connected feed unavailable. No historical or fictional data has been substituted. '+(result.error||'')};
 }
 return {
  readCached(){
   const schema=lastSchema||readCachedSchema();
   const catalogue=schema?readFeedSnapshot(schema):readFeedSnapshot(null);
   if(!catalogue)return null;
   const checked=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(catalogue.updatedAt));
   return {state:'stale',changed:false,offlineCached:true,consecutiveFailures,catalogue,health:null,message:`Network is slow or unreachable · Showing last cached data from ${checked} IST. Live figures may be outdated; saved watchlist and My tracker remain available.`};
  },
  poll(){if(!pending)pending=read().catch(error=>{consecutiveFailures++;const current=client?.getCurrent();const fallback=current?.catalogue||readFeedSnapshot(lastSchema||readCachedSchema());return {state:fallback?'stale':'unavailable',offlineCached:!current&&Boolean(fallback),consecutiveFailures,catalogue:fallback,message:(fallback?'Connected feed unavailable offline; showing cached snapshot. ':'Connected feed refresh failed. ')+error.message};}).finally(()=>{pending=null;});return pending;}
 };
}

return {FEED_CACHE_KEY,FEED_SCHEMA_CACHE_KEY,createConnectedFeed};})();
modules["src/data/catalogue.js"]=(()=>{const {validateCatalogue}=modules["src/domain/validation.js"];
const {fetchWithTimeout}=modules["src/data/manifest-client.js"];
async function loadCatalogue(mode = 'demo', fetcher = fetch) {
  if (!['demo', 'curated', 'worst', 'one'].includes(mode)) throw new Error('Choose a supported catalogue mode.');
  const read = async path => {
    const response = await fetchWithTimeout(fetcher, new URL(path, new URL("src/data/catalogue.js",document.baseURI).href), {}, 15000);
    if (!response.ok) throw new Error('The selected catalogue could not be loaded.');
    return response.json();
  };
  const [catalogue, schema] = await Promise.all([read(`../../fixtures/catalogue.${mode}.json`), read('../../schemas/catalogue.schema.json')]);
  const errors = validateCatalogue(catalogue, schema);
  if (errors.length) throw new Error('The selected catalogue failed validation.');
  return catalogue;
}
async function loadDemoCatalogue(fetcher = fetch) { return loadCatalogue('demo', fetcher); }

return {loadCatalogue,loadDemoCatalogue};})();
modules["src/data/engine-preview.js"]=(()=>{const {createManifestClient,fetchWithTimeout}=modules["src/data/manifest-client.js"];
const {loadCatalogue}=modules["src/data/catalogue.js"];
async function loadEnginePreview({fetcher=fetch,cryptoProvider=globalThis.crypto,base=new URL('../../data/engine-preview/',new URL("src/data/engine-preview.js",document.baseURI).href),now=()=>Date.now()}={}){
 try{
  const response=await fetchWithTimeout(fetcher,new URL('../../schemas/catalogue.schema.json',new URL("src/data/engine-preview.js",document.baseURI).href),{cache:'default'},15000);if(!response.ok)throw Error('Schema unavailable');
  const client=createManifestClient(base,await response.json(),{environment:'preview',fetcher,cryptoProvider,now});
  const result=await client.poll();if(!result.current)throw Error(result.error);
  const catalogue=result.current.catalogue;
  if(catalogue.previewScope==='current'&&now()-Date.parse(catalogue.updatedAt)>86400000)throw Error('Current discovery snapshot is older than 24 hours');
  const checked=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(catalogue.updatedAt));
  return {catalogue,previewLoaded:true,message:catalogue.previewScope==='current'?catalogue.datasetLabel+' · Checked '+checked+' IST. '+catalogue.coverageNote+' Preview saves are separate.':'Engine preview · Historical extraction · Partial coverage · Automatic refresh off. Preview saves are separate.'};
 }catch(error){
  try{return {catalogue:await loadCatalogue('curated',fetcher),previewLoaded:false,message:'Engine preview unavailable; showing the existing historical catalogue. '+error.message};}
  catch(fallbackError){throw Error(`Engine preview unavailable (${error.message}) and historical fallback failed (${fallbackError.message}).`);}
 }
}
function previewStorage(storage){
 return storage?{getItem:key=>storage.getItem('engine-preview.'+key),setItem:(key,value)=>storage.setItem('engine-preview.'+key,value),removeItem:key=>storage.removeItem('engine-preview.'+key)}:null;
}

return {loadEnginePreview,previewStorage};})();
modules["src/domain/lifecycle.js"]=(()=>{const {validTimestamp}=modules["src/domain/validation.js"];
const labels = {
  upcoming: 'Upcoming', open: 'Open', closed: 'Closed',
  allotment_published: 'Allotment out', listed: 'Listed', unknown: 'Dates unavailable',
};
const stamp = value => value instanceof Date ? value.getTime() : typeof value === 'number' ? value : validTimestamp(value) ? Date.parse(value) : NaN;
function timeLeft(target, now) {
  const remaining = target - now;
  if (remaining <= 0) return null;
  const minutes = Math.ceil(remaining / 60000);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  const hours = Math.ceil(remaining / 3600000);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const days = Math.ceil(remaining / 86400000);
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}
function getLifecycle(ipo, now = new Date()) {
  const result = (status, countdown = null) => ({status, label: labels[status], countdown});
  const current = stamp(now);
  if (!Number.isFinite(current) || !ipo?.timeline) return result('unknown');
  const t = ipo.timeline;
  for (const value of Object.values(t)) if (value !== null && value !== undefined && !validTimestamp(value)) return result('unknown');
  const opened = stamp(t.opensAt), closeStamp=stamp(t.closesAt);
  // Date-only schedules close at the 17:00 IST application cutoff.
  const closed = ipo.timelinePrecision==='date'&&Number.isFinite(closeStamp)?Math.floor((closeStamp+330*60000)/86400000)*86400000-330*60000+17*3600000:closeStamp;
  if (Number.isFinite(opened) && Number.isFinite(closed) && closed < opened) return result('unknown');
  const allotment = stamp(t.allotmentPublishedAt), listing = stamp(t.listedAt);
  if (Number.isFinite(listing) && Number.isFinite(allotment) && listing < allotment) return result('unknown');
  if ((Number.isFinite(allotment) && Number.isFinite(closed) && allotment < closed) ||
      (Number.isFinite(listing) && Number.isFinite(closed) && listing < closed)) return result('unknown');
  if (Number.isFinite(listing) && listing <= current) return result('listed');
  if (Number.isFinite(allotment) && allotment <= current) return result('allotment_published');
  // A date estimate alone does not establish a published allotment or a listing.
  if (Number.isFinite(closed) && current >= closed) return result('closed');
  if (!Number.isFinite(opened) || !Number.isFinite(closed)) return result('unknown');
  if (current < opened) return result('upcoming', `Opens in ${timeLeft(opened, current)}`);
  return result('open', ipo.timelinePrecision==='date'?null:`Closes in ${timeLeft(closed, current)}`);
}
function catalogueClock(catalogue, now = new Date()) {
  return catalogue.mode === 'demo' ? catalogue.referenceAt : now;
}

return {getLifecycle,catalogueClock};})();
modules["src/domain/story-filters.js"]=(()=>{const {getLifecycle}=modules["src/domain/lifecycle.js"];
const {validTimestamp}=modules["src/domain/validation.js"];
const day = at => validTimestamp(at)?Math.floor((Date.parse(at)+330*60000)/86400000):NaN;
const closingCutoff = ipo => {
 const at=ipo?.timeline?.closesAt;
 if(!validTimestamp(at))return NaN;
 const stamp=Date.parse(at);
 return ipo.timelinePrecision==='date'?day(at)*86400000-330*60000+17*3600000:stamp;
};
function matchesStory(ipo, filter, now) {
 const t=ipo.timeline;
 if(!validTimestamp(now))return false;
 if(filter==='upcoming')return getLifecycle(ipo,now).status==='upcoming';
 if(filter==='open')return getLifecycle(ipo,now).status==='open';
 if(filter==='closing')return Boolean(t.closesAt)&&day(t.closesAt)===day(now)&&Date.parse(now)<closingCutoff(ipo)&&!['closed','allotment_published','listed'].includes(getLifecycle(ipo,now).status);
 if(filter==='allotment'){const at=t.allotmentPublishedAt;return getLifecycle(ipo,now).status==='allotment_published'&&Boolean(at)&&Date.parse(at)<=Date.parse(now)&&day(at)>=day(now)-2&&day(at)<=day(now);}
 if(filter==='listing'){const at=t.listedAt||t.listingExpectedAt;return Boolean(at)&&day(at)>=day(now)&&day(at)<=day(now)+1;}
 return true;
}
function normalizeSegment(value) {
 return String(value || '').trim().toLowerCase() === 'sme' ? 'sme' : 'mainboard';
}
function matchesSegment(ipo, segment = 'mainboard') {
 if (segment === 'all') return true;
 return normalizeSegment(ipo?.segment) === normalizeSegment(segment);
}
function formatLiveClock(now=new Date()) {return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}).format(now);}

return {matchesStory,normalizeSegment,matchesSegment,formatLiveClock};})();
modules["src/storage/social.js"]=(()=>{const KEY='ipo-radar.personal-social.v1';
function createSocialStore(storage) {
 if(storage===undefined){try{storage=window.localStorage;}catch{storage=null;}}
 let state={},warning=null,raw=null,blocked=false;
 const listeners=new Set();
const UNSAFE_KEYS=new Set(['__proto__','constructor','prototype']);
const valid=value=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([id,item])=>!UNSAFE_KEYS.has(id)&&id.length<150&&item&&typeof item.liked==='boolean'&&Array.isArray(item.comments)&&item.comments.length<=100&&item.comments.every(c=>typeof c.text==='string'&&c.text.length>0&&c.text.length<=1000&&Number.isFinite(Date.parse(c.at))));
 try{raw=storage?.getItem(KEY)||null;if(raw){const parsed=JSON.parse(raw);if(raw.length>500000||!valid(parsed))throw new Error();state=parsed;}}catch{blocked=true;warning='Personal reactions could not be read. Existing data is preserved.';}
 const get=id=>{if(!id||UNSAFE_KEYS.has(id))return {liked:false,comments:[]};const item=Object.hasOwn(state,id)?state[id]:null;return JSON.parse(JSON.stringify(item||{liked:false,comments:[]}));};
 function syncFromStorage(){
  if(!storage)return false;
  try{
   const nextRaw=storage.getItem(KEY)||null;
   if(nextRaw===raw)return false;
   raw=nextRaw;
   if(!nextRaw){state={};blocked=false;warning=null;}
   else{const parsed=JSON.parse(nextRaw);if(nextRaw.length>500000||!valid(parsed))throw new Error();state=parsed;blocked=false;warning=null;}
  }catch{blocked=true;warning='Personal reactions changed externally and could not be read. Existing data is preserved.';}
  for(const listener of listeners)listener();
  return true;
 }
 function update(id,change){if(blocked)throw new Error(warning);if(!id||typeof id!=='string'||UNSAFE_KEYS.has(id))throw new Error('Invalid issue identifier.');const next={...state,[id]:change(get(id))};const encoded=JSON.stringify(next);if(encoded.length>500000)throw new Error('Personal reactions storage is full.');if(storage){if((storage.getItem(KEY)||null)!==raw)throw new Error('Reactions changed in another tab. Reload before editing.');try{storage.setItem(KEY,encoded);raw=encoded;}catch{warning='Saving reactions failed. Free browser storage and retry.';throw new Error(warning);}}else warning='Browser storage is unavailable; reactions last for this session.';state=next;warning=storage?null:warning;for(const listener of listeners)listener(id,get(id));return get(id);}
 return {get,getWarning:()=>warning,isBlocked:()=>blocked,syncFromStorage,subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},toggleLike:id=>update(id,item=>({...item,liked:!item.liked})),addComment(id,text){text=text.trim();if(!text||text.length>1000)throw new Error('Write a comment of 1–1,000 characters.');return update(id,item=>{if(item.comments.length>=100)throw new Error('This IPO has reached the 100 personal-comment limit.');return {...item,comments:[...item.comments,{text,at:new Date().toISOString()}]};});}};
}

return {createSocialStore};})();
modules["src/domain/feed-order.js"]=(()=>{const {getLifecycle}=modules["src/domain/lifecycle.js"];
const {validTimestamp}=modules["src/domain/validation.js"];
const dayFormat = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});
const day = value => validTimestamp(value) ? dayFormat.format(new Date(value)) : null;
// Attention scores are comparable only when measured using the same method.
function attention(ipo, now) {
  const buzz = ipo.buzz;
  if (!buzz || !Number.isFinite(buzz.score) || !buzz.sourceIds?.length || !validTimestamp(buzz.observedAt)) return null;
  const age = Date.parse(now) - Date.parse(buzz.observedAt);
  return age >= 0 && age <= 86400000 ? buzz : null;
}
function sortFeed(ipos, now) {
  const today = day(now);
  const methods = new Map();
  for (const ipo of ipos) {
    const closing = day(ipo.timeline?.closesAt), value = attention(ipo, now);
    if (closing && value) { if (!methods.has(closing)) methods.set(closing, new Set()); methods.get(closing).add(value.method); }
  }
  function key(ipo) {
    const closeDay = day(ipo.timeline?.closesAt);
    const state = getLifecycle(ipo, now).status;
    if (state === 'unknown') return [4, Infinity];
    if (closeDay && closeDay === today) return [0, 0];
    if (state === 'open') return [1, Date.parse(ipo.timeline.closesAt)];
    if (state === 'upcoming') return [2, Date.parse(ipo.timeline.opensAt)];
    return [3, validTimestamp(ipo.timeline.closesAt) ? -Date.parse(ipo.timeline.closesAt) : Infinity];
  }
  return [...ipos].sort((a,b) => {
    const ka=key(a), kb=key(b);
    if (ka[0] !== kb[0]) return ka[0]-kb[0];
    const closeA=day(a.timeline?.closesAt), closeB=day(b.timeline?.closesAt);
    if (closeA && closeA === closeB) {
      const ba=attention(a,now), bb=attention(b,now);
      if (methods.get(closeA)?.size === 1) {
        if (Boolean(ba) !== Boolean(bb)) return ba ? -1 : 1;
        if (ba && bb && ba.score !== bb.score) return bb.score-ba.score;
      }
    }
    return ka[1]-kb[1] || a.issuer.localeCompare(b.issuer,'en') || a.id.localeCompare(b.id);
  });
}

return {sortFeed};})();
modules["src/components/search-suggestions.js"]=(()=>{function attachSearchSuggestions(input, ipos, {onChange, onSelect}) {
  const list = document.createElement('ul');
  list.id = 'issuer-suggestions'; list.className = 'search-suggestions'; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Matching IPOs'); list.hidden = true;
  (input.closest('.search-combobox-wrap') || input.parentElement).append(list);
  input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', list.id); input.setAttribute('aria-expanded', 'false');
  let matches = [], active = -1;
  function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; }
  function select(index) { const ipo = matches[index]; if (!ipo) return; input.value = ipo.issuer; close(); onSelect(ipo); }
  function highlight(index) { active = index; [...list.children].forEach((node, i) => node.setAttribute('aria-selected', String(i === active))); if (active >= 0) { input.setAttribute('aria-activedescendant', list.children[active].id); list.children[active].scrollIntoView({block: 'nearest'}); } }
  function show() {
    const query = input.value.trim().toLocaleLowerCase();
    matches = query ? ipos.filter(ipo => ipo.issuer.toLocaleLowerCase().includes(query)) : [];
    list.replaceChildren(); active = -1; input.removeAttribute('aria-activedescendant');
    matches.forEach((ipo, index) => { const node = document.createElement('li'); node.id = `issuer-option-${index}`; node.textContent = ipo.issuer; node.setAttribute('role', 'option'); node.setAttribute('aria-selected', 'false'); node.addEventListener('pointerdown', event => event.preventDefault()); node.addEventListener('click', () => select(index)); list.append(node); });
    list.hidden = !matches.length; input.setAttribute('aria-expanded', String(matches.length > 0));
  }
  input.addEventListener('input', () => { onChange(); show(); });
  input.addEventListener('focus', show);
  input.addEventListener('blur', close);
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape') { close(); return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); if (list.hidden) show(); if (!matches.length) return; highlight(event.key === 'ArrowDown' ? (active + 1) % matches.length : (active < 0 ? matches.length - 1 : (active - 1 + matches.length) % matches.length)); }
    if (event.key === 'Enter' && !list.hidden && active >= 0) { event.preventDefault(); select(active); }
  });
  return {close, update(next){ipos=next;close();}};
}

return {attachSearchSuggestions};})();
modules["src/domain/sharing.js"]=(()=>{function shareLinks(text, url, caption) {
 return {whatsapp:'https://wa.me/?text='+encodeURIComponent(text+'\n\n'+url), x:'https://twitter.com/intent/tweet?'+new URLSearchParams({text:caption.slice(0,220),url}).toString()};
}
function isLocalShare(url) {
 const parsed=new URL(url),host=parsed.hostname;
 return parsed.protocol==='file:'||host==='localhost'||host==='[::1]'||/^127\.|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(host);
}

return {shareLinks,isLocalShare};})();
modules["src/domain/research-actions.js"]=(()=>{const istDay = value => new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
function closingDayCountdown(ipo, now, state) {
 if(state.status!=='open'||!ipo.timeline.closesAt||istDay(now)!==istDay(ipo.timeline.closesAt))return null;
 const minutes=Math.ceil((Date.parse(ipo.timeline.closesAt)-Date.parse(now))/60000);
 if(minutes<=0)return null;
 const hours=Math.floor(minutes/60), remainder=minutes%60;
 return `Closes today · ${hours?hours+'h ':''}${remainder}m left`;
}
function swipeDirection(dx,dy) {return Math.abs(dx)>=40&&Math.abs(dx)>Math.abs(dy)*1.4?(dx<0?1:-1):0;}
async function shareResearch(payload, share) {
 if(typeof share!=='function')return 'fallback';
 try{await share(payload);return 'shared';}catch(error){return error?.name==='AbortError'?'cancelled':'fallback';}
}

return {closingDayCountdown,swipeDirection,shareResearch};})();
modules["src/domain/clipboard.js"]=(()=>{// Return false for unavailable or denied clipboard access so callers can offer manual copying.
async function copyText(text, clipboard) {
  try {
    if (typeof clipboard?.writeText !== 'function') return false;
    await clipboard.writeText(text);
    return true;
  } catch { return false; }
}

return {copyText};})();
modules["src/components/toaster.js"]=(()=>{let toasterContainer = null;
const activeToasts = [];
let toastIdCounter = 0;

function ensureToaster() {
  if (toasterContainer && toasterContainer.isConnected) return toasterContainer;
  toasterContainer = document.createElement('div');
  toasterContainer.className = 'sonner-toaster';
  toasterContainer.setAttribute('role', 'region');
  toasterContainer.setAttribute('aria-label', 'Notifications');
  toasterContainer.setAttribute('tabindex', '-1');
  
  // Pause dismissal on hover / touch
  toasterContainer.addEventListener('mouseenter', () => pauseAll(true));
  toasterContainer.addEventListener('mouseleave', () => pauseAll(false));
  toasterContainer.addEventListener('touchstart', () => pauseAll(true), { passive: true });
  toasterContainer.addEventListener('touchend', () => pauseAll(false), { passive: true });
  
  document.body.appendChild(toasterContainer);
  return toasterContainer;
}

function pauseAll(paused) {
  for (const item of activeToasts) {
    if (paused) {
      if (item.timer) {
        clearTimeout(item.timer);
        item.timer = null;
        item.remainingTime = Math.max(200, (item.dismissAt || 0) - Date.now());
      }
    } else {
      if (!item.timer && !item.persisted) {
        item.dismissAt = Date.now() + (item.remainingTime || 2000);
        item.timer = setTimeout(() => dismissToast(item.id), item.remainingTime || 2000);
      }
    }
  }
}

function updateStack() {
  const visible = activeToasts.slice(-3).reverse(); // latest first
  for (let i = 0; i < visible.length; i++) {
    const item = visible[i];
    const offset = -i * 10;
    const scale = 1 - i * 0.05;
    const opacity = i === 0 ? 1 : i === 1 ? 0.88 : 0.6;
    const zIndex = 30 - i;
    item.element.style.setProperty('--toast-offset', `${offset}px`);
    item.element.style.setProperty('--toast-scale', `${scale}`);
    item.element.style.setProperty('--toast-opacity', `${opacity}`);
    item.element.style.zIndex = String(zIndex);
    item.element.dataset.stackIndex = String(i);
  }
}

function dismissToast(id) {
  const index = activeToasts.findIndex(t => t.id === id);
  if (index === -1) return;
  const item = activeToasts[index];
  if (item.timer) clearTimeout(item.timer);
  item.element.classList.add('sonner-toast-exiting');
  setTimeout(() => {
    item.element.remove();
    const curIdx = activeToasts.findIndex(t => t.id === id);
    if (curIdx !== -1) activeToasts.splice(curIdx, 1);
    updateStack();
  }, 180);
}

function getIconSvg(type) {
  switch (type) {
    case 'success':
    case 'applied':
      return '<svg viewBox="0 0 20 20" fill="none" class="sonner-icon success"><circle cx="10" cy="10" r="9" stroke="currentColor" stroke-width="1.8"/><path d="m6.5 10 2.5 2.5 4.5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    case 'saved':
      return '<svg viewBox="0 0 20 20" fill="none" class="sonner-icon saved"><path d="M5 3.5A1.5 1.5 0 0 1 6.5 2h7A1.5 1.5 0 0 1 15 3.5V17.5L10 14l-5 3.5V3.5Z" fill="currentColor"/></svg>';
    case 'removed':
      return '<svg viewBox="0 0 20 20" fill="none" class="sonner-icon removed"><path d="M5 3.5A1.5 1.5 0 0 1 6.5 2h7A1.5 1.5 0 0 1 15 3.5V17.5L10 14l-5 3.5V3.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    case 'liked':
      return '<svg viewBox="0 0 20 20" fill="none" class="sonner-icon liked"><path d="M10 16.5s-6-3.8-6-7.8a3.7 3.7 0 0 1 6-2.8 3.7 3.7 0 0 1 6 2.8c0 4-6 7.8-6 7.8Z" fill="currentColor"/></svg>';
    case 'error':
      return '<svg viewBox="0 0 20 20" fill="none" class="sonner-icon error"><circle cx="10" cy="10" r="9" stroke="currentColor" stroke-width="1.8"/><line x1="10" y1="6" x2="10" y2="11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="14" r="1" fill="currentColor"/></svg>';
    case 'info':
    default:
      return '<svg viewBox="0 0 20 20" fill="none" class="sonner-icon info"><circle cx="10" cy="10" r="9" stroke="currentColor" stroke-width="1.8"/><line x1="10" y1="9.5" x2="10" y2="14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="6.5" r="1" fill="currentColor"/></svg>';
  }
}

function toast(message, options = {}) {
  const container = ensureToaster();
  const id = ++toastIdCounter;
  const duration = options.duration ?? 2800;
  const type = options.type || 'info';

  // Haptic feedback
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try { navigator.vibrate(8); } catch {}
  }

  const el = document.createElement('div');
  el.className = `sonner-toast sonner-toast-${type}`;
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.dataset.id = String(id);

  const iconWrapper = document.createElement('span');
  iconWrapper.className = 'sonner-icon-wrapper';
  iconWrapper.innerHTML = getIconSvg(type);

  const content = document.createElement('div');
  content.className = 'sonner-content';

  const title = document.createElement('p');
  title.className = 'sonner-title';
  title.textContent = message;
  content.appendChild(title);

  if (options.description) {
    const desc = document.createElement('p');
    desc.className = 'sonner-description';
    desc.textContent = options.description;
    content.appendChild(desc);
  }

  el.appendChild(iconWrapper);
  el.appendChild(content);

  if (options.action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sonner-action-button';
    btn.textContent = options.action.label;
    btn.onclick = (e) => {
      e.stopPropagation();
      options.action.onClick?.(e);
      dismissToast(id);
    };
    el.appendChild(btn);
  }

  // Swipe-to-dismiss
  let startX = 0, startY = 0, currentDeltaY = 0;
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  }, { passive: true });

  el.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 1) return;
    currentDeltaY = e.touches[0].clientY - startY;
    if (currentDeltaY > 0) {
      el.style.transform = `translate(-50%, ${currentDeltaY}px) scale(var(--toast-scale, 1))`;
    }
  }, { passive: true });

  el.addEventListener('touchend', () => {
    if (currentDeltaY > 40) {
      dismissToast(id);
    } else {
      el.style.transform = '';
    }
    currentDeltaY = 0;
  }, { passive: true });

  container.appendChild(el);

  const toastItem = {
    id,
    element: el,
    persisted: duration === Infinity,
    remainingTime: duration,
    dismissAt: Date.now() + duration,
    timer: null
  };

  if (duration !== Infinity) {
    toastItem.timer = setTimeout(() => dismissToast(id), duration);
  }

  // Cap visible stack to 3: remove extra older items
  if (activeToasts.length >= 3) {
    const oldest = activeToasts[0];
    dismissToast(oldest.id);
  }

  activeToasts.push(toastItem);
  updateStack();

  return id;
}

toast.success = (msg, opts) => toast(msg, { ...opts, type: 'success' });
toast.info = (msg, opts) => toast(msg, { ...opts, type: 'info' });
toast.error = (msg, opts) => toast(msg, { ...opts, type: 'error' });
toast.saved = (msg, opts) => toast(msg, { ...opts, type: 'saved' });
toast.removed = (msg, opts) => toast(msg, { ...opts, type: 'removed' });
toast.liked = (msg, opts) => toast(msg, { ...opts, type: 'liked' });
toast.applied = (msg, opts) => toast(msg, { ...opts, type: 'applied' });
toast.dismiss = dismissToast;

return {dismissToast,toast};})();
modules["src/components/share-menu.js"]=(()=>{const {shareLinks,isLocalShare}=modules["src/domain/sharing.js"];
const {shareResearch}=modules["src/domain/research-actions.js"];
const {copyText}=modules["src/domain/clipboard.js"];
const {toast}=modules["src/components/toaster.js"];

let shareCardModulePromise = null;
function loadShareCard() {
  if (!shareCardModulePromise) shareCardModulePromise = __ipoLoadShare("./assets/share-capture.e1cad7901052d3325fc7b5084247aed86a9bddd9bcf7b9c615d42ead533f70d1.js","sha256-4crXkBBS0zJfx7UIQkeu2Gqb3dm897nGFdQurVM/cNE=","src/components/share-card.js");
  return shareCardModulePromise;
}

function openShareMenu(payload, caption) {
  const trigger = document.activeElement;
  let imageFile = null, imageFiles = [], imageURLs = [], generation = 0, renderPromise = null;
  const make = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const haptic = ms => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) try { navigator.vibrate(ms); } catch {}
  };

  const dialog = make('dialog', null, 'share-dialog platform-share');
  dialog.setAttribute('aria-labelledby', 'share-title');

  // Sheet grabber handle
  const grabber = make('div', null, 'sheet-grabber');
  grabber.setAttribute('aria-hidden', 'true');

  // Header row: Title + Subtitle + 32px Circular Close
  const header = make('div', null, 'share-header');
  const titleGroup = make('div', null, 'share-title-group');
  const heading = make('h2', payload.title, 'share-title');
  heading.id = 'share-title';
  const subtitle = make('p', 'Verified IPO research & figures', 'share-subtitle');
  titleGroup.append(heading, subtitle);

  const closeBtn = make('button', '×', 'share-close-btn');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close share sheet');
  header.append(titleGroup, closeBtn);

  // 4-Action Grid: Copy Link, WhatsApp, X, More Apps
  const destinations = make('div', null, 'share-destinations');

  const copyBtn = make('button', null, 'dest-btn dest-copy');
  copyBtn.type = 'button';
  copyBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy link</span>';

  const whatsapp = make('a', null, 'dest-btn dest-whatsapp');
  whatsapp.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2z"/></svg><span>WhatsApp</span>';
  whatsapp.target = '_blank';
  whatsapp.rel = 'noopener noreferrer';

  const xLink = make('a', null, 'dest-btn dest-x');
  xLink.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg><span>X</span>';
  xLink.target = '_blank';
  xLink.rel = 'noopener noreferrer';

  const nativeBtn = make('button', null, 'dest-btn dest-native');
  nativeBtn.type = 'button';
  nativeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg><span>More apps</span>';

  destinations.append(copyBtn, whatsapp, xLink, nativeBtn);

  // Draft message preview accordion (collapsed by default to prevent screen clutter)
  const previewDetails = make('details', null, 'share-accordion share-preview-details');
  const previewSummary = make('summary', 'Draft message preview');
  const previewText = make('textarea', null, 'share-preview-textarea');
  previewText.readOnly = true;
  previewText.rows = 4;
  previewDetails.append(previewSummary, previewText);

  // Card image details (if card present, collapsed by default)
  const imageDetails = make('details', null, 'share-accordion share-card-details');
  imageDetails.hidden = !payload.card;
  const imageSummary = make('summary', 'Research card image');
  const cardBody = make('div', null, 'share-card-body');
  const imgStatus = make('p', 'Expand to generate a shareable card image.', 'share-card-status muted');
  const image = make('img', null, 'share-card-preview');
  image.alt = payload.card ? payload.card.issuer + ' share card' : '';
  image.hidden = true;
  const download = make('div', null, 'share-download');
  download.hidden = true;
  cardBody.append(imgStatus, image, download);
  imageDetails.append(imageSummary, cardBody);

  const feedback = make('p', null, 'share-feedback');
  feedback.setAttribute('role', 'status');

  const update = () => {
    previewText.value = payload.text + '\n\n' + payload.url;
    const links = shareLinks(payload.text, payload.url, caption);
    whatsapp.href = links.whatsapp;
    xLink.href = links.x;
  };
  update();

  const copyLabel = copyBtn.querySelector('span');
  let copyTimer = 0;
  const copyMessage = async () => {
    haptic(8);
    if (await copyText(previewText.value, navigator.clipboard)) {
      toast.success('Message & link copied to clipboard');
      feedback.textContent = 'Copied to clipboard. Ready to paste.';
      if (copyLabel) copyLabel.textContent = '✓ Copied';
      copyBtn.classList.add('btn-confirmed');
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        if (copyLabel) copyLabel.textContent = 'Copy link';
        copyBtn.classList.remove('btn-confirmed');
      }, 1800);
    } else {
      previewDetails.open = true;
      previewText.focus();
      previewText.select();
      feedback.textContent = 'Select and copy the message from preview.';
    }
  };
  copyBtn.onclick = copyMessage;

  nativeBtn.onclick = async () => {
    haptic(8);
    if (payload.card && !imageFile && typeof navigator.share === 'function') {
      nativeBtn.disabled = true;
      nativeBtn.setAttribute('aria-busy', 'true');
      try { await renderImages(); } finally {
        nativeBtn.disabled = false;
        nativeBtn.removeAttribute('aria-busy');
      }
    }
    const result = await shareResearch(
      imageFile && navigator.canShare?.({ files: imageFiles })
        ? { title: payload.title, text: payload.text, url: payload.url, files: imageFiles }
        : { title: payload.title, text: payload.text, url: payload.url },
      navigator.share?.bind(navigator)
    );
    if (result === 'shared') {
      toast.success('Shared successfully');
      closeDialog();
    } else if (result === 'cancelled') {
      feedback.textContent = 'Sharing cancelled.';
    } else {
      copyMessage();
    }
  };

  dialog.append(grabber, header, destinations, previewDetails);
  if (payload.card) dialog.append(imageDetails);

  if (isLocalShare(payload.url)) {
    const notice = make('p', 'Local preview: recipient requires local network access.', 'share-local-notice');
    dialog.append(notice);
  }

  dialog.append(feedback);
  document.body.append(dialog);

  // Smooth dismiss animation
  let isClosing = false;
  const closeDialog = () => {
    if (isClosing) return;
    isClosing = true;
    dialog.classList.add('sheet-closing');
    setTimeout(() => {
      dialog.close();
      dialog.remove();
      for (const url of imageURLs) URL.revokeObjectURL(url);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    }, 180);
  };
  closeBtn.onclick = closeDialog;

  dialog.addEventListener('click', e => {
    if (e.target === dialog) closeDialog();
  });
  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    closeDialog();
  });

  dialog.showModal();
  copyBtn.focus();

  // On-demand lazy card image generator (defers 198 KB capture bundle until needed)
  const renderImages = () => {
    if (!payload.card) return Promise.resolve([]);
    if (renderPromise) return renderPromise;
    const token = ++generation;
    imgStatus.textContent = 'Generating card image…';
    imgStatus.hidden = false;
    renderPromise = (async () => {
      try {
        const { createResearchImages } = await loadShareCard();
        const files = await createResearchImages(payload.card, { all: false });
        if (!dialog.isConnected || token !== generation) return [];
        for (const url of imageURLs) URL.revokeObjectURL(url);
        imageFiles = files;
        imageFile = files[0];
        imageURLs = files.map(file => URL.createObjectURL(file));
        image.src = imageURLs[0];
        image.hidden = false;
        imgStatus.hidden = true;
        download.replaceChildren();
        download.hidden = false;
        files.forEach((file, i) => {
          const link = make('a', files.length === 1 ? 'Download share card image' : `Download slide ${i + 1}`, 'share-img-download-link');
          link.href = imageURLs[i];
          link.download = file.name;
          download.append(link);
        });
        return files;
      } catch {
        renderPromise = null;
        if (dialog.isConnected && token === generation) {
          imgStatus.textContent = 'Card image unavailable on this device; link and text share still work.';
          imgStatus.hidden = false;
        }
        return [];
      }
    })();
    return renderPromise;
  };
  imageDetails.addEventListener('toggle', () => {
    if (imageDetails.open && !imageFiles.length) renderImages();
  });
}

return {openShareMenu};})();
modules["src/domain/financial-story.js"]=(()=>{const definitions=[
 ['revenue','Sales','Business performance','Sales generated by the business; growth alone does not establish profitability.'],
 ['profit','Net profit','Business performance','Earnings after tax; check whether accounting profits also turn into cash.'],
 ['pat','Net profit','Business performance','Earnings after tax; check whether accounting profits also turn into cash.'],
 ['ebitda','EBITDA','Operating performance','Earnings before interest, tax, depreciation and amortisation; this is not cash flow.'],
 ['operating_ebitda','Operating EBITDA','Operating performance','Operating earnings before interest, tax, depreciation and amortisation; not cash flow.'],
 ['total_income','Total income','Operating performance','Includes sales and other disclosed income; check how much comes from core operations.'],
 ['cash_flow','Operating cash flow','Cash & funding','Cash generated by operations; helps assess funding needs beyond reported profit.'],
 ['debt','Borrowings','Cash & funding','Debt adds repayment and interest commitments; read it alongside cash generation.'],
 ['net_worth','Net worth','Financial position','The shareholder equity buffer; it is not the market value of the business.'],
 ['assets','Total assets','Financial position','Resources on the balance sheet; asset size alone does not establish returns.'],
 ['diluted_eps','Diluted EPS','Per-share figures','Earnings per share including potential dilution; useful when assessing the offer price.'],
 ['nav','Book value / share','Per-share figures','Net asset value per share; this is an accounting measure, not a market-price estimate.'],
 ['pe_upper_band','P/E at upper band','Valuation & returns','Offer price per ₹1 of annual diluted earnings; compare growth, risks and peers.'],
 ['ronw','Return on net worth','Valuation & returns','Issuer-defined return on shareholder funds; interim figures are not annualised.']
];
function financialPeriod(period=''){
 if(typeof period!=='string')period='';
 let m=period.match(/^(?:(H[12]|Q[1-4]))?(FY|CY)(\d{4})$/i);
 if(m){const [,part='',calendar,yearText]=m,year=Number(yearText),fy=calendar.toUpperCase()==='FY';let month=12,dateYear=year;
  if(fy){month=3;if(part){month=part[0].toUpperCase()==='H'?Number(part[1])*6:Number(part[1])*3;month=(month+2)%12+1;dateYear=month>3?year-1:year;}}
  else if(part)month=part[0].toUpperCase()==='H'?Number(part[1])*6:Number(part[1])*3;
  return {kind:(part+calendar).toUpperCase(),year,order:Date.UTC(dateYear,month,0),annual:!part,label:(part?part.toUpperCase()+' ':'')+calendar.toUpperCase()+' '+year};
 }
 m=period.match(/^ASOF(\d{4})-(\d{2})-(\d{2})$/i);
 if(m&&Number.isFinite(Date.parse(m[1]+'-'+m[2]+'-'+m[3]+'T00:00:00Z')))return {kind:'ASOF-'+m[2]+'-'+m[3],year:Number(m[1]),order:Date.parse(m[1]+'-'+m[2]+'-'+m[3]+'T00:00:00Z'),annual:false,label:'At '+new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'2-digit',month:'short',year:'numeric'}).format(new Date(m[1]+'-'+m[2]+'-'+m[3]+'T00:00:00Z'))};
 return {kind:null,year:null,order:0,annual:false,label:period||'Period unavailable'};
}
function financialValue(observation){
 if(!observation||!Number.isFinite(observation.value))return 'Unavailable';
 const value=new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(observation.value);
 return observation.unit==='INR_cr'?(value.startsWith('-')?'-₹'+value.slice(1)+' cr':'₹'+value+' cr'):observation.unit==='INR'?(value.startsWith('-')?'-₹'+value.slice(1):'₹'+value):observation.unit==='percent'?value+'%':observation.unit==='multiple'?value+'×':value+' '+observation.unit;
}
function financialStories(observations=[]){
 const groups=new Map();
 for(const o of observations.filter(o=>!o.key.startsWith('subscription'))){
  const base=o.key.replace(/_(?:(?:h[12]|q[1-4])?(?:fy|cy)|asof)\d.*$/i,'');
  const key=base+'|'+o.unit+'|'+o.label; if(!groups.has(key))groups.set(key,{base,observations:[]});groups.get(key).observations.push(o);
 }
 return [...groups.values()].map(group=>{
  const rows=[...group.observations].sort((a,b)=>financialPeriod(b.period).order-financialPeriod(a.period).order);
  const priorFor=o=>rows.find(p=>p!==o&&financialPeriod(p.period).kind&&financialPeriod(p.period).kind===financialPeriod(o.period).kind&&financialPeriod(p.period).year===financialPeriod(o.period).year-1&&Number.isFinite(p.value));
  const newest=rows[0];let current=newest;
  if(!priorFor(current)){const annual=rows.find(o=>financialPeriod(o.period).annual&&priorFor(o));if(annual)current=annual;}
  const conflicted=rows.some((o,i)=>rows.slice(i+1).some(p=>p.period===o.period&&p.value!==o.value));
  const prior=conflicted?null:priorFor(current)||null,definition=definitions.find(d=>group.base===d[0]||group.base.startsWith(d[0]+'_'));
  const scope=group.base.includes('discontinued')?' · discontinued':group.base.includes('continuing')?' · continuing':group.base.includes('icdr')?' · regulatory basis':group.base==='debt'&&newest.label.includes('lease')?' · incl. leases':'';
  let change=null;
  if(prior&&Number.isFinite(current.value)){
   if(current.unit==='percent')change={value:current.value-prior.value,unit:'pp'};
   else if(prior.value>0)change={value:(current.value-prior.value)/prior.value*100,unit:'%'};
  }
  return {title:(definition?.[1]||newest.label)+scope,section:definition?.[2]||'Other financials',meaning:conflicted?'Conflicting values for the same period; review the source documents before comparing.':definition?.[3]||'Read this issuer-disclosed measure alongside its definition and reporting period.',current,prior,recent:!conflicted&&current!==newest?newest:null,change,conflicted,observations:rows};
 });
}

// Six financial pages leave room for offer, business, demand and source pages.
function financialPages(stories){
 const order=['Business performance','Cash & funding','Valuation & returns','Financial position','Per-share figures','Operating performance','Other financials'];
 const ranked=[...stories].sort((a,b)=>Number(/regulatory basis|discontinued/.test(a.title))-Number(/regulatory basis|discontinued/.test(b.title))||order.indexOf(a.section)-order.indexOf(b.section));
 const selected=ranked.slice(0,12),pages=[];
 for(let i=0;i<selected.length;i+=2){const metrics=selected.slice(i,i+2);pages.push({title:metrics.every(m=>m.section===metrics[0].section)?metrics[0].section:'Financial snapshot',metrics});}
 return pages;
}

return {financialPeriod,financialValue,financialStories,financialPages};})();
modules["src/domain/allotment-status.js"]=(()=>{const {validTimestamp}=modules["src/domain/validation.js"];
const isApplied = record => record
  ? (Object.hasOwn(record, 'appliedAt') ? Boolean(record.appliedAt) : Boolean(record.application))
  : false;
function allotmentStatus(ipo, now = new Date().toISOString()) {
  const t = ipo?.timeline || {};
  const published = validTimestamp(t.allotmentPublishedAt)
    && validTimestamp(now)
    && Date.parse(t.allotmentPublishedAt) <= Date.parse(now);
  const docs = Array.isArray(ipo?.documents) ? ipo.documents : [];
  const sources = Array.isArray(ipo?.sources) ? ipo.sources : [];
  const registrarURL = registrarStatusURL([...docs, ...sources]);
  if (published) return {published: true, date: t.allotmentPublishedAt, url: registrarURL};
  return {published: false, date: validTimestamp(t.allotmentExpectedAt) ? t.allotmentExpectedAt : null, url: null};
}
/** Return Slide 1 registrar CTA state; visible only while allotment is published prior to listing. */
function slideAllotmentCta(ipo, lifecycleStatus, now = new Date().toISOString()) {
  if (lifecycleStatus !== 'allotment_published') return {show: false, url: null};
  const allot = allotmentStatus(ipo, now);
  return allot.published && allot.url ? {show: true, url: allot.url} : {show: false, url: null};
}
// A basis-of-allotment document is evidence of publication, not an applicant lookup.
// This route is bound to the official registrar host already present in issuer evidence.
const REGISTRAR_STATUS_TARGETS=[
 {match:u=>u.hostname==='in.mpms.mufg.com'&&(/^\/Initial_Offer\/PDF\/[1-9]\d*\/BasisOfAllotment\.pdf$/i.test(u.pathname)||u.pathname==='/Initial_Offer/public-issues.html'),url:'https://in.mpms.mufg.com/Initial_Offer/public-issues.html'},
 {match:u=>(['ipo.bigshareonline.com','ipo1.bigshareonline.com','ipo2.bigshareonline.com'].includes(u.hostname)&&/^\/(?:IPO_Status|ipo_status)\.html$/i.test(u.pathname))||(u.hostname==='www.bigshareonline.com'&&/^\/(?:ipo_allotment_status|corporate_announcement)\.aspx$/i.test(u.pathname)),url:'https://ipo.bigshareonline.com/IPO_Status.html'},
 {match:u=>(u.hostname==='ipostatus.kfintech.com'&&/^\/?$/.test(u.pathname))||((u.hostname==='ris.kfintech.com'||u.hostname==='risop.kfintech.com')&&/^\/ipostatus\/?$/i.test(u.pathname)),url:'https://ipostatus.kfintech.com/'}
];
function registrarStatusURL(candidates){
 for(const source of candidates){
  try{
   const u=new URL(source.url);
   if(u.protocol!=='https:'||u.username||u.password||u.port)continue;
   const target=REGISTRAR_STATUS_TARGETS.find(entry=>entry.match(u));
   if(target)return target.url;
  }catch{ /* Invalid or unsupported registrar evidence has no lookup destination. */ }
 }
 return null;
}

return {isApplied,allotmentStatus,slideAllotmentCta,registrarStatusURL};})();
modules["src/components/enrichment-slot.js"]=(()=>{// Enrichment slot adapter: renders promoter backgrounds, awards, and coverage notes.
// Decouples backend enrichment projections from core card UI presentation.
function renderEnrichmentDetails(ipo, container, {el, sourceLine}) {
  const profiles = ipo.notes.filter(n => n.text.startsWith('Promoter background · '));
  if (profiles.length) {
    const details = el('details', undefined, 'promoter-background');
    details.append(el('summary', 'Promoter experience & associations'));
    for (const profile of profiles) {
      details.append(el('p', profile.text.replace('Promoter background · ', '')), sourceLine(ipo, profile.sourceIds, profile.observedAt));
    }
    container.append(details);
  }

  const awards = ipo.notes.filter(n => n.text.startsWith('Disclosed promoter award · '));
  if (awards.length) {
    const details = el('details', undefined, 'promoter-awards');
    details.append(el('summary', 'Disclosed promoter awards'));
    for (const award of awards) {
      details.append(el('p', award.text.replace('Disclosed promoter award · ', '')), sourceLine(ipo, award.sourceIds, award.observedAt));
    }
    container.append(details);
  }

  const coverageNotes = ipo.notes.filter(n => n.text.startsWith('Enrichment coverage · '));
  for (const note of coverageNotes) {
    container.append(el('p', note.text.replace('Enrichment coverage · ', ''), 'muted'));
  }
}

function isEnrichmentNote(note) {
  return note.text.startsWith('Promoter background · ') ||
         note.text.startsWith('Disclosed promoter award · ') ||
         note.text.startsWith('Enrichment coverage · ');
}

return {renderEnrichmentDetails,isEnrichmentNote};})();
modules["src/components/evidence-view.js"]=(()=>{// Evidence & risks view: transforms complex research findings, verification statuses,
// and IPO risk disclosures into an intuitive, mobile-first experience for retail investors.

function parseFinding(note, ipo) {
  const text = (note.text || '').trim();

  // Check if it's a discovery / verification status note
  if (text.startsWith('Official NSE discovery:') || text.startsWith('Partial research preview')) {
    return {
      isDiscovery: true,
      raw: text,
      kind: 'discovery'
    };
  }

  // Extract source document and page citation if present
  let sourceDoc = null;
  let pageRef = null;
  let cleanText = text;

  const citeMatch = text.match(/^(?:Issuer risk disclosure\s*)?\((RHP|DRHP|Prospectus|Offer document)\s*(?:p\.|page)?\s*(\d+)\)\s*:\s*(.*)$/i)
    || text.match(/^(.*?)\s*\((RHP|DRHP|Prospectus|Offer document)\s*(?:p\.|page)?\s*(\d+)\)\.?$/i);

  if (citeMatch) {
    if (citeMatch[3] && !isNaN(Number(citeMatch[3]))) {
      cleanText = citeMatch[1].trim();
      sourceDoc = citeMatch[2].toUpperCase();
      pageRef = `Page ${citeMatch[3]}`;
    } else {
      sourceDoc = citeMatch[1].toUpperCase();
      pageRef = `Page ${citeMatch[2]}`;
      cleanText = citeMatch[3].trim();
    }
  }

  // Match working document URL from ipo.documents
  let sourceUrl = null;
  let docLabel = sourceDoc || 'Official filing';
  if (ipo.documents && ipo.documents.length) {
    if (sourceDoc) {
      const matched = ipo.documents.find(d =>
        (d.label || '').toUpperCase().includes(sourceDoc) ||
        (d.url || '').toUpperCase().includes(sourceDoc)
      );
      if (matched) {
        sourceUrl = matched.url;
        docLabel = matched.label || sourceDoc;
      }
    }
    if (!sourceUrl && ipo.documents[0]) {
      sourceUrl = ipo.documents[0].url;
      docLabel = ipo.documents[0].label || 'Official document';
    }
  }

  // Classification
  let classification = 'Verified Fact';
  let badgeClass = 'badge-fact';
  if (note.kind === 'analysis') {
    classification = 'Editorial Analysis';
    badgeClass = 'badge-analysis';
  } else if (text.toLowerCase().includes('issuer risk disclosure') || sourceDoc) {
    classification = 'Issuer Disclosure';
    badgeClass = 'badge-disclosure';
  } else if (text.toLowerCase().includes('unverified') || text.toLowerCase().includes('pending')) {
    classification = 'Verification Pending';
    badgeClass = 'badge-pending';
  }

  // Generate Heading, Summary, and "Why it matters"
  let heading = '';
  let summary = '';
  let whyItMatters = '';

  const lower = cleanText.toLowerCase();

  if (lower.includes('objects of the offer') || lower.includes('appraised by any bank') || lower.includes('funds are being raised')) {
    heading = 'Use of IPO proceeds not independently appraised';
    summary = 'The proposed use of IPO funds has not been appraised by any bank or financial institution.';
    whyItMatters = 'An external financial appraisal is not available to provide additional assurance about the proposed use of funds.';
  } else if (lower.includes('physical showrooms') || lower.includes('direct sales through our physical')) {
    heading = '100% revenue dependence on physical showrooms';
    summary = 'All revenue is derived from direct sales through physical showrooms.';
    whyItMatters = 'Store disruptions, footfall declines, or lease cancellations directly affect sales without online or wholesale diversification.';
  } else if (lower.includes('related party transactions') || lower.includes('conflicts of interest')) {
    heading = 'Past transactions with promoter-related entities';
    summary = 'The company has entered into transactions with related parties in the past and may continue to do so.';
    whyItMatters = 'Inter-party business deals can introduce potential conflicts of interest with public shareholders.';
  } else if (lower.includes('single customer') || lower.includes('top 10 customers') || lower.includes('key customers') || lower.includes('dependence on key customers')) {
    heading = 'Customer concentration risk';
    summary = 'A substantial portion of revenue is generated from a concentrated group of customers.';
    whyItMatters = 'Loss of key clients, renegotiation of contracts, or client spending cuts could materially impact operational revenue.';
  } else if (lower.includes('limited number of suppliers') || lower.includes('raw materials and components') || lower.includes('prices of raw materials')) {
    heading = 'Supply chain and raw material cost volatility';
    summary = 'Manufacturing relies on a limited group of suppliers without long-term price protection.';
    whyItMatters = 'Raw material cost inflation or supplier delivery delays directly squeeze operating profit margins.';
  } else if (lower.includes('loss for the period') || lower.includes('incurred a restated loss') || lower.includes('negative cash flows')) {
    heading = 'Recent operating losses or negative cash flows';
    summary = 'The business has recorded restated losses or negative operational cash flows in recent fiscal periods.';
    whyItMatters = 'Historical cash outflows require ongoing external liquidity and may delay sustainable bottom-line profitability.';
  } else if (lower.includes('performance bank guarantees')) {
    heading = 'Performance guarantee liabilities';
    summary = 'The company issues bank guarantees for potential quality defects or delivery delays.';
    whyItMatters = 'Invocation of guarantees in project disputes triggers immediate cash liabilities and harms future bidding eligibility.';
  } else if (lower.includes('trademarks') || lower.includes('brand name')) {
    heading = 'Brand and trademark protection risks';
    summary = 'Failure to protect or enforce trademarks and brand identity could harm market standing.';
    whyItMatters = 'Unprotected intellectual property leaves the business vulnerable to brand dilution and costly litigation.';
  } else if (lower.includes('fire protection equipment') || lower.includes('malfunction or failure')) {
    heading = 'Mission-critical product liability risk';
    summary = 'Malfunctions or defects in fire protection systems can cause property damage and legal liability.';
    whyItMatters = 'Safety-critical failures expose the company to substantial damage claims and potential loss of certifications.';
  } else if (lower.includes('management and advisory fees') || lower.includes('gp income')) {
    heading = 'Fee dependency on managed assets and advisory';
    summary = 'Revenue and profit depend heavily on management fees, GP income, and variable carry.';
    whyItMatters = 'Fee income fluctuates directly with underlying asset performance and financial market sentiment.';
  } else if (lower.includes('entirely an offer for sale') || lower.includes('offer for sale; there is no fresh issue') || (lower.includes('offer was an offer for sale') && lower.includes('not receive fresh proceeds'))) {
    heading = '100% Offer for Sale (No fresh proceeds)';
    summary = 'All proceeds go to selling shareholders; the issuer receives no new funds from the offer.';
    whyItMatters = 'The IPO provides liquidity to existing shareholders but does not inject new growth capital into company balance sheets.';
  } else if (lower.includes('tender cycles') || lower.includes('government budget')) {
    heading = 'Uneven revenue from government tender cycles';
    summary = 'Procurement visibility is subject to cyclical government budgets and tender schedules.';
    whyItMatters = 'Irregular tender award schedules can cause substantial swings in quarterly revenue and working capital.';
  } else if (lower.includes('trade restrictions') || lower.includes('sanctions') || lower.includes('export controls') || lower.includes('anti-bribery')) {
    heading = 'Trade restrictions and sanctions compliance';
    summary = 'Operations must comply with trade sanctions, export controls, and anti-corruption regulations.';
    whyItMatters = 'Regulatory breaches can disqualify the company from international infrastructure projects and lead to financial penalties.';
  } else if (lower.includes('historical growth rates may not be indicative') || lower.includes('manage our growth effectively')) {
    heading = 'Sustainability of rapid historical growth';
    summary = 'Past revenue and profit growth rates may not be sustained as business complexity increases.';
    whyItMatters = 'Rapid expansion strains managerial bandwidth and operating infrastructure, risking margin compression.';
  } else if (lower.includes('valuation methodologies') || lower.includes('values of assets may never be realized')) {
    heading = 'Asset valuation subjectivity risk';
    summary = 'Valuation of alternative investment assets involves subjective estimates rather than open market prices.';
    whyItMatters = 'Carried valuations may require write-downs upon realization, reducing anticipated investor yields.';
  } else if (lower.includes('auditor resignation') || lower.includes('appointment as cfo')) {
    heading = 'Auditor resignation and CFO transition';
    summary = 'A joint statutory auditor resigned and was subsequently appointed as Chief Financial Officer.';
    whyItMatters = 'Direct transitions from independent statutory auditor to executive management require careful governance oversight.';
  } else if (lower.includes('contingent liabilities') || lower.includes('promoter group, harbaksh')) {
    heading = 'Contingent liabilities and legal proceedings';
    summary = 'Disclosed contingent liabilities and litigation involving members of the promoter group.';
    whyItMatters = 'Crystallization of contingent obligations could lead to unanticipated cash outflows and adverse publicity.';
  } else if (lower.includes('disruption of operations at our manufacturing') || lower.includes('manufacturing facilities are subject to certain risks')) {
    heading = 'Manufacturing facility disruption risks';
    summary = 'Production disruptions or equipment downtime at primary plants could halt customer shipments.';
    whyItMatters = 'Concentration of manufacturing in regional facilities magnifies vulnerability to localized disruptions.';
  } else if (lower.includes('cyber') || lower.includes('information security') || lower.includes('data breach')) {
    heading = 'Cybersecurity and customer data protection';
    summary = 'Security breaches or system disruptions could compromise client data and services.';
    whyItMatters = 'Data breaches in technology services trigger client contract penalties, regulatory fines, and reputational damage.';
  } else if (lower.includes('attract and retain skilled employees') || lower.includes('attrition')) {
    heading = 'Skilled talent retention and employee attrition';
    summary = 'Business execution requires attracting and retaining specialized technical personnel.';
    whyItMatters = 'High employee turnover increases recruitment overhead and risks delivery delays on client projects.';
  } else if (lower.includes('loss for fy2024 and no identifiable promoter')) {
    heading = 'Historical FY2024 loss with no identified promoter';
    summary = 'The prospectus records a net loss for FY2024 and operates without an identifiable promoter.';
    whyItMatters = 'Professionally managed companies without single controlling promoters require robust independent board governance.';
  } else if (lower.includes('statutory and regulatory permits') || lower.includes('licences') || lower.includes('price regulation')) {
    heading = 'Regulatory permits and compliance obligations';
    summary = 'Operations depend on maintaining statutory licences, safety clearances, and pricing compliance.';
    whyItMatters = 'Delays or failure to renew key certifications can prevent manufacturing and commercial product distribution.';
  } else if (note.kind === 'analysis') {
    heading = 'Editorial research review';
    summary = cleanText;
    whyItMatters = 'Investors should evaluate historical financial metrics alongside current offer valuation and competitive risks.';
  } else {
    // Algorithmic extractor for any other disclosure
    const sentences = cleanText.split(/(?<=[.!?])\s+/);
    heading = sentences[0].length > 58 ? sentences[0].slice(0, 55) + '...' : sentences[0];
    summary = sentences[0];
    whyItMatters = 'Review this documented operational disclosure to evaluate its potential impact on long-term business performance.';
  }

  return {
    isDiscovery: false,
    heading,
    summary,
    classification,
    badgeClass,
    verbatimText: cleanText,
    whyItMatters,
    sourceDoc: sourceDoc || docLabel,
    pageRef: pageRef || 'Official disclosure',
    sourceUrl: sourceUrl || null,
    sourceIds: note.sourceIds,
    observedAt: note.observedAt
  };
}

function getVerificationSummary(ipo, notes) {
  const discoveryNote = notes.find(n => (n.text || '').startsWith('Official NSE discovery:'));
  const partialPreviewNote = notes.find(n => (n.text || '').startsWith('Partial research preview'));

  let status = 'Reviewed';
  let badgeClass = 'status-verified';
  const items = [];

  if (ipo.isDemo || ipo.verification === 'demo') {
    status = 'Demonstration data';
    badgeClass = 'status-demo';
    items.push({ icon: 'ℹ', text: 'Illustrative figures for preview and UI testing.', type: 'info' });
    items.push({ icon: '◷', text: 'Not backed by live regulatory filings.', type: 'pending' });
  } else if (ipo.verification === 'reviewed') {
    status = 'Reviewed & verified';
    badgeClass = 'status-verified';
    items.push({ icon: '✓', text: 'Offer terms, price band and document citations reviewed.', type: 'verified' });
    items.push({ icon: '✓', text: 'Allotment basis and official notices confirmed against exchange records.', type: 'verified' });
  } else if (discoveryNote) {
    status = 'Partially verified';
    badgeClass = 'status-partial';
    items.push({ icon: '✓', text: 'IPO price band and dates verified with NSE.', type: 'verified' });
    items.push({ icon: '◷', text: 'Company identity, lot size and offer-document checks pending.', type: 'pending' });
  } else if (partialPreviewNote) {
    status = 'Research preview';
    badgeClass = 'status-partial';
    items.push({ icon: '✓', text: 'Initial regulatory filing extracted.', type: 'verified' });
    items.push({ icon: '◷', text: 'Full offer-document semantic research pending.', type: 'pending' });
  } else if (ipo.verification === 'unverified') {
    status = 'Verification pending';
    badgeClass = 'status-pending';
    items.push({ icon: '◷', text: 'Offer terms and regulatory documents pending independent verification.', type: 'pending' });
  }

  // Conflicted data flag
  if (ipo.observations?.some(o => o.conflicted)) {
    items.push({ icon: '⚠', text: 'Conflicting financial values observed across official sources.', type: 'warning' });
  }

  // Calculated upper band ceiling note
  if (ipo.offerTerms?.basis === 'calculated_upper_band_ceiling') {
    items.push({ icon: '◷', text: 'Proceeds calculated at upper band; final proceeds remain pending.', type: 'pending' });
  }

  return { status, badgeClass, items };
}

function renderEvidenceSlide(ipo, slidePanel, { el, safeLink, sourceLine, isEnrichmentNote }) {
  slidePanel.classList.add('evidence-slide');

  // A. Header: update eyebrow, ensure title and add subtitle
  const existingEyebrow = slidePanel.querySelector('.eyebrow');
  if (existingEyebrow) {
    existingEyebrow.textContent = 'OFFICIAL EVIDENCE & RESEARCH';
  } else {
    slidePanel.append(el('p', 'OFFICIAL EVIDENCE & RESEARCH', 'eyebrow'));
  }

  const existingH4 = slidePanel.querySelector('h4');
  const subtitle = el('p', 'Key findings from official documents and IPO research.', 'evidence-subtitle');
  if (existingH4) {
    existingH4.textContent = 'Evidence & risks';
    existingH4.after(subtitle);
  } else {
    const h4 = el('h4', 'Evidence & risks');
    slidePanel.append(h4, subtitle);
  }

  // Filter raw notes
  const rawNotes = (ipo.notes || []).filter(n => !isEnrichmentNote(n));

  // B. Research Verification Summary
  const verification = getVerificationSummary(ipo, rawNotes);
  const statusCard = el('div', undefined, 'research-status-card');
  statusCard.setAttribute('role', 'region');
  statusCard.setAttribute('aria-label', 'Research verification summary');

  const statusHeader = el('div', undefined, 'research-status-header');
  statusHeader.append(
    el('span', 'RESEARCH STATUS', 'research-status-eyebrow'),
    el('span', verification.status, 'research-status-badge ' + verification.badgeClass)
  );
  statusCard.append(statusHeader);

  const statusList = el('ul', undefined, 'research-status-list');
  for (const item of verification.items) {
    const li = el('li', undefined, 'status-item status-' + item.type);
    const icon = el('span', item.icon, 'status-icon');
    icon.setAttribute('aria-hidden', 'true');
    li.append(icon, el('span', item.text, 'status-text'));
    statusList.append(li);
  }
  statusCard.append(statusList);
  slidePanel.append(statusCard);

  // C. Parse Findings
  const allParsed = rawNotes.map(n => parseFinding(n, ipo));
  const findings = allParsed.filter(p => !p.isDiscovery);

  // Deduplicate findings with identical headings
  const seenHeadings = new Set();
  const uniqueFindings = [];
  for (const f of findings) {
    const key = f.heading.toLowerCase();
    if (!seenHeadings.has(key)) {
      seenHeadings.add(key);
      uniqueFindings.push(f);
    }
  }

  if (!uniqueFindings.length) {
    const emptyNotice = el('div', undefined, 'evidence-empty-card');
    emptyNotice.append(el('p', 'No issuer-specific risk disclosures or notes recorded for this issue.', 'value-unavailable'));
    slidePanel.append(emptyNotice);
  } else {
    // Findings stack
    const findingsStack = el('div', undefined, 'evidence-findings-stack');
    const initialFindings = uniqueFindings.slice(0, 3);
    const extraFindings = uniqueFindings.slice(3);

    const renderFindingCard = (finding, index) => {
      const card = el('article', undefined, 'finding-card ' + finding.badgeClass);
      
      const cardHeader = el('div', undefined, 'finding-card-header');
      cardHeader.append(
        el('span', finding.classification, 'finding-badge ' + finding.badgeClass),
        el('h5', finding.heading, 'finding-title')
      );
      
      const summary = el('p', finding.summary, 'finding-summary');

      // Expandable details for "Why it matters" and verbatim evidence
      const details = el('details', undefined, 'finding-expandable');
      const summaryTrigger = el('summary', undefined, 'finding-expand-trigger');
      summaryTrigger.setAttribute('aria-label', `Why it matters and original disclosure for ${finding.heading}`);
      summaryTrigger.append(
        el('span', 'Why it matters & evidence', 'expand-label'),
        el('span', '▾', 'expand-chevron')
      );

      const expandedBody = el('div', undefined, 'finding-expanded-content');

      // Why it matters
      const whyBox = el('div', undefined, 'why-it-matters-box');
      whyBox.append(
        el('strong', 'Why it matters: ', 'why-title'),
        el('span', finding.whyItMatters, 'why-text')
      );

      // Verbatim disclosure quote
      const quoteBox = el('div', undefined, 'verbatim-quote-box');
      quoteBox.append(
        el('span', 'Original disclosure:', 'verbatim-label'),
        el('blockquote', `"${finding.verbatimText}"`, 'verbatim-quote')
      );

      // Citation & document link row
      const citationRow = el('div', undefined, 'finding-citation-row');
      citationRow.append(el('span', `Source: ${finding.sourceDoc}, ${finding.pageRef}.`, 'citation-doc'));

      if (finding.sourceUrl) {
        citationRow.append(safeLink(finding.sourceDoc, finding.sourceUrl));
      }

      expandedBody.append(whyBox, quoteBox, citationRow);
      details.append(summaryTrigger, expandedBody);

      card.append(cardHeader, summary, details);
      return card;
    };

    // Render initial 3 findings
    initialFindings.forEach((f, i) => findingsStack.append(renderFindingCard(f, i)));

    // D. Extra findings container & toggle button (if > 3)
    if (extraFindings.length > 0) {
      const extraContainer = el('div', undefined, 'extra-findings-container');
      extraContainer.hidden = true;
      extraFindings.forEach((f, i) => extraContainer.append(renderFindingCard(f, i + 3)));

      const toggleBtn = el('button', `Show all findings (${uniqueFindings.length})`, 'show-all-findings-btn');
      toggleBtn.type = 'button';
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.setAttribute('aria-label', `Show all ${uniqueFindings.length} findings for ${ipo.issuer}`);

      toggleBtn.onclick = () => {
        const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try { navigator.vibrate(8); } catch {}
        }
        if (isExpanded) {
          extraContainer.hidden = true;
          toggleBtn.setAttribute('aria-expanded', 'false');
          toggleBtn.textContent = `Show all findings (${uniqueFindings.length})`;
        } else {
          extraContainer.hidden = false;
          toggleBtn.setAttribute('aria-expanded', 'true');
          toggleBtn.textContent = `Show fewer findings (3 of ${uniqueFindings.length})`;
        }
      };

      findingsStack.append(extraContainer, toggleBtn);
    }

    slidePanel.append(findingsStack);
  }

  // E. Official Documents Bar (quick chips)
  const docsBar = el('div', undefined, 'evidence-documents-bar');
  docsBar.setAttribute('aria-label', 'Official offer and company documents');
  docsBar.append(el('span', 'Official documents:', 'docs-label'));

  const chipsGroup = el('div', undefined, 'docs-chips-group');
  if (ipo.companyWebsite) {
    const webLink = safeLink('Company website', ipo.companyWebsite);
    webLink.classList.add('doc-chip');
    chipsGroup.append(webLink);
  }
  if (ipo.documents && ipo.documents.length) {
    for (const doc of ipo.documents) {
      const docLink = safeLink(doc.label, doc.url);
      docLink.classList.add('doc-chip');
      chipsGroup.append(docLink);
    }
  }
  if (!ipo.companyWebsite && (!ipo.documents || !ipo.documents.length)) {
    chipsGroup.append(el('span', 'Offer documents & registrar: Unavailable', 'value-unavailable'));
  }
  docsBar.append(chipsGroup);
  slidePanel.append(docsBar);
}

return {parseFinding,getVerificationSummary,renderEvidenceSlide};})();
modules["src/components/business-view.js"]=(()=>{// Business & people view: transforms raw issuer prose and promoter lists into a
// structured, mobile-first company research experience for retail IPO investors.

function formatPromoterName(raw) {
  if (!raw) return '';
  // Clean up any trailing offer structure text that might coexist in raw records (e.g. SFC Environmental)
  let clean = raw.replace(/\s+DETAILS OF OFFER.*$/i, '').trim();
  clean = clean.replace(/\s+Offer for Sale.*$/i, '').trim();
  clean = clean.replace(/\s+Fresh Issue.*$/i, '').trim();

  // If already mixed case (e.g. 'Ankit Kumar', 'María José...'), keep as is
  if (/[a-z]/.test(clean) && /[A-Z]/.test(clean) && !/^[A-Z\s.,'-]+$/.test(clean)) {
    return clean;
  }

  // Proper Title Case formatting
  return clean
    .toLowerCase()
    .split(/\s+/)
    .map(w => {
      if (['and', '&', 'of', 'in'].includes(w)) return w;
      if (w.startsWith('(') && w.length > 1) {
        return '(' + w.charAt(1).toUpperCase() + w.slice(2);
      }
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

function getPromoterInitials(name) {
  const isCorp = /limited|corporation|llp|pvt|holdings|company|trust/i.test(name);
  if (isCorp) return '🏢';
  const clean = name.replace(/^(?:dr\.|mr\.|mrs\.|ms\.)\s+/i, '');
  const parts = clean.replace(/[^a-zA-Z\s]/g, '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function extractPromoterRole(name, ipo) {
  const notes = (ipo.notes || []).filter(n => (n.text || '').includes('Promoter background'));
  const cleanName = formatPromoterName(name).toLowerCase();
  const nameParts = cleanName.split(' ').filter(p => !['dr.', 'mr.', 'mrs.'].includes(p));
  const firstWord = nameParts[0] || '';
  const lastWord = nameParts[nameParts.length - 1] || '';

  for (const n of notes) {
    const text = n.text.replace('Promoter background · ', '');
    const textLower = text.toLowerCase();

    const matchesName = textLower.includes(cleanName) ||
      (firstWord.length > 2 && textLower.includes(firstWord) && lastWord.length > 2 && textLower.includes(lastWord));

    if (matchesName) {
      const roleMatch = text.match(/(?:is\s+(?:(?:a|the)\s+)?(?:Promoter\s+and\s+)?(?:the|a|an)?\s*)(Chairman\s+and\s+Managing\s+Director|Managing\s+Director\s+and\s+Chief\s+Executive\s+Officer|Executive\s+Director\s+and\s+Chief\s+Business\s+and\s+Revenue\s+Officer|Whole\s*-\s*time\s+Director|Whole\s+time\s+Director|Executive\s+Director|Managing\s+Director|Director)/i);
      if (roleMatch) {
        return roleMatch[1]
          .replace(/Whole\s*-\s*time/i, 'Whole-Time')
          .replace(/Whole\s+time/i, 'Whole-Time')
          .replace(/and/g, '&');
      }
    }
  }

  // Check if corporate entity
  if (/limited|corporation|llp|pvt|holdings|trust/i.test(name)) {
    return 'Corporate Promoter';
  }

  return null;
}

function getPromoterExperience(name, ipo) {
  const notes = (ipo.notes || []).filter(n => (n.text || '').includes('Promoter background'));
  const cleanName = formatPromoterName(name).toLowerCase();
  const nameParts = cleanName.split(' ').filter(p => !['dr.', 'mr.', 'mrs.'].includes(p));
  const firstWord = nameParts[0] || '';
  const lastWord = nameParts[nameParts.length - 1] || '';

  for (const n of notes) {
    const text = n.text.replace('Promoter background · ', '').trim();
    const textLower = text.toLowerCase();

    const matchesName = textLower.includes(cleanName) ||
      (firstWord.length > 2 && textLower.includes(firstWord) && lastWord.length > 2 && textLower.includes(lastWord));

    if (matchesName) {
      let pageRef = null;
      let cleanText = text;
      const citeMatch = text.match(/\((Offer document|RHP|DRHP|Prospectus)\s*(?:p\.|page)?\s*(\d+)\)\.?$/i);
      if (citeMatch) {
        pageRef = `${citeMatch[1]} p. ${citeMatch[2]}`;
        cleanText = text.replace(citeMatch[0], '').trim();
      }

      // Find matching document URL
      let sourceUrl = null;
      if (ipo.documents && ipo.documents.length) {
        const doc = ipo.documents.find(d => /rhp|offer|prospectus/i.test(d.label || '') || /rhp|offer|prospectus/i.test(d.url || ''));
        if (doc) sourceUrl = doc.url;
      }

      return {
        bioText: cleanText,
        pageRef: pageRef || 'Offer document citation',
        sourceUrl,
        sourceIds: n.sourceIds,
        observedAt: n.observedAt
      };
    }
  }

  return null;
}

function getReportedBusinessDetails(ipo) {
  const rawDesc = (ipo.business || '').trim();
  const isUnavailable = !rawDesc || rawDesc.toLowerCase() === 'unavailable' || rawDesc.toLowerCase() === 'null';

  if (isUnavailable) {
    return {
      overview: 'Business description is not available from the current official filings.',
      glance: [],
      reportedActivity: null,
      rawDesc: null
    };
  }

  // 1. Transform raw text into objective, neutral third-person overview
  let overview = rawDesc;
  if (/^we are\s+(?:a|an)\s+/i.test(overview)) {
    overview = overview.replace(/^we are\s+(?:a|an)\s+/i, 'The company is a ');
  } else if (/^we are\s+/i.test(overview)) {
    overview = overview.replace(/^we are\s+/i, 'The company is ');
  } else if (/^we operate\s+/i.test(overview)) {
    overview = overview.replace(/^we operate\s+/i, 'The company operates ');
  } else if (/^we provide\s+/i.test(overview)) {
    overview = overview.replace(/^we provide\s+/i, 'The company provides ');
  } else if (/^(?:established|founded|incorporated|commenced operations)\s+in\s+(?:19|20)\d{2},\s+we\s+are\b/i.test(overview)) {
    overview = overview.replace(/\bwe are\b/i, 'the company is');
  } else if (/^our company\s+/i.test(overview)) {
    overview = overview.replace(/^our company\s+/i, 'The company ');
  } else if (!/^(the company|designs|manufactures|operates|provides)/i.test(overview) && !/\b(?:is|are|operates?|provides?|manufactures?|designs?|develops?|offers?)\b/i.test(overview.slice(0, 120))) {
    overview = 'The company is engaged in ' + overview.charAt(0).toLowerCase() + overview.slice(1);
  }

  // Clean common formatting & OCR quirks
  overview = overview
    .replace(/\s+-\s*|\s*-\s+/g, '-')
    .replace(/“\s+/g, '"')
    .replace(/\s+”/g, '"')
    .replace(/one of the leading/gi, 'an established')
    .replace(/\s+\(\s*source:[^)]+\)/gi, '')
    .trim();

  // 2. Extract Business at a Glance fields
  const glance = [];
  const lower = rawDesc.toLowerCase();

  // Activity
  let activity = null;
  if (lower.includes('jewellery') || lower.includes('gold, diamond')) activity = 'Jewellery retail';
  else if (lower.includes('electro-optical') || lower.includes('surveillance, reconnaissance')) activity = 'Defence electro-optics';
  else if (lower.includes('hospital') || lower.includes('healthcare services')) activity = 'Healthcare & hospital operations';
  else if (lower.includes('wastewater') || lower.includes('solid waste')) activity = 'Environmental engineering';
  else if (lower.includes('alternatives') || lower.includes('aum')) activity = 'Alternative asset management';
  else if (lower.includes('passenger vehicles')) activity = 'Automobile manufacturing';
  else if (lower.includes('food delivery')) activity = 'Food delivery & quick commerce';
  else if (lower.includes('housing finance') || lower.includes('mortgage')) activity = 'Housing finance (NBFC)';
  else if (lower.includes('fire fighting') || lower.includes('fire protection')) activity = 'Fire protection systems';
  else if (lower.includes('manufacturing services') || lower.includes('precision')) activity = 'Contract manufacturing';
  else if (ipo.sector && ipo.sector !== 'null' && ipo.sector.toLowerCase() !== 'unavailable') activity = ipo.sector;

  if (activity) glance.push({ label: 'Activity', value: activity });

  // Main Products / Services
  let products = null;
  if (lower.includes('gold, diamond and cubic zirconia')) products = 'Gold, diamond & CZ jewellery';
  else if (lower.includes('electro-optical and infrared sensing')) products = 'Infrared sensing & targeting systems';
  else if (lower.includes('tertiary and quaternary healthcare')) products = 'Tertiary & quaternary hospital care';
  else if (lower.includes('wastewater treatment') && lower.includes('recycling')) products = 'Wastewater recycling & solid waste systems';
  else if (lower.includes('managing long term patient capital')) products = 'Alternative private asset funds';
  else if (lower.includes('passenger vehicles')) products = 'Passenger cars & utility vehicles';
  else if (lower.includes('food delivery, quick commerce')) products = 'Food delivery & quick commerce';
  else if (lower.includes('mortgage lending products')) products = 'Home mortgages & property lending';

  if (products) glance.push({ label: 'Offerings', value: products });

  // Channel / Model / Scale
  let channel = null;
  if (lower.includes('retail showrooms')) channel = 'Company-owned showroom chain';
  else if (lower.includes('network of eight hospitals') || lower.includes('2,211 beds')) channel = '8 hospitals · 2,211 bed capacity';
  else if (lower.includes('defence and security customers')) channel = 'Direct defence & security tenders';
  else if (lower.includes('engineering solutions in the field')) channel = 'Turnkey EPC & engineering projects';
  else if (lower.includes('platform')) channel = 'Digital consumer marketplace';
  else if (lower.includes('own chain')) channel = 'Direct retail chain';

  if (channel) glance.push({ label: 'Model', value: channel });

  // Operating History
  let history = null;
  const sinceMatch = rawDesc.match(/since\s+(\d{4})/i);
  const yearsMatch = rawDesc.match(/(\d+)\+?\s+years\s+(?:of\s+experience|of\s+operations)/i);
  if (sinceMatch) history = `Operating since ${sinceMatch[1]}`;
  else if (yearsMatch) history = `${yearsMatch[1]}+ years track record`;

  if (history) glance.push({ label: 'Track record', value: history });

  return { overview, glance, reportedActivity: activity, rawDesc };
}

function renderBusinessSlide(ipo, slidePanel, { el, safeLink, sourceLine, isEnrichmentNote, minimalCards = false }) {
  slidePanel.classList.add('business-slide');

  if (minimalCards) {
    slidePanel.querySelector(':scope > .eyebrow')?.remove();
    slidePanel.querySelector(':scope > .business-subtitle')?.remove();
    const existingH4 = slidePanel.querySelector(':scope > h4');
    if (existingH4) existingH4.textContent = 'Business & people';
    else slidePanel.append(el('h4', 'Business & people'));
  } else {
    // A. Header: ensure eyebrow, title and subtitle
    const existingEyebrow = slidePanel.querySelector('.eyebrow');
    if (existingEyebrow) {
      existingEyebrow.textContent = 'COMPANY & LEADERSHIP';
    } else {
      slidePanel.append(el('p', 'COMPANY & LEADERSHIP', 'eyebrow'));
    }

    const existingH4 = slidePanel.querySelector('h4');
    const subtitle = el('p', 'Know the company behind the IPO.', 'business-subtitle');
    if (existingH4) {
      existingH4.textContent = 'Business & people';
      existingH4.after(subtitle);
    } else {
      const h4 = el('h4', 'Business & people');
      slidePanel.append(h4, subtitle);
    }
  }

  const businessData = getReportedBusinessDetails(ipo);

  // B. Company Overview Card (always retained)
  const overviewCard = el('div', undefined, 'business-overview-card');
  overviewCard.setAttribute('role', 'region');
  overviewCard.setAttribute('aria-label', 'Company overview');

  const overviewText = el('p', businessData.overview, 'company-overview-text');
  overviewCard.append(overviewText);

  // If raw description exists and is longer than transformed overview, provide optional expandable verbatim quote
  if (businessData.rawDesc && businessData.rawDesc.length > 80) {
    const originalDetails = el('details', undefined, 'original-business-details');
    const origSummary = el('summary', undefined, 'original-business-trigger');
    origSummary.append(
      el('span', 'Original filing description', 'orig-label'),
      el('span', '▾', 'orig-chevron')
    );
    const origContent = el('div', undefined, 'original-business-content');
    origContent.append(el('blockquote', `"${businessData.rawDesc}"`, 'original-quote'));
    originalDetails.append(origSummary, origContent);
    overviewCard.append(originalDetails);
  }
  slidePanel.append(overviewCard);

  // C. Business at a Glance Grid
  if (businessData.glance.length > 0) {
    const glanceSection = el('div', undefined, 'business-glance-grid');
    glanceSection.setAttribute('aria-label', 'Business at a glance');

    for (const item of businessData.glance) {
      const tile = el('div', undefined, 'glance-tile');
      tile.append(
        el('span', item.label, 'glance-label'),
        el('strong', item.value, 'glance-value')
      );
      glanceSection.append(tile);
    }

    // Add Sector / Classification status tile
    const sectorTile = el('div', undefined, 'glance-tile');
    const hasOfficialSector = ipo.sector && ipo.sector !== 'null' && ipo.sector.toLowerCase() !== 'unavailable';
    sectorTile.append(
      el('span', 'Official sector', 'glance-label'),
      el('strong', hasOfficialSector ? ipo.sector : 'Pending exchange classification', hasOfficialSector ? 'glance-value' : 'glance-value text-muted')
    );
    glanceSection.append(sectorTile);

    slidePanel.append(glanceSection);
  }

  // D. Who are the Promoters?
  const promoterSection = el('section', undefined, 'promoters-section');
  promoterSection.setAttribute('aria-label', 'Company promoters');

  const rawPromoters = ipo.promoters || [];
  const promoterResearched = ipo.verification !== 'unverified' || (ipo.sources || []).some(s => /^research_|^seed/.test(s?.id || '') || s?.kind === 'curated');

  const promoterHeading = el('div', undefined, 'promoters-heading-row');
  promoterHeading.append(
    el('h5', 'Who are the promoters?', 'promoters-heading'),
    el('span', rawPromoters.length ? `${rawPromoters.length} Disclosed` : (promoterResearched ? 'Professionally managed' : 'Promoters pending'), 'promoters-count-badge')
  );
  promoterSection.append(promoterHeading);

  if (!rawPromoters.length) {
    const emptyPromoters = el('div', undefined, 'promoter-empty-card');
    emptyPromoters.append(
      el(
        'p',
        promoterResearched
          ? 'Professionally managed company with no identified promoter (as disclosed in official filings).'
          : 'Promoter identities will appear once official offer documents are reviewed.',
        'promoter-empty-text'
      )
    );
    promoterSection.append(emptyPromoters);
  } else {
    const promotersList = el('div', undefined, 'promoters-list');

    // De-duplicate promoter list and clean up any dirty offer prose
    const seenNames = new Set();
    const cleanPromoters = [];
    for (const p of rawPromoters) {
      const name = formatPromoterName(p);
      if (name && !seenNames.has(name.toLowerCase()) && name.length <= 60) {
        seenNames.add(name.toLowerCase());
        cleanPromoters.push({ raw: p, formatted: name });
      }
    }

    for (const { raw, formatted } of cleanPromoters) {
      const row = el('div', undefined, 'promoter-row');
      const initials = getPromoterInitials(formatted);
      const role = extractPromoterRole(raw, ipo);
      const experience = getPromoterExperience(raw, ipo);

      const avatar = el('div', initials, 'promoter-avatar');
      avatar.setAttribute('aria-hidden', 'true');

      const meta = el('div', undefined, 'promoter-meta');
      const nameLine = el('div', undefined, 'promoter-name-line');
      nameLine.append(el('strong', formatted, 'promoter-name'));

      if (role) {
        nameLine.append(el('span', role, 'promoter-role-badge'));
      }
      meta.append(nameLine);

      // If verified background/experience details exist, provide expandable card
      if (experience) {
        const bioDetails = el('details', undefined, 'promoter-bio-expandable');
        const bioTrigger = el('summary', undefined, 'promoter-bio-trigger');
        bioTrigger.setAttribute('aria-label', `Experience & background for ${formatted}`);
        bioTrigger.append(
          el('span', 'Experience & details', 'bio-label'),
          el('span', '▾', 'bio-chevron')
        );

        const bioContent = el('div', undefined, 'promoter-bio-content');
        bioContent.append(el('p', experience.bioText, 'promoter-bio-text'));

        const citeRow = el('div', undefined, 'promoter-cite-row');
        citeRow.append(el('span', `Source: ${experience.pageRef}`, 'promoter-cite-text'));
        if (experience.sourceUrl) {
          citeRow.append(safeLink('View filing', experience.sourceUrl));
        }
        bioContent.append(citeRow);

        bioDetails.append(bioTrigger, bioContent);
        meta.append(bioDetails);
      }

      row.append(avatar, meta);
      promotersList.append(row);
    }

    promoterSection.append(promotersList);
  }

  slidePanel.append(promoterSection);

  // E. Disclosed Promoter Awards, Company Milestones & Website / Leadership Insights (if present)
  const awards = (ipo.notes || []).filter(n => (n.text || '').startsWith('Disclosed promoter award · '));
  if (awards.length) {
    const awardsCard = el('div', undefined, 'promoter-awards-card');
    awardsCard.append(el('span', 'DISCLOSED PROMOTER AWARDS', 'awards-eyebrow'));
    for (const award of awards) {
      awardsCard.append(
        el('p', award.text.replace('Disclosed promoter award · ', ''), 'award-text'),
        sourceLine(ipo, award.sourceIds, award.observedAt)
      );
    }
    slidePanel.append(awardsCard);
  }

  const leadershipNotes = (ipo.notes || []).filter(n => (n.text || '').startsWith('Management leadership · '));
  if (leadershipNotes.length) {
    const leadCard = el('div', undefined, 'promoter-awards-card');
    leadCard.append(el('span', 'KEY MANAGEMENT LEADERSHIP', 'awards-eyebrow'));
    for (const note of leadershipNotes.slice(0, 3)) {
      leadCard.append(
        el('p', note.text.replace('Management leadership · ', ''), 'award-text'),
        sourceLine(ipo, note.sourceIds, note.observedAt)
      );
    }
    slidePanel.append(leadCard);
  }

  const companyContextNotes = (ipo.notes || []).filter(n =>
    (n.text || '').startsWith('Official company website · ') ||
    (n.text || '').startsWith('Disclosed company milestone · ') ||
    (n.text || '').startsWith('Website company milestone · ')
  );
  if (companyContextNotes.length) {
    const ctxCard = el('div', undefined, 'promoter-awards-card');
    ctxCard.append(el('span', 'COMPANY WEBSITE & MILESTONES', 'awards-eyebrow'));
    for (const note of companyContextNotes.slice(0, 4)) {
      ctxCard.append(
        el('p', note.text.replace(/^(?:Official company website|Disclosed company milestone|Website company milestone) · /, ''), 'award-text'),
        sourceLine(ipo, note.sourceIds, note.observedAt)
      );
    }
    slidePanel.append(ctxCard);
  }

  // F. Research Status / Coverage Notice
  const hasProfiles = (ipo.notes || []).some(n => (n.text || '').startsWith('Promoter background · ') || (n.text || '').startsWith('Management leadership · '));
  const coverageNotes = (ipo.notes || []).filter(n => (n.text || '').startsWith('Enrichment coverage · '));

  if (!hasProfiles || coverageNotes.length) {
    const noticeCard = el('div', undefined, 'promoter-research-notice');
    const noticeIcon = el('span', 'ℹ', 'notice-icon');
    noticeIcon.setAttribute('aria-hidden', 'true');

    const noticeBody = el('div', undefined, 'notice-body');
    if (!hasProfiles) {
      noticeBody.append(
        el('strong', 'Further promoter background has not yet been reviewed.', 'notice-title'),
        el('p', 'Professional experience, business associations and additional milestones are not yet covered by this research.', 'notice-text')
      );
    } else {
      noticeBody.append(
        el('strong', 'Additional promoter details pending review.', 'notice-title'),
        el('p', 'Professional milestones and secondary associations remain unassessed in this dataset.', 'notice-text')
      );
    }
    noticeCard.append(noticeIcon, noticeBody);
    slidePanel.append(noticeCard);
  }

  // Source line
  const freshnessAt = ipo.sources?.[0]?.observedAt || ipo.updatedAt;
  slidePanel.append(sourceLine(ipo, ipo.sourceIds, freshnessAt));
}

return {formatPromoterName,getPromoterInitials,extractPromoterRole,getPromoterExperience,getReportedBusinessDetails,renderBusinessSlide};})();
modules["src/components/performance-view.js"]=(()=>{// Performance view: transforms raw financial observations into an intuitive,
// mobile-first financial performance experience for retail IPO investors.
const { financialPeriod, financialValue }=modules["src/domain/financial-story.js"];

/**
 * Maps financial period codes (e.g. Q1FY2027, FY2026, H1CY2026) to clear calendar date ranges
 * alongside their financial-year labels.
 */
function formatFinancialPeriod(period = '') {
  if (typeof period !== 'string' || !period) {
    return {
      code: '',
      calendar: '',
      label: 'Period unavailable',
      shortLabel: 'Unavailable',
      type: 'unknown',
      order: 0,
      annual: false
    };
  }

  const base = financialPeriod(period);
  const clean = period.trim();

  // 1. Quarterly / Half-yearly Fiscal Year (e.g. Q1FY2027, H1FY2026)
  const qhFyMatch = clean.match(/^(Q[1-4]|H[12])FY(\d{4})$/i);
  if (qhFyMatch) {
    const part = qhFyMatch[1].toUpperCase();
    const fyYear = Number(qhFyMatch[2]);
    const shortFy = `'${String(fyYear).slice(-2)}`;
    const startYear = fyYear - 1;

    let calendar = '';
    if (part === 'Q1') calendar = `Apr–Jun ${startYear}`;
    else if (part === 'Q2') calendar = `Jul–Sep ${startYear}`;
    else if (part === 'Q3') calendar = `Oct–Dec ${startYear}`;
    else if (part === 'Q4') calendar = `Jan–Mar ${fyYear}`;
    else if (part === 'H1') calendar = `Apr–Sep ${startYear}`;
    else if (part === 'H2') calendar = `Oct ${startYear}–Mar ${fyYear}`;

    return {
      code: `${part} FY${String(fyYear).slice(-2)}`,
      calendar,
      label: `${calendar} (${part} FY${String(fyYear).slice(-2)})`,
      shortLabel: `${part} FY${String(fyYear).slice(-2)}`,
      type: part.startsWith('Q') ? 'quarterly' : 'half_yearly',
      order: base.order,
      annual: false
    };
  }

  // 2. Annual Fiscal Year (e.g. FY2026)
  const fyMatch = clean.match(/^FY(\d{4})$/i);
  if (fyMatch) {
    const fyYear = Number(fyMatch[1]);
    const startYear = fyYear - 1;
    const calendar = `Apr ${startYear}–Mar ${fyYear}`;
    const shortCode = `FY${String(fyYear).slice(-2)}`;
    return {
      code: shortCode,
      calendar,
      label: `${calendar} (${shortCode})`,
      shortLabel: shortCode,
      type: 'annual',
      order: base.order,
      annual: true
    };
  }

  // 3. Calendar Year Half-yearly / Quarterly (e.g. H1CY2026)
  const qhCyMatch = clean.match(/^(Q[1-4]|H[12])CY(\d{4})$/i);
  if (qhCyMatch) {
    const part = qhCyMatch[1].toUpperCase();
    const cyYear = Number(qhCyMatch[2]);
    const shortCode = `${part} CY${String(cyYear).slice(-2)}`;

    let calendar = '';
    if (part === 'Q1') calendar = `Jan–Mar ${cyYear}`;
    else if (part === 'Q2') calendar = `Apr–Jun ${cyYear}`;
    else if (part === 'Q3') calendar = `Jul–Sep ${cyYear}`;
    else if (part === 'Q4') calendar = `Oct–Dec ${cyYear}`;
    else if (part === 'H1') calendar = `Jan–Jun ${cyYear}`;
    else if (part === 'H2') calendar = `Jul–Dec ${cyYear}`;

    return {
      code: shortCode,
      calendar,
      label: `${calendar} (${shortCode})`,
      shortLabel: shortCode,
      type: part.startsWith('Q') ? 'quarterly' : 'half_yearly',
      order: base.order,
      annual: false
    };
  }

  // 4. Annual Calendar Year (e.g. CY2025)
  const cyMatch = clean.match(/^CY(\d{4})$/i);
  if (cyMatch) {
    const cyYear = Number(cyMatch[1]);
    const shortCode = `CY${String(cyYear).slice(-2)}`;
    const calendar = `Jan–Dec ${cyYear}`;
    return {
      code: shortCode,
      calendar,
      label: `${calendar} (${shortCode})`,
      shortLabel: shortCode,
      type: 'annual',
      order: base.order,
      annual: true
    };
  }

  // 5. As-of Date (e.g. ASOF2026-06-30)
  const asofMatch = clean.match(/^ASOF(\d{4})-(\d{2})-(\d{2})$/i);
  if (asofMatch) {
    const d = new Date(Date.UTC(Number(asofMatch[1]), Number(asofMatch[2]) - 1, Number(asofMatch[3])));
    const formatted = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' }).format(d);
    return {
      code: `As of ${formatted}`,
      calendar: formatted,
      label: `As of ${formatted}`,
      shortLabel: formatted,
      type: 'point_in_time',
      order: base.order,
      annual: false
    };
  }

  return {
    code: base.label,
    calendar: '',
    label: base.label,
    shortLabel: base.label,
    type: 'custom',
    order: base.order,
    annual: base.annual
  };
}

/**
 * Analyzes profitability transitions between two comparable financial periods.
 * Strictly prevents misleading percentage growth calculations on non-positive baselines.
 */
function analyzeProfitability(currentObs, priorObs) {
  const curr = currentObs && Number.isFinite(currentObs.value) ? currentObs.value : null;
  const prev = priorObs && Number.isFinite(priorObs.value) ? priorObs.value : null;

  if (curr === null) {
    return {
      status: 'unavailable',
      badge: 'Unavailable',
      badgeType: 'neutral',
      explanation: 'Net profit figures are not available for this period.',
      isProfitable: false,
      isLoss: false,
      swingCr: null,
      growthPct: null
    };
  }

  const currPeriod = formatFinancialPeriod(currentObs?.period);

  // Single period (no prior comparison)
  if (prev === null) {
    if (curr > 0) {
      return {
        status: 'profitable',
        badge: 'Profitable',
        badgeType: 'positive',
        explanation: `Reported net profit of ₹${curr.toFixed(2)} cr for ${currPeriod.shortLabel}; prior comparable period not available.`,
        isProfitable: true,
        isLoss: false,
        swingCr: null,
        growthPct: null
      };
    } else if (curr < 0) {
      return {
        status: 'loss_making',
        badge: 'Net loss',
        badgeType: 'negative',
        explanation: `Reported net loss of -₹${Math.abs(curr).toFixed(2)} cr for ${currPeriod.shortLabel}; prior comparable period not available.`,
        isProfitable: false,
        isLoss: true,
        swingCr: null,
        growthPct: null
      };
    } else {
      return {
        status: 'breakeven',
        badge: 'Breakeven',
        badgeType: 'neutral',
        explanation: `Reported breakeven earnings (₹0 cr) for ${currPeriod.shortLabel}.`,
        isProfitable: false,
        isLoss: false,
        swingCr: null,
        growthPct: null
      };
    }
  }

  // Dual period comparisons
  const swing = curr - prev;

  // 1. Loss to Profit (Turnaround)
  if (prev < 0 && curr > 0) {
    return {
      status: 'turned_profitable',
      badge: 'Turned profitable',
      badgeType: 'positive',
      explanation: 'The company reported a net profit compared with a net loss in the corresponding period last year.',
      isProfitable: true,
      isLoss: false,
      swingCr: swing,
      growthPct: null // Percentage growth is mathematically undefined on negative baseline
    };
  }

  // 2. Profit to Loss (Turnaround negative)
  if (prev > 0 && curr < 0) {
    return {
      status: 'turned_loss_making',
      badge: 'Turned loss-making',
      badgeType: 'negative',
      explanation: 'The company reported a net loss compared with a net profit in the corresponding period last year.',
      isProfitable: false,
      isLoss: true,
      swingCr: swing,
      growthPct: null
    };
  }

  // 3. Loss to Loss
  if (prev < 0 && curr < 0) {
    if (curr > prev) {
      return {
        status: 'loss_narrowed',
        badge: 'Loss narrowed',
        badgeType: 'improved',
        explanation: `Net loss reduced by ₹${swing.toFixed(2)} cr compared with the prior period.`,
        isProfitable: false,
        isLoss: true,
        swingCr: swing,
        growthPct: null
      };
    } else if (curr < prev) {
      return {
        status: 'loss_widened',
        badge: 'Loss widened',
        badgeType: 'negative',
        explanation: `Net loss increased by ₹${Math.abs(swing).toFixed(2)} cr compared with the prior period.`,
        isProfitable: false,
        isLoss: true,
        swingCr: swing,
        growthPct: null
      };
    } else {
      return {
        status: 'loss_unchanged',
        badge: 'Loss unchanged',
        badgeType: 'neutral',
        explanation: 'Net loss was identical to the prior period.',
        isProfitable: false,
        isLoss: true,
        swingCr: 0,
        growthPct: null
      };
    }
  }

  // 4. Zero Baseline Transitions
  if (prev === 0) {
    if (curr > 0) {
      return {
        status: 'turned_profitable',
        badge: 'Turned profitable',
        badgeType: 'positive',
        explanation: 'The company reported a net profit from a breakeven baseline last year.',
        isProfitable: true,
        isLoss: false,
        swingCr: curr,
        growthPct: null
      };
    } else if (curr < 0) {
      return {
        status: 'turned_loss_making',
        badge: 'Turned loss-making',
        badgeType: 'negative',
        explanation: 'The company reported a net loss from a breakeven baseline last year.',
        isProfitable: false,
        isLoss: true,
        swingCr: curr,
        growthPct: null
      };
    } else {
      return {
        status: 'breakeven',
        badge: 'Breakeven',
        badgeType: 'neutral',
        explanation: 'Reported breakeven earnings in both comparable periods.',
        isProfitable: false,
        isLoss: false,
        swingCr: 0,
        growthPct: null
      };
    }
  }

  // 5. Positive to Positive (Mathematically valid percentage growth)
  const growthPct = (swing / prev) * 100;
  if (growthPct >= 0) {
    return {
      status: 'profit_growth',
      badge: `▲ +${growthPct.toFixed(1)}% YoY`,
      badgeType: 'positive',
      explanation: `Net profit grew by ${growthPct.toFixed(1)}% compared with the corresponding period last year.`,
      isProfitable: true,
      isLoss: false,
      swingCr: swing,
      growthPct
    };
  } else {
    return {
      status: 'profit_decline',
      badge: `▼ ${Math.abs(growthPct).toFixed(1)}% YoY`,
      badgeType: 'negative',
      explanation: `Net profit declined by ${Math.abs(growthPct).toFixed(1)}% compared with the corresponding period last year.`,
      isProfitable: true,
      isLoss: false,
      swingCr: swing,
      growthPct
    };
  }
}

/**
 * Analyzes revenue / sales growth between comparable periods.
 */
function analyzeRevenue(currentObs, priorObs) {
  const curr = currentObs && Number.isFinite(currentObs.value) ? currentObs.value : null;
  const prev = priorObs && Number.isFinite(priorObs.value) ? priorObs.value : null;

  if (curr === null) {
    return {
      status: 'unavailable',
      badge: null,
      badgeType: 'neutral',
      explanation: 'Revenue figures are not available for this period.',
      growthPct: null,
      isGrowth: false,
      diffCr: null
    };
  }

  const currPeriod = formatFinancialPeriod(currentObs?.period);
  const prevPeriod = formatFinancialPeriod(priorObs?.period);

  if (prev === null || prev <= 0) {
    return {
      status: 'standalone',
      badge: null,
      badgeType: 'neutral',
      explanation: `Reported sales of ₹${curr.toFixed(2)} cr for ${currPeriod.shortLabel}; prior comparable period not available.`,
      growthPct: null,
      isGrowth: false,
      diffCr: null
    };
  }

  const diff = curr - prev;
  const growthPct = (diff / prev) * 100;
  const isGrowth = growthPct >= 0;

  return {
    status: isGrowth ? 'growth' : 'decline',
    badge: `${isGrowth ? '▲ +' : '▼ '}${Math.abs(growthPct).toFixed(1)}% YoY`,
    badgeType: isGrowth ? 'positive' : 'negative',
    explanation: `Revenue ${isGrowth ? 'increased' : 'declined'} by ₹${Math.abs(diff).toFixed(2)} cr (${isGrowth ? '+' : ''}${growthPct.toFixed(1)}%) compared with ${prevPeriod.shortLabel}.`,
    growthPct,
    isGrowth,
    diffCr: diff
  };
}

/**
 * Calculates net profit margin when revenue and profit are from the same period
 * and revenue is a positive denominator.
 */
function calculateProfitMargin(revenueObs, profitObs) {
  if (!revenueObs || !profitObs) return null;
  const rev = revenueObs.value;
  const pat = profitObs.value;
  if (!Number.isFinite(rev) || !Number.isFinite(pat) || rev <= 0) return null;
  if (revenueObs.period !== profitObs.period) return null;

  const marginPct = (pat / rev) * 100;
  return {
    marginPct,
    formatted: `${marginPct.toFixed(1)}%`,
    isPositive: marginPct >= 0
  };
}

/**
 * Synthesizes revenue and profitability results into a factual "What this means" insight.
 */
function generateFinancialInsight({ revAnalysis, profitAnalysis, margin, recentObs }) {
  if (revAnalysis.status === 'unavailable' && profitAnalysis.status === 'unavailable') {
    return 'Financial performance information is not available from current official filings.';
  }

  // Turnaround: moved from loss to profit
  if (profitAnalysis.status === 'turned_profitable') {
    const revPart = revAnalysis.isGrowth && revAnalysis.growthPct !== null
      ? `Sales expanded +${revAnalysis.growthPct.toFixed(1)}% YoY while `
      : '';
    const marginPart = margin ? ` (achieving a ${margin.formatted} net margin)` : '';
    return `${revPart}Operations turned profitable, reversing last year's net loss${marginPart}.`;
  }

  // Turnaround: moved from profit to loss
  if (profitAnalysis.status === 'turned_loss_making') {
    return 'The company swung from a net profit into a net loss despite reported business activity.';
  }

  // Both growing
  if (revAnalysis.isGrowth && profitAnalysis.status === 'profit_growth') {
    const marginPart = margin ? ` with a ${margin.formatted} net profit margin` : '';
    return `Both sales (+${revAnalysis.growthPct.toFixed(1)}%) and net profit (+${profitAnalysis.growthPct.toFixed(1)}%) expanded compared with the prior year period${marginPart}.`;
  }

  // Revenue up, profit down
  if (revAnalysis.isGrowth && profitAnalysis.status === 'profit_decline') {
    return `Sales grew by +${revAnalysis.growthPct.toFixed(1)}%, but reported net profit declined by ${Math.abs(profitAnalysis.growthPct).toFixed(1)}% YoY.`;
  }

  // Both declining
  if (!revAnalysis.isGrowth && revAnalysis.growthPct !== null && profitAnalysis.status === 'profit_decline') {
    return `Both revenue (${revAnalysis.growthPct.toFixed(1)}%) and net profit (${profitAnalysis.growthPct.toFixed(1)}%) contracted compared with the prior year period.`;
  }

  // Loss narrowing
  if (profitAnalysis.status === 'loss_narrowed') {
    const revPart = revAnalysis.isGrowth && revAnalysis.growthPct !== null
      ? `Sales expanded +${revAnalysis.growthPct.toFixed(1)}% YoY while `
      : '';
    return `${revPart}Reported net losses narrowed compared with the corresponding period last year.`;
  }

  // Loss widening
  if (profitAnalysis.status === 'loss_widened') {
    return 'Reported net losses widened compared with the prior year period.';
  }

  // Single period available
  if (revAnalysis.status === 'standalone' && profitAnalysis.isProfitable) {
    return `Reported positive net profit${margin ? ` (${margin.formatted} margin)` : ''}; prior comparable period not available for YoY comparison.`;
  }
  if (revAnalysis.status === 'standalone' && profitAnalysis.isLoss) {
    return 'Reported a net loss for the period; prior comparable period not available for YoY comparison.';
  }

  return 'Financial figures reported from official filings; check notes and offer documents for detailed restated context.';
}

/**
 * Formats monetary observations cleanly (e.g. ₹470.28 cr or -₹1.02 cr).
 */
function formatCurrencyCr(val) {
  if (!Number.isFinite(val)) return 'Unavailable';
  const formatted = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(Math.abs(val));
  return val < 0 ? `-₹${formatted} cr` : `₹${formatted} cr`;
}

/**
 * Renders the flagship Business Performance Slide.
 */
function renderBusinessPerformanceSlide(ipo, slidePanel, page, { el, safeLink, sourceLine }) {
  slidePanel.classList.add('performance-slide');

  // Eyebrow and Header
  const existingEyebrow = slidePanel.querySelector('.eyebrow');
  if (existingEyebrow) {
    existingEyebrow.textContent = 'FINANCIAL SNAPSHOT';
  } else {
    slidePanel.append(el('p', 'FINANCIAL SNAPSHOT', 'eyebrow'));
  }

  const existingH4 = slidePanel.querySelector('h4');
  const subtitle = el('p', 'Key revenue and profitability trends.', 'performance-subtitle');
  if (existingH4) {
    existingH4.textContent = 'Business performance';
    existingH4.after(subtitle);
  } else {
    slidePanel.append(el('h4', 'Business performance'), subtitle);
  }

  // Extract Sales and Net profit metric stories
  const metrics = page.metrics || [];
  const salesStory = metrics.find(m => /sales|revenue/i.test(m.title)) || metrics[0];
  const profitStory = metrics.find(m => /profit|pat/i.test(m.title)) || metrics[1];

  const currentRevObs = salesStory?.current;
  const priorRevObs = salesStory?.prior;
  const currentProfitObs = profitStory?.current;
  const priorProfitObs = profitStory?.prior;

  const revAnalysis = analyzeRevenue(currentRevObs, priorRevObs);
  const profitAnalysis = analyzeProfitability(currentProfitObs, priorProfitObs);
  const margin = calculateProfitMargin(currentRevObs, currentProfitObs);

  // LEVEL 1: Financial Snapshot ("What this means" Callout)
  const insightCard = el('div', undefined, 'performance-insight-card');
  const insightIcon = el('span', '💡', 'insight-icon');
  insightIcon.setAttribute('aria-hidden', 'true');
  const insightBody = el('div', undefined, 'insight-body');
  insightBody.append(
    el('strong', 'Financial trajectory', 'insight-title'),
    el('p', generateFinancialInsight({ revAnalysis, profitAnalysis, margin }), 'insight-text')
  );
  insightCard.append(insightIcon, insightBody);
  slidePanel.append(insightCard);

  // LEVEL 2: Financial Comparisons

  // Section 1: Sales / Revenue Card
  if (salesStory && currentRevObs) {
    const salesCard = el('section', undefined, 'performance-metric-card sales-metric-card');
    salesCard.setAttribute('aria-label', 'Sales and revenue performance');

    const salesHeader = el('div', undefined, 'metric-card-header');
    const titleGroup = el('div', undefined, 'metric-title-group');
    titleGroup.append(
      el('h5', 'Sales', 'metric-card-title'),
      el('span', 'Revenue from operations', 'metric-card-caption')
    );
    salesHeader.append(titleGroup);

    if (revAnalysis.badge) {
      const badge = el('span', revAnalysis.badge, `metric-trend-badge ${revAnalysis.badgeType}`);
      salesHeader.append(badge);
    }
    salesCard.append(salesHeader);

    // Primary Stat Row
    const heroRow = el('div', undefined, 'metric-hero-row');
    const heroValue = el('div', formatCurrencyCr(currentRevObs.value), 'metric-hero-value');
    const periodDesc = formatFinancialPeriod(currentRevObs.period);
    const heroPeriod = el('span', periodDesc.label, 'metric-hero-period');
    heroRow.append(heroValue, heroPeriod);
    salesCard.append(heroRow);

    // Comparison Bars (if comparable prior period exists)
    if (priorRevObs && Number.isFinite(priorRevObs.value) && priorRevObs.value > 0) {
      const maxVal = Math.max(currentRevObs.value, priorRevObs.value);
      const currPct = Math.max(12, Math.round((currentRevObs.value / maxVal) * 100));
      const priorPct = Math.max(12, Math.round((priorRevObs.value / maxVal) * 100));
      const prevDesc = formatFinancialPeriod(priorRevObs.period);

      const barStack = el('div', undefined, 'comparison-bar-stack');

      // Current Row
      const currRow = el('div', undefined, 'comparison-bar-row');
      const currMeta = el('div', undefined, 'bar-meta-row');
      currMeta.append(
        el('span', periodDesc.label, 'bar-period-label'),
        el('strong', formatCurrencyCr(currentRevObs.value), 'bar-value-label')
      );
      const currTrack = el('div', undefined, 'bar-track');
      currTrack.setAttribute('aria-hidden', 'true');
      const currFill = el('div', undefined, `bar-fill ${revAnalysis.isGrowth ? 'fill-positive' : 'fill-negative'}`);
      currFill.style.width = `${currPct}%`;
      currTrack.append(currFill);
      currRow.append(currMeta, currTrack);

      // Prior Row
      const priorRow = el('div', undefined, 'comparison-bar-row');
      const priorMeta = el('div', undefined, 'bar-meta-row');
      priorMeta.append(
        el('span', prevDesc.label, 'bar-period-label text-muted'),
        el('span', formatCurrencyCr(priorRevObs.value), 'bar-value-label text-muted')
      );
      const priorTrack = el('div', undefined, 'bar-track');
      priorTrack.setAttribute('aria-hidden', 'true');
      const priorFill = el('div', undefined, 'bar-fill fill-prior');
      priorFill.style.width = `${priorPct}%`;
      priorTrack.append(priorFill);
      priorRow.append(priorMeta, priorTrack);

      barStack.append(currRow, priorRow);
      salesCard.append(barStack);
    }

    salesCard.append(el('p', revAnalysis.explanation, 'metric-takeaway-text'));
    slidePanel.append(salesCard);
  }

  // Section 2: Net Profit (PAT) Card
  if (profitStory && currentProfitObs) {
    const profitCard = el('section', undefined, 'performance-metric-card profit-metric-card');
    profitCard.setAttribute('aria-label', 'Net profit performance');

    const profitHeader = el('div', undefined, 'metric-card-header');
    const titleGroup = el('div', undefined, 'metric-title-group');
    titleGroup.append(
      el('h5', 'Net profit', 'metric-card-title'),
      el('span', 'Profit after tax (PAT)', 'metric-card-caption')
    );
    profitHeader.append(titleGroup);

    // Prominent Status Badge (e.g. Turned profitable, ▲ +174.7% YoY, Loss narrowed)
    const statusPill = el('span', profitAnalysis.badge, `metric-trend-badge ${profitAnalysis.badgeType}`);
    profitHeader.append(statusPill);
    profitCard.append(profitHeader);

    // Primary Stat Row with Margin Chip
    const heroRow = el('div', undefined, 'metric-hero-row');
    const currValFormatted = formatCurrencyCr(currentProfitObs.value);
    const heroValue = el('div', currValFormatted, `metric-hero-value ${currentProfitObs.value < 0 ? 'text-negative' : 'text-positive'}`);
    const periodDesc = formatFinancialPeriod(currentProfitObs.period);

    const periodWrap = el('div', undefined, 'hero-period-wrap');
    periodWrap.append(el('span', periodDesc.label, 'metric-hero-period'));

    if (margin) {
      const marginChip = el('span', `${margin.formatted} net margin`, `margin-chip ${margin.isPositive ? 'margin-positive' : 'margin-negative'}`);
      periodWrap.append(marginChip);
    }
    heroRow.append(heroValue, periodWrap);
    profitCard.append(heroRow);

    // Zero-Baseline Visual Scale (handles loss-to-profit, negative values, and zero accurately)
    if (priorProfitObs && Number.isFinite(priorProfitObs.value)) {
      const prevDesc = formatFinancialPeriod(priorProfitObs.period);
      const currVal = currentProfitObs.value;
      const prevVal = priorProfitObs.value;

      const scaleCard = el('div', undefined, 'zero-baseline-container');
      scaleCard.setAttribute('aria-label', 'Net profit zero-baseline comparison');

      // Grid with values & zero scale
      const rowCurr = el('div', undefined, 'zero-scale-row');
      const metaCurr = el('div', undefined, 'bar-meta-row');
      metaCurr.append(
        el('span', periodDesc.label, 'bar-period-label'),
        el('strong', `${formatCurrencyCr(currVal)} (${currVal >= 0 ? 'Profit' : 'Loss'})`, currVal >= 0 ? 'bar-value-label text-positive' : 'bar-value-label text-negative')
      );

      const rowPrior = el('div', undefined, 'zero-scale-row');
      const metaPrior = el('div', undefined, 'bar-meta-row');
      metaPrior.append(
        el('span', prevDesc.label, 'bar-period-label text-muted'),
        el('span', `${formatCurrencyCr(prevVal)} (${prevVal >= 0 ? 'Profit' : 'Loss'})`, prevVal >= 0 ? 'bar-value-label text-muted' : 'bar-value-label text-negative-muted')
      );

      // Bidirectional Zero Baseline Track
      // Min and max bounds for proportional zero line
      const minVal = Math.min(0, currVal, prevVal);
      const maxVal = Math.max(0, currVal, prevVal);
      const span = Math.max(0.01, maxVal - minVal);
      const zeroPct = ((-minVal) / span) * 100;

      const calcBarStyles = val => {
        if (val >= 0) {
          const widthPct = Math.max(6, Math.min(100 - zeroPct, (val / span) * 100));
          return { left: `${zeroPct}%`, width: `${widthPct}%`, isNeg: false };
        } else {
          const widthPct = Math.max(6, Math.min(zeroPct, (Math.abs(val) / span) * 100));
          const leftPct = Math.max(0, zeroPct - widthPct);
          return { left: `${leftPct}%`, width: `${widthPct}%`, isNeg: true };
        }
      };

      const currBar = calcBarStyles(currVal);
      const trackCurr = el('div', undefined, 'zero-track');
      trackCurr.setAttribute('aria-hidden', 'true');
      const zeroLineCurr = el('div', undefined, 'zero-line-marker');
      zeroLineCurr.style.left = `${zeroPct}%`;
      const fillCurr = el('div', undefined, `zero-fill ${currBar.isNeg ? 'fill-loss' : 'fill-profit'}`);
      fillCurr.style.left = currBar.left;
      fillCurr.style.width = currBar.width;
      trackCurr.append(zeroLineCurr, fillCurr);
      rowCurr.append(metaCurr, trackCurr);

      const priorBar = calcBarStyles(prevVal);
      const trackPrior = el('div', undefined, 'zero-track');
      trackPrior.setAttribute('aria-hidden', 'true');
      const zeroLinePrior = el('div', undefined, 'zero-line-marker');
      zeroLinePrior.style.left = `${zeroPct}%`;
      const fillPrior = el('div', undefined, `zero-fill ${priorBar.isNeg ? 'fill-prior-loss' : 'fill-prior-profit'}`);
      fillPrior.style.left = priorBar.left;
      fillPrior.style.width = priorBar.width;
      trackPrior.append(zeroLinePrior, fillPrior);
      rowPrior.append(metaPrior, trackPrior);

      // Legend scale labels (Loss zone < 0 < Profit zone)
      const scaleLegend = el('div', undefined, 'zero-scale-legend');
      scaleLegend.append(
        el('span', '◀ Net loss zone', 'legend-loss'),
        el('span', '0 (Baseline)', 'legend-zero'),
        el('span', 'Profit zone ▶', 'legend-profit')
      );

      scaleCard.append(rowCurr, rowPrior, scaleLegend);
      profitCard.append(scaleCard);
    }

    profitCard.append(el('p', profitAnalysis.explanation, 'metric-takeaway-text'));
    slidePanel.append(profitCard);
  }

  // LEVEL 3: Detailed Financial Context & Evidence (Expandable)
  const contextDetails = el('details', undefined, 'financial-context-details');
  const contextSummary = el('summary', undefined, 'financial-context-trigger');
  contextSummary.append(
    el('span', 'Detailed financial context & evidence', 'context-label'),
    el('span', '▾', 'context-chevron')
  );

  const contextContent = el('div', undefined, 'financial-context-content');

  // Metadata micro-grid
  const metaGrid = el('div', undefined, 'context-meta-grid');

  // 1. Reporting Scope
  const scopeTile = el('div', undefined, 'context-tile');
  scopeTile.append(
    el('span', 'Reporting basis', 'context-tile-label'),
    el('strong', 'Consolidated restated', 'context-tile-value')
  );

  // 2. Statement Type
  const stmtTile = el('div', undefined, 'context-tile');
  stmtTile.append(
    el('span', 'Financial statement', 'context-tile-label'),
    el('strong', 'Statement of Profit & Loss', 'context-tile-value')
  );

  // 3. Margin breakdown (if available)
  const marginTile = el('div', undefined, 'context-tile');
  marginTile.append(
    el('span', 'Net profit margin', 'context-tile-label'),
    el('strong', margin ? `${margin.formatted} (PAT ÷ Revenue)` : 'Not calculable', 'context-tile-value')
  );

  // 4. Comparison basis
  const compTile = el('div', undefined, 'context-tile');
  compTile.append(
    el('span', 'Comparison basis', 'context-tile-label'),
    el('strong', 'Year-on-year (same period)', 'context-tile-value')
  );

  metaGrid.append(scopeTile, stmtTile, marginTile, compTile);
  contextContent.append(metaGrid);

  // Document Citation and Link
  const citeBox = el('div', undefined, 'context-citation-box');
  const citeText = el('p', 'Data extracted from official issuer Red Herring Prospectus (RHP) financial disclosures filed with SEBI and stock exchanges.', 'context-cite-text');
  citeBox.append(citeText);

  if (ipo.documents && ipo.documents.length) {
    const rhpDoc = ipo.documents.find(d => /rhp|prospectus|offer/i.test(d.label || '') || /rhp|prospectus/i.test(d.url || '')) || ipo.documents[0];
    if (rhpDoc && rhpDoc.url) {
      const docLink = safeLink('View official offer document', rhpDoc.url);
      docLink.classList.add('context-doc-link');
      citeBox.append(docLink);
    }
  }
  contextContent.append(citeBox);

  contextDetails.append(contextSummary, contextContent);
  slidePanel.append(contextDetails);

  // Source line
  const allSourceIds = [
    ...(currentRevObs?.sourceIds || []),
    ...(currentProfitObs?.sourceIds || [])
  ];
  const uniqueSourceIds = [...new Set(allSourceIds)];
  const observedAt = currentProfitObs?.observedAt || currentRevObs?.observedAt || ipo.updatedAt;
  slidePanel.append(sourceLine(ipo, uniqueSourceIds, observedAt));
}

return {formatFinancialPeriod,analyzeProfitability,analyzeRevenue,calculateProfitMargin,generateFinancialInsight,formatCurrencyCr,renderBusinessPerformanceSlide};})();
modules["src/components/overview-view.js"]=(()=>{/**
 * overview-view.js
 * Sourced presentation of IPO timeline, investment summary metrics, and proportional issue composition.
 */

const compactDates = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short' });
const yearDates = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric' });
const dayDates = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' });
const dates = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

/**
 * Format milestone date in IST, appending compact year token (e.g. '24) if year differs from reference year
 * or if timeline spans multiple calendar years, preventing ambiguous interpretations.
 */
function formatMilestoneDate(dateStr, { now = new Date(), allYears = [] } = {}) {
  if (!dateStr || !Number.isFinite(Date.parse(dateStr))) return 'Unavailable';
  const d = new Date(dateStr);
  const ref = now instanceof Date ? now : new Date(now);
  const nowYear = Number.isFinite(ref.getTime()) ? yearDates.format(ref) : yearDates.format(new Date());
  const dYear = yearDates.format(d);
  const baseFmt = compactDates.format(d);
  if (dYear !== nowYear || allYears.length > 1) {
    return `${baseFmt} '${String(dYear).slice(-2)}`;
  }
  return baseFmt;
}

/**
 * Calculate minimum retail investment amount and mathematical formula.
 * Formula: Lot size × Applicable upper-band price (or fixed issue price).
 */
function calculateMinimumInvestment(priceBand, lotSize) {
  const upperPrice = Number.isFinite(priceBand?.max) ? priceBand.max : Number.isFinite(priceBand?.min) ? priceBand.min : null;
  const validLot = Number.isFinite(lotSize) && lotSize > 0;

  if (upperPrice === null || !validLot) {
    return {
      amount: null,
      formattedAmount: 'Unavailable',
      formula: 'Price band or lot size pending',
      isAvailable: false
    };
  }

  const amount = upperPrice * lotSize;
  const isRange = Number.isFinite(priceBand?.min) && priceBand.min !== priceBand.max;
  const priceLabel = `₹${upperPrice.toLocaleString('en-IN')}`;
  const formula = `${lotSize.toLocaleString('en-IN')} shares × ${priceLabel}${isRange ? ' (upper band)' : ''}`;

  return {
    amount,
    formattedAmount: money.format(amount),
    formula,
    isAvailable: true
  };
}

/**
 * Determine issue size label, formatted value, and explanatory basis note.
 * Uses "Issue size (up to)" rather than "Offer ceiling" when based on upper-band terms/limits.
 */
function getIssueSizeDetails(ipo) {
  if (ipo.isDemo) {
    return {
      label: 'Issue size',
      value: ipo.issueSizeCr ? `₹${ipo.issueSizeCr.toLocaleString('en-IN')} crore` : 'Unavailable',
      note: 'Demo issue figures',
      isCeiling: false,
      isAvailable: Boolean(ipo.issueSizeCr)
    };
  }

  // When confirmed exact issueSizeCr is missing but offerTerms ceiling exists:
  if ((ipo.issueSizeCr === null || ipo.issueSizeCr === undefined) && ipo.offerTerms?.ceilingCr) {
    const formatted = ipo.offerTerms.ceilingCr.toLocaleString('en-IN', { maximumFractionDigits: 1 });
    const basisLabel = ipo.offerTerms.basis === 'calculated_upper_band_ceiling'
      ? 'At upper band ceiling'
      : 'Disclosed aggregate limit';
    return {
      label: 'Issue size (up to)',
      value: `≤ ₹${formatted} crore`,
      note: basisLabel,
      isCeiling: true,
      isAvailable: true
    };
  }

  if (Number.isFinite(ipo.issueSizeCr)) {
    const formatted = ipo.issueSizeCr.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    return {
      label: 'Issue size',
      value: `₹${formatted} crore`,
      note: 'Confirmed issue size',
      isCeiling: false,
      isAvailable: true
    };
  }

  return {
    label: 'Issue size',
    value: 'Unavailable',
    note: 'Pending offer document',
    isCeiling: false,
    isAvailable: false
  };
}

/**
 * Analyze issue composition (Fresh issue vs Offer for sale).
 * Reconciles percentages and provides clear beneficiary disclosures.
 */
function getIssueCompositionDetails(ipo) {
  let freshRaw = ipo.composition?.freshPercent ?? ipo.offerTerms?.freshPercentAtCeiling ?? null;
  let ofsRaw = ipo.composition?.ofsPercent ?? ipo.offerTerms?.ofsPercentAtCeiling ?? null;

  if (!Number.isFinite(freshRaw) || !Number.isFinite(ofsRaw)) {
    return {
      isAvailable: false,
      freshPercent: null,
      ofsPercent: null,
      freshLabel: 'Unavailable',
      ofsLabel: 'Unavailable',
      basisNote: 'Breakdown pending official disclosure',
      impactText: 'Breakdown between fresh capital and selling shareholders pending.',
      isPureFresh: false,
      isPureOFS: false
    };
  }

  // Normalize percentages to sum to 100 if both are non-negative
  const sum = freshRaw + ofsRaw;
  let fresh = freshRaw;
  let ofs = ofsRaw;
  if (sum > 0 && Math.abs(sum - 100) > 0.05) {
    fresh = (freshRaw / sum) * 100;
    ofs = (ofsRaw / sum) * 100;
  }

  const isPureFresh = fresh >= 99.99 || ofs <= 0.01;
  const isPureOFS = ofs >= 99.99 || fresh <= 0.01;

  let basis = 'offer value';
  if (ipo.offerTerms?.freshShares && ipo.offerTerms?.ofsShares && !ipo.offerTerms?.freshAmountCr && !ipo.offerTerms?.ofsAmountCr) {
    basis = 'share count';
  }

  let basisNote = `By ${basis}`;
  if (ipo.offerTerms?.basis === 'calculated_upper_band_ceiling') {
    basisNote += ' (at upper band)';
  }

  let impactText = '';
  if (isPureFresh) {
    impactText = '100% Fresh issue: Entire proceeds go to the company for operations & growth. No promoter divestment.';
  } else if (isPureOFS) {
    impactText = '100% Offer for sale: Entire proceeds go to selling shareholders. The company receives no capital.';
  } else {
    impactText = 'Fresh proceeds go to company; OFS proceeds go to selling shareholders, subject to issue expenses.';
  }

  return {
    isAvailable: true,
    freshPercent: fresh,
    ofsPercent: ofs,
    freshFormatted: Number(fresh.toFixed(1)),
    ofsFormatted: Number(ofs.toFixed(1)),
    freshLabel: `Fresh issue ≈${Number(fresh.toFixed(1))}%`,
    ofsLabel: `Offer for sale ≈${Number(ofs.toFixed(1))}%`,
    basis,
    basisNote,
    impactText,
    isPureFresh,
    isPureOFS
  };
}

/**
 * Render the context-aware IPO timeline with satin recessed groove and milestone droplets.
 */
function renderOverviewTimeline(ipo, { el, now = new Date() } = {}) {
  const timeline = el('dl', undefined, 'issue-dates');
  timeline.setAttribute('aria-label', 'IPO dates in IST');

  const allYears = [...new Set(
    Object.values(ipo.timeline || {})
      .filter(Boolean)
      .map(date => new Intl.DateTimeFormat('en', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format(new Date(date)))
  )];
  timeline.append(el('div', `IPO DATES · ${allYears.join(' / ') || 'IST'} · IST`, 'dates-caption'));

  const nodeMap = new Map();
  const milestones = [
    { name: 'Opens', date: ipo.timeline?.opensAt, isConfirmed: Boolean(ipo.timeline?.opensAt) },
    { name: 'Closes', date: ipo.timeline?.closesAt, isConfirmed: Boolean(ipo.timeline?.closesAt) },
    {
      name: 'Allotment',
      date: ipo.timeline?.allotmentPublishedAt || ipo.timeline?.allotmentExpectedAt,
      isConfirmed: Boolean(ipo.timeline?.allotmentPublishedAt)
    },
    {
      name: 'Listing',
      date: ipo.timeline?.listedAt || ipo.timeline?.listingExpectedAt,
      isConfirmed: Boolean(ipo.timeline?.listedAt)
    }
  ];

  for (const item of milestones) {
    const row = el('div', undefined, `metric milestone-${item.name.toLowerCase()}`);
    const dt = el('dt', item.name);

    let dateDisplay = 'Unavailable';
    if (item.date) {
      dateDisplay = formatMilestoneDate(item.date, { now, allYears });
    }

    const dd = el('dd', dateDisplay);
    if (!item.date) {
      dd.classList.add('value-unavailable');
    }

    if (item.date) {
      const fullDate = ipo.timelinePrecision === 'date'
        ? dayDates.format(new Date(item.date)) + ' IST'
        : dates.format(new Date(item.date)) + ' IST';
      const stateLabel = item.isConfirmed ? 'Confirmed' : 'Estimated';
      dd.title = `${item.name}: ${fullDate} · ${stateLabel}`;
      dd.setAttribute('aria-label', `${item.name}: ${fullDate} · ${stateLabel}`);

      // Subtle badge indicating confirmed vs estimated publication
      if (item.name === 'Allotment' || item.name === 'Listing') {
        const badgeText = item.isConfirmed ? '✓' : 'est.';
        const statePill = el('span', badgeText, 'date-state');
        statePill.title = item.isConfirmed ? 'Officially confirmed' : 'Tentative schedule (unconfirmed)';
        dd.append(statePill);
      }
    }

    row.append(dt, dd);
    timeline.append(row);
    nodeMap.set(item.name, { row, date: item.date, originalHtml: dd.innerHTML, isConfirmed: item.isConfirmed });
  }

  return { timeline, nodeMap };
}

/**
 * Render the investment summary 2x2 grid with mathematical formula explainers.
 */
function renderInvestmentSummary(ipo, { el }) {
  const metrics = el('dl', undefined, 'metrics overview-metrics-grid');

  // 1. Price Band
  const priceBandTile = el('div', undefined, 'metric metric-price-band');
  const priceBandDt = el('dt', 'Price band');
  let priceBandText = 'Unavailable';
  let priceBandSub = 'Per equity share';
  if (ipo.priceBand) {
    if (ipo.priceBand.min === ipo.priceBand.max) {
      priceBandText = `₹${ipo.priceBand.max.toLocaleString('en-IN')}`;
      priceBandSub = 'Fixed issue price';
    } else {
      priceBandText = `₹${ipo.priceBand.min.toLocaleString('en-IN')} – ₹${ipo.priceBand.max.toLocaleString('en-IN')}`;
      priceBandSub = `Upper band: ₹${ipo.priceBand.max.toLocaleString('en-IN')}`;
    }
  }
  const priceBandDd = el('dd', priceBandText, !ipo.priceBand ? 'value-unavailable' : undefined);
  priceBandDd.title = priceBandText;
  const priceBandCaption = el('span', priceBandSub, 'metric-subcaption');
  priceBandCaption.title = priceBandSub;
  priceBandTile.append(priceBandDt, priceBandDd, priceBandCaption);

  // 2. Lot Size
  const lotSizeTile = el('div', undefined, 'metric metric-lot-size');
  const lotSizeDt = el('dt', 'Lot size');
  const lotSizeVal = Number.isFinite(ipo.lotSize) && ipo.lotSize > 0;
  const lotSizeText = lotSizeVal ? `${ipo.lotSize.toLocaleString('en-IN')} ${ipo.lotSize === 1 ? 'share' : 'shares'}` : 'Unavailable';
  const lotSizeDd = el('dd', lotSizeText, !lotSizeVal ? 'value-unavailable' : undefined);
  lotSizeDd.title = lotSizeText;
  const lotSizeCaption = el('span', lotSizeVal ? '1 retail application lot' : 'Pending announcement', 'metric-subcaption');
  lotSizeTile.append(lotSizeDt, lotSizeDd, lotSizeCaption);

  // 3. Minimum Investment (Prominently explained with formula)
  const minInvest = calculateMinimumInvestment(ipo.priceBand, ipo.lotSize);
  const minInvestTile = el('div', undefined, 'metric metric-minimum-investment');
  const minInvestDt = el('dt', 'Minimum investment');
  const minInvestDd = el('dd', minInvest.formattedAmount, !minInvest.isAvailable ? 'value-unavailable' : undefined);
  minInvestDd.title = `${minInvest.formattedAmount} (${minInvest.formula})`;
  const minInvestCaption = el('span', minInvest.formula, 'metric-subcaption min-invest-formula');
  minInvestCaption.title = minInvest.formula;
  minInvestTile.append(minInvestDt, minInvestDd, minInvestCaption);

  // 4. Issue Size (Up to)
  const issueSizeInfo = getIssueSizeDetails(ipo);
  const issueSizeTile = el('div', undefined, 'metric metric-issue-size');
  const issueSizeDt = el('dt', issueSizeInfo.label);
  const issueSizeDd = el('dd', issueSizeInfo.value, !issueSizeInfo.isAvailable ? 'value-unavailable' : undefined);
  issueSizeDd.title = issueSizeInfo.value;
  const issueSizeCaption = el('span', issueSizeInfo.note, 'metric-subcaption');
  issueSizeCaption.title = issueSizeInfo.note;
  issueSizeTile.append(issueSizeDt, issueSizeDd, issueSizeCaption);

  metrics.append(priceBandTile, lotSizeTile, minInvestTile, issueSizeTile);
  return metrics;
}

/**
 * Render the proportional Fresh vs OFS split card with segmented bar.
 */
function renderCompositionCard(ipo, { el, minimalCards = false }) {
  const composition = el('div', undefined, 'composition funding-split offer-composition-card');
  const compInfo = getIssueCompositionDetails(ipo);

  if (!compInfo.isAvailable) {
    const unavailTitle = el('strong', 'Issue split unavailable');
    const unavailText = el('p', compInfo.impactText, 'funding-impact');
    composition.append(unavailTitle, unavailText);
    return composition;
  }

  // Header row with title and basis indicator
  const compHeader = el('div', undefined, 'composition-header');
  const compTitle = el('span', 'ISSUE COMPOSITION', 'composition-title-eyebrow');
  const basisPill = el('span', compInfo.basisNote, 'composition-basis-pill');
  basisPill.title = compInfo.basisNote;
  compHeader.append(compTitle, basisPill);

  // Proportional horizontal segmented bar track
  const barTrack = el('div', undefined, 'composition-bar-track');
  barTrack.setAttribute('role', 'meter');
  barTrack.setAttribute('aria-label', `Issue composition: Fresh issue ${compInfo.freshFormatted}%, Offer for sale ${compInfo.ofsFormatted}%`);
  barTrack.setAttribute('aria-valuenow', String(compInfo.freshFormatted));
  barTrack.setAttribute('aria-valuemin', '0');
  barTrack.setAttribute('aria-valuemax', '100');

  if (compInfo.freshPercent > 0) {
    const freshSegment = el('div', undefined, 'composition-segment composition-segment-fresh');
    freshSegment.style.width = `${compInfo.freshPercent}%`;
    freshSegment.title = compInfo.freshLabel;
    barTrack.append(freshSegment);
  }

  if (compInfo.ofsPercent > 0) {
    const ofsSegment = el('div', undefined, 'composition-segment composition-segment-ofs');
    ofsSegment.style.width = `${compInfo.ofsPercent}%`;
    ofsSegment.title = compInfo.ofsLabel;
    barTrack.append(ofsSegment);
  }

  // Key breakdown details row
  const breakdownRow = el('div', undefined, 'composition-breakdown-row');

  // Fresh issue column
  const freshCol = el('div', undefined, 'composition-col col-fresh');
  const freshHeading = el('div', undefined, 'col-heading');
  const freshDot = el('span', undefined, 'dot dot-fresh');
  const freshLabel = el('strong', compInfo.freshLabel, 'col-stat-value');
  freshHeading.append(freshDot, freshLabel);
  const freshImpact = el('span', 'Goes to company', 'col-beneficiary');
  freshCol.append(freshHeading, freshImpact);

  // OFS column
  const ofsCol = el('div', undefined, 'composition-col col-ofs');
  const ofsHeading = el('div', undefined, 'col-heading');
  const ofsDot = el('span', undefined, 'dot dot-ofs');
  const ofsLabel = el('strong', compInfo.ofsLabel, 'col-stat-value');
  ofsHeading.append(ofsDot, ofsLabel);
  const ofsImpact = el('span', 'Goes to selling shareholders', 'col-beneficiary');
  ofsCol.append(ofsHeading, ofsImpact);

  breakdownRow.append(freshCol, ofsCol);

  if (minimalCards) {
    composition.append(compHeader, barTrack, breakdownRow);
  } else {
    // Impact explainer subtext
    const impactSub = el('p', compInfo.impactText, 'funding-impact');
    composition.append(compHeader, barTrack, breakdownRow, impactSub);
  }
  return composition;
}

return {formatMilestoneDate,calculateMinimumInvestment,getIssueSizeDetails,getIssueCompositionDetails,renderOverviewTimeline,renderInvestmentSummary,renderCompositionCard};})();
modules["src/components/ipo-card.js"]=(()=>{const {informationFreshness}=modules["src/domain/data-freshness.js"];
const {financialStories,financialPeriod,financialValue,financialPages}=modules["src/domain/financial-story.js"];
const {getLifecycle}=modules["src/domain/lifecycle.js"];
const {slideAllotmentCta}=modules["src/domain/allotment-status.js"];
const {closingDayCountdown,swipeDirection}=modules["src/domain/research-actions.js"];
const {renderEnrichmentDetails,isEnrichmentNote}=modules["src/components/enrichment-slot.js"];
const {renderEvidenceSlide}=modules["src/components/evidence-view.js"];
const {renderBusinessSlide, getReportedBusinessDetails}=modules["src/components/business-view.js"];
const {renderBusinessPerformanceSlide, formatFinancialPeriod}=modules["src/components/performance-view.js"];
const {renderOverviewTimeline, renderInvestmentSummary, renderCompositionCard}=modules["src/components/overview-view.js"];
const compactDates=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short'});
const dates = new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true});
const dayDates=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'});
const money = new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR',maximumFractionDigits:0});
const sliderResizeCallbacks=new WeakMap();
const sharedSliderObserver=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{for(const entry of entries)sliderResizeCallbacks.get(entry.target)?.();}):null;
function el(tag,text,className) {const node=document.createElement(tag); if(text!==undefined)node.textContent=text; if(className)node.className=className; return node;}
function formatDate(value) {return value && Number.isFinite(Date.parse(value)) ? dates.format(new Date(value))+' IST' : 'Unavailable';}
function safeLink(label,url) {let parsed;try{parsed=new URL(url);}catch{return el('span',label+': Unavailable');}const h=(parsed.hostname||'').toLowerCase();if(parsed.protocol!=='https:'||!h||!h.includes('.')||h==='localhost'||h.endsWith('.local')||h.endsWith('.internal')||/^\d{1,3}(?:\.\d{1,3}){3}$/.test(h)||h.startsWith('[')||h.includes(':')||parsed.username||parsed.password||parsed.port)return el('span',label+': Unavailable');const a=el('a',label+' ↗');a.href=parsed.href;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',label+' (opens in a new tab)');return a;}
function isUnavailable(value){if(value===undefined||value===null)return true;if(typeof value==='string'){const v=value.trim().toLowerCase();return v==='unavailable'||v.includes('unavailable');}return false;}
function metric(label,value){const item=el('div',undefined,'metric');const unavail=isUnavailable(value);const dd=el('dd',value,unavail?'value-unavailable':undefined);if(unavail)item.classList.add('metric-unavailable');if(value!==undefined&&value!==null)dd.title=String(value);item.append(el('dt',label),dd);return item;}
function observationValue(o){if(o.value===null)return 'Unavailable';const val=Number.isFinite(o.value)?Number(o.value.toFixed(2)):o.value;return o.unit==='INR_cr'?`₹${val.toLocaleString('en-IN')} crore`:o.unit==='multiple'?`${val}×`:o.unit==='percent'?`${val}%`:`${val} ${o.unit}`;}
function formatSubscriptionCategory(label='',key=''){const l=(label||'').toLowerCase(),k=(key||'').toLowerCase();if(l.includes('qualified')||l.includes('qib')||k.includes('qib'))return 'QIB';if(l.includes('non-institutional')||l.includes('nii')||k.includes('nii')||l.includes('hni'))return 'NII';if(l.includes('shareholder')||k.includes('shareholder'))return 'Shareholder';if(l.includes('employee')||k.includes('employee'))return 'Employee';if(l.includes('retail')||k.includes('retail'))return 'Retail';if(l.includes('total')||l.includes('overall')||k.includes('total'))return 'Total';return label.replace(/\s+subscription(?:\s+after\s+rejections)?/gi,'').trim()||label;}
function sourceLine(ipo,ids,at){const line=el('details',undefined,'source-line');line.append(el('summary','Sources · As of '+(at&&ipo.timelinePrecision==='date'?dayDates.format(new Date(at))+' IST':formatDate(at))));for(const id of ids || []){const source=ipo.sources.find(s=>s.id===id);if(source)line.append(source.url?safeLink(source.label,source.url):el('span',source.label));}if(!ids?.length)line.append(el('span','Source: Unavailable'));return line;}
function createIPOCard(ipo,{now=new Date().toISOString(),onSave=()=>{},onApply=()=>{},onShare=()=>{},onLike=()=>{},onComment=()=>{},currentPreview=false,minimalCards=false}={}) {
 const item=el('li',undefined,'ipo-card');item.id='ipo-'+ipo.id;item.dataset.ipoId=ipo.id;item.dataset.segment=ipo.segment==='sme'?'sme':'mainboard';
 const article=el('article');article.setAttribute('aria-labelledby',item.id+'-name');
 const index=el('button','1/5','slide-counter');index.type='button';index.setAttribute('aria-label','Slide 1 of 5. Tap to advance.');
 const header=el('header',undefined,'card-heading');const mark=el('div',ipo.issuer.slice(0,1),'issuer-mark');mark.setAttribute('aria-hidden','true');mark.dataset.issuer=ipo.id;const identity=el('div',undefined,'card-identity');const heading=el('h3',ipo.issuer);heading.id=item.id+'-name';heading.title=ipo.issuer;const bizDetails=getReportedBusinessDetails(ipo);const hasOfficialSector=ipo.sector&&ipo.sector!=='null'&&ipo.sector.toLowerCase()!=='unavailable';const sectorLabel=hasOfficialSector?ipo.sector:(bizDetails.reportedActivity?`${bizDetails.reportedActivity} · Sector pending`:'Sector pending');const subtitleRow=el('p');if(ipo.segment==='sme'){const segChip=el('span','SME','segment-chip segment-chip-sme');segChip.title='SME board IPO';subtitleRow.append(segChip,' ');}subtitleRow.title=sectorLabel;subtitleRow.append(sectorLabel);identity.append(heading,subtitleRow);const statusBlock=el('div',undefined,'card-status-block');const badge=el('span',undefined,'lifecycle');const monitoringStatus=el('span',undefined,'monitoring-status');monitoringStatus.hidden=true;statusBlock.append(badge,monitoringStatus);header.append(mark,identity,statusBlock,index);
 const lifecycle=el('p',undefined,'countdown');const boardCopy=ipo.segment==='sme'?'SME':'official';const label=el('p',ipo.isDemo?'Fictional issuer · Demo figures':ipo.verification==='unverified'?(currentPreview?`Current ${boardCopy} discovery · Partial coverage`:'Engine preview · Partial extraction · Not current fundamentals'):`Historical archive · ${ipo.verification} · Not current fundamentals`,'data-label');
 if(currentPreview&&ipo.verification==='unverified'&&!ipo.isDemo)label.classList.add('coverage-label');
 const {timeline,nodeMap}=renderOverviewTimeline(ipo,{el,now});
 let isSaved=false,isApplied=false,currentClock=now;
 function syncMilestones(){
  const opens=nodeMap.get('Opens'),closes=nodeMap.get('Closes'),allotment=nodeMap.get('Allotment'),listing=nodeMap.get('Listing');
  if(!closes)return;
  const opensRow=opens?.row,closesRow=closes.row,allotmentRow=allotment?.row,listingRow=listing?.row;
  item.classList.remove('ipo-urgent-countdown','ipo-applied-state');
  for(const r of [opensRow,closesRow,allotmentRow,listingRow]){if(r)r.classList.remove('node-urgent-active','node-applied-secured','node-next-radar');}
  if(!isSaved){
    for(const [,node] of nodeMap){if(node?.row?.lastChild)node.row.lastChild.innerHTML=node.originalHtml;}
    monitoringStatus.textContent='';monitoringStatus.hidden=true;
    lifecycle.className='countdown';lifecycle.textContent='';lifecycle.hidden=true;
    if(applyBtn){applyBtn.hidden=true;applyBtn.setAttribute('aria-pressed','false');applyBtn.classList.remove('applied-active');}
    return;
  }
  const currentLifecycle=getLifecycle(ipo,currentClock);
  const isUpcoming=currentLifecycle.status==='upcoming';
  if(applyBtn){
    applyBtn.hidden=false;
    applyBtn.setAttribute('aria-pressed',String(isApplied));
    applyBtn.classList.toggle('applied-active',isApplied);
    applyBtn.textContent=isApplied?(isUpcoming?'✓ Pre Applied':'✓ Applied'):(isUpcoming?'Pre Applied?':'Applied?');
    applyBtn.setAttribute('aria-label',(isUpcoming?'Mark pre-applied for ':'Mark applied for ')+ipo.issuer);
    applyBtn.title=isUpcoming?'Mark whether you pre-applied for this IPO':'Mark whether you applied for this IPO';
  }
  const nowStamp=Date.parse(currentClock);
  const openStamp=ipo.timeline.opensAt?Date.parse(ipo.timeline.opensAt):NaN;
  const closeStamp=ipo.timeline.closesAt?Date.parse(ipo.timeline.closesAt):NaN;
  const allotmentStamp=Date.parse(ipo.timeline.allotmentPublishedAt||ipo.timeline.allotmentExpectedAt);
  const listingStamp=Date.parse(ipo.timeline.listedAt||ipo.timeline.listingExpectedAt);
  const opensCrossed=Number.isFinite(openStamp)&&nowStamp>=openStamp;
  const closesCrossed=Number.isFinite(closeStamp)&&nowStamp>=closeStamp;
  const allotmentCrossed=Boolean(ipo.timeline.allotmentPublishedAt)&&(Number.isFinite(Date.parse(ipo.timeline.allotmentPublishedAt))?nowStamp>=Date.parse(ipo.timeline.allotmentPublishedAt):true);
  const listingCrossed=Boolean(ipo.timeline.listedAt)&&(Number.isFinite(Date.parse(ipo.timeline.listedAt))?nowStamp>=Date.parse(ipo.timeline.listedAt):true);

  if(isApplied){
    item.classList.add('ipo-applied-state');
    if(isUpcoming){
      if(opensRow){
        opensRow.classList.add('node-applied-secured');
        opensRow.lastChild.innerHTML='<span class="applied-badge-pill" title="Pre-application marked on this device">✓ Pre Applied</span>';
      }
      if(closesRow)closesRow.lastChild.innerHTML=closes.originalHtml;
      if(allotmentRow){
        allotmentRow.classList.add('node-next-radar');
        const origAllot=allotment.date?compactDates.format(new Date(allotment.date)):'Upcoming';
        allotmentRow.lastChild.innerHTML=`<span class="target-allotment-pill" title="Next target">${origAllot}</span>`;
      }
      if(listingRow)listingRow.lastChild.innerHTML=listing.originalHtml;
      monitoringStatus.textContent='Monitoring allotment';monitoringStatus.hidden=false;
    }else{
      closesRow.classList.add('node-applied-secured');
      closesRow.lastChild.innerHTML='<span class="applied-badge-pill" title="Application marked on this device">✓ Applied</span>';
      if(!allotmentCrossed&&allotmentRow){
        allotmentRow.classList.add('node-next-radar');
        const origAllot=allotment.date?compactDates.format(new Date(allotment.date)):'Upcoming';
        allotmentRow.lastChild.innerHTML=`<span class="target-allotment-pill" title="Next target">${origAllot}</span>`;
        if(listingRow)listingRow.lastChild.innerHTML=listing.originalHtml;
        monitoringStatus.textContent='Monitoring allotment';monitoringStatus.hidden=false;
      }else if(allotmentCrossed&&!listingCrossed&&listingRow){
        if(allotmentRow)allotmentRow.lastChild.innerHTML=allotment.originalHtml;
        listingRow.classList.add('node-next-radar');
        const origList=listing.date?compactDates.format(new Date(listing.date)):'Upcoming';
        listingRow.lastChild.innerHTML=`<span class="target-allotment-pill" title="Next target">${origList}</span>`;
        monitoringStatus.textContent='Monitoring listing';monitoringStatus.hidden=false;
      }else{
        if(allotmentRow)allotmentRow.lastChild.innerHTML=allotment.originalHtml;
        if(listingRow)listingRow.lastChild.innerHTML=listing.originalHtml;
        monitoringStatus.textContent='';monitoringStatus.hidden=true;
      }
    }
    lifecycle.className='countdown';lifecycle.textContent='';lifecycle.hidden=true;
    return;
  }

  const minutesLeft=Number.isFinite(closeStamp)&&Number.isFinite(nowStamp)?Math.ceil((closeStamp-nowStamp)/60000):null;
  const isClosingSoon=currentLifecycle.status==='open'&&minutesLeft!==null&&minutesLeft>0&&minutesLeft<=210;

  if(!closesCrossed&&isClosingSoon){
    item.classList.add('ipo-urgent-countdown');
    closesRow.classList.add('node-urgent-active');
    const h=Math.floor(minutesLeft/60),m=minutesLeft%60;
    const timeStr=`${h>0?h+'h ':''}${m}m left`;
    const origDate=closes.date?compactDates.format(new Date(closes.date)):'Today';
    closesRow.lastChild.innerHTML=`<div class="ticker-box" aria-label="${timeStr}"><div class="ticker-track"><span class="ticker-slide ticker-time">${timeStr}</span><span class="ticker-slide ticker-date">${origDate}</span></div></div>`;
    if(allotmentRow)allotmentRow.lastChild.innerHTML=allotment.originalHtml;
    if(listingRow)listingRow.lastChild.innerHTML=listing.originalHtml;
    monitoringStatus.textContent='';monitoringStatus.hidden=true;
    lifecycle.className='countdown';lifecycle.textContent='';lifecycle.hidden=true;
  }else if(!closesCrossed&&opensCrossed){
    closesRow.lastChild.innerHTML=closes.originalHtml;
    if(allotmentRow)allotmentRow.lastChild.innerHTML=allotment.originalHtml;
    if(listingRow)listingRow.lastChild.innerHTML=listing.originalHtml;
    monitoringStatus.textContent='';monitoringStatus.hidden=true;
    lifecycle.className='countdown';lifecycle.textContent='';lifecycle.hidden=true;
  }else if(closesCrossed&&!allotmentCrossed){
    closesRow.lastChild.innerHTML=closes.originalHtml;
    if(allotmentRow){
      allotmentRow.classList.add('node-next-radar');
      const origAllot=allotment.date?compactDates.format(new Date(allotment.date)):'Upcoming';
      const allotMin=Number.isFinite(allotmentStamp)?Math.ceil((allotmentStamp-nowStamp)/60000):null;
      if(allotMin!==null&&allotMin>0&&allotMin<=210){
        const ah=Math.floor(allotMin/60),am=allotMin%60;
        const aTime=`${ah>0?ah+'h ':''}${am}m left`;
        allotmentRow.lastChild.innerHTML=`<div class="ticker-box" aria-label="${aTime}"><div class="ticker-track"><span class="ticker-slide ticker-time">${aTime}</span><span class="ticker-slide ticker-date">${origAllot}</span></div></div>`;
      }else{
        allotmentRow.lastChild.innerHTML=`<span class="target-allotment-pill" title="Next target">${origAllot}</span>`;
      }
    }
    if(listingRow)listingRow.lastChild.innerHTML=listing.originalHtml;
    monitoringStatus.textContent='';monitoringStatus.hidden=true;
    lifecycle.className='countdown';lifecycle.textContent='';lifecycle.hidden=true;
  }else if(allotmentCrossed&&!listingCrossed){
    closesRow.lastChild.innerHTML=closes.originalHtml;
    if(allotmentRow)allotmentRow.lastChild.innerHTML=allotment.originalHtml;
    if(listingRow){
      listingRow.classList.add('node-next-radar');
      const origList=listing.date?compactDates.format(new Date(listing.date)):'Upcoming';
      const listMin=Number.isFinite(listingStamp)?Math.ceil((listingStamp-nowStamp)/60000):null;
      if(listMin!==null&&listMin>0&&listMin<=210){
        const lh=Math.floor(listMin/60),lm=listMin%60;
        const lTime=`${lh>0?lh+'h ':''}${lm}m left`;
        listingRow.lastChild.innerHTML=`<div class="ticker-box" aria-label="${lTime}"><div class="ticker-track"><span class="ticker-slide ticker-time">${lTime}</span><span class="ticker-slide ticker-date">${origList}</span></div></div>`;
      }else{
        listingRow.lastChild.innerHTML=`<span class="target-allotment-pill" title="Next target">${origList}</span>`;
      }
    }
    monitoringStatus.textContent='Awaiting listing';monitoringStatus.hidden=false;
    lifecycle.className='countdown';lifecycle.textContent='';lifecycle.hidden=true;
  }else{
    for(const [,node] of nodeMap){if(node?.row?.lastChild)node.row.lastChild.innerHTML=node.originalHtml;}
    if(!opensCrossed&&opensRow)opensRow.classList.add('node-next-radar');
    monitoringStatus.textContent='';monitoringStatus.hidden=true;
    lifecycle.className='countdown';lifecycle.textContent='';lifecycle.hidden=true;
  }
}
 const slider=el('div',undefined,'carousel');slider.id=item.id+'-slides';slider.tabIndex=0;slider.setAttribute('role','region');slider.setAttribute('aria-roledescription','carousel');slider.setAttribute('aria-label',`${ipo.issuer} details; use arrow keys or swipe`);
 const slide=(title)=>{const panel=el('section',undefined,'carousel-slide');panel.append(el('p','ISSUE DETAILS','eyebrow'),el('h4',title));slider.append(panel);return panel;};
 const offer=slide('The issue at a glance');offer.classList.add('offer-slide');offer.prepend(timeline);const allotmentCta=el('div',undefined,'allotment-cta-row');allotmentCta.hidden=true;const allotmentCtaLabel=el('span','Allotment out · Official registrar portal');const allotmentCtaLink=el('a','Check allotment ↗');allotmentCtaLink.target='_blank';allotmentCtaLink.rel='noopener noreferrer';allotmentCta.append(allotmentCtaLabel,allotmentCtaLink);offer.insertBefore(lifecycle,timeline.nextSibling);offer.insertBefore(allotmentCta,lifecycle.nextSibling);const metrics=renderInvestmentSummary(ipo,{el});const composition=renderCompositionCard(ipo,{el,minimalCards});offer.append(metrics,composition,sourceLine(ipo,ipo.sourceIds,informationFreshness(ipo,null).company.sourceAt));
 if(ipo.offerTerms?.basis==='calculated_upper_band_ceiling')offer.append(el('p','Calculated from disclosed terms at the upper band; discounts are not deducted. Final proceeds remain pending.','muted calculation-note'));
 const business=slide('Business & people');
 renderBusinessSlide(ipo,business,{el,safeLink,sourceLine,isEnrichmentNote,minimalCards});
 const stories=financialStories(ipo.observations);const financialPanels=[];const pages=financialPages(stories);
 if(!stories.length){const panel=slide('Financials & valuation');panel.classList.add('financial-slide');panel.append(el('p','Financial information is not available from the current sources.','value-unavailable'));financialPanels.push(panel);}
 for(const page of pages){const panel=slide(page.title);panel.classList.add('financial-slide');financialPanels.push(panel);const isBusinessPerformance=page.title==='Business performance'||(page.metrics.some(m=>/sales|revenue/i.test(m.title))&&page.metrics.some(m=>/profit|pat/i.test(m.title)));if(isBusinessPerformance){renderBusinessPerformanceSlide(ipo,panel,page,{el,safeLink,sourceLine});continue;}for(const story of page.metrics){const tile=el('section',undefined,'financial-tile');const heading=el('div',undefined,'financial-heading');heading.append(el('h5',story.title));if(story.change){const change=story.change.value;const isPos=change>0;const changeBadge=el('span',`${isPos?'▲ +':'▼ '}${change.toFixed(1)}${story.change.unit}${story.change.unit==='%'?' YoY':''}`,'financial-change');changeBadge.dataset.trend=isPos?'positive':change<0?'negative':'neutral';heading.append(changeBadge);}tile.append(heading);const hasComparison=!story.conflicted&&story.prior&&Number.isFinite(story.current?.value)&&Number.isFinite(story.prior?.value)&&story.current.value>0&&story.prior.value>0;if(hasComparison){const maxVal=Math.max(story.current.value,story.prior.value);const currPct=Math.max(10,Math.round((story.current.value/maxVal)*100));const priorPct=Math.max(10,Math.round((story.prior.value/maxVal)*100));const isGrowth=story.current.value>=story.prior.value;const stack=el('div',undefined,'financial-comparison-stack');const latestRow=el('div',undefined,'financial-comparison-row comparison-row-latest');const latestHeader=el('div',undefined,'comparison-row-header');const latestLabel=el('span',formatFinancialPeriod(story.current.period).label,'comparison-period-label');const latestVal=el('strong',financialValue(story.current),'comparison-value');latestHeader.append(latestLabel,latestVal);const latestTrack=el('div',undefined,'comparison-bar-track');latestTrack.setAttribute('aria-hidden','true');const latestFill=el('div',undefined,`comparison-bar-fill ${isGrowth?'bar-latest-up':'bar-latest-down'}`);latestFill.style.width=`${currPct}%`;latestTrack.append(latestFill);latestRow.append(latestHeader,latestTrack);const priorRow=el('div',undefined,'financial-comparison-row comparison-row-prior');const priorHeader=el('div',undefined,'comparison-row-header');const priorLabel=el('span',formatFinancialPeriod(story.prior.period).label,'comparison-period-label');const priorVal=el('span',financialValue(story.prior),'comparison-value');priorHeader.append(priorLabel,priorVal);const priorTrack=el('div',undefined,'comparison-bar-track');priorTrack.setAttribute('aria-hidden','true');const priorFill=el('div',undefined,'comparison-bar-fill bar-prior');priorFill.style.width=`${priorPct}%`;priorTrack.append(priorFill);priorRow.append(priorHeader,priorTrack);stack.append(latestRow,priorRow);tile.append(stack);}else{const pair=el('dl',undefined,'financial-pair');pair.append(metric(formatFinancialPeriod(story.current.period).label,story.conflicted?'Conflicting values':financialValue(story.current)),metric(story.prior?formatFinancialPeriod(story.prior.period).label:'Prior period',financialValue(story.prior)));tile.append(pair);}tile.append(el('p',story.meaning,'financial-meaning'));if(story.recent)tile.append(el('p',`Latest ${formatFinancialPeriod(story.recent.period).label}: ${financialValue(story.recent)}${/^[HQ]/.test(story.recent.period)?' · not annualised':''}`,'financial-recent'));for(const o of story.observations)tile.append(sourceLine(ipo,o.sourceIds,o.observedAt));panel.append(tile);}}
 const subscription=slide('Subscription snapshot');const subs=ipo.observations.filter(o=>o.key.startsWith('subscription'));if(!subs.length){subscription.append(el('p','Subscription: Unavailable','value-unavailable'));}else{const primary=subs.find(s=>s.key==='subscription_total')||subs.find(s=>s.key==='subscription_retail')||subs[0];const mult=Number(primary?.value);const heroCard=el('div',undefined,'subscription-analytics-card');const heroHeader=el('div',undefined,'subscription-hero-header');const categoryShort=formatSubscriptionCategory(primary?.label,primary?.key);heroHeader.append(el('span',categoryShort==='Total'?'TOTAL DEMAND':`${categoryShort.toUpperCase()} DEMAND`,'subscription-badge-eyebrow'));if(Number.isFinite(mult)){const statusPill=el('span',mult>=1.0?(mult>1.0?`${Number(mult.toFixed(2))}× Booked`:'1.0× Booked'):(mult>0?`${Number(mult.toFixed(2))}× Subscribed`:'No bids recorded'),'subscription-demand-chip');statusPill.dataset.demand=mult>=1.0?'high':mult>0?'moderate':'zero';heroHeader.append(statusPill);}const heroBody=el('div',undefined,'subscription-hero-body');const heroStat=el('div',observationValue(primary),'subscription-hero-number');const gaugeBox=el('div',undefined,'subscription-gauge-box');gaugeBox.setAttribute('aria-hidden','true');const fillWidth=Number.isFinite(mult)?Math.min(100,Math.round((mult/1.0)*100)):0;gaugeBox.innerHTML=`<div class="demand-bar-track"><div class="demand-bar-fill ${mult>=1.0?'oversubscribed':'standard'}" style="width:${fillWidth}%"></div></div><div class="demand-scale-labels"><span>0×</span><span class="demand-target-marker">1.0× Base</span><span>${Number.isFinite(mult)&&mult>1.0?Number(mult.toFixed(2))+'×':'1.0×+'}</span></div>`;heroBody.append(heroStat,gaugeBox);heroCard.append(heroHeader,heroBody);subscription.append(heroCard);const catList=el('div',undefined,'subscription-categories');for(const o of subs){const row=el('div',undefined,'subscription-cat-row');const shortLabel=formatSubscriptionCategory(o.label,o.key);const labelSpan=el('span',shortLabel,'subscription-cat-label');labelSpan.title=o.label;row.append(labelSpan,el('strong',observationValue(o),'subscription-cat-val'));catList.append(row,sourceLine(ipo,o.sourceIds,o.observedAt));}subscription.append(catList);}const subscriptionFreshness=el('p',undefined,'muted data-freshness');subscription.append(subscriptionFreshness,el('p','Subscription is demand at observation; it does not predict returns.','muted presentation-disclaimer'));
 const evidence=slide('Evidence & risks');
 renderEvidenceSlide(ipo, evidence, { el, safeLink, sourceLine, isEnrichmentNote });
 const controls=el('div',undefined,'carousel-controls');const dots=el('div',undefined,'carousel-dots');dots.setAttribute('aria-label','Choose research slide');const previous=el('button','←','research-step research-previous'),next=el('button','→','research-step research-next'),sectionTitle=el('span',undefined,'research-section-title');previous.type=next.type='button';previous.setAttribute('aria-label','Previous research slide');next.setAttribute('aria-label','Next research slide');controls.append(previous,dots,sectionTitle,next);let current=0,targetIndex=0,scrollLockTimer=0,measuredWidth=0,researchLayout=false;const panels=[...slider.children];index.textContent=`1/${panels.length}`;index.setAttribute('aria-label',`Slide 1 of ${panels.length}. Tap to advance.`);const goTo=nextIndex=>{const target=Math.max(0,Math.min(panels.length-1,nextIndex));targetIndex=target;current=target;if(typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate(8);}catch{}sync();clearTimeout(scrollLockTimer);scrollLockTimer=setTimeout(()=>{scrollLockTimer=0;},450);slider.scrollTo({left:target*slider.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});};const go=delta=>goTo(targetIndex+delta);previous.onclick=()=>go(-1);next.onclick=()=>go(1);index.onclick=()=>goTo((targetIndex+1)%panels.length);const dotButtons=panels.map((panel,i)=>{const dot=el('button');dot.type='button';dot.setAttribute('aria-label',`Slide ${i+1}: ${panel.querySelector('h4').textContent}`);dot.onclick=()=>goTo(i);dots.append(dot);return dot;});const sync=()=>{index.textContent=`${current+1}/${panels.length}`;index.setAttribute('aria-label',`Slide ${current+1} of ${panels.length}. Tap to advance.`);controls.dataset.slide=String(current+1);sectionTitle.textContent=panels[current].querySelector('h4').textContent;previous.disabled=current===0;next.disabled=current===panels.length-1;panels.forEach((panel,i)=>{panel.inert=!researchLayout&&i!==current;panel.dataset.current=String(i===current);panel.setAttribute('aria-hidden',String(!researchLayout&&i!==current));panel.setAttribute('role','group');panel.setAttribute('aria-roledescription','slide');panel.setAttribute('aria-label',`${i+1} of ${panels.length}`);dotButtons[i].setAttribute('aria-pressed',String(i===current));dotButtons[i].hidden=panels.length>7&&Math.abs(i-Math.max(3,Math.min(panels.length-4,current)))>3;});};slider.addEventListener('scroll',()=>{if(researchLayout||slider.clientWidth!==measuredWidth)return;const settled=Math.max(0,Math.min(panels.length-1,Math.round(slider.scrollLeft/Math.max(1,slider.clientWidth))));if(scrollLockTimer&&settled!==targetIndex)return;clearTimeout(scrollLockTimer);scrollLockTimer=0;current=settled;targetIndex=settled;sync();},{passive:true});slider.addEventListener('keydown',e=>{if(!researchLayout&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();go(e.key==='ArrowLeft'?-1:1);}});let gesture=null;slider.addEventListener('pointerdown',e=>{if(researchLayout){const panel=e.target.closest('.carousel-slide');if(panel){current=panels.indexOf(panel);targetIndex=current;sync();}return;}clearTimeout(scrollLockTimer);scrollLockTimer=0;if(e.pointerType!=='mouse'||!e.isPrimary||e.button!==0||e.target.closest('a,button,input,summary'))return;gesture={x:e.clientX,y:e.clientY,id:e.pointerId,left:slider.scrollLeft,index:current};});slider.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(!gesture.horizontal&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.4){gesture.horizontal=true;slider.setPointerCapture(e.pointerId);slider.classList.add('mouse-dragging');}if(gesture.horizontal){if(e.cancelable)e.preventDefault();slider.scrollLeft=gesture.left-dx;}});slider.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const delta=swipeDirection(e.clientX-gesture.x,e.clientY-gesture.y),dest=gesture.index+delta;gesture=null;slider.classList.remove('mouse-dragging');if(slider.hasPointerCapture(e.pointerId))slider.releasePointerCapture(e.pointerId);goTo(dest);});slider.addEventListener('pointercancel',()=>{gesture=null;slider.classList.remove('mouse-dragging');goTo(current);});let touchOrigin=null;slider.addEventListener('touchstart',e=>{if(researchLayout||e.touches.length!==1||e.target.closest('a,button,input,summary')){touchOrigin=null;return;}clearTimeout(scrollLockTimer);scrollLockTimer=0;const t=e.touches[0];touchOrigin={x:t.clientX,y:t.clientY};},{passive:true});slider.addEventListener('touchend',e=>{if(!touchOrigin)return;const t=e.changedTouches[0],delta=swipeDirection(t.clientX-touchOrigin.x,t.clientY-touchOrigin.y);touchOrigin=null;if(delta)go(delta);},{passive:true});if(sharedSliderObserver){sliderResizeCallbacks.set(slider,()=>{if(!slider.isConnected||!slider.clientWidth)return;measuredWidth=slider.clientWidth;if(researchLayout)return;slider.scrollTo({left:current*measuredWidth,behavior:'instant'});sync();});sharedSliderObserver.observe(slider);}sync();
 const refs=el('details',undefined,'company-links');refs.setAttribute('aria-label','Company and source documents');refs.append(el('summary','Company & offer documents'),ipo.companyWebsite?safeLink('Company website',ipo.companyWebsite):el('span','Company website: Unavailable','value-unavailable'));if(ipo.documents.length)for(const doc of ipo.documents)refs.append(safeLink(doc.label,doc.url));else refs.append(el('span','Offer documents, exchange notices & registrar: Unavailable','value-unavailable'));
 for(const story of stories)for(const o of story.observations)evidence.append(sourceLine(ipo,o.sourceIds,o.observedAt));
 const researchSources=el('details',undefined,'research-sources');researchSources.append(el('summary','Sources & observation dates'));const freshness=el('div',undefined,'information-freshness');researchSources.append(freshness);const uniqueSources=new Map();for(const panel of panels){for(const line of panel.querySelectorAll('.source-line')){const key=line.textContent+'|'+[...line.querySelectorAll('a')].map(a=>a.href).join('|');if(!uniqueSources.has(key))uniqueSources.set(key,line);line.remove();}}for(const line of uniqueSources.values())researchSources.append(line);const auditAccordions=el('div',undefined,'evidence-audit-container');refs.hidden=true;auditAccordions.append(refs,researchSources);const history=el('details',undefined,'financial-history');history.append(el('summary','All disclosed financial periods'));for(const story of stories){history.append(el('h5',story.title));const table=el('dl');for(const o of story.observations)table.append(metric(financialPeriod(o.period).label,financialValue(o)));history.append(table);}if(stories.length)auditAccordions.append(history);evidence.append(auditAccordions);
 const actions=el('div',undefined,'card-actions');const action=(name,paths,className)=>{const button=el('button',undefined,className);button.type='button';button.setAttribute('aria-label',name+' '+ipo.issuer);button.title=name;button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+paths+'</svg>';return button;};const like=action('Like','<path d="M16.792 3.904A4.989 4.989 0 0 1 21.5 9.122c0 3.072-2.652 4.959-5.197 7.222-2.512 2.243-3.865 3.469-4.303 3.752-.477-.309-2.143-1.823-4.303-3.752C5.141 14.072 2.5 12.167 2.5 9.122a4.989 4.989 0 0 1 4.708-5.218 4.21 4.21 0 0 1 3.675 1.941c.84 1.175.98 1.543 1.117 1.543s.277-.368 1.117-1.543a4.21 4.21 0 0 1 3.675-1.941z"/>','like-button');like.onclick=()=>{if(typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate(10);}catch{}onLike(ipo.id);};const share=action('Share','<line x1="22" x2="9.218" y1="3" y2="10.083"/><polygon points="11.698 20.334 22 3.001 2 3.001 9.218 10.084 11.698 20.334"/>','share-button');share.onclick=()=>onShare(ipo.id);const initialApplyLabel=getLifecycle(ipo,now).status==='upcoming'?'Pre Applied?':'Applied?';const applyBtn=el('button',initialApplyLabel,'apply-quick-button');applyBtn.type='button';applyBtn.setAttribute('aria-label',(getLifecycle(ipo,now).status==='upcoming'?'Mark pre-applied for ':'Mark applied for ')+ipo.issuer);applyBtn.title=getLifecycle(ipo,now).status==='upcoming'?'Mark whether you pre-applied for this IPO':'Mark whether you applied for this IPO';applyBtn.onclick=()=>{if(typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate([8,25,12]);}catch{}onApply(ipo.id);};applyBtn.hidden=true;const save=action('Save','<polygon points="20 21 12 13.44 4 21 4 3 20 3 20 21"/>','save-button');save.onclick=()=>{if(typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate(12);}catch{}onSave(ipo.id);};actions.append(like,share,applyBtn,save);
 slider.addEventListener('focusin',e=>{if(researchLayout){const panel=e.target.closest('.carousel-slide');if(panel){current=panels.indexOf(panel);sync();}}});
 item.setResearchLayout=enabled=>{if(researchLayout===enabled)return;researchLayout=enabled;slider.setAttribute('aria-roledescription',enabled?'research sections':'carousel');slider.setAttribute('aria-label',ipo.issuer+(enabled?' research sections': ' details; use arrow keys or swipe'));sync();slider.scrollTo({left:enabled?0:current*slider.clientWidth,behavior:'instant'});};
 const identityPanel=el('div',undefined,'research-identity');identityPanel.append(header,label);article.append(identityPanel,slider,controls,actions);item.append(article);
 item.setFreshness=(health,clock=new Date().toISOString())=>{const values=informationFreshness(ipo,health,Date.parse(clock));const text=(name,v)=>name+': '+v.state+(v.sourceAt?' · Source observed '+formatDate(v.sourceAt):'')+(v.checkedAt?' · Collector checked '+formatDate(v.checkedAt):'');subscriptionFreshness.textContent=text('Subscription',values.subscription);freshness.replaceChildren(...[['Company / offer',values.company],['Subscription',values.subscription],['Allotment / listing',values.events]].map(([name,v])=>el('p',text(name,v))));};if(currentPreview)item.setFreshness(null,now);
 item.setSaved=(saved,applied=false)=>{isSaved=Boolean(saved);isApplied=Boolean(applied);item.dataset.saved=String(isSaved);item.dataset.applied=String(isApplied);save.setAttribute('aria-label',isSaved?'Remove '+ipo.issuer+' from watchlist':'Save '+ipo.issuer+' to watchlist');save.setAttribute('aria-pressed',String(isSaved));syncMilestones();};item.setSocial=state=>{like.setAttribute('aria-pressed',String(state.liked));like.setAttribute('aria-label',(state.liked?'Unlike ':'Like ')+ipo.issuer);};item.setEvidence=enabled=>{item.classList.toggle('evidence-active',enabled);if(enabled){current=panels.length-1;targetIndex=current;sync();if(researchLayout){if(item.dataset.researchSelected==='true'&&!item.hidden)evidence.scrollIntoView({block:'start',behavior:'instant'});}else slider.scrollTo({left:current*slider.clientWidth,behavior:'instant'});}else{current=0;targetIndex=0;sync();if(!researchLayout)slider.scrollTo({left:0,behavior:'instant'});}};item.resetSlide=()=>{current=0;targetIndex=0;sync();if(!researchLayout)slider.scrollTo({left:0,behavior:'instant'});};item.destroy=()=>{clearTimeout(scrollLockTimer);sharedSliderObserver?.unobserve(slider);sliderResizeCallbacks.delete(slider);};item.updateLifecycle=clock=>{currentClock=clock;const state=getLifecycle(ipo,clock);badge.textContent=state.label;badge.dataset.status=state.status;item.dataset.lifecycle=state.status;const cta=slideAllotmentCta(ipo,state.status,clock);allotmentCta.hidden=!cta.show;if(cta.show){allotmentCtaLink.href=cta.url;allotmentCtaLink.setAttribute('aria-label',`Check allotment status for ${ipo.issuer} on official registrar (opens in a new tab)`);}syncMilestones();};item.updateLifecycle(now);item.setSaved(false,false);return item;
}

return {el,formatDate,createIPOCard};})();
modules["src/storage/records.js"]=(()=>{const {isApplied}=modules["src/domain/allotment-status.js"];
const {validateUserRecords, validTimestamp}=modules["src/domain/validation.js"];
const RECORDS_KEY = 'ipo-radar.records.v1';
const MAX_SIZE = 2_000_000;
const clone = value => JSON.parse(JSON.stringify(value));
const empty = () => ({schemaVersion: 1, records: []});
const istDay = at => { const parts = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(new Date(at)); const part = name => parts.find(item => item.type === name).value; return `${part('year')}-${part('month')}-${part('day')}`; };
function recordSummary(state) {
  return {saved: state.records.filter(r => r.savedAt).length, applied: state.records.filter(isApplied).length, allotted: state.records.filter(r => r.application?.outcome === 'allotted').length};
}
function createRecordStore({schema, catalogue, storage, now = () => new Date().toISOString()}) {
  let state = empty(), warning = null, raw = null, blocked = false;
  const listeners = new Set();
  if (storage === undefined) { try { storage = globalThis.window?.localStorage ?? null; } catch { storage = null; } }
  if (!storage) warning = 'Storage is unavailable. Changes last only for this session; export a backup before leaving.';
  const stamp = () => { const at = now(); if (!validTimestamp(at)) throw new Error('The current time is invalid.'); return at; };
  function validate(data) {
    if (data && typeof data === 'object' && typeof data.schemaVersion === 'number' && data.schemaVersion > 1) {
      throw new Error('Stored records use a newer format. Update or reload the app before making changes.');
    }
    const errors = validateUserRecords(data, schema, catalogue);
    if (data?.records?.length > 10000) errors.push('Too many personal records.');
    if (JSON.stringify(data)?.length > MAX_SIZE - 512) errors.push('Personal records exceed the 2 MB backup limit.');
    const at = stamp();
    for (const r of data?.records || []) {
      if (Date.parse(r.updatedAt) > Date.parse(at) || (r.savedAt && Date.parse(r.savedAt) > Date.parse(at)) || (r.appliedAt && Date.parse(r.appliedAt) > Date.parse(at))) errors.push('Record timestamps cannot be in the future.');
      if (r.application?.appliedOn > istDay(at)) errors.push('Application dates cannot be in the future.');
    }
    if (errors.length) throw new Error(errors.slice(0, 3).join(' '));
  }
  function syncFromStorage() {
    if (!storage) return false;
    try {
      const nextRaw = storage.getItem(RECORDS_KEY);
      if (nextRaw === raw) return false;
      raw = nextRaw;
      if (nextRaw === null) { state = empty(); blocked = false; warning = null; }
      else {
        if (nextRaw.length > MAX_SIZE) throw new Error();
        const parsed = JSON.parse(nextRaw); validate(parsed);
        state = parsed; blocked = false; warning = null;
      }
    } catch {
      blocked = true;
      warning = 'Stored records changed externally and could not be validated. They have been preserved; export a recovery file or explicitly clear stored data.';
    }
    for (const listener of listeners) listener(clone(state));
    return true;
  }
  if (storage) {
    try { raw = storage.getItem(RECORDS_KEY); if (raw !== null) { if (raw.length > MAX_SIZE) throw new Error(); const parsed = JSON.parse(raw); validate(parsed); state = parsed; } }
    catch { blocked = true; warning = 'Stored records could not be read or validated. They have been preserved. Export a recovery file if available, then explicitly clear stored data before making changes.'; }
  }
  function publish(next, {recover = false} = {}) {
    validate(next);
    if (blocked && !recover) throw new Error(warning);
    if (storage) {
      try {
        const current = storage.getItem(RECORDS_KEY);
        if (current !== raw && !recover) throw new Error('Records changed in another tab. Reload before editing to avoid overwriting them.');
        const nextRaw = JSON.stringify(next);
        storage.setItem(RECORDS_KEY, nextRaw);
        raw = nextRaw;
      } catch (error) { warning = error.message.includes('another tab') ? error.message : 'Saving failed. No changes were applied. Export a backup and free browser storage, then retry.'; throw new Error(warning); }
    }
    state = clone(next); blocked = false;
    warning = storage ? null : 'Storage is unavailable. Changes last only for this session; export a backup before leaving.';
    for (const listener of listeners) listener(clone(state));
    return clone(state);
  }
  function update(ipoId, mutate) {
    const next = clone(state); let record = next.records.find(r => r.ipoId === ipoId);
    if (!record) { record = {ipoId, savedAt: null, application: null, updatedAt: stamp()}; next.records.push(record); }
    mutate(record); record.updatedAt = stamp();
    next.records = next.records.filter(r => r.savedAt || r.application || r.appliedAt);
    return publish(next);
  }
  return {
    getState: () => clone(state), getWarning: () => warning, isBlocked: () => blocked,
    syncFromStorage,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    isSaved: ipoId => Boolean(state.records.find(r => r.ipoId === ipoId)?.savedAt),
    toggleSaved: ipoId => update(ipoId, r => { r.savedAt = r.savedAt ? null : stamp(); }),
    setApplied: (ipoId, applied) => { if(typeof applied!=='boolean')throw new Error('Applied must be true or false.');return update(ipoId,r=>{r.appliedAt=applied?stamp():null;}); },
    upsertApplication: (ipoId, application) => update(ipoId, r => { r.application = clone(application); }),
    removeApplication: ipoId => update(ipoId, r => { r.application = null; }),
    exportBackup: () => { if (blocked) throw new Error('A validated backup is unavailable. Use the recovery-file export to preserve unreadable stored data.'); return JSON.stringify({app: 'ipo-radar', backupVersion: 1, exportedAt: stamp(), data: clone(state)}); },
    exportRecovery: () => raw,
    importBackup(text, {mode} = {}) {
      if (typeof text !== 'string' || text.length > MAX_SIZE) throw new Error('Backup must be a JSON file smaller than 2 MB.');
      if (!['merge', 'replace'].includes(mode)) throw new Error('Choose merge or replace.');
      let backup; try { backup = JSON.parse(text); } catch { throw new Error('This file is not valid JSON.'); }
      if (!backup || typeof backup !== 'object' || Array.isArray(backup) || Object.keys(backup).sort().join(',') !== 'app,backupVersion,data,exportedAt' || (backup.app !== 'ipo-radar' && backup.app !== 'ipo-wise') || backup.backupVersion !== 1 || !validTimestamp(backup.exportedAt) || Date.parse(backup.exportedAt) > Date.parse(stamp())) throw new Error('Unsupported or invalid IPO WISE backup.');
      validate(backup.data);
      let next = clone(backup.data);
      if (mode === 'merge') {
        const records = new Map(state.records.map(r => [r.ipoId, r]));
        for (const r of next.records) if (!records.has(r.ipoId) || Date.parse(r.updatedAt) > Date.parse(records.get(r.ipoId).updatedAt)) records.set(r.ipoId, r);
        next = {schemaVersion: 1, records: [...records.values()]};
      }
      return publish(next);
    },
    clear: () => publish(empty(), {recover: true})
  };
}

return {RECORDS_KEY,recordSummary,createRecordStore};})();
modules["src/storage/alerts.js"]=(()=>{const {allotmentStatus}=modules["src/domain/allotment-status.js"];
const {validTimestamp}=modules["src/domain/validation.js"];

const ALERTS_KEY = 'ipo-wise.alerts.v1';
const QUIET_HOURS_IST = Object.freeze({startHour: 23, endHour: 7});
const MAX_SIZE = 250_000;
const MAX_SUBSCRIPTIONS = 500;
const MAX_HISTORY = 50;
const FORBIDDEN_PII_KEYS = new Set(['pan', 'email', 'phone', 'mobile', 'applicationNo', 'dpId', 'clientId', 'userId']);

const clone = value => JSON.parse(JSON.stringify(value));
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const empty = () => ({
  schemaVersion: 1,
  followAllSaved: false,
  quietHours: {enabled: true, startHour: QUIET_HOURS_IST.startHour, endHour: QUIET_HOURS_IST.endHour},
  subscriptions: {},
  history: []
});

function istHour(at = new Date().toISOString()) {
  if (!validTimestamp(at)) return null;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false
  }).formatToParts(new Date(at));
  const rawHour = Number(parts.find(item => item.type === 'hour')?.value);
  return Number.isSafeInteger(rawHour) ? rawHour % 24 : null;
}

function isQuietHours(at = new Date().toISOString(), quietHours = {enabled: true}) {
  if (!quietHours?.enabled) return false;
  const hour = istHour(at);
  if (hour === null) return false;
  const start = Number.isSafeInteger(quietHours.startHour) ? quietHours.startHour : QUIET_HOURS_IST.startHour;
  const end = Number.isSafeInteger(quietHours.endHour) ? quietHours.endHour : QUIET_HOURS_IST.endHour;
  return start > end ? (hour >= start || hour < end) : (hour >= start && hour < end);
}

function alertPermissionState(win = typeof window !== 'undefined' ? window : globalThis) {
  const NotificationApi = win?.Notification;
  if (!NotificationApi || typeof NotificationApi.requestPermission !== 'function') {
    return {
      supported: false,
      permission: 'unsupported',
      label: 'Browser notifications unavailable in this browser'
    };
  }
  const permission = ['granted', 'denied', 'default'].includes(NotificationApi.permission)
    ? NotificationApi.permission
    : 'default';
  if (permission === 'granted') {
    return {supported: true, permission, label: 'Enabled on this device'};
  }
  if (permission === 'denied') {
    return {supported: true, permission, label: 'Blocked in browser settings'};
  }
  return {supported: true, permission, label: 'Ready to enable on this device'};
}

async function requestAlertPermission(win = typeof window !== 'undefined' ? window : globalThis) {
  const state = alertPermissionState(win);
  if (!state.supported) return state;
  try {
    await win.Notification.requestPermission();
  } catch { /* Permission prompt dismissal or browser block returns current status safely. */ }
  return alertPermissionState(win);
}

function assertNoForbiddenPii(value, path = '$') {
  if (Array.isArray(value)) {
    value.forEach((entry, idx) => assertNoForbiddenPii(entry, `${path}[${idx}]`));
    return;
  }
  if (!isObject(value)) return;
  for (const [key, nested] of Object.entries(value)) {
    if (FORBIDDEN_PII_KEYS.has(key)) throw new Error(`Personal identifier key not permitted: ${key}`);
    assertNoForbiddenPii(nested, `${path}.${key}`);
  }
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
function isPublicHost(hostname) {
  const host = String(hostname || '').trim().toLowerCase();
  return Boolean(host) && host.includes('.') && host !== 'localhost' && !host.endsWith('.local') && !host.endsWith('.internal') && !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) && !host.startsWith('[') && !host.includes(':');
}
function safeHttpsOrNull(value) {
  if (value === null || value === undefined) return true;
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password && !parsed.port && isPublicHost(parsed.hostname);
  } catch {
    return false;
  }
}

function createAlertStore({storage, now = () => new Date().toISOString()} = {}) {
  let state = empty(), warning = null, raw = null, blocked = false;
  const listeners = new Set();

  if (storage === undefined) {
    try { storage = globalThis.window?.localStorage ?? null; } catch { storage = null; }
  }
  if (!storage) {
    warning = 'Storage is unavailable. Alert preferences last only for this session.';
  }

  const stamp = () => {
    const at = now();
    if (!validTimestamp(at)) throw new Error('The current time is invalid.');
    return at;
  };

  function validate(data) {
    if (!isObject(data) || data.schemaVersion !== 1) throw new Error('Invalid alert store version.');
    if (typeof data.followAllSaved !== 'boolean') throw new Error('followAllSaved must be true or false.');
    if (!isObject(data.quietHours) || typeof data.quietHours.enabled !== 'boolean') {
      throw new Error('quietHours must specify enabled.');
    }
    if (!Number.isSafeInteger(data.quietHours.startHour) || data.quietHours.startHour < 0 || data.quietHours.startHour > 23 ||
        !Number.isSafeInteger(data.quietHours.endHour) || data.quietHours.endHour < 0 || data.quietHours.endHour > 23) {
      throw new Error('quietHours boundaries must be valid 24-hour integers.');
    }
    if (!isObject(data.subscriptions) || !Array.isArray(data.history)) {
      throw new Error('Alert store subscriptions and history must be structured.');
    }
    assertNoForbiddenPii(data);
    const at = stamp();
    const subEntries = Object.entries(data.subscriptions);
    if (subEntries.length > MAX_SUBSCRIPTIONS) throw new Error('Too many alert subscriptions.');
    for (const [key, entry] of subEntries) {
      if (UNSAFE_KEYS.has(key) || !isObject(entry) || typeof entry.ipoId !== 'string' || entry.ipoId !== key || !entry.ipoId.trim()) {
        throw new Error('Invalid subscription identifier.');
      }
      if (typeof entry.issuer !== 'string' || !entry.issuer.trim()) {
        throw new Error('Subscription issuer is required.');
      }
      if (!validTimestamp(entry.enabledAt) || Date.parse(entry.enabledAt) > Date.parse(at)) {
        throw new Error('Alert opt-in timestamp cannot be in the future.');
      }
    }
    if (data.history.length > MAX_HISTORY) throw new Error('Too many alert history items.');
    for (const item of data.history) {
      if (!isObject(item) || typeof item.id !== 'string' || typeof item.ipoId !== 'string' || typeof item.issuer !== 'string') {
        throw new Error('Invalid alert history entry.');
      }
      if (item.kind !== 'allotment_published') throw new Error('Unsupported alert history kind.');
      if (!validTimestamp(item.detectedAt) || !validTimestamp(item.recordedAt) ||
          Date.parse(item.detectedAt) > Date.parse(at) || Date.parse(item.recordedAt) > Date.parse(at)) {
        throw new Error('Alert history timestamps cannot be in the future.');
      }
      if (!safeHttpsOrNull(item.url)) throw new Error('Unsafe registrar URL in alert history.');
    }
    if (JSON.stringify(data).length > MAX_SIZE) throw new Error('Alert settings exceed size limit.');
  }

  if (storage) {
    try {
      raw = storage.getItem(ALERTS_KEY);
      if (raw !== null) {
        if (raw.length > MAX_SIZE) throw new Error();
        const parsed = JSON.parse(raw);
        validate(parsed);
        state = parsed;
      }
    } catch {
      blocked = true;
      warning = 'Stored alert settings could not be read or validated. They have been preserved until reset.';
    }
  }

  function publish(next, {recover = false} = {}) {
    validate(next);
    if (blocked && !recover) throw new Error(warning);
    if (storage) {
      try {
        const current = storage.getItem(ALERTS_KEY);
        if (current !== raw && !recover) {
          throw new Error('Alert settings changed in another tab. Reload before editing.');
        }
        const nextRaw = JSON.stringify(next);
        storage.setItem(ALERTS_KEY, nextRaw);
        raw = nextRaw;
      } catch (error) {
        warning = error.message.includes('another tab')
          ? error.message
          : 'Saving alert preferences failed. Free browser storage and retry.';
        throw new Error(warning);
      }
    }
    state = clone(next);
    blocked = false;
    warning = storage ? null : 'Storage is unavailable. Alert preferences last only for this session.';
    for (const listener of listeners) listener(clone(state));
    return clone(state);
  }

  const isSubscribed = ipoId => typeof ipoId === 'string' && !UNSAFE_KEYS.has(ipoId) && Object.hasOwn(state.subscriptions, ipoId) && Boolean(state.subscriptions[ipoId]);
  const shouldAlert = (ipoId, isSaved) => Boolean(isSaved && (state.followAllSaved || isSubscribed(ipoId)));

  function syncFromStorage() {
    if (!storage) return false;
    try {
      const nextRaw = storage.getItem(ALERTS_KEY);
      if (nextRaw === raw) return false;
      raw = nextRaw;
      if (nextRaw === null) { state = empty(); blocked = false; warning = null; }
      else {
        if (nextRaw.length > MAX_SIZE) throw new Error();
        const parsed = JSON.parse(nextRaw);
        validate(parsed);
        state = parsed;
        blocked = false;
        warning = null;
      }
    } catch {
      blocked = true;
      warning = 'Stored alert settings changed externally and could not be validated. They have been preserved until reset.';
    }
    for (const listener of listeners) listener(clone(state));
    return true;
  }

  return {
    getState: () => clone(state),
    getWarning: () => warning,
    isBlocked: () => blocked,
    syncFromStorage,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    isSubscribed,
    shouldAlert,
    setSubscribed(ipoId, enabled, issuer = ipoId) {
      if (typeof ipoId !== 'string' || !ipoId.trim() || UNSAFE_KEYS.has(ipoId)) throw new Error('Issue identifier is required.');
      if (typeof enabled !== 'boolean') throw new Error('Alert opt-in must be true or false.');
      const next = clone(state);
      if (enabled) {
        next.subscriptions[ipoId] = {
          ipoId,
          issuer: String(issuer || ipoId).trim() || ipoId,
          enabledAt: stamp()
        };
      } else {
        delete next.subscriptions[ipoId];
      }
      return publish(next);
    },
    setFollowAllSaved(enabled) {
      if (typeof enabled !== 'boolean') throw new Error('followAllSaved must be true or false.');
      const next = clone(state);
      next.followAllSaved = enabled;
      return publish(next);
    },
    setQuietHours(enabled) {
      if (typeof enabled !== 'boolean') throw new Error('Quiet hours setting must be true or false.');
      const next = clone(state);
      next.quietHours.enabled = enabled;
      return publish(next);
    },
    syncConfirmedAllotments(catalogue, records = [], checkNow) {
      if (blocked) return {state: clone(state), added: []};
      const at = checkNow || stamp();
      const ipos = Array.isArray(catalogue?.ipos) ? catalogue.ipos : [];
      const seen = new Set(state.history.map(item => `${item.ipoId}:${item.detectedAt}`));
      const added = [];
      const next = clone(state);

      for (const record of records) {
        if (!record?.savedAt || !shouldAlert(record.ipoId, true)) continue;
        const issue = ipos.find(ipo => ipo.id === record.ipoId);
        if (!issue) continue;
        const status = allotmentStatus(issue, at);
        if (!status.published || !status.date) continue;
        const dedupeKey = `${issue.id}:${status.date}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        const entry = {
          id: dedupeKey,
          ipoId: issue.id,
          issuer: issue.issuer || issue.id,
          kind: 'allotment_published',
          detectedAt: status.date,
          recordedAt: stamp(),
          url: status.url || null
        };
        added.push(entry);
      }

      if (!added.length) return {state: clone(state), added: []};
      next.history = [...added, ...next.history].slice(0, MAX_HISTORY);
      return {state: publish(next), added: clone(added)};
    },
    clearHistory() {
      const next = clone(state);
      next.history = [];
      return publish(next);
    },
    clear: () => publish(empty(), {recover: true})
  };
}

return {ALERTS_KEY,QUIET_HOURS_IST,istHour,isQuietHours,alertPermissionState,requestAlertPermission,createAlertStore};})();
modules["src/components/records-panel.js"]=(()=>{const {isApplied,allotmentStatus,registrarStatusURL}=modules["src/domain/allotment-status.js"];
const {getLifecycle}=modules["src/domain/lifecycle.js"];
const {alertPermissionState,requestAlertPermission,isQuietHours}=modules["src/storage/alerts.js"];
const el = (tag, text, className) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (className) node.className = className; return node; };
const button = (text, action) => { const node = el('button', text); node.type = 'button'; node.addEventListener('click', action); return node; };
const formatIstDate = iso => new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric'}).format(new Date(iso)) + ' IST';
function createRecordsPanel({store, catalogue, onView = () => {}, alertStore = null, flags = null}) {
  const section = el('section', undefined, 'records-panel');
  section.setAttribute('aria-label', 'My watchlist');
  const title = el('h1', 'My watchlist'), stats = el('div', undefined, 'record-stats'), warning = el('p', undefined, 'record-warning');
  const recoveryBar = el('div', undefined, 'record-recovery-actions'); recoveryBar.hidden = true;
  const alertsSlot = el('div', undefined, 'alerts-preview-slot');
  const alertsEnabled = Boolean(flags?.allotmentAlerts && alertStore);
  alertsSlot.hidden = !alertsEnabled;
  const feedback = el('p', '', 'record-feedback'); feedback.setAttribute('aria-live', 'polite');
  const list = el('div', undefined, 'record-list');
  section.append(title, el('p', 'IPOs you save from the feed appear here. Your watchlist stays in this browser on this device.'), stats, alertsSlot, warning, recoveryBar, feedback, list);
  const downloadJson = (filename, content) => {
    const blob = new Blob([content], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const show = text => { feedback.textContent = text; };
  let historyOpen = false;
  function run(action, success) { try { action(); show(success); } catch (error) { show(error.message); warning.textContent = [store.getWarning(), alertStore?.getWarning()].filter(Boolean).join(' '); } }
  function buildSwitchRow({label, caption, checked, ariaLabel, onToggle}) {
    const row = button(undefined, onToggle);
    row.className = 'alerts-switch-row';
    row.setAttribute('role', 'switch');
    row.setAttribute('aria-checked', String(checked));
    row.setAttribute('aria-label', ariaLabel || label);
    const copy = el('span', undefined, 'alerts-switch-copy');
    copy.append(el('strong', label), el('small', caption));
    const track = el('span', undefined, 'alerts-switch-track');
    track.setAttribute('aria-hidden', 'true');
    track.append(el('span', undefined, 'alerts-switch-thumb'));
    row.append(copy, track);
    return row;
  }
  function renderAlertsPreview(clock) {
    if (!alertsEnabled) {
      alertsSlot.hidden = true;
      alertsSlot.replaceChildren();
      return null;
    }
    alertsSlot.hidden = false;
    const alertState = alertStore.getState();
    const perm = alertPermissionState();
    const quietNow = isQuietHours(clock, alertState.quietHours);
    const panel = el('section', undefined, 'alerts-preview-panel');
    panel.setAttribute('aria-label', 'Allotment alerts preview');

    const head = el('div', undefined, 'alerts-preview-head');
    const titles = el('div', undefined, 'alerts-preview-titles');
    titles.append(el('span', 'Allotment alerts · Preview', 'alerts-eyebrow'));
    const badge = el('p', perm.label, 'alerts-permission-badge');
    badge.dataset.permission = perm.permission;
    titles.append(badge);
    head.append(titles);

    if (perm.supported && perm.permission === 'default') {
      const permBtn = button('Enable alerts', async () => {
        permBtn.disabled = true;
        permBtn.setAttribute('aria-busy', 'true');
        permBtn.textContent = 'Enabling…';
        try {
          const nextPerm = await requestAlertPermission();
          show(nextPerm.permission === 'granted' ? 'Browser notifications enabled on this device.' : nextPerm.label);
        } finally {
          render();
        }
      });
      permBtn.className = 'alerts-permission-btn';
      head.append(permBtn);
    }
    panel.append(head);

    if (!perm.supported || perm.permission === 'denied') {
      const help = perm.permission === 'denied'
        ? 'Notifications are blocked in browser settings. Confirmed allotments still appear below in Alert history.'
        : 'Browser web push is unavailable here. On iOS, add IPO WISE to your Home Screen once server alerts launch.';
      panel.append(el('p', help, 'alerts-helper-copy'));
    }

    const controls = el('div', undefined, 'alerts-preview-controls');
    controls.append(
      buildSwitchRow({
        label: 'All saved IPOs',
        caption: alertState.followAllSaved ? 'Tracking every saved issue' : 'Or opt in per saved IPO below',
        checked: alertState.followAllSaved,
        ariaLabel: 'Notify me for all saved IPOs',
        onToggle: () => run(() => {
          const nextVal = !alertState.followAllSaved;
          alertStore.setFollowAllSaved(nextVal);
          if (nextVal) alertStore.syncConfirmedAllotments(catalogue, store.getState().records, clock);
        }, !alertState.followAllSaved ? 'All saved IPOs will log confirmed allotments.' : 'Switched to per-issue opt-in only.')
      }),
      buildSwitchRow({
        label: 'Quiet hours (23:00–07:00 IST)',
        caption: alertState.quietHours.enabled
          ? (quietNow ? 'Quiet window active now (IST)' : 'Holds overnight cues until morning')
          : 'Immediate overnight alerts enabled',
        checked: alertState.quietHours.enabled,
        ariaLabel: 'Quiet hours between 23:00 and 07:00 IST',
        onToggle: () => run(
          () => alertStore.setQuietHours(!alertState.quietHours.enabled),
          !alertState.quietHours.enabled ? 'Quiet hours (23:00–07:00 IST) enabled.' : 'Immediate overnight alerts enabled.'
        )
      })
    );
    panel.append(controls);
    panel.append(el('p', 'Local opt-in preview saved only on this device. No PAN, phone, or personal details needed; live push begins after worker rollout.', 'alerts-privacy-note'));

    const drawer = el('details', undefined, 'alerts-history-drawer');
    if (historyOpen || alertState.history.length > 0) drawer.open = historyOpen || alertState.history.length > 0;
    drawer.addEventListener('toggle', () => { historyOpen = drawer.open; });
    drawer.append(el('summary', `Alert history (${alertState.history.length})`));

    if (!alertState.history.length) {
      drawer.append(el('p', 'No confirmed allotment events logged yet. Enable Notify me on an IPO below to record confirmed dates and official registrar links here.', 'alerts-history-empty'));
    } else {
      const historyList = el('ul', undefined, 'alerts-history-list');
      for (const item of alertState.history) {
        const li = el('li', undefined, 'alerts-history-item');
        const info = el('div', undefined, 'alerts-history-meta');
        info.append(el('strong', item.issuer), el('span', `Allotment out · ${formatIstDate(item.detectedAt)}`));
        li.append(info);
        const safeAlertUrl = item.url ? registrarStatusURL([{url: item.url}]) : null;
        if (safeAlertUrl) {
          const link = el('a', 'Check allotment ↗');
          link.href = safeAlertUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          li.append(link);
        }
        historyList.append(li);
      }
      const clearBtn = button('Clear history', () => {
        historyOpen = false;
        run(() => alertStore.clearHistory(), 'Alert history cleared on this device.');
      });
      clearBtn.className = 'alerts-clear-history';
      drawer.append(historyList, clearBtn);
    }
    panel.append(drawer);
    alertsSlot.replaceChildren(panel);
    return alertState;
  }
  function render() {
    const state = store.getState(), saved = state.records.filter(record => record.savedAt);
    const appliedRecords = state.records.filter(isApplied);
    const renderClock = catalogue?.mode === 'demo' ? catalogue.referenceAt : new Date().toISOString();
    let allottedCount = 0, pendingCount = 0;
    for (const record of appliedRecords) {
      const issuer = catalogue?.ipos?.find(ipo => ipo.id === record.ipoId);
      if (issuer) {
        const status = allotmentStatus(issuer, renderClock);
        if (status.published) allottedCount++;
        else pendingCount++;
      }
    }
    const analyticsGrid = el('div', undefined, 'tracker-analytics-grid');
    const tileSaved = el('div', undefined, 'analytics-kpi-card');
    tileSaved.innerHTML = `<div class="kpi-top"><span class="kpi-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg></span><span class="kpi-label">Watchlist</span></div><div class="kpi-value">${saved.length}</div><div class="kpi-caption">Saved issues</div>`;
    const tileApplied = el('div', undefined, 'analytics-kpi-card' + (appliedRecords.length > 0 ? ' kpi-highlight' : ''));
    tileApplied.innerHTML = `<div class="kpi-top"><span class="kpi-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg></span><span class="kpi-label">Applications</span></div><div class="kpi-value">${appliedRecords.length}</div><div class="kpi-caption">${appliedRecords.length === 1 ? '1 active bid' : appliedRecords.length + ' active bids'}</div>`;
    const tileAllotment = el('div', undefined, 'analytics-kpi-card');
    tileAllotment.innerHTML = `<div class="kpi-top"><span class="kpi-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg></span><span class="kpi-label">Allotments</span></div><div class="kpi-value">${allottedCount}<span class="kpi-subval">/${appliedRecords.length}</span></div><div class="kpi-caption">${allottedCount > 0 ? allottedCount + ' confirmed' : pendingCount > 0 ? pendingCount + ' waiting' : 'No active bids'}</div>`;
    analyticsGrid.append(tileSaved, tileApplied, tileAllotment);
    const srFallback = el('p', `${saved.length} saved`, 'visually-hidden');
    stats.replaceChildren(analyticsGrid, srFallback);
    const combinedWarning = [store.getWarning(), alertsEnabled ? alertStore.getWarning() : null].filter(Boolean).join(' ');
    warning.textContent = combinedWarning; warning.hidden = !combinedWarning;
    const recordsBlocked = Boolean(store.isBlocked?.());
    const alertsBlocked = Boolean(alertsEnabled && alertStore.isBlocked?.());
    recoveryBar.replaceChildren();
    if (recordsBlocked || alertsBlocked) {
      recoveryBar.hidden = false;
      if (recordsBlocked) {
        const rawRecovery = store.exportRecovery?.();
        if (rawRecovery) {
          const exportBtn = button('Export recovery', () => {
            downloadJson('ipo-wise-recovery.json', rawRecovery);
            show('Recovery file downloaded.');
            exportBtn.textContent = '✓ Exported';
            exportBtn.classList.add('btn-confirmed');
            setTimeout(() => {
              exportBtn.textContent = 'Export recovery';
              exportBtn.classList.remove('btn-confirmed');
            }, 1800);
          });
          recoveryBar.append(exportBtn);
        }
        const resetRecords = button('Reset saved watchlist data', () => {
          run(() => store.clear(), 'Corrupted watchlist data cleared on this device.');
          render();
        });
        resetRecords.className = 'recovery-reset-btn';
        recoveryBar.append(resetRecords);
      }
      if (alertsBlocked) {
        const resetAlerts = button('Reset alert settings', () => {
          run(() => alertStore.clear(), 'Corrupted alert settings reset on this device.');
          render();
        });
        resetAlerts.className = 'recovery-reset-btn';
        recoveryBar.append(resetAlerts);
      }
    } else {
      recoveryBar.hidden = true;
    }
    const alertState = renderAlertsPreview(renderClock);
    list.replaceChildren(el('h2', 'Saved IPOs'));
    if (!saved.length) {
      const emptyBox = el('div', undefined, 'records-empty-box');
      emptyBox.append(el('p', 'No saved IPOs yet. Save an IPO from the feed to see it here.'));
      const browseBtn = button('Browse IPOs', () => document.getElementById('feed-nav')?.click());
      browseBtn.className = 'records-browse-btn';
      emptyBox.append(browseBtn);
      list.append(emptyBox);
    }
    for (const record of saved) {
      const issuer = catalogue.ipos.find(ipo => ipo.id === record.ipoId);
      const card = el('article', undefined, 'record-card');card.dataset.ipoId=record.ipoId; const heading=el('div',undefined,'record-heading');const headingCopy=el('div',undefined,'record-heading-copy');headingCopy.append(el('h3', issuer?.issuer || `Missing issuer: ${record.ipoId}`));if(issuer){const segTag=el('span',issuer.segment==='sme'?'SME':'Mainboard',`segment-chip ${issuer.segment==='sme'?'segment-chip-sme':'segment-chip-mainboard'}`);headingCopy.append(segTag);}heading.append(headingCopy);card.append(heading);
      if (!issuer) card.append(el('p', 'This issuer is absent from the current catalogue. Its saved record is kept in this browser.'));
      const applied=isApplied(record);
      const clock=catalogue?.mode==='demo'?catalogue.referenceAt:new Date().toISOString();
      const isUpcoming=issuer?getLifecycle(issuer,clock).status==='upcoming':false;
      const unappliedLabel=isUpcoming?'Pre Applied?':'Applied?';
      const appliedLabel=isUpcoming?'Pre Applied':'Applied';
      const toggle=button(applied?appliedLabel:unappliedLabel,()=>{run(()=>store.setApplied(record.ipoId,!applied),applied?(isUpcoming?'Pre-applied marker removed.':'Applied marker removed.'):(isUpcoming?'Marked as pre-applied on this device.':'Marked as applied on this device.'));[...list.querySelectorAll('.record-card')].find(c=>c.dataset.ipoId===record.ipoId)?.querySelector('.applied-toggle')?.focus({preventScroll:true});});
      toggle.className='applied-toggle';
      toggle.setAttribute('role','switch');
      toggle.setAttribute('aria-checked',String(applied));
      toggle.setAttribute('aria-label',(isUpcoming?'Pre-applied for ':'Applied for ')+(issuer?.issuer||record.ipoId));
      toggle.title=isUpcoming?'Mark whether you pre-applied; saved only on this device.':'Mark whether you applied; saved only on this device.';
      heading.append(toggle);
      if (alertsEnabled && alertState) {
        const alertRow = el('div', undefined, 'record-alert-row');
        const isExplicit = Boolean(alertState.subscriptions[record.ipoId]);
        const notifyBtn = button(isExplicit ? 'Notify me · On' : 'Notify me', () => {
          run(() => {
            alertStore.setSubscribed(record.ipoId, !isExplicit, issuer?.issuer || record.ipoId);
            if (!isExplicit) alertStore.syncConfirmedAllotments(catalogue, store.getState().records, renderClock);
          }, !isExplicit ? 'Allotment alert enabled for this IPO on this device.' : 'Allotment alert turned off for this IPO.');
          [...list.querySelectorAll('.record-card')].find(c => c.dataset.ipoId === record.ipoId)?.querySelector('.alert-optin-toggle')?.focus({preventScroll: true});
        });
        notifyBtn.className = 'alert-optin-toggle';
        notifyBtn.setAttribute('role', 'switch');
        notifyBtn.setAttribute('aria-checked', String(isExplicit));
        notifyBtn.setAttribute('aria-label', 'Notify me when allotment is out for ' + (issuer?.issuer || record.ipoId));
        alertRow.append(notifyBtn);
        if (alertState.followAllSaved && !isExplicit) {
          alertRow.append(el('span', 'Covered by All saved', 'alert-inherited-note'));
        }
        card.append(alertRow);
      }
      const footer=el('div',undefined,'record-footer');
      if(applied&&issuer){const status=allotmentStatus(issuer,clock);const box=el('div',undefined,'allotment-status');const date=status.date?new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'}).format(new Date(status.date))+' IST':null;if(status.published){box.append(el('strong','Allotment out'));if(status.url){const link=el('a','Check allotment ↗');link.href=status.url;link.target='_blank';link.rel='noopener noreferrer';box.append(link);}else box.append(el('p','Registrar status link unavailable.'));}else box.append(el('strong',date?'Allotment expected · '+date:'Allotment date unavailable'));footer.append(box);}
      const actions = el('div', undefined, 'record-actions');
      if (issuer) actions.append(button('View IPO', () => onView(record.ipoId)));
      actions.append(button(record.savedAt ? 'Remove' : 'Save IPO', () => run(() => store.toggleSaved(record.ipoId), 'Watchlist updated.')));
      actions.lastElementChild.setAttribute('aria-label','Remove '+(issuer?.issuer||record.ipoId)+' from watchlist');footer.append(actions);card.append(footer); list.append(card);
    }
  }
  store.subscribe(render); alertStore?.subscribe(render); render();
  section.refresh=render;return section;
}

return {createRecordsPanel};})();
modules["src/config/feature-flags.js"]=(()=>{const DEFAULT_FEATURE_FLAGS = Object.freeze({
  minimalCards: true,
  bhavcopyInsights: false,
  allotmentAlerts: false
});

function parseBoolFlag(raw) {
  const value = String(raw ?? '').trim().toLowerCase();
  if (['1', 'true', 'on', 'yes'].includes(value)) return true;
  if (['0', 'false', 'off', 'no'].includes(value)) return false;
  return null;
}

function resolveFeatureFlags({ search = '', storage = null, defaults = DEFAULT_FEATURE_FLAGS } = {}) {
  const flags = { ...defaults };

  if (storage && typeof storage.getItem === 'function') {
    try {
      const saved = JSON.parse(storage.getItem('ipo-wise.feature-flags.v1') || 'null');
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        for (const [key, val] of Object.entries(saved)) {
          if (Object.hasOwn(defaults, key) && typeof val === 'boolean') flags[key] = val;
        }
      }
    } catch { /* Ignore unreadable or corrupt persisted flag state. */ }
  }

  try {
    const rawParam = new URLSearchParams(search || '').get('ff');
    if (rawParam) {
      for (const token of rawParam.split(',')) {
        const idx = token.indexOf(':');
        if (idx <= 0) continue;
        const key = token.slice(0, idx).trim();
        if (!Object.hasOwn(defaults, key)) continue;
        const parsed = parseBoolFlag(token.slice(idx + 1));
        if (parsed !== null) flags[key] = parsed;
      }
    }
  } catch { /* Malformed query parameters fall back to defaults. */ }

  return Object.freeze(flags);
}

function applyFeatureFlags(flags, doc = typeof document !== 'undefined' ? document : null) {
  if (!doc?.body) return;
  doc.body.classList.toggle('ff-minimal-cards', Boolean(flags?.minimalCards));
  doc.body.classList.toggle('ff-allotment-alerts', Boolean(flags?.allotmentAlerts));
}

return {DEFAULT_FEATURE_FLAGS,resolveFeatureFlags,applyFeatureFlags};})();
(async()=>{const {attachResearchLayout}=modules["src/components/research-layout.js"];
const {attachPullToRefresh,createSkeletonCards,dedupeById,PTR_COOLDOWN_MS,PTR_MESSAGES}=modules["src/components/pull-to-refresh.js"];
const {openAppWalkthrough}=modules["src/components/app-walkthrough.js"];
const {createConnectedFeed}=modules["src/data/connected-feed.js"];
const {loadEnginePreview,previewStorage}=modules["src/data/engine-preview.js"];
const {matchesStory,matchesSegment,normalizeSegment,formatLiveClock}=modules["src/domain/story-filters.js"];
const {createSocialStore}=modules["src/storage/social.js"];
const {sortFeed}=modules["src/domain/feed-order.js"];
const {attachSearchSuggestions}=modules["src/components/search-suggestions.js"];
const {openShareMenu}=modules["src/components/share-menu.js"];
const {copyText}=modules["src/domain/clipboard.js"];
const {loadCatalogue}=modules["src/data/catalogue.js"];
const {createIPOCard,formatDate}=modules["src/components/ipo-card.js"];
const {getLifecycle}=modules["src/domain/lifecycle.js"];
const {isApplied}=modules["src/domain/allotment-status.js"];
const {createRecordStore}=modules["src/storage/records.js"];
const {createAlertStore}=modules["src/storage/alerts.js"];
const {createRecordsPanel}=modules["src/components/records-panel.js"];
const {toast}=modules["src/components/toaster.js"];
const {resolveFeatureFlags,applyFeatureFlags}=modules["src/config/feature-flags.js"];
const flags=resolveFeatureFlags({search:location.search});
applyFeatureFlags(flags);
document.documentElement.classList.toggle('user-view',new URL(location.href).searchParams.get('view')!=='review');
const $=selector=>document.querySelector(selector);
const liveClockEl=$('#live-clock');
const updateClock=()=>{if(!liveClockEl||document.hidden||!liveClockEl.parentElement?.getClientRects().length)return;liveClockEl.textContent=formatLiveClock();liveClockEl.dateTime=new Date().toISOString();};
updateClock();setInterval(updateClock,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateClock();});
const status=$('#status');const finder=$('#discovery-dialog');let finderTrigger=null;
function closeFinder(){if(finder.open)finder.close();}
try {
 const requested='live';
 const mode=['demo','curated','preview','live'].includes(requested)?requested:(requested==='worst'||new URL(location.href).searchParams.get('data')==='worst')?'worst':(requested==='one'||new URL(location.href).searchParams.get('data')==='one')?'one':location.protocol==='file:'?'demo':'live';
 const SCHEMA_CACHE_KEY='ipo-wise.records-schema.v1';
 let isolatedStorage=null;
 if(['preview','live'].includes(mode)){try{isolatedStorage=previewStorage(window.localStorage);}catch{isolatedStorage=null;}}
 const connected=mode==='live'?createConnectedFeed({storage:isolatedStorage}):null;
 const readSchema=async()=>{
  try{
   const response=await Promise.race([fetch('./schemas/user-records.schema.json?v=65e439295aac14540838c78d7171988086bea5ebcb855f8ab83ae681d0131dfe',{cache:'default'}),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Schema request timed out.')),15000))]);
   if(!response.ok)throw new Error('Personal record schema could not load.');
   const parsed=await response.json();
   try{isolatedStorage?.setItem(SCHEMA_CACHE_KEY,JSON.stringify(parsed));}catch{}
   return parsed;
  }catch(error){
   try{const cached=isolatedStorage?.getItem(SCHEMA_CACHE_KEY);if(cached)return JSON.parse(cached);}catch{}
   throw error;
  }
 };
 const NETWORK_TIMEOUT_MS=2000;
 const readCachedSchema=()=>{try{const raw=isolatedStorage?.getItem(SCHEMA_CACHE_KEY);return raw?JSON.parse(raw):null;}catch{return null;}};
 const renderSkeletons=(count=2)=>{const list=$('#catalogue');if(!list)return;list.setAttribute('aria-busy','true');list.replaceChildren(createSkeletonCards(count,document));};
 const cachedInitial=connected?.readCached()||null;
 const cachedSchema=readCachedSchema();
 let timedOutToCache=false;
 if(connected&&!cachedInitial)renderSkeletons();
 const loadLive=Promise.all([connected?connected.poll():Promise.resolve(null),readSchema()]);
 let initial,schema;
 if(connected){
  const timeout=new Promise(resolve=>setTimeout(()=>resolve({__timedOut:true}),NETWORK_TIMEOUT_MS));
  const settled=await Promise.race([loadLive,timeout]);
  if(settled?.__timedOut){
   if(cachedInitial&&cachedSchema){
    timedOutToCache=true;
    initial=cachedInitial;
    schema=cachedSchema;
   }else{
    $('#catalogue')?.setAttribute('aria-busy','false');
    $('#catalogue')?.replaceChildren();
    throw new Error('Network request timed out after 2 seconds.');
   }
  }else{
   [initial,schema]=settled;
  }
 }else{
  [initial,schema]=await loadLive;
 }
 if(connected&&!initial.catalogue)throw Error(initial.message);
 if($('#catalogue-mode')) {
  if(!$('#catalogue-mode').querySelector(`option[value="${mode}"]`)){
    const opt=document.createElement('option');opt.value=mode;opt.textContent=mode==='worst'?'Worst-case stress test':mode==='one'?'Single item test':mode;$('#catalogue-mode').append(opt);
  }
  $('#catalogue-mode').value=mode;
  $('#catalogue-mode').onchange=()=>{const url=new URL(location.href);url.searchParams.set('catalogue',$('#catalogue-mode').value);url.hash='';location.href=url.href;};
 }$('#engine-preview-notice').hidden=!['preview','live'].includes(mode);const preview=mode==='preview'?await loadEnginePreview():null;const catalogue=initial?.catalogue||(preview?preview.catalogue:await loadCatalogue(mode));catalogue.ipos=dedupeById(catalogue.ipos);const store=createRecordStore({schema,catalogue,...(['preview','live'].includes(mode)?{storage:isolatedStorage}:{})});const alertStore=flags.allotmentAlerts?createAlertStore(['preview','live'].includes(mode)?{storage:isolatedStorage}:{}):null;const clock=()=>catalogue.mode==='demo'?catalogue.referenceAt:new Date().toISOString();
 if(catalogue.mode==='demo')$('#reference-clock').textContent=`Fixed demo clock: ${formatDate(catalogue.referenceAt)} · Catalogue updated ${formatDate(catalogue.updatedAt)}`;else{$('#dataset-badge').textContent='HISTORICAL REFERENCE';$('#dataset-description').textContent=catalogue.datasetLabel||'2024 IPOs · No live market data';$('#reference-clock').textContent=`Sources reflect historical observations · Source review ${new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'}).format(new Date(catalogue.reviewedAt||catalogue.updatedAt))} · Historical figures are not current fundamentals · Lifecycle uses current IST time`;}
 let researchLayout;const cards=new Map();const feed=$('#feed-section'),records=$('#records-section');const announce=(message,type='info')=>{status.textContent=message;if(type==='error'||type==='warning')toast.error(message);};let storyFilter='all';let isSkeletonRefresh=false;let activeSegment=normalizeSegment(new URL(location.href).searchParams.get('segment'));const social=createSocialStore(isolatedStorage);
 function updateSegmentOutline(){const bar=document.querySelector('.section-heading.segment-tabs-bar'),svg=bar?.querySelector('.segment-tabs-outline'),fillPath=svg?.querySelector('.segment-outline-fill'),strokePath=svg?.querySelector('.segment-outline-stroke'),tab=bar?.querySelector('.segment-tab[aria-selected="true"]');if(!bar||!svg||!fillPath||!strokePath||!tab)return;const W=bar.clientWidth,H=bar.clientHeight;if(W<=0||H<=0||tab.offsetWidth<=0)return;const br=bar.getBoundingClientRect(),tr=tab.getBoundingClientRect();const tLeft=tab.offsetParent===bar?tab.offsetLeft:tr.left-br.left,tTop=tab.offsetParent===bar?tab.offsetTop:tr.top-br.top,tW=tab.offsetParent===bar?tab.offsetWidth:tr.width;const x0=Math.round(tLeft)+0.5,x1=Math.round(tLeft+tW)-0.5,yt=Math.max(0.5,Math.round(tTop)+0.5),yb=H-0.5,R=Math.max(6,Math.min(17,Math.floor((yb-yt)/2),Math.floor(x0-1),Math.floor((x1-x0)/2-1)));const yEarTop=yb-R,yDomeBot=yt+R;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);const arch=`A ${R} ${R} 0 0 0 ${x0} ${yEarTop} L ${x0} ${yDomeBot} A ${R} ${R} 0 0 1 ${x0+R} ${yt} L ${x1-R} ${yt} A ${R} ${R} 0 0 1 ${x1} ${yDomeBot} L ${x1} ${yEarTop} A ${R} ${R} 0 0 0 ${x1+R} ${yb}`;strokePath.setAttribute('d',`M 0 ${yb} L ${x0-R} ${yb} ${arch} L ${W} ${yb}`);fillPath.setAttribute('d',`M ${x0-R} ${H} L ${x0-R} ${yb} ${arch} L ${x1+R} ${H} Z`);}
 function syncSegmentTabs(){document.body.dataset.segmentTheme=activeSegment;document.querySelectorAll('[data-segment]').forEach(tab=>{const sel=tab.dataset.segment===activeSegment;tab.setAttribute('aria-selected',String(sel));tab.tabIndex=sel?0:-1;if(sel)$('#segment-tabpanel')?.setAttribute('aria-labelledby',tab.id);});document.querySelectorAll('[data-finder-segment]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.finderSegment===activeSegment)));const heading=$('#feed-heading'),issuesHeading=$('#feed-issues-heading');if(heading)heading.textContent=activeSegment==='sme'?'SME feed':'Mainboard feed';if(issuesHeading)issuesHeading.textContent=activeSegment==='sme'?'SME issues':'Mainboard issues';updateSegmentOutline();}
 function setSegment(nextSegment,{openFeed=false}={}){activeSegment=normalizeSegment(nextSegment);syncSegmentTabs();if(openFeed){navigate('feed');$('#main')?.scrollTo({top:0,behavior:'instant'});}filter();}
 function navigate(view){if(view==='records'){suggestions.close();closeFinder();}feed.hidden=view!=='feed';records.hidden=view!=='records';$('#feed-nav').setAttribute('aria-pressed',String(view==='feed'));$('#records-nav').setAttribute('aria-pressed',String(view==='records'));researchLayout?.refresh();if(view==='feed')requestAnimationFrame(updateSegmentOutline);}
 function viewIPO(id){const issue=catalogue.ipos.find(i=>i.id===id);if(issue)activeSegment=normalizeSegment(issue.segment);syncSegmentTabs();storyFilter='all';navigate('feed');$('#search').value='';$('#lifecycle-filter').value='all';filter();researchLayout?.select(id);const card=cards.get(id);if(card){card.scrollIntoView({behavior:'smooth',block:'start'});card.querySelector('h3').tabIndex=-1;card.querySelector('h3').focus({preventScroll:true});}else announce('This issue is not present in the current catalogue.');}
 async function share(id){const ipo=catalogue.ipos.find(issue=>issue.id===id);if(!ipo)return;const url=new URL(location.href);url.search=(mode==='live'?'?view=user':'?catalogue='+encodeURIComponent(mode)+'&view=user')+'&segment='+normalizeSegment(ipo.segment);url.hash='ipo='+encodeURIComponent(id);const shareDate=date=>date?new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'}).format(new Date(date))+' IST':'Unavailable';const lines=[ipo.priceBand?`Price band: ₹${ipo.priceBand.min}–₹${ipo.priceBand.max}`:'Price band unavailable',`Lot size: ${ipo.lotSize??'Unavailable'} shares`,`Opens: ${shareDate(ipo.timeline.opensAt)}`,`Closes: ${shareDate(ipo.timeline.closesAt)}`,`Allotment: ${shareDate(ipo.timeline.allotmentPublishedAt||ipo.timeline.allotmentExpectedAt)}${ipo.timeline.allotmentPublishedAt?' · published':' · expected'}`];const text=[`${ipo.issuer} · IPO WISE`,ipo.isDemo?'Fictional demo':ipo.sector||(ipo.segment==='sme'?'SME IPO':'Mainboard IPO'),...lines,'Take a closer look at the business, key figures and offer documents.'].join('\n');openShareMenu({title:ipo.issuer+' · IPO WISE',text,url:url.href,card:{issuer:ipo.issuer,sector:ipo.sector,lines,element:cards.get(id).querySelector('article')}},`${ipo.issuer} · Explore the offer and business on IPO WISE.`);}

 function openComments(id){const trigger=document.activeElement;const ipo=catalogue.ipos.find(issue=>issue.id===id);const dialog=document.createElement('dialog');dialog.className='comments-dialog';dialog.setAttribute('aria-labelledby','comments-title');const title=document.createElement('h2');title.id='comments-title';title.textContent=ipo.issuer+' · Your comments';const info=document.createElement('p');info.textContent='Personal comments, saved only in this browser on this device.';const list=document.createElement('div');list.className='personal-comments';const render=()=>{list.replaceChildren();const comments=social.get(id).comments;if(!comments.length){const empty=document.createElement('p');empty.textContent='What stood out in the research?';list.append(empty);}for(const comment of comments){const entry=document.createElement('article');const text=document.createElement('p');text.textContent=comment.text;const time=document.createElement('small');time.textContent=formatDate(comment.at);entry.append(text,time);list.append(entry);}};const label=document.createElement('label');label.textContent='Your comment';const input=document.createElement('textarea');input.maxLength=1000;input.placeholder='Add your take…';input.setAttribute('aria-label','Your comment');label.append(input);const feedback=document.createElement('p');feedback.setAttribute('role','status');const add=document.createElement('button');add.textContent='Add comment';add.type='button';add.onclick=()=>{try{const state=social.addComment(id,input.value);cards.get(id).setSocial(state);input.value='';render();feedback.textContent=social.getWarning()||'Comment saved on this device.';toast.success('Comment saved on this device');}catch(error){feedback.textContent=error.message;toast.error(error.message);}};const close=document.createElement('button');close.textContent='Close';close.type='button';close.onclick=()=>dialog.close();dialog.append(title,info,list,label,feedback,add,close);document.body.append(dialog);render();dialog.addEventListener('close',()=>{dialog.remove();trigger?.focus({preventScroll:true});});dialog.showModal();input.focus();}
 const ipoSnapshots=new Map();
 const pulseTrackerNav=()=>{const btn=$('#records-nav');if(!btn)return;btn.classList.remove('tracker-glow-pulse');void btn.offsetWidth;btn.classList.add('tracker-glow-pulse');setTimeout(()=>btn.classList.remove('tracker-glow-pulse'),1850);};
 function buildCard(ipo,evidenceOn){
  const card=createIPOCard(ipo,{now:clock(),onSave:id=>{try{const wasSaved=store.isSaved(id);store.toggleSaved(id);const issue=catalogue.ipos.find(i=>i.id===id);const name=issue?issue.issuer:'Issue';if(!wasSaved){toast.saved('Saved to Watchlist',{description:'View in My tracker below',action:{label:'Open →',onClick:()=>$('#records-nav').click()}});pulseTrackerNav();}else toast.removed('Removed from watchlist',{description:name});}catch(error){refreshSaved();announce(error.message,'error');}},onApply:id=>{try{const rec=store.getState().records.find(r=>r.ipoId===id);const currentApplied=rec?isApplied(rec):false;store.setApplied(id,!currentApplied);refreshSaved();const issue=catalogue.ipos.find(i=>i.id===id);const isUpcoming=issue?getLifecycle(issue,clock()).status==='upcoming':false;const msg=!currentApplied?(isUpcoming?'Marked as pre-applied on this device.':'Marked as applied on this device.'):(isUpcoming?'Pre-applied marker removed.':'Applied marker removed.');announce(msg);if(!currentApplied){toast.applied(!isUpcoming?'Marked Applied':'Marked Pre-applied',{description:'Check My tracker when allotment is out',action:{label:'My Tracker →',onClick:()=>$('#records-nav').click()}});pulseTrackerNav();}else toast.info('Applied marker removed',{description:issue?.issuer});}catch(error){announce(error.message,'error');}},onShare:share,onComment:openComments,currentPreview:catalogue.previewScope==='current',minimalCards:flags.minimalCards,onLike:id=>{try{const state=social.toggleLike(id);cards.get(id)?.setSocial(state);const issue=catalogue.ipos.find(i=>i.id===id);if(state.liked)toast.liked('Liked issue',{description:issue?.issuer});else toast.info('Like removed',{description:issue?.issuer});announce(social.getWarning()||(state.liked?'Liked on this device.':'Like removed.'));}catch(error){announce(error.message,'error');}}});
  card.setSocial(social.get(ipo.id));
  if(evidenceOn)card.setEvidence(true);
  return card;
 }
 function renderCards(){for(const card of cards.values())card.destroy?.();cards.clear();ipoSnapshots.clear();const frag=document.createDocumentFragment();const evidenceOn=document.body.classList.contains('evidence-mode');for(const ipo of catalogue.ipos){const card=buildCard(ipo,evidenceOn);cards.set(ipo.id,card);ipoSnapshots.set(ipo.id,JSON.stringify(ipo));frag.append(card);}$('#catalogue').setAttribute('aria-busy','false');$('#catalogue').replaceChildren(frag);}
 function updateCards(nextIpos){
  const listEl=$('#catalogue'),evidenceOn=document.body.classList.contains('evidence-mode'),nextIds=new Set(nextIpos.map(i=>i.id));
  for(const [id,card] of cards){if(!nextIds.has(id)){card.destroy?.();card.remove();cards.delete(id);ipoSnapshots.delete(id);}}
  for(const ipo of nextIpos){
   const snap=JSON.stringify(ipo),prev=cards.get(ipo.id);
   if(prev&&ipoSnapshots.get(ipo.id)===snap){prev.updateLifecycle(clock());continue;}
   const nextCard=buildCard(ipo,evidenceOn);
   ipoSnapshots.set(ipo.id,snap);cards.set(ipo.id,nextCard);
   if(prev){prev.destroy?.();prev.replaceWith(nextCard);}else listEl.append(nextCard);
  }
 }
 renderCards();
 function updateStoryRing(buttonId,count){const btn=document.getElementById(buttonId);if(!btn)return;const ring=btn.querySelector('.story-ring');if(!ring)return;btn.dataset.count=String(count);let svg=ring.querySelector('.story-ring-svg');if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','story-ring-svg');svg.setAttribute('viewBox','0 0 54 54');svg.setAttribute('aria-hidden','true');const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');circle.setAttribute('class','story-ring-circle');circle.setAttribute('cx','27');circle.setAttribute('cy','27');circle.setAttribute('r','24.5');circle.setAttribute('fill','none');circle.setAttribute('stroke-width','2.5');circle.setAttribute('stroke-linecap','round');svg.appendChild(circle);ring.prepend(svg);}const circle=svg.querySelector('.story-ring-circle');if(!circle)return;const C=2*Math.PI*24.5;if(count<=0){circle.setAttribute('stroke','url(#ig-story-muted)');circle.setAttribute('stroke-dasharray','none');circle.setAttribute('stroke-dashoffset','0');circle.setAttribute('stroke-opacity','0.6');}else if(count===1){circle.setAttribute('stroke','url(#ig-story-gradient)');circle.setAttribute('stroke-dasharray','none');circle.setAttribute('stroke-dashoffset','0');circle.setAttribute('stroke-opacity','1');}else{circle.setAttribute('stroke','url(#ig-story-gradient)');circle.setAttribute('stroke-opacity','1');const gap=8;const dash=Math.max(6,(C/count)-gap);circle.setAttribute('stroke-dasharray',`${dash.toFixed(2)} ${gap.toFixed(2)}`);circle.setAttribute('stroke-dashoffset',`${(-(gap/2)).toFixed(2)}`);}}
 function updateAllStoryRings(scopedIpos=catalogue.ipos.filter(i=>matchesSegment(i,activeSegment))){const now=clock();updateStoryRing('story-walkthrough',1);updateStoryRing('story-all',scopedIpos.length);updateStoryRing('story-closing',scopedIpos.filter(i=>matchesStory(i,'closing',now)).length);updateStoryRing('story-upcoming',scopedIpos.filter(i=>matchesStory(i,'upcoming',now)).length);updateStoryRing('story-open',scopedIpos.filter(i=>matchesStory(i,'open',now)).length);updateStoryRing('story-allotment',scopedIpos.filter(i=>matchesStory(i,'allotment',now)).length);updateStoryRing('story-listing',scopedIpos.filter(i=>matchesStory(i,'listing',now)).length);}
 const PAGE_SIZE=30;let visibleLimit=PAGE_SIZE;const showMoreBtn=document.createElement('button');showMoreBtn.type='button';showMoreBtn.className='feed-show-more';showMoreBtn.hidden=true;$('#catalogue').after(showMoreBtn);
 showMoreBtn.onclick=()=>{visibleLimit+=PAGE_SIZE;filter({keepLimit:true});};
 function filter({keepLimit=false}={}){if(isSkeletonRefresh)return;if(!keepLimit)visibleLimit=PAGE_SIZE;const ordered=sortFeed(catalogue.ipos,clock());if(ordered.some((ipo,i)=>$('#catalogue').children[i]!==cards.get(ipo.id)))for(const ipo of ordered)$('#catalogue').append(cards.get(ipo.id));const query=$('#search').value.trim().toLocaleLowerCase();const stage=$('#lifecycle-filter').value;const segmentIpos=catalogue.ipos.filter(i=>matchesSegment(i,activeSegment));let count=0,shown=0;for(const ipo of ordered){const card=cards.get(ipo.id);const match=matchesSegment(ipo,activeSegment)&&ipo.issuer.toLocaleLowerCase().includes(query)&&(stage==='all'||card.dataset.lifecycle===stage)&&matchesStory(ipo,storyFilter,clock());if(match)count++;const show=match&&shown<visibleLimit;if(show)shown++;card.hidden=!show;}showMoreBtn.hidden=shown>=count;if(!showMoreBtn.hidden)showMoreBtn.textContent=`Show more IPOs (${count-shown} more)`;document.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.stage===stage)));syncSegmentTabs();$('#count').textContent=`${count} of ${segmentIpos.length} issues`;$('#empty').hidden=count!==0;const emptyMsg=$('#empty-message'),emptyActions=$('#empty-actions');if(emptyMsg)emptyMsg.textContent=catalogue.previewScope==='current'?`No matching ${activeSegment==='sme'?'SME':'Mainboard'} IPOs in the available source coverage. Other sources or event dates are unverified; this does not establish that no IPOs exist.`:`No matching ${activeSegment==='sme'?'SME':'Mainboard'} IPOs in this catalogue.`;if(emptyActions){emptyActions.replaceChildren();if(count===0){if(query||stage!=='all'||storyFilter!=='all'){const resetBtn=document.createElement('button');resetBtn.type='button';resetBtn.id='empty-reset';resetBtn.textContent='Reset filters';resetBtn.onclick=()=>resetFeed();emptyActions.append(resetBtn);}const otherSeg=activeSegment==='sme'?'mainboard':'sme';if(catalogue.ipos.some(i=>matchesSegment(i,otherSeg))){const switchBtn=document.createElement('button');switchBtn.type='button';switchBtn.textContent=otherSeg==='sme'?'Switch to SME':'Switch to Mainboard';switchBtn.onclick=()=>setSegment(otherSeg,{openFeed:true});emptyActions.append(switchBtn);}}}$('#finder-results').textContent=`Show ${count} ${count===1?'IPO':'IPOs'}`;document.querySelectorAll('.story:not(#story-walkthrough)').forEach(button=>button.setAttribute('aria-pressed',String(button.id===({closing:'story-closing',allotment:'story-allotment',listing:'story-listing'}[storyFilter]||(stage==='open'?'story-open':stage==='upcoming'?'story-upcoming':'story-all')))));suggestions?.update(segmentIpos);researchLayout?.refresh();updateAllStoryRings(segmentIpos);}
 function refreshSaved(){const records=store.getState().records;for(const [id,card]of cards){const rec=records.find(r=>r.ipoId===id);card.setSaved(store.isSaved(id),rec?isApplied(rec):false);}syncAllotmentAlerts(false);const warning=store.getWarning();$('#storage-warning').hidden=!warning;$('#storage-warning').textContent=warning||'';}
 function syncAllotmentAlerts(notifyNew=false){if(!alertStore)return;try{const {added}=alertStore.syncConfirmedAllotments(catalogue,store.getState().records,clock());if(notifyNew&&added.length){toast.info(added.length===1?`Allotment out: ${added[0].issuer}`:`${added.length} allotments published`,{description:'Official registrar link logged in My tracker',action:{label:'My Tracker →',onClick:()=>$('#records-nav').click()}});}}catch{/* Alert history warning is displayed inside My tracker. */}}
 syncAllotmentAlerts(false);
 const recordsPanel=createRecordsPanel({store,catalogue,onView:viewIPO,alertStore,flags});records.append(recordsPanel);store.subscribe(refreshSaved);
 const suggestions=attachSearchSuggestions($('#search'),catalogue.ipos,{onChange:filter,onSelect:ipo=>{viewIPO(ipo.id);$('#search').value=ipo.issuer;filter();closeFinder();}});
 refreshSaved();filter();$('#lifecycle-filter').addEventListener('change',filter);$('#reset').onclick=()=>{suggestions.close();$('#search').value='';$('#lifecycle-filter').value='all';filter();};$('#feed-nav').onclick=()=>navigate('feed');$('#records-nav').onclick=()=>navigate('records');$('#evidence-toggle').onclick=()=>{const viewport=$('#main').getBoundingClientRect();const anchor=[...cards.values()].find(card=>!card.hidden&&card.getBoundingClientRect().bottom>viewport.top&&card.getBoundingClientRect().top<viewport.bottom);const anchorTop=anchor?.getBoundingClientRect().top;const enabled=$('#evidence-toggle').getAttribute('aria-pressed')!=='true';$('#evidence-toggle').setAttribute('aria-pressed',String(enabled));document.body.classList.toggle('evidence-mode',enabled);$('#evidence-state').textContent=enabled?'Evidence on':'Show sources';$('#evidence-toggle').setAttribute('aria-label',enabled?'Hide evidence view':'Show facts, risks and sources');for(const card of cards.values())card.setEvidence(enabled);if(anchor)$('#main').scrollBy(0,anchor.getBoundingClientRect().top-anchorTop);announce(enabled?'Evidence view enabled. Sources, facts and editorial analysis are labelled on each issue.':'Standard view enabled.');};
 function deepLink(){const match=location.hash.match(/^#ipo=(.+)$/);if(match){try{viewIPO(decodeURIComponent(match[1]));}catch{announce('This issue link is invalid.');}}}window.addEventListener('hashchange',deepLink);if(preview)$('#engine-preview-notice').textContent=preview.message;announce((preview?(preview.previewLoaded?'Engine snapshot loaded: '+catalogue.ipos.length+(catalogue.previewScope==='current'?' current IPOs from available sources.':' historical IPOs.'):'Preview unavailable; historical catalogue loaded.'):null)||`${catalogue.mode==='demo'?'Demo catalogue':'Historical reference'} ready. Swipe research or choose a slide dot.`);
 const haptic=ms=>{if(typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate(ms);}catch{}};
 $('#share-nav').onclick=()=>{haptic(8);const url=new URL(location.href);url.hash='';url.search='?catalogue='+mode+'&view=user';openShareMenu({title:'Share IPO WISE',text:'Before the buzz, check the evidence.\n\nI thought you’d like IPO WISE: swipe through IPO dates, key figures and sourced risks, then save interesting companies to your watchlist.\n\n'+(catalogue.mode==='demo'?'This link opens a fictional product demo.':mode==='live'?'This link opens connected official-source IPO discovery with partial research coverage.':'This link opens historical IPO research, not current market data.')+'\nInformational research; not investment advice.',url:url.href},'Before the buzz, check the evidence. Explore IPO research with IPO WISE.');};const main=$('#main');researchLayout=attachResearchLayout(main);deepLink();const showFeed=()=>{navigate('feed');main.scrollTo({top:0,behavior:'smooth'});};const resetFeed=()=>{haptic(8);storyFilter='all';$('#reset').click();showFeed();};$('#story-closing').onclick=()=>{haptic(8);storyFilter='closing';$('#search').value='';$('#lifecycle-filter').value='all';filter();showFeed();announce('Showing IPOs closing today in IST.');};$('#story-upcoming').onclick=()=>{haptic(8);storyFilter='all';$('#search').value='';$('#lifecycle-filter').value='upcoming';filter();showFeed();announce('Showing upcoming IPOs from available source coverage.');};$('#story-open').onclick=()=>{haptic(8);storyFilter='all';$('#search').value='';$('#lifecycle-filter').value='open';filter();showFeed();announce('Showing open IPOs from available source coverage.');};const eventStory=kind=>{haptic(8);storyFilter=kind;$('#search').value='';$('#lifecycle-filter').value='all';filter();showFeed();announce(kind==='allotment'?'Showing recent confirmed allotments awaiting listing.':'Showing IPOs scheduled or confirmed to list today or tomorrow in IST.');};$('#story-allotment').onclick=()=>eventStory('allotment');$('#story-listing').onclick=()=>eventStory('listing');$('#story-all').onclick=resetFeed;$('#story-walkthrough').onclick=()=>{haptic(8);openAppWalkthrough();};const tapStory=btn=>{btn.classList.remove('story-tapped');void btn.offsetWidth;btn.classList.add('story-tapped');clearTimeout(btn._tapTimer);btn._tapTimer=setTimeout(()=>btn.classList.remove('story-tapped'),260);};document.querySelectorAll('.story').forEach(btn=>btn.addEventListener('click',()=>tapStory(btn)));const openFinder=()=>{haptic(8);finderTrigger=document.activeElement;storyFilter='all';navigate('feed');filter();finder.showModal();$('#search').focus();};$('#search-nav').onclick=openFinder;$('#finder-open').onclick=openFinder;document.querySelectorAll('[data-segment]').forEach(tab=>{tab.addEventListener('click',()=>{haptic(8);setSegment(tab.dataset.segment,{openFeed:true});});tab.addEventListener('keydown',e=>{const tabs=[...document.querySelectorAll('.segment-tabs-list [role="tab"]')];const idx=tabs.indexOf(tab);let nextIdx=-1;if(e.key==='ArrowRight')nextIdx=(idx+1)%tabs.length;else if(e.key==='ArrowLeft')nextIdx=(idx-1+tabs.length)%tabs.length;else if(e.key==='Home')nextIdx=0;else if(e.key==='End')nextIdx=tabs.length-1;if(nextIdx>=0){e.preventDefault();tabs[nextIdx].focus();setSegment(tabs[nextIdx].dataset.segment,{openFeed:true});}});});document.querySelectorAll('[data-finder-segment]').forEach(btn=>btn.addEventListener('click',()=>{haptic(6);setSegment(btn.dataset.finderSegment);}));syncSegmentTabs();if(typeof ResizeObserver==='function'){const bar=document.querySelector('.section-heading.segment-tabs-bar');if(bar)new ResizeObserver(updateSegmentOutline).observe(bar);}requestAnimationFrame(updateSegmentOutline);const returnToFeed=()=>{suggestions.close();storyFilter='all';$('#search').value='';$('#lifecycle-filter').value='all';filter();closeFinder();showFeed();};$('#finder-close').onclick=returnToFeed;$('#finder-back').onclick=returnToFeed;document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{haptic(6);$('#lifecycle-filter').value=b.dataset.stage;$('#lifecycle-filter').dispatchEvent(new Event('change',{bubbles:true}));});finder.addEventListener('click',e=>{if(e.target===finder){const r=finder.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)returnToFeed();}});finder.addEventListener('cancel',e=>{e.preventDefault();returnToFeed();});$('#finder-results').onclick=()=>{closeFinder();showFeed();};finder.addEventListener('close',()=>{suggestions.close();if(finderTrigger?.isConnected)finderTrigger.focus({preventScroll:true});});$('#feed-nav').addEventListener('click',()=>{haptic(8);main.scrollTo({top:0,behavior:'smooth'});});$('#records-nav').addEventListener('click',()=>{haptic(8);main.scrollTop=0;});$('#reset').addEventListener('click',()=>{storyFilter='all';filter();});$('#lifecycle-filter').addEventListener('change',()=>{storyFilter='all';filter();});
 function initDevBreakToggle(currentMode){
  if(!['localhost','127.0.0.1'].includes(location.hostname)&&!location.search.includes('data='))return;
  const toggle=document.createElement('nav');toggle.className='dev-break-toggle';toggle.setAttribute('aria-label','Dev Data Fixture');
  const states=[{id:'demo',label:'Demo'},{id:'curated',label:'Curated'},{id:'worst',label:'Worst case'},{id:'one',label:'One'}];
  for(const s of states){
    const btn=document.createElement('button');btn.type='button';btn.textContent=s.label;btn.setAttribute('aria-pressed',String(currentMode===s.id));
    btn.onclick=()=>{const url=new URL(location.href);if(s.id==='demo'||s.id==='curated'){url.searchParams.delete('data');url.searchParams.set('catalogue',s.id);}else{url.searchParams.set('data',s.id);url.searchParams.set('catalogue',s.id);}location.href=url.href;};
    toggle.append(btn);
  }
  document.body.append(toggle);
 }
 initDevBreakToggle(mode);
 let refreshInFlight=null,backoffMs=60000,pollTimer=0,lastNetworkCheckAt=connected&&!timedOutToCache?Date.now():0;
 const describeConnection=connected?result=>{$('#engine-preview-notice').textContent=result.message;$('#dataset-badge').textContent=result.state==='stale'?'CONNECTED · STALE':'CONNECTED FEED';$('#dataset-description').textContent='Official-source discovery · Partial research coverage';$('#reference-clock').textContent=result.message;for(const card of cards.values())card.setFreshness(result.health,clock());}:null;
 const clearStatusWarning=()=>{if(status.classList.contains('warning')){status.classList.remove('warning');status.setAttribute('role','status');status.textContent='';}};
 function schedulePoll(){if(!connected)return;clearTimeout(pollTimer);pollTimer=setTimeout(()=>{if(!document.hidden&&!finder.open&&!document.querySelector('dialog[open],.walkthrough-coach'))refreshFeed();else schedulePoll();},backoffMs);}
 async function runFeedRefresh({showSkeletons=false}={}){
  if(refreshInFlight)return showSkeletons?{status:'busy'}:refreshInFlight;
  if(showSkeletons&&lastNetworkCheckAt>0&&Date.now()-lastNetworkCheckAt<PTR_COOLDOWN_MS){
   return {status:'unchanged',message:PTR_MESSAGES.unchanged};
  }
  const listEl=$('#catalogue'),emptyEl=$('#empty');
  const prevSnapshot=JSON.stringify(catalogue.ipos);
  let savedNodes=null,prevEmptyHidden=true,prevShowMoreHidden=true;
  if(showSkeletons){
   isSkeletonRefresh=true;
   savedNodes=[...listEl.children];
   prevEmptyHidden=emptyEl.hidden;
   prevShowMoreHidden=showMoreBtn.hidden;
   emptyEl.hidden=true;
   showMoreBtn.hidden=true;
   const visibleCount=savedNodes.filter(node=>!node.hidden).length;
   renderSkeletons(Math.max(1,Math.min(3,visibleCount||2)));
  }
  const restorePrevious=()=>{
   isSkeletonRefresh=false;
   if(savedNodes){
    listEl.setAttribute('aria-busy','false');
    listEl.replaceChildren(...savedNodes);
    emptyEl.hidden=prevEmptyHidden;
    showMoreBtn.hidden=prevShowMoreHidden;
   }
  };
  const applyUpdated=(nextCatalogue,preserveScrollAnchor)=>{
   const anchor=preserveScrollAnchor?[...cards.values()].find(card=>!card.hidden&&card.getBoundingClientRect().bottom>$('#main').getBoundingClientRect().top):null;
   const anchorId=anchor?.id,top=anchor?.getBoundingClientRect().top;
   const deduped=dedupeById(nextCatalogue.ipos);
   Object.assign(catalogue,nextCatalogue,{ipos:deduped});
   isSkeletonRefresh=false;
   listEl.setAttribute('aria-busy','false');
   if(showSkeletons){
    renderCards();
   }else{
    updateCards(catalogue.ipos);
   }
   suggestions.update(catalogue.ipos);
   syncAllotmentAlerts(true);
   recordsPanel.refresh();
   refreshSaved();
   filter({keepLimit:true});
   const replacement=anchorId&&document.getElementById(anchorId);
   if(replacement)$('#main').scrollBy(0,replacement.getBoundingClientRect().top-top);
  };
  const task=(async()=>{
   const startedAt=Date.now();
   const settleMinDelay=async()=>{if(showSkeletons){const rem=280-(Date.now()-startedAt);if(rem>0)await new Promise(r=>setTimeout(r,rem));}};
   try{
    if(connected){
     const result=await connected.poll();
     await settleMinDelay();
     if(result?.error||result?.state==='unavailable'||!result?.catalogue){
      restorePrevious();
      backoffMs=Math.min(300000,backoffMs*2);
      if(result)describeConnection(result);
      return {status:'error',message:PTR_MESSAGES.error};
     }
     backoffMs=60000;
     lastNetworkCheckAt=Date.now();
     const nextDeduped=dedupeById(result.catalogue.ipos);
     const hasChanged=Boolean(result.changed)||JSON.stringify(nextDeduped)!==prevSnapshot;
     clearStatusWarning();
     if(hasChanged){
      applyUpdated({...result.catalogue,ipos:nextDeduped},!showSkeletons);
      describeConnection(result);
      announce('Connected feed updated: '+catalogue.ipos.length+' IPOs.');
      return {status:'updated',message:PTR_MESSAGES.updated};
     }
     restorePrevious();
     describeConnection(result);
     for(const card of cards.values())card.updateLifecycle(clock());
     if(showSkeletons)filter({keepLimit:true});
     return {status:'unchanged',message:PTR_MESSAGES.unchanged};
    }
    if(mode==='preview'){
     const nextPreview=await loadEnginePreview();
     await settleMinDelay();
     if(!nextPreview?.previewLoaded||!nextPreview.catalogue){
      restorePrevious();
      return {status:'error',message:PTR_MESSAGES.error};
     }
     const nextDeduped=dedupeById(nextPreview.catalogue.ipos);
     lastNetworkCheckAt=Date.now();
     if(JSON.stringify(nextDeduped)!==prevSnapshot){
      applyUpdated({...nextPreview.catalogue,ipos:nextDeduped},!showSkeletons);
      $('#engine-preview-notice').textContent=nextPreview.message;
      return {status:'updated',message:PTR_MESSAGES.updated};
     }
     restorePrevious();
     return {status:'unchanged',message:PTR_MESSAGES.unchanged};
    }
    const nextCatalogue=await loadCatalogue(mode);
    await settleMinDelay();
    const nextDeduped=dedupeById(nextCatalogue.ipos);
    lastNetworkCheckAt=Date.now();
    if(JSON.stringify(nextDeduped)!==prevSnapshot){
     applyUpdated({...nextCatalogue,ipos:nextDeduped},!showSkeletons);
     return {status:'updated',message:PTR_MESSAGES.updated};
    }
    restorePrevious();
    return {status:'unchanged',message:PTR_MESSAGES.unchanged};
   }catch{
    await settleMinDelay();
    restorePrevious();
    if(connected)backoffMs=Math.min(300000,backoffMs*2);
    return {status:'error',message:PTR_MESSAGES.error};
   }finally{
    isSkeletonRefresh=false;
    refreshInFlight=null;
    schedulePoll();
   }
  })();
  refreshInFlight=task;
  return task;
 }
 async function refreshFeed(){return runFeedRefresh({showSkeletons:false});}
 if(connected){
  describeConnection(initial);
  if(timedOutToCache){
   status.textContent=initial.message;
   status.setAttribute('role','alert');
   status.classList.add('warning');
   toast.error('Network is slow · Showing cached data');
  }else{
   announce('Connected feed loaded: '+catalogue.ipos.length+' IPOs from available official sources.');
  }
  schedulePoll();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!finder.open&&!document.querySelector('dialog[open],.walkthrough-coach'))refreshFeed();});
 }
 attachPullToRefresh({
  scrollContainer:main,
  surface:$('#segment-tabpanel'),
  list:$('#catalogue'),
  emptyEl:$('#empty'),
  feedSection:feed,
  isBlocked:()=>finder.open||Boolean(document.querySelector('dialog[open],.walkthrough-coach')),
  onRefresh:()=>runFeedRefresh({showSkeletons:true})
 });
 window.addEventListener('storage',e=>{
  if(!e.key||e.key.endsWith('ipo-radar.records.v1'))store.syncFromStorage?.();
  if(!e.key||e.key.endsWith('ipo-wise.alerts.v1'))alertStore?.syncFromStorage?.();
  if(!e.key||e.key.endsWith('ipo-radar.personal-social.v1')){social.syncFromStorage?.();for(const [id,card] of cards)card.setSocial(social.get(id));}
 });
 if(catalogue.mode!=='demo')setInterval(()=>{if(document.hidden||isSkeletonRefresh)return;for(const card of cards.values())card.updateLifecycle(clock());if(!finder.open)filter({keepLimit:true});},60000);
} catch(error) {$('#catalogue')?.setAttribute('aria-busy','false');$('#catalogue')?.replaceChildren();status.textContent="Couldn't load the latest IPO feed. Check your connection and try again.";status.setAttribute('role','alert');status.classList.add('warning');const retry=document.createElement('button');retry.type='button';retry.className='feed-retry-btn';retry.textContent='Retry feed connection';retry.onclick=()=>{retry.disabled=true;retry.textContent='Retrying…';location.reload();};status.append(' ',retry);}
})();