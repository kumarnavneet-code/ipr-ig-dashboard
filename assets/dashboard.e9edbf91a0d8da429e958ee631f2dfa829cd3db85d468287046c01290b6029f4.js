const modules={};
modules["src/components/research-layout.js"]=(()=>{// One shared catalogue: compact landscape selection, original portrait carousel.
function attachResearchLayout(main){
 const media=matchMedia('(min-width: 560px) and (orientation: landscape) and (pointer: fine)');
 const feed=main.querySelector('#feed-section'),catalogue=main.querySelector('#catalogue');
 const picker=document.createElement('aside');picker.id='landscape-ipo-picker';picker.setAttribute('aria-label','Choose an IPO');
 const label=document.createElement('p');label.className='picker-label';label.textContent='Choose an IPO';
 const names=document.createElement('ul');picker.append(label,names);feed.insertBefore(picker,catalogue);
 let selected=null,signature='',anchor=null,changing=false,frame=0,width=innerWidth,height=innerHeight;
 try{if(location.hash.startsWith('#ipo='))selected=decodeURIComponent(location.hash.slice(5));}catch{}
 const allCards=()=>[...catalogue.querySelectorAll('.ipo-card')];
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
 const panel=document.createElement('section');panel.className='walkthrough-coach';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','App walkthrough');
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
  {title:'Applied for this issue?',text:'Once saved, tap “Applied?” to record your application on this device. It activates milestone tracking and monitors allotment.',hint:'Only mark if you applied. It turns into a verified badge on the card.',label:'Mark Applied',prepare:()=>{feed();if(saveButton()?.getAttribute('aria-pressed')!=='true')saveButton()?.click();if(applyButton())applyButton().hidden=false;},target:()=>applyButton(),activate:()=>{if(target&&!target.classList.contains('applied-active'))target.click();advance();},listen:true},
  {title:'Your saved IPOs live here',text:'My tracker brings your saved companies together. “View IPO” takes you back to the full card.',hint:'Your saved issues and application status stay on this device.',label:'Next: check the sources',prepare:()=>{$('#records-nav').click();},target:()=>$('.record-card')||$('#records-nav')},
  {title:'Already applied through your broker?',text:'Switch on Applied for that IPO. When allotment is published, use Check allotment to open its registrar’s status page.',hint:'Only mark Applied if you really applied. This does not submit an application.',label:'Next: check the sources',prepare:()=>{$('#records-nav').click();},target:()=>$('.applied-toggle')||$('#records-nav')},
  {title:'Look beyond the numbers',text:'Facts & risks shows the sources and research limitations. Tap the highlighted switch to take a look.',hint:'Missing information is labelled. An expected date is not a confirmed result.',label:'Show facts & risks',prepare:feed,target:()=>$('#evidence-toggle'),activate:()=>{if(target?.getAttribute('aria-pressed')!=='true')target?.click();advance();},listen:true},
  {title:'You’re ready. Find a company?',text:'Tap Search, type a few letters, then pick a company from the suggestions. The circles above the feed help you filter IPOs by stage.',hint:'Your watchlist stays on this device. Replay this tour from App tour anytime.',label:'Try Search',prepare:feed,target:()=>$('#search-nav'),activate:()=>{close(false);$('#search-nav').click();}}
 ];
 function advance(){if(index<steps.length-1){index++;render();}else close();}
 back.onclick=()=>{index--;render();};skip.onclick=advance;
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
  back.hidden=index===0;skip.hidden=index===0;skip.textContent=index===steps.length-1?'Finish':'Skip';
  action.textContent=index>0&&!target?'Continue':alreadySaved?'Continue':alreadyApplied?'Continue':s.label;
  action.onclick=()=>{if(s.activate&&target)s.activate();else advance();};
  if(s.listen&&target){const handler=()=>queueMicrotask(()=>{if(closed||steps[index]!==s)return;if(s.title==='Look beyond the numbers'){removeAction();target=firstCard()?.querySelector('.research-sources summary');target?.scrollIntoView({block:'center',behavior:'instant'});title.textContent='See where the figures come from';text.textContent='Tap Sources & observation dates to see the evidence behind this IPO. You can also open the company and offer documents here.';hint.textContent='Take a look, then continue when you’re ready.';action.textContent='Next: find a company';action.onclick=advance;position();title.focus({preventScroll:true});}else advance();});target.addEventListener('click',handler);removeAction=()=>target?.removeEventListener('click',handler);}else removeAction=()=>{};
  // A single primary action avoids accidental double advances from the highlighted control.
  if(index===steps.length-1&&target){const searchTarget=target;const finish=()=>close(false);searchTarget.addEventListener('click',finish,true);removeAction=()=>searchTarget.removeEventListener('click',finish,true);}
  if(s.listen&&target)action.onclick=()=>{if(alreadySaved||alreadyApplied)advance();else target.click();};
  position();title.focus({preventScroll:true});requestAnimationFrame(position);
 }
 function onKey(e){if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){
  const controls=[...(target?.matches('button,a,input')?[target]:[]),...panel.querySelectorAll('button')].filter(n=>!n.hidden&&!n.disabled);
  const at=controls.indexOf(document.activeElement);e.preventDefault();controls[at<0?(e.shiftKey?controls.length-1:0):(at+(e.shiftKey?-1:1)+controls.length)%controls.length]?.focus();
 }}
 function close(restore=true){if(closed)return;closed=true;removeAction();root.remove();document.removeEventListener('keydown',onKey,true);window.removeEventListener('resize',position);document.removeEventListener('scroll',position,true);
  if(($('#evidence-toggle').getAttribute('aria-pressed')==='true')!==evidenceWasOn)$('#evidence-toggle').click();
  if(originalStory)document.getElementById(originalStory)?.click();
  $('#search').value=savedQuery;$('#lifecycle-filter').value=savedStage;$('#search').dispatchEvent(new Event('input',{bubbles:true}));
  // Reset all cards in the feed back to slide 0 (The issue at a glance)
  document.querySelectorAll('#catalogue > li').forEach(card=>{
    if(typeof card.resetSlide==='function')card.resetSlide();
    const dots=card.querySelectorAll('.carousel-dots button');
    if(dots&&dots[0])dots[0].click();
    const slider=card.querySelector('.carousel');
    if(slider)slider.scrollTo({left:0,behavior:'instant'});
  });
  // End on feed showing the 0th card at the top
  $('#feed-nav').click();
  $('#main').scrollTo({top:0,behavior:'instant'});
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
  try { const url = new URL(value); return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password; }
  catch { return false; }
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
function createManifestClient(base,schema,{fetcher=fetch,cryptoProvider=globalThis.crypto,onValidated=()=>{},environment='production'}={}) {
 if(!['production','preview'].includes(environment))throw Error('Invalid client environment');
 const root=new URL(base);if(!['http:','https:'].includes(root.protocol)||root.search||root.hash||!root.pathname.endsWith('/'))throw Error('Invalid feed base');
 let current=null;
 async function bounded(url,cacheMode='no-store'){const response=await fetcher(url,{cache:cacheMode,signal:AbortSignal.timeout(15000)});if(!response.ok||!response.body)throw Error('Feed unavailable');const reader=response.body.getReader();const chunks=[];let count=0;try{for(;;){const item=await reader.read();if(item.done)break;count+=item.value.byteLength;if(count>20*1024*1024)throw Error('Feed exceeds budget');chunks.push(item.value);}}catch(error){await reader.cancel();throw error;}const bytes=new Uint8Array(count);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}return bytes;}
 async function poll(){try{
  const manifest=JSON.parse(new TextDecoder().decode(await bounded(new URL('current.json',root))));
  if(manifest.schemaVersion!==1||manifest.environment!==environment||!/^[a-f0-9]{64}$/.test(manifest.version))throw Error('Unaccepted feed manifest');
  if(current?.manifest.version===manifest.version)return {state:'unchanged',current};
  const bytes=await bounded(new URL('versions/'+manifest.version+'/catalogue.json',root),'force-cache');
  const digest=cryptoProvider?.subtle?.digest?[...new Uint8Array(await cryptoProvider.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join(''):fallbackSha256(bytes);if(digest!==manifest.version)throw Error('Feed checksum mismatch');
  const catalogue=JSON.parse(new TextDecoder().decode(bytes));const errors=validateCatalogue(catalogue,schema);if(errors.length)throw Error(errors.join('; '));
  if(catalogue.mode!==(environment==='preview'?'preview':'curated'))throw Error('Feed environment mismatch');
  if(catalogue.updatedAt!==manifest.updatedAt||Date.parse(catalogue.updatedAt)>Date.now())throw Error('Invalid feed clock');
  if(current&&Date.parse(catalogue.updatedAt)<Date.parse(current.catalogue.updatedAt))throw Error('Older feed requires explicit rollback');
  await onValidated(catalogue);current={manifest,catalogue};return {state:'updated',current};
 }catch(error){return {state:current?'stale':'unavailable',current,error:error.message};}}
 return {poll,getCurrent:()=>current};
}

return {createManifestClient};})();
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
modules["src/data/connected-feed.js"]=(()=>{const {createManifestClient}=modules["src/data/manifest-client.js"];
const {collectionOverdue}=modules["src/domain/data-freshness.js"];

// The current collector publishes partial discovery in the preview contract.
// Connection does not promote that data to fully accepted production research.
function createConnectedFeed({fetcher=fetch,cryptoProvider=globalThis.crypto,base=new URL('../../data/engine-preview/',new URL("src/data/connected-feed.js",document.baseURI).href),now=()=>Date.now()}={}) {
 let client=null, pending=null;
 async function loadClient() {
  const response=await fetcher(new URL('../../schemas/catalogue.schema.json',new URL("src/data/connected-feed.js",document.baseURI).href),{cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Feed schema unavailable');
  return createManifestClient(base,await response.json(),{environment:'preview',fetcher,cryptoProvider,onValidated:catalogue=>{
   if(catalogue.previewScope!=='current')throw Error('Current official discovery required; historical extraction is not a live feed');
  }});
 }
 async function readHealth() {
  try{const response=await fetcher(new URL('health.json',base),{cache:'no-store',signal:AbortSignal.timeout(10000)});if(response.ok){const raw=await response.text();if(raw.length>100000)throw Error('Health receipt exceeds budget');const parsed=JSON.parse(raw);if(parsed.schemaVersion===1&&parsed.policy==='SCAN-001'&&Number.isFinite(Date.parse(parsed.generatedAt))&&Date.parse(parsed.generatedAt)<=now()+60000)return parsed;}}catch{}
  return null;
 }
 async function read() {
  if(!client)client=await loadClient();
  let [result,health]=await Promise.all([client.poll(),readHealth()]);
  // Refresh cached schema once if server rolled out an additive schema field while this tab stayed open.
  if(result.error&&/unexpected property/i.test(result.error)){
   try{const reloaded=await loadClient();const retry=await reloaded.poll();if(retry.current?.catalogue){client=reloaded;result=retry;}}catch{}
  }
  const catalogue=result.current?.catalogue;
  const stale=!!catalogue&&(collectionOverdue(health,now())||!health&&now()-Date.parse(catalogue.updatedAt)>86400000);
  const checked=catalogue?new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(catalogue.updatedAt)):null;
  const state=result.error?(catalogue?'stale':'unavailable'):stale?'stale':result.state;
  return {...result,state,changed:result.state==='updated',catalogue,health,message:catalogue?
   `Connected official-source feed · Information last changed ${checked} IST. ${result.error?'Refresh failed; retaining last valid data. ':stale?(health?'Collection is overdue; retaining last valid data. ':'Source snapshot is over 24 hours old; retaining last valid data. '):''}Checking for updates every minute. Source timestamps and collection checks are shown separately; coverage remains partial.`:
   'Connected feed unavailable. No historical or fictional data has been substituted. '+(result.error||'')};
 }
 return {poll(){if(!pending)pending=read().catch(error=>({state:client?.getCurrent()?'stale':'unavailable',catalogue:client?.getCurrent()?.catalogue,message:'Connected feed refresh failed. '+error.message})).finally(()=>{pending=null;});return pending;}};
}

return {createConnectedFeed};})();
modules["src/data/catalogue.js"]=(()=>{const {validateCatalogue}=modules["src/domain/validation.js"];
async function loadCatalogue(mode = 'demo', fetcher = fetch) {
  if (!['demo', 'curated', 'worst', 'one'].includes(mode)) throw new Error('Choose a supported catalogue mode.');
  const read = async path => {
    const response = await fetcher(new URL(path, new URL("src/data/catalogue.js",document.baseURI).href));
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
modules["src/data/engine-preview.js"]=(()=>{const {createManifestClient}=modules["src/data/manifest-client.js"];
const {loadCatalogue}=modules["src/data/catalogue.js"];
async function loadEnginePreview({fetcher=fetch,cryptoProvider=globalThis.crypto,base=new URL('../../data/engine-preview/',new URL("src/data/engine-preview.js",document.baseURI).href)}={}){
 try{
  const response=await fetcher(new URL('../../schemas/catalogue.schema.json',new URL("src/data/engine-preview.js",document.baseURI).href));if(!response.ok)throw Error('Schema unavailable');
  const client=createManifestClient(base,await response.json(),{environment:'preview',fetcher,cryptoProvider});
  const result=await client.poll();if(!result.current)throw Error(result.error);
  const catalogue=result.current.catalogue;
  if(catalogue.previewScope==='current'&&Date.now()-Date.parse(catalogue.updatedAt)>86400000)throw Error('Current discovery snapshot is older than 24 hours');
  const checked=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(catalogue.updatedAt));
  return {catalogue,previewLoaded:true,message:catalogue.previewScope==='current'?catalogue.datasetLabel+' · Checked '+checked+' IST. '+catalogue.coverageNote+' Preview saves are separate.':'Engine preview · Historical extraction · Partial coverage · Automatic refresh off. Preview saves are separate.'};
 }catch(error){return {catalogue:await loadCatalogue('curated',fetcher),previewLoaded:false,message:'Engine preview unavailable; showing the existing historical catalogue. '+error.message};}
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
 const valid=value=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([id,item])=>id.length<150&&item&&typeof item.liked==='boolean'&&Array.isArray(item.comments)&&item.comments.length<=100&&item.comments.every(c=>typeof c.text==='string'&&c.text.length>0&&c.text.length<=1000&&Number.isFinite(Date.parse(c.at))));
 try{raw=storage?.getItem(KEY)||null;if(raw){const parsed=JSON.parse(raw);if(raw.length>500000||!valid(parsed))throw new Error();state=parsed;}}catch{blocked=true;warning='Personal reactions could not be read. Existing data is preserved.';}
 const get=id=>JSON.parse(JSON.stringify(state[id]||{liked:false,comments:[]}));
 function update(id,change){if(blocked)throw new Error(warning);const next={...state,[id]:change(get(id))};const encoded=JSON.stringify(next);if(encoded.length>500000)throw new Error('Personal reactions storage is full.');if(storage){if(storage.getItem(KEY)!==raw)throw new Error('Reactions changed in another tab. Reload before editing.');storage.setItem(KEY,encoded);raw=encoded;}else warning='Browser storage is unavailable; reactions last for this session.';state=next;return get(id);}
 return {get,getWarning:()=>warning,toggleLike:id=>update(id,item=>({...item,liked:!item.liked})),addComment(id,text){text=text.trim();if(!text||text.length>1000)throw new Error('Write a comment of 1–1,000 characters.');return update(id,item=>{if(item.comments.length>=100)throw new Error('This IPO has reached the 100 personal-comment limit.');return {...item,comments:[...item.comments,{text,at:new Date().toISOString()}]};});}};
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
  input.parentElement.append(list);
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
modules["src/vendor/dom-capture.js"]=(()=>{/*!
 * html2canvas 1.4.1 <https://html2canvas.hertzen.com>
 * Copyright (c) 2022 Niklas von Hertzen <https://hertzen.com>
 * Released under MIT License
 */
!function(A,e){"object"==typeof exports&&"undefined"!=typeof module?module.exports=e():"function"==typeof define&&define.amd?define(e):(A="undefined"!=typeof globalThis?globalThis:A||self).html2canvas=e()}(this,function(){"use strict";
/*! *****************************************************************************
    Copyright (c) Microsoft Corporation.

    Permission to use, copy, modify, and/or distribute this software for any
    purpose with or without fee is hereby granted.

    THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
    REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
    AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
    INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
    LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
    OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
    PERFORMANCE OF THIS SOFTWARE.
    ***************************************************************************** */var r=function(A,e){return(r=Object.setPrototypeOf||{__proto__:[]}instanceof Array&&function(A,e){A.__proto__=e}||function(A,e){for(var t in e)Object.prototype.hasOwnProperty.call(e,t)&&(A[t]=e[t])})(A,e)};function A(A,e){if("function"!=typeof e&&null!==e)throw new TypeError("Class extends value "+String(e)+" is not a constructor or null");function t(){this.constructor=A}r(A,e),A.prototype=null===e?Object.create(e):(t.prototype=e.prototype,new t)}var h=function(){return(h=Object.assign||function(A){for(var e,t=1,r=arguments.length;t<r;t++)for(var B in e=arguments[t])Object.prototype.hasOwnProperty.call(e,B)&&(A[B]=e[B]);return A}).apply(this,arguments)};function a(A,s,o,i){return new(o=o||Promise)(function(t,e){function r(A){try{n(i.next(A))}catch(A){e(A)}}function B(A){try{n(i.throw(A))}catch(A){e(A)}}function n(A){var e;A.done?t(A.value):((e=A.value)instanceof o?e:new o(function(A){A(e)})).then(r,B)}n((i=i.apply(A,s||[])).next())})}function H(t,r){var B,n,s,o={label:0,sent:function(){if(1&s[0])throw s[1];return s[1]},trys:[],ops:[]},A={next:e(0),throw:e(1),return:e(2)};return"function"==typeof Symbol&&(A[Symbol.iterator]=function(){return this}),A;function e(e){return function(A){return function(e){if(B)throw new TypeError("Generator is already executing.");for(;o;)try{if(B=1,n&&(s=2&e[0]?n.return:e[0]?n.throw||((s=n.return)&&s.call(n),0):n.next)&&!(s=s.call(n,e[1])).done)return s;switch(n=0,(e=s?[2&e[0],s.value]:e)[0]){case 0:case 1:s=e;break;case 4:return o.label++,{value:e[1],done:!1};case 5:o.label++,n=e[1],e=[0];continue;case 7:e=o.ops.pop(),o.trys.pop();continue;default:if(!(s=0<(s=o.trys).length&&s[s.length-1])&&(6===e[0]||2===e[0])){o=0;continue}if(3===e[0]&&(!s||e[1]>s[0]&&e[1]<s[3])){o.label=e[1];break}if(6===e[0]&&o.label<s[1]){o.label=s[1],s=e;break}if(s&&o.label<s[2]){o.label=s[2],o.ops.push(e);break}s[2]&&o.ops.pop(),o.trys.pop();continue}e=r.call(t,o)}catch(A){e=[6,A],n=0}finally{B=s=0}if(5&e[0])throw e[1];return{value:e[0]?e[1]:void 0,done:!0}}([e,A])}}}function t(A,e,t){if(t||2===arguments.length)for(var r,B=0,n=e.length;B<n;B++)!r&&B in e||((r=r||Array.prototype.slice.call(e,0,B))[B]=e[B]);return A.concat(r||e)}var d=(B.prototype.add=function(A,e,t,r){return new B(this.left+A,this.top+e,this.width+t,this.height+r)},B.fromClientRect=function(A,e){return new B(e.left+A.windowBounds.left,e.top+A.windowBounds.top,e.width,e.height)},B.fromDOMRectList=function(A,e){e=Array.from(e).find(function(A){return 0!==A.width});return e?new B(e.left+A.windowBounds.left,e.top+A.windowBounds.top,e.width,e.height):B.EMPTY},B.EMPTY=new B(0,0,0,0),B);function B(A,e,t,r){this.left=A,this.top=e,this.width=t,this.height=r}for(var f=function(A,e){return d.fromClientRect(A,e.getBoundingClientRect())},Q=function(A){for(var e=[],t=0,r=A.length;t<r;){var B,n=A.charCodeAt(t++);55296<=n&&n<=56319&&t<r?56320==(64512&(B=A.charCodeAt(t++)))?e.push(((1023&n)<<10)+(1023&B)+65536):(e.push(n),t--):e.push(n)}return e},g=function(){for(var A=[],e=0;e<arguments.length;e++)A[e]=arguments[e];if(String.fromCodePoint)return String.fromCodePoint.apply(String,A);var t=A.length;if(!t)return"";for(var r=[],B=-1,n="";++B<t;){var s=A[B];s<=65535?r.push(s):(s-=65536,r.push(55296+(s>>10),s%1024+56320)),(B+1===t||16384<r.length)&&(n+=String.fromCharCode.apply(String,r),r.length=0)}return n},e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",n="undefined"==typeof Uint8Array?[]:new Uint8Array(256),s=0;s<e.length;s++)n[e.charCodeAt(s)]=s;for(var o="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",c="undefined"==typeof Uint8Array?[]:new Uint8Array(256),i=0;i<o.length;i++)c[o.charCodeAt(i)]=i;function w(A,e,t){return A.slice?A.slice(e,t):new Uint16Array(Array.prototype.slice.call(A,e,t))}var U=(l.prototype.get=function(A){var e;if(0<=A){if(A<55296||56319<A&&A<=65535)return e=this.index[A>>5],this.data[e=(e<<2)+(31&A)];if(A<=65535)return e=this.index[2048+(A-55296>>5)],this.data[e=(e<<2)+(31&A)];if(A<this.highStart)return e=this.index[e=2080+(A>>11)],e=this.index[e+=A>>5&63],this.data[e=(e<<2)+(31&A)];if(A<=1114111)return this.data[this.highValueIndex]}return this.errorValue},l);function l(A,e,t,r,B,n){this.initialValue=A,this.errorValue=e,this.highStart=t,this.highValueIndex=r,this.index=B,this.data=n}for(var C="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",u="undefined"==typeof Uint8Array?[]:new Uint8Array(256),F=0;F<C.length;F++)u[C.charCodeAt(F)]=F;function p(A,e,t,r){var B=r[t];if(Array.isArray(A)?-1!==A.indexOf(B):A===B)for(var n=t;n<=r.length;){if((o=r[++n])===e)return 1;if(o!==D)break}if(B===D)for(n=t;0<n;){var s=r[--n];if(Array.isArray(A)?-1!==A.indexOf(s):A===s)for(var o,i=t;i<=r.length;){if((o=r[++i])===e)return 1;if(o!==D)break}if(s!==D)break}}function E(A,e){for(var t=A;0<=t;){var r=e[t];if(r!==D)return r;t--}return 0}function I(t,A){var e=(B=function(A,r){void 0===r&&(r="strict");var B=[],n=[],s=[];return A.forEach(function(A,e){var t=rA.get(A);if(50<t?(s.push(!0),t-=50):s.push(!1),-1!==["normal","auto","loose"].indexOf(r)&&-1!==[8208,8211,12316,12448].indexOf(A))return n.push(e),B.push(16);if(4!==t&&11!==t)return n.push(e),31===t?B.push("strict"===r?O:q):t===AA||29===t?B.push(J):43===t?131072<=A&&A<=196605||196608<=A&&A<=262141?B.push(q):B.push(J):void B.push(t);if(0===e)return n.push(e),B.push(J);t=B[e-1];return-1===iA.indexOf(t)?(n.push(n[e-1]),B.push(t)):(n.push(e),B.push(J))}),[n,B,s]}(t,(A=A||{lineBreak:"normal",wordBreak:"normal"}).lineBreak))[0],r=B[1],B=B[2];return[e,r="break-all"===A.wordBreak||"break-word"===A.wordBreak?r.map(function(A){return-1!==[R,J,AA].indexOf(A)?q:A}):r,"keep-all"===A.wordBreak?B.map(function(A,e){return A&&19968<=t[e]&&t[e]<=40959}):void 0]}var y,K,m,L,b,D=10,v=13,x=15,M=17,S=18,T=19,G=20,O=21,V=22,k=24,R=25,N=26,P=27,X=28,J=30,Y=32,W=33,Z=34,_=35,q=37,j=38,z=39,$=40,AA=42,eA=[9001,65288],tA="×",rA=(m=function(A){var e,t,r,B,n=.75*A.length,s=A.length,o=0;"="===A[A.length-1]&&(n--,"="===A[A.length-2]&&n--);for(var n=new("undefined"!=typeof ArrayBuffer&&"undefined"!=typeof Uint8Array&&void 0!==Uint8Array.prototype.slice?ArrayBuffer:Array)(n),i=Array.isArray(n)?n:new Uint8Array(n),Q=0;Q<s;Q+=4)e=c[A.charCodeAt(Q)],t=c[A.charCodeAt(Q+1)],r=c[A.charCodeAt(Q+2)],B=c[A.charCodeAt(Q+3)],i[o++]=e<<2|t>>4,i[o++]=(15&t)<<4|r>>2,i[o++]=(3&r)<<6|63&B;return n}(y="KwAAAAAAAAAACA4AUD0AADAgAAACAAAAAAAIABAAGABAAEgAUABYAGAAaABgAGgAYgBqAF8AZwBgAGgAcQB5AHUAfQCFAI0AlQCdAKIAqgCyALoAYABoAGAAaABgAGgAwgDKAGAAaADGAM4A0wDbAOEA6QDxAPkAAQEJAQ8BFwF1AH0AHAEkASwBNAE6AUIBQQFJAVEBWQFhAWgBcAF4ATAAgAGGAY4BlQGXAZ8BpwGvAbUBvQHFAc0B0wHbAeMB6wHxAfkBAQIJAvEBEQIZAiECKQIxAjgCQAJGAk4CVgJeAmQCbAJ0AnwCgQKJApECmQKgAqgCsAK4ArwCxAIwAMwC0wLbAjAA4wLrAvMC+AIAAwcDDwMwABcDHQMlAy0DNQN1AD0DQQNJA0kDSQNRA1EDVwNZA1kDdQB1AGEDdQBpA20DdQN1AHsDdQCBA4kDkQN1AHUAmQOhA3UAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AKYDrgN1AHUAtgO+A8YDzgPWAxcD3gPjA+sD8wN1AHUA+wMDBAkEdQANBBUEHQQlBCoEFwMyBDgEYABABBcDSARQBFgEYARoBDAAcAQzAXgEgASIBJAEdQCXBHUAnwSnBK4EtgS6BMIEyAR1AHUAdQB1AHUAdQCVANAEYABgAGAAYABgAGAAYABgANgEYADcBOQEYADsBPQE/AQEBQwFFAUcBSQFLAU0BWQEPAVEBUsFUwVbBWAAYgVgAGoFcgV6BYIFigWRBWAAmQWfBaYFYABgAGAAYABgAKoFYACxBbAFuQW6BcEFwQXHBcEFwQXPBdMF2wXjBeoF8gX6BQIGCgYSBhoGIgYqBjIGOgZgAD4GRgZMBmAAUwZaBmAAYABgAGAAYABgAGAAYABgAGAAYABgAGIGYABpBnAGYABgAGAAYABgAGAAYABgAGAAYAB4Bn8GhQZgAGAAYAB1AHcDFQSLBmAAYABgAJMGdQA9A3UAmwajBqsGqwaVALMGuwbDBjAAywbSBtIG1QbSBtIG0gbSBtIG0gbdBuMG6wbzBvsGAwcLBxMHAwcbByMHJwcsBywHMQcsB9IGOAdAB0gHTgfSBkgHVgfSBtIG0gbSBtIG0gbSBtIG0gbSBiwHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAdgAGAALAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAdbB2MHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsB2kH0gZwB64EdQB1AHUAdQB1AHUAdQB1AHUHfQdgAIUHjQd1AHUAlQedB2AAYAClB6sHYACzB7YHvgfGB3UAzgfWBzMB3gfmB1EB7gf1B/0HlQENAQUIDQh1ABUIHQglCBcDLQg1CD0IRQhNCEEDUwh1AHUAdQBbCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIcAh3CHoIMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwAIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIgggwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAALAcsBywHLAcsBywHLAcsBywHLAcsB4oILAcsB44I0gaWCJ4Ipgh1AHUAqgiyCHUAdQB1AHUAdQB1AHUAdQB1AHUAtwh8AXUAvwh1AMUIyQjRCNkI4AjoCHUAdQB1AO4I9gj+CAYJDgkTCS0HGwkjCYIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiAAIAAAAFAAYABgAGIAXwBgAHEAdQBFAJUAogCyAKAAYABgAEIA4ABGANMA4QDxAMEBDwE1AFwBLAE6AQEBUQF4QkhCmEKoQrhCgAHIQsAB0MLAAcABwAHAAeDC6ABoAHDCwMMAAcABwAHAAdDDGMMAAcAB6MM4wwjDWMNow3jDaABoAGgAaABoAGgAaABoAGgAaABoAGgAaABoAGgAaABoAGgAaABoAEjDqABWw6bDqABpg6gAaABoAHcDvwOPA+gAaABfA/8DvwO/A78DvwO/A78DvwO/A78DvwO/A78DvwO/A78DvwO/A78DvwO/A78DvwO/A78DvwO/A78DpcPAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcAB9cPKwkyCToJMAB1AHUAdQBCCUoJTQl1AFUJXAljCWcJawkwADAAMAAwAHMJdQB2CX4JdQCECYoJjgmWCXUAngkwAGAAYABxAHUApgn3A64JtAl1ALkJdQDACTAAMAAwADAAdQB1AHUAdQB1AHUAdQB1AHUAowYNBMUIMAAwADAAMADICcsJ0wnZCRUE4QkwAOkJ8An4CTAAMAB1AAAKvwh1AAgKDwoXCh8KdQAwACcKLgp1ADYKqAmICT4KRgowADAAdQB1AE4KMAB1AFYKdQBeCnUAZQowADAAMAAwADAAMAAwADAAMAAVBHUAbQowADAAdQC5CXUKMAAwAHwBxAijBogEMgF9CoQKiASMCpQKmgqIBKIKqgquCogEDQG2Cr4KxgrLCjAAMADTCtsKCgHjCusK8Qr5CgELMAAwADAAMAB1AIsECQsRC3UANAEZCzAAMAAwADAAMAB1ACELKQswAHUANAExCzkLdQBBC0kLMABRC1kLMAAwADAAMAAwADAAdQBhCzAAMAAwAGAAYABpC3ELdwt/CzAAMACHC4sLkwubC58Lpwt1AK4Ltgt1APsDMAAwADAAMAAwADAAMAAwAL4LwwvLC9IL1wvdCzAAMADlC+kL8Qv5C/8LSQswADAAMAAwADAAMAAwADAAMAAHDDAAMAAwADAAMAAODBYMHgx1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1ACYMMAAwADAAdQB1AHUALgx1AHUAdQB1AHUAdQA2DDAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwAHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AD4MdQBGDHUAdQB1AHUAdQB1AEkMdQB1AHUAdQB1AFAMMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwAHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQBYDHUAdQB1AF8MMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUA+wMVBGcMMAAwAHwBbwx1AHcMfwyHDI8MMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAYABgAJcMMAAwADAAdQB1AJ8MlQClDDAAMACtDCwHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsB7UMLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AA0EMAC9DDAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAsBywHLAcsBywHLAcsBywHLQcwAMEMyAwsBywHLAcsBywHLAcsBywHLAcsBywHzAwwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwAHUAdQB1ANQM2QzhDDAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMABgAGAAYABgAGAAYABgAOkMYADxDGAA+AwADQYNYABhCWAAYAAODTAAMAAwADAAFg1gAGAAHg37AzAAMAAwADAAYABgACYNYAAsDTQNPA1gAEMNPg1LDWAAYABgAGAAYABgAGAAYABgAGAAUg1aDYsGVglhDV0NcQBnDW0NdQ15DWAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAlQCBDZUAiA2PDZcNMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAnw2nDTAAMAAwADAAMAAwAHUArw23DTAAMAAwADAAMAAwADAAMAAwADAAMAB1AL8NMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAB1AHUAdQB1AHUAdQDHDTAAYABgAM8NMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAA1w11ANwNMAAwAD0B5A0wADAAMAAwADAAMADsDfQN/A0EDgwOFA4wABsOMAAwADAAMAAwADAAMAAwANIG0gbSBtIG0gbSBtIG0gYjDigOwQUuDsEFMw7SBjoO0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIGQg5KDlIOVg7SBtIGXg5lDm0OdQ7SBtIGfQ6EDooOjQ6UDtIGmg6hDtIG0gaoDqwO0ga0DrwO0gZgAGAAYADEDmAAYAAkBtIGzA5gANIOYADaDokO0gbSBt8O5w7SBu8O0gb1DvwO0gZgAGAAxA7SBtIG0gbSBtIGYABgAGAAYAAED2AAsAUMD9IG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIGFA8sBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAccD9IGLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHJA8sBywHLAcsBywHLAccDywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywPLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAc0D9IG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIGLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAccD9IG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIGFA8sBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHPA/SBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gYUD0QPlQCVAJUAMAAwADAAMACVAJUAlQCVAJUAlQCVAEwPMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAA//8EAAQABAAEAAQABAAEAAQABAANAAMAAQABAAIABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQACgATABcAHgAbABoAHgAXABYAEgAeABsAGAAPABgAHABLAEsASwBLAEsASwBLAEsASwBLABgAGAAeAB4AHgATAB4AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQABYAGwASAB4AHgAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAWAA0AEQAeAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAAQABAAEAAQABAAFAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAJABYAGgAbABsAGwAeAB0AHQAeAE8AFwAeAA0AHgAeABoAGwBPAE8ADgBQAB0AHQAdAE8ATwAXAE8ATwBPABYAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAFAAUABQAFAAUABQAFAAUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAFAAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAeAB4AHgAeAFAATwBAAE8ATwBPAEAATwBQAFAATwBQAB4AHgAeAB4AHgAeAB0AHQAdAB0AHgAdAB4ADgBQAFAAUABQAFAAHgAeAB4AHgAeAB4AHgBQAB4AUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4ABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAJAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAkACQAJAAkACQAJAAkABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAeAB4AHgAeAFAAHgAeAB4AKwArAFAAUABQAFAAGABQACsAKwArACsAHgAeAFAAHgBQAFAAUAArAFAAKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4ABAAEAAQABAAEAAQABAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAUAAeAB4AHgAeAB4AHgBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAYAA0AKwArAB4AHgAbACsABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQADQAEAB4ABAAEAB4ABAAEABMABAArACsAKwArACsAKwArACsAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAKwArACsAKwBWAFYAVgBWAB4AHgArACsAKwArACsAKwArACsAKwArACsAHgAeAB4AHgAeAB4AHgAeAB4AGgAaABoAGAAYAB4AHgAEAAQABAAEAAQABAAEAAQABAAEAAQAEwAEACsAEwATAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABABLAEsASwBLAEsASwBLAEsASwBLABoAGQAZAB4AUABQAAQAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQABMAUAAEAAQABAAEAAQABAAEAB4AHgAEAAQABAAEAAQABABQAFAABAAEAB4ABAAEAAQABABQAFAASwBLAEsASwBLAEsASwBLAEsASwBQAFAAUAAeAB4AUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwAeAFAABABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAFAAKwArACsAKwArACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQAUABQAB4AHgAYABMAUAArACsABAAbABsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAFAABAAEAAQABAAEAFAABAAEAAQAUAAEAAQABAAEAAQAKwArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAArACsAHgArAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwArACsAKwArACsAKwArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAB4ABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAUAAEAAQABAAEAAQABAAEAFAAUABQAFAAUABQAFAAUABQAFAABAAEAA0ADQBLAEsASwBLAEsASwBLAEsASwBLAB4AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAArAFAAUABQAFAAUABQAFAAUAArACsAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUAArACsAKwBQAFAAUABQACsAKwAEAFAABAAEAAQABAAEAAQABAArACsABAAEACsAKwAEAAQABABQACsAKwArACsAKwArACsAKwAEACsAKwArACsAUABQACsAUABQAFAABAAEACsAKwBLAEsASwBLAEsASwBLAEsASwBLAFAAUAAaABoAUABQAFAAUABQAEwAHgAbAFAAHgAEACsAKwAEAAQABAArAFAAUABQAFAAUABQACsAKwArACsAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUABQACsAUABQACsAUABQACsAKwAEACsABAAEAAQABAAEACsAKwArACsABAAEACsAKwAEAAQABAArACsAKwAEACsAKwArACsAKwArACsAUABQAFAAUAArAFAAKwArACsAKwArACsAKwBLAEsASwBLAEsASwBLAEsASwBLAAQABABQAFAAUAAEAB4AKwArACsAKwArACsAKwArACsAKwAEAAQABAArAFAAUABQAFAAUABQAFAAUABQACsAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUABQACsAUABQAFAAUABQACsAKwAEAFAABAAEAAQABAAEAAQABAAEACsABAAEAAQAKwAEAAQABAArACsAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAABAAEACsAKwBLAEsASwBLAEsASwBLAEsASwBLAB4AGwArACsAKwArACsAKwArAFAABAAEAAQABAAEAAQAKwAEAAQABAArAFAAUABQAFAAUABQAFAAUAArACsAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAArACsABAAEACsAKwAEAAQABAArACsAKwArACsAKwArAAQABAAEACsAKwArACsAUABQACsAUABQAFAABAAEACsAKwBLAEsASwBLAEsASwBLAEsASwBLAB4AUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArAAQAUAArAFAAUABQAFAAUABQACsAKwArAFAAUABQACsAUABQAFAAUAArACsAKwBQAFAAKwBQACsAUABQACsAKwArAFAAUAArACsAKwBQAFAAUAArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArAAQABAAEAAQABAArACsAKwAEAAQABAArAAQABAAEAAQAKwArAFAAKwArACsAKwArACsABAArACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAUABQAFAAHgAeAB4AHgAeAB4AGwAeACsAKwArACsAKwAEAAQABAAEAAQAUABQAFAAUABQAFAAUABQACsAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAUAAEAAQABAAEAAQABAAEACsABAAEAAQAKwAEAAQABAAEACsAKwArACsAKwArACsABAAEACsAUABQAFAAKwArACsAKwArAFAAUAAEAAQAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAKwAOAFAAUABQAFAAUABQAFAAHgBQAAQABAAEAA4AUABQAFAAUABQAFAAUABQACsAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAKwArAAQAUAAEAAQABAAEAAQABAAEACsABAAEAAQAKwAEAAQABAAEACsAKwArACsAKwArACsABAAEACsAKwArACsAKwArACsAUAArAFAAUAAEAAQAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwBQAFAAKwArACsAKwArACsAKwArACsAKwArACsAKwAEAAQABAAEAFAAUABQAFAAUABQAFAAUABQACsAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAFAABAAEAAQABAAEAAQABAArAAQABAAEACsABAAEAAQABABQAB4AKwArACsAKwBQAFAAUAAEAFAAUABQAFAAUABQAFAAUABQAFAABAAEACsAKwBLAEsASwBLAEsASwBLAEsASwBLAFAAUABQAFAAUABQAFAAUABQABoAUABQAFAAUABQAFAAKwAEAAQABAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQACsAUAArACsAUABQAFAAUABQAFAAUAArACsAKwAEACsAKwArACsABAAEAAQABAAEAAQAKwAEACsABAAEAAQABAAEAAQABAAEACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArAAQABAAeACsAKwArACsAKwArACsAKwArACsAKwArAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXAAqAFwAXAAqACoAKgAqACoAKgAqACsAKwArACsAGwBcAFwAXABcAFwAXABcACoAKgAqACoAKgAqACoAKgAeAEsASwBLAEsASwBLAEsASwBLAEsADQANACsAKwArACsAKwBcAFwAKwBcACsAXABcAFwAXABcACsAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcACsAXAArAFwAXABcAFwAXABcAFwAXABcAFwAKgBcAFwAKgAqACoAKgAqACoAKgAqACoAXAArACsAXABcAFwAXABcACsAXAArACoAKgAqACoAKgAqACsAKwBLAEsASwBLAEsASwBLAEsASwBLACsAKwBcAFwAXABcAFAADgAOAA4ADgAeAA4ADgAJAA4ADgANAAkAEwATABMAEwATAAkAHgATAB4AHgAeAAQABAAeAB4AHgAeAB4AHgBLAEsASwBLAEsASwBLAEsASwBLAFAAUABQAFAAUABQAFAAUABQAFAADQAEAB4ABAAeAAQAFgARABYAEQAEAAQAUABQAFAAUABQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQADQAEAAQABAAEAAQADQAEAAQAUABQAFAAUABQAAQABAAEAAQABAAEAAQABAAEAAQABAArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAArAA0ADQAeAB4AHgAeAB4AHgAEAB4AHgAeAB4AHgAeACsAHgAeAA4ADgANAA4AHgAeAB4AHgAeAAkACQArACsAKwArACsAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgBcAEsASwBLAEsASwBLAEsASwBLAEsADQANAB4AHgAeAB4AXABcAFwAXABcAFwAKgAqACoAKgBcAFwAXABcACoAKgAqAFwAKgAqACoAXABcACoAKgAqACoAKgAqACoAXABcAFwAKgAqACoAKgBcAFwAXABcAFwAXABcAFwAXABcAFwAXABcACoAKgAqACoAKgAqACoAKgAqACoAKgAqAFwAKgBLAEsASwBLAEsASwBLAEsASwBLACoAKgAqACoAKgAqAFAAUABQAFAAUABQACsAUAArACsAKwArACsAUAArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgBQAFAAUABQAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFAAUABQAFAAUABQAFAAUABQACsAUABQAFAAUAArACsAUABQAFAAUABQAFAAUAArAFAAKwBQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAKwArAFAAUABQAFAAUABQAFAAKwBQACsAUABQAFAAUAArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsABAAEAAQAHgANAB4AHgAeAB4AHgAeAB4AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUAArACsADQBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAANAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAWABEAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAA0ADQANAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAAQABAAEACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAANAA0AKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUAArAAQABAArACsAKwArACsAKwArACsAKwArACsAKwBcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqAA0ADQAVAFwADQAeAA0AGwBcACoAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwAeAB4AEwATAA0ADQAOAB4AEwATAB4ABAAEAAQACQArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAFAAUABQAFAAUAAEAAQAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQAUAArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAArACsAKwArAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwArACsAHgArACsAKwATABMASwBLAEsASwBLAEsASwBLAEsASwBcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXAArACsAXABcAFwAXABcACsAKwArACsAKwArACsAKwArACsAKwBcAFwAXABcAFwAXABcAFwAXABcAFwAXAArACsAKwArAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAXAArACsAKwAqACoAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAArACsAHgAeAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcACoAKgAqACoAKgAqACoAKgAqACoAKwAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKwArAAQASwBLAEsASwBLAEsASwBLAEsASwArACsAKwArACsAKwBLAEsASwBLAEsASwBLAEsASwBLACsAKwArACsAKwArACoAKgAqACoAKgAqACoAXAAqACoAKgAqACoAKgArACsABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsABAAEAAQABAAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABABQAFAAUABQAFAAUABQACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwANAA0AHgANAA0ADQANAB4AHgAeAB4AHgAeAB4AHgAeAB4ABAAEAAQABAAEAAQABAAEAAQAHgAeAB4AHgAeAB4AHgAeAB4AKwArACsABAAEAAQAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABABQAFAASwBLAEsASwBLAEsASwBLAEsASwBQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwArACsAKwArACsAKwAeAB4AHgAeAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwArAA0ADQANAA0ADQBLAEsASwBLAEsASwBLAEsASwBLACsAKwArAFAAUABQAEsASwBLAEsASwBLAEsASwBLAEsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAA0ADQBQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUAAeAB4AHgAeAB4AHgAeAB4AKwArACsAKwArACsAKwArAAQABAAEAB4ABAAEAAQABAAEAAQABAAEAAQABAAEAAQABABQAFAAUABQAAQAUABQAFAAUABQAFAABABQAFAABAAEAAQAUAArACsAKwArACsABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsABAAEAAQABAAEAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwArAFAAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAKwBQACsAUAArAFAAKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACsAKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArAB4AHgAeAB4AHgAeAB4AHgBQAB4AHgAeAFAAUABQACsAHgAeAB4AHgAeAB4AHgAeAB4AHgBQAFAAUABQACsAKwAeAB4AHgAeAB4AHgArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwArAFAAUABQACsAHgAeAB4AHgAeAB4AHgAOAB4AKwANAA0ADQANAA0ADQANAAkADQANAA0ACAAEAAsABAAEAA0ACQANAA0ADAAdAB0AHgAXABcAFgAXABcAFwAWABcAHQAdAB4AHgAUABQAFAANAAEAAQAEAAQABAAEAAQACQAaABoAGgAaABoAGgAaABoAHgAXABcAHQAVABUAHgAeAB4AHgAeAB4AGAAWABEAFQAVABUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4ADQAeAA0ADQANAA0AHgANAA0ADQAHAB4AHgAeAB4AKwAEAAQABAAEAAQABAAEAAQABAAEAFAAUAArACsATwBQAFAAUABQAFAAHgAeAB4AFgARAE8AUABPAE8ATwBPAFAAUABQAFAAUAAeAB4AHgAWABEAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArABsAGwAbABsAGwAbABsAGgAbABsAGwAbABsAGwAbABsAGwAbABsAGwAbABsAGgAbABsAGwAbABoAGwAbABoAGwAbABsAGwAbABsAGwAbABsAGwAbABsAGwAbABsAGwAbAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAHgAeAFAAGgAeAB0AHgBQAB4AGgAeAB4AHgAeAB4AHgAeAB4AHgBPAB4AUAAbAB4AHgBQAFAAUABQAFAAHgAeAB4AHQAdAB4AUAAeAFAAHgBQAB4AUABPAFAAUAAeAB4AHgAeAB4AHgAeAFAAUABQAFAAUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAFAAHgBQAFAAUABQAE8ATwBQAFAAUABQAFAATwBQAFAATwBQAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAFAAUABQAFAATwBPAE8ATwBPAE8ATwBPAE8ATwBQAFAAUABQAFAAUABQAFAAUAAeAB4AUABQAFAAUABPAB4AHgArACsAKwArAB0AHQAdAB0AHQAdAB0AHQAdAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB0AHgAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB4AHQAdAB4AHgAeAB0AHQAeAB4AHQAeAB4AHgAdAB4AHQAbABsAHgAdAB4AHgAeAB4AHQAeAB4AHQAdAB0AHQAeAB4AHQAeAB0AHgAdAB0AHQAdAB0AHQAeAB0AHgAeAB4AHgAeAB0AHQAdAB0AHgAeAB4AHgAdAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB4AHgAeAB0AHgAeAB4AHgAeAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB0AHgAeAB0AHQAdAB0AHgAeAB0AHQAeAB4AHQAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB0AHQAeAB4AHQAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHQAeAB4AHgAdAB4AHgAeAB4AHgAeAB4AHQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AFAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeABYAEQAWABEAHgAeAB4AHgAeAB4AHQAeAB4AHgAeAB4AHgAeACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAWABEAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AJQAlACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAFAAHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHgAeAB4AHgAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAeAB4AHQAdAB0AHQAeAB4AHgAeAB4AHgAeAB4AHgAeAB0AHQAeAB0AHQAdAB0AHQAdAB0AHgAeAB4AHgAeAB4AHgAeAB0AHQAeAB4AHQAdAB4AHgAeAB4AHQAdAB4AHgAeAB4AHQAdAB0AHgAeAB0AHgAeAB0AHQAdAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB0AHQAdAB4AHgAeAB4AHgAeAB4AHgAeAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAlACUAJQAlAB4AHQAdAB4AHgAdAB4AHgAeAB4AHQAdAB4AHgAeAB4AJQAlAB0AHQAlAB4AJQAlACUAIAAlACUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAlACUAJQAeAB4AHgAeAB0AHgAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB0AHgAdAB0AHQAeAB0AJQAdAB0AHgAdAB0AHgAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHQAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAlACUAJQAlACUAJQAlACUAJQAlACUAJQAdAB0AHQAdACUAHgAlACUAJQAdACUAJQAdAB0AHQAlACUAHQAdACUAHQAdACUAJQAlAB4AHQAeAB4AHgAeAB0AHQAlAB0AHQAdAB0AHQAdACUAJQAlACUAJQAdACUAJQAgACUAHQAdACUAJQAlACUAJQAlACUAJQAeAB4AHgAlACUAIAAgACAAIAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB0AHgAeAB4AFwAXABcAFwAXABcAHgATABMAJQAeAB4AHgAWABEAFgARABYAEQAWABEAFgARABYAEQAWABEATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeABYAEQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAWABEAFgARABYAEQAWABEAFgARAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AFgARABYAEQAWABEAFgARABYAEQAWABEAFgARABYAEQAWABEAFgARABYAEQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAWABEAFgARAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AFgARAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB0AHQAdAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AUABQAFAAUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAEAAQABAAeAB4AKwArACsAKwArABMADQANAA0AUAATAA0AUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAUAANACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQACsAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXAA0ADQANAA0ADQANAA0ADQAeAA0AFgANAB4AHgAXABcAHgAeABcAFwAWABEAFgARABYAEQAWABEADQANAA0ADQATAFAADQANAB4ADQANAB4AHgAeAB4AHgAMAAwADQANAA0AHgANAA0AFgANAA0ADQANAA0ADQANAA0AHgANAB4ADQANAB4AHgAeACsAKwArACsAKwArACsAKwArACsAKwArACsAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACsAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAKwArACsAKwArACsAKwArACsAKwArACsAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAlACUAJQAlACUAJQAlACUAJQAlACUAJQArACsAKwArAA0AEQARACUAJQBHAFcAVwAWABEAFgARABYAEQAWABEAFgARACUAJQAWABEAFgARABYAEQAWABEAFQAWABEAEQAlAFcAVwBXAFcAVwBXAFcAVwBXAAQABAAEAAQABAAEACUAVwBXAFcAVwA2ACUAJQBXAFcAVwBHAEcAJQAlACUAKwBRAFcAUQBXAFEAVwBRAFcAUQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFEAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBRAFcAUQBXAFEAVwBXAFcAVwBXAFcAUQBXAFcAVwBXAFcAVwBRAFEAKwArAAQABAAVABUARwBHAFcAFQBRAFcAUQBXAFEAVwBRAFcAUQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFEAVwBRAFcAUQBXAFcAVwBXAFcAVwBRAFcAVwBXAFcAVwBXAFEAUQBXAFcAVwBXABUAUQBHAEcAVwArACsAKwArACsAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAKwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAKwAlACUAVwBXAFcAVwAlACUAJQAlACUAJQAlACUAJQAlACsAKwArACsAKwArACsAKwArACsAKwArAFEAUQBRAFEAUQBRAFEAUQBRAFEAUQBRAFEAUQBRAFEAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQArAFcAVwBXAFcAVwBXAFcAVwBXAFcAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQBPAE8ATwBPAE8ATwBPAE8AJQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXACUAJQAlAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAEcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAKwArACsAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAADQATAA0AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABLAEsASwBLAEsASwBLAEsASwBLAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAFAABAAEAAQABAAeAAQABAAEAAQABAAEAAQABAAEAAQAHgBQAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AUABQAAQABABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAeAA0ADQANAA0ADQArACsAKwArACsAKwArACsAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAFAAUABQAFAAUABQAFAAUABQAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgBQAB4AHgAeAB4AHgAeAFAAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAHgAeAB4AHgAeAB4AHgAeAB4AKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAeAB4AUABQAFAAUABQAFAAUABQAFAAUABQAAQAUABQAFAABABQAFAAUABQAAQAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAAeAB4AHgAeAAQAKwArACsAUABQAFAAUABQAFAAHgAeABoAHgArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAADgAOABMAEwArACsAKwArACsAKwArACsABAAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAAEACsAKwArACsAKwArACsAKwANAA0ASwBLAEsASwBLAEsASwBLAEsASwArACsAKwArACsAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABABQAFAAUABQAFAAUAAeAB4AHgBQAA4AUABQAAQAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAA0ADQBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAKwArACsAKwArACsAKwArACsAKwArAB4AWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYACsAKwArAAQAHgAeAB4AHgAeAB4ADQANAA0AHgAeAB4AHgArAFAASwBLAEsASwBLAEsASwBLAEsASwArACsAKwArAB4AHgBcAFwAXABcAFwAKgBcAFwAXABcAFwAXABcAFwAXABcAEsASwBLAEsASwBLAEsASwBLAEsAXABcAFwAXABcACsAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwArACsAKwArACsAKwArAFAAUABQAAQAUABQAFAAUABQAFAAUABQAAQABAArACsASwBLAEsASwBLAEsASwBLAEsASwArACsAHgANAA0ADQBcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAKgAqACoAXAAqACoAKgBcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXAAqAFwAKgAqACoAXABcACoAKgBcAFwAXABcAFwAKgAqAFwAKgBcACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFwAXABcACoAKgBQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAA0ADQBQAFAAUAAEAAQAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUAArACsAUABQAFAAUABQAFAAKwArAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgAeACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQADQAEAAQAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAVABVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBUAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVACsAKwArACsAKwArACsAKwArACsAKwArAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAKwArACsAKwBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAKwArACsAKwAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXACUAJQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAJQAlACUAJQAlACUAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAKwArACsAKwArAFYABABWAFYAVgBWAFYAVgBWAFYAVgBWAB4AVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgArAFYAVgBWAFYAVgArAFYAKwBWAFYAKwBWAFYAKwBWAFYAVgBWAFYAVgBWAFYAVgBWAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAEQAWAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUAAaAB4AKwArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAGAARABEAGAAYABMAEwAWABEAFAArACsAKwArACsAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACUAJQAlACUAJQAWABEAFgARABYAEQAWABEAFgARABYAEQAlACUAFgARACUAJQAlACUAJQAlACUAEQAlABEAKwAVABUAEwATACUAFgARABYAEQAWABEAJQAlACUAJQAlACUAJQAlACsAJQAbABoAJQArACsAKwArAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArAAcAKwATACUAJQAbABoAJQAlABYAEQAlACUAEQAlABEAJQBXAFcAVwBXAFcAVwBXAFcAVwBXABUAFQAlACUAJQATACUAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXABYAJQARACUAJQAlAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwAWACUAEQAlABYAEQARABYAEQARABUAVwBRAFEAUQBRAFEAUQBRAFEAUQBRAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAEcARwArACsAVwBXAFcAVwBXAFcAKwArAFcAVwBXAFcAVwBXACsAKwBXAFcAVwBXAFcAVwArACsAVwBXAFcAKwArACsAGgAbACUAJQAlABsAGwArAB4AHgAeAB4AHgAeAB4AKwArACsAKwArACsAKwArACsAKwAEAAQABAAQAB0AKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsADQANAA0AKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArAB4AHgAeAB4AHgAeAB4AHgAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgBQAFAAHgAeAB4AKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAAQAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAA0AUABQAFAAUAArACsAKwArAFAAUABQAFAAUABQAFAAUAANAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwAeACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAKwArAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUAArACsAKwBQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwANAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAeAB4AUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUAArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArAA0AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAUABQAFAAUABQAAQABAAEACsABAAEACsAKwArACsAKwAEAAQABAAEAFAAUABQAFAAKwBQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArAAQABAAEACsAKwArACsABABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAA0ADQANAA0ADQANAA0ADQAeACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAeAFAAUABQAFAAUABQAFAAUAAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAArACsAKwArAFAAUABQAFAAUAANAA0ADQANAA0ADQAUACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsADQANAA0ADQANAA0ADQBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAB4AHgAeAB4AKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAFAAUABQAFAAUABQAAQABAAEAAQAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUAArAAQABAANACsAKwBQAFAAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAAQABAAEAAQABAAEAAQABAAEAAQABABQAFAAUABQAB4AHgAeAB4AHgArACsAKwArACsAKwAEAAQABAAEAAQABAAEAA0ADQAeAB4AHgAeAB4AKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsABABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAAEAAQABAAEAAQABAAeAB4AHgANAA0ADQANACsAKwArACsAKwArACsAKwArACsAKwAeACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwArACsAKwBLAEsASwBLAEsASwBLAEsASwBLACsAKwArACsAKwArAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsASwBLAEsASwBLAEsASwBLAEsASwANAA0ADQANAFAABAAEAFAAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAeAA4AUAArACsAKwArACsAKwArACsAKwAEAFAAUABQAFAADQANAB4ADQAEAAQABAAEAB4ABAAEAEsASwBLAEsASwBLAEsASwBLAEsAUAAOAFAADQANAA0AKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAANAA0AHgANAA0AHgAEACsAUABQAFAAUABQAFAAUAArAFAAKwBQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAA0AKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsABAAEAAQABAArAFAAUABQAFAAUABQAFAAUAArACsAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUABQACsAUABQAFAAUABQACsABAAEAFAABAAEAAQABAAEAAQABAArACsABAAEACsAKwAEAAQABAArACsAUAArACsAKwArACsAKwAEACsAKwArACsAKwBQAFAAUABQAFAABAAEACsAKwAEAAQABAAEAAQABAAEACsAKwArAAQABAAEAAQABAArACsAKwArACsAKwArACsAKwArACsABAAEAAQABAAEAAQABABQAFAAUABQAA0ADQANAA0AHgBLAEsASwBLAEsASwBLAEsASwBLAA0ADQArAB4ABABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAEAAQABAAEAFAAUAAeAFAAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAArACsABAAEAAQABAAEAAQABAAEAAQADgANAA0AEwATAB4AHgAeAA0ADQANAA0ADQANAA0ADQANAA0ADQANAA0ADQANAFAAUABQAFAABAAEACsAKwAEAA0ADQAeAFAAKwArACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAFAAKwArACsAKwArACsAKwBLAEsASwBLAEsASwBLAEsASwBLACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAKwArACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwBcAFwADQANAA0AKgBQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAeACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwBQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAKwArAFAAKwArAFAAUABQAFAAUABQAFAAUAArAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQAKwAEAAQAKwArAAQABAAEAAQAUAAEAFAABAAEAA0ADQANACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAArACsABAAEAAQABAAEAAQABABQAA4AUAAEACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAABAAEAAQABAAEAAQABAAEAAQABABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAFAABAAEAAQABAAOAB4ADQANAA0ADQAOAB4ABAArACsAKwArACsAKwArACsAUAAEAAQABAAEAAQABAAEAAQABAAEAAQAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAA0ADQANAFAADgAOAA4ADQANACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEACsABAAEAAQABAAEAAQABAAEAFAADQANAA0ADQANACsAKwArACsAKwArACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwAOABMAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQACsAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAArACsAKwAEACsABAAEACsABAAEAAQABAAEAAQABABQAAQAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAKwBQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQAKwAEAAQAKwAEAAQABAAEAAQAUAArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAeAB4AKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAB4AHgAeAB4AHgAeAB4AHgAaABoAGgAaAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwArACsAKwArACsAKwArAA0AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsADQANAA0ADQANACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAASABIAEgAQwBDAEMAUABQAFAAUABDAFAAUABQAEgAQwBIAEMAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAASABDAEMAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwAJAAkACQAJAAkACQAJABYAEQArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABIAEMAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwANAA0AKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArAAQABAAEAAQABAANACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAA0ADQANAB4AHgAeAB4AHgAeAFAAUABQAFAADQAeACsAKwArACsAKwArACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwArAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAANAA0AHgAeACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwAEAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAKwArACsAKwArACsAKwAEAAQABAAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAARwBHABUARwAJACsAKwArACsAKwArACsAKwArACsAKwAEAAQAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXACsAKwArACsAKwArACsAKwBXAFcAVwBXAFcAVwBXAFcAVwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUQBRAFEAKwArACsAKwArACsAKwArACsAKwArACsAKwBRAFEAUQBRACsAKwArACsAKwArACsAKwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUAArACsAHgAEAAQADQAEAAQABAAEACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwArACsAKwArAB4AHgAeAB4AHgAeAB4AKwArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAAQABAAEAAQABAAeAB4AHgAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAB4AHgAEAAQABAAEAAQABAAEAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4ABAAEAAQABAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4ABAAEAAQAHgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwArACsAKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwBQAFAAKwArAFAAKwArAFAAUAArACsAUABQAFAAUAArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACsAUAArAFAAUABQAFAAUABQAFAAKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwBQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAHgAeAFAAUABQAFAAUAArAFAAKwArACsAUABQAFAAUABQAFAAUAArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgBQAFAAUABQAFAAUABQAFAAUABQAFAAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAB4AHgAeAB4AHgAeAB4AHgAeACsAKwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAeAB4AHgAeAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAeAB4AHgAeAB4AHgAeAB4ABAAeAB4AHgAeAB4AHgAeAB4AHgAeAAQAHgAeAA0ADQANAA0AHgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAEAAQABAAEAAQAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAAQABAAEAAQABAAEAAQAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAKwArAAQABAAEAAQABAAEAAQAKwAEAAQAKwAEAAQABAAEAAQAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwAEAAQABAAEAAQABAAEAFAAUABQAFAAUABQAFAAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwBQAB4AKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArABsAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEACsAKwArACsAKwArACsAKwArAB4AHgAeAB4ABAAEAAQABAAEAAQABABQACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwArACsAKwArABYAFgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAGgBQAFAAUAAaAFAAUABQAFAAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAKwBQACsAKwBQACsAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAKwBQACsAUAArACsAKwArACsAKwBQACsAKwArACsAUAArAFAAKwBQACsAUABQAFAAKwBQAFAAKwBQACsAKwBQACsAUAArAFAAKwBQACsAUAArAFAAUAArAFAAKwArAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUABQAFAAUAArAFAAUABQAFAAKwBQACsAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAUABQAFAAKwBQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAeAB4AKwArACsAKwArACsAKwArACsAKwArACsAKwArAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8AJQAlACUAHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHgAeAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB4AHgAeACUAJQAlAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQApACkAKQApACkAKQApACkAKQApACkAKQApACkAKQApACkAKQApACkAKQApACkAKQApACkAJQAlACUAJQAlACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAeAB4AJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlAB4AHgAlACUAJQAlACUAHgAlACUAJQAlACUAIAAgACAAJQAlACAAJQAlACAAIAAgACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACEAIQAhACEAIQAlACUAIAAgACUAJQAgACAAIAAgACAAIAAgACAAIAAgACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAJQAlACUAIAAlACUAJQAlACAAIAAgACUAIAAgACAAJQAlACUAJQAlACUAJQAgACUAIAAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAHgAlAB4AJQAeACUAJQAlACUAJQAgACUAJQAlACUAHgAlAB4AHgAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlAB4AHgAeAB4AHgAeAB4AJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAeACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACAAIAAlACUAJQAlACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACAAJQAlACUAJQAgACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAHgAeAB4AHgAeAB4AHgAeACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAeAB4AHgAeAB4AHgAlACUAJQAlACUAJQAlACAAIAAgACUAJQAlACAAIAAgACAAIAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeABcAFwAXABUAFQAVAB4AHgAeAB4AJQAlACUAIAAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACAAIAAgACUAJQAlACUAJQAlACUAJQAlACAAJQAlACUAJQAlACUAJQAlACUAJQAlACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AJQAlACUAJQAlACUAJQAlACUAJQAlACUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AJQAlACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACUAJQAlACUAJQAlACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAeACUAJQAlACUAJQAlAB4AHgAeAB4AHgAeAB4AHgAlACUAJQAlACUAJQAlACUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAgACUAJQAgACUAJQAlACUAJQAlACUAJQAgACAAIAAgACAAIAAgACAAJQAlACUAJQAlACUAIAAlACUAJQAlACUAJQAlACUAJQAgACAAIAAgACAAIAAgACAAIAAgACUAJQAgACAAIAAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAgACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACAAIAAlACAAIAAlACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAgACAAIAAlACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAJQAlAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAKwArAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXACUAJQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwAlACUAJQAlACUAJQAlACUAJQAlACUAVwBXACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAKwAEACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAA=="),L=Array.isArray(m)?function(A){for(var e=A.length,t=[],r=0;r<e;r+=4)t.push(A[r+3]<<24|A[r+2]<<16|A[r+1]<<8|A[r]);return t}(m):new Uint32Array(m),b=Array.isArray(m)?function(A){for(var e=A.length,t=[],r=0;r<e;r+=2)t.push(A[r+1]<<8|A[r]);return t}(m):new Uint16Array(m),y=w(b,12,L[4]/2),K=2===L[5]?w(b,(24+L[4])/2):(m=L,b=Math.ceil((24+L[4])/4),m.slice?m.slice(b,K):new Uint32Array(Array.prototype.slice.call(m,b,K))),new U(L[0],L[1],L[2],L[3],y,K)),BA=[J,36],nA=[1,2,3,5],sA=[D,8],oA=[P,N],iA=nA.concat(sA),QA=[j,z,$,Z,_],cA=[x,v],aA=(gA.prototype.slice=function(){return g.apply(void 0,this.codePoints.slice(this.start,this.end))},gA);function gA(A,e,t,r){this.codePoints=A,this.required="!"===e,this.start=t,this.end=r}function wA(A,e){var t=Q(A),r=(e=I(t,e))[0],B=e[1],n=e[2],s=t.length,o=0,i=0;return{next:function(){if(s<=i)return{done:!0,value:null};for(var A=tA;i<s&&(A=function(A,e,t,r,B){if(0===t[r])return tA;var n=r-1;if(Array.isArray(B)&&!0===B[n])return tA;var s=n-1,o=1+n,i=e[n],r=0<=s?e[s]:0,B=e[o];if(2===i&&3===B)return tA;if(-1!==nA.indexOf(i))return"!";if(-1!==nA.indexOf(B))return tA;if(-1!==sA.indexOf(B))return tA;if(8===E(n,e))return"÷";if(11===rA.get(A[n]))return tA;if((i===Y||i===W)&&11===rA.get(A[o]))return tA;if(7===i||7===B)return tA;if(9===i)return tA;if(-1===[D,v,x].indexOf(i)&&9===B)return tA;if(-1!==[M,S,T,k,X].indexOf(B))return tA;if(E(n,e)===V)return tA;if(p(23,V,n,e))return tA;if(p([M,S],O,n,e))return tA;if(p(12,12,n,e))return tA;if(i===D)return"÷";if(23===i||23===B)return tA;if(16===B||16===i)return"÷";if(-1!==[v,x,O].indexOf(B)||14===i)return tA;if(36===r&&-1!==cA.indexOf(i))return tA;if(i===X&&36===B)return tA;if(B===G)return tA;if(-1!==BA.indexOf(B)&&i===R||-1!==BA.indexOf(i)&&B===R)return tA;if(i===P&&-1!==[q,Y,W].indexOf(B)||-1!==[q,Y,W].indexOf(i)&&B===N)return tA;if(-1!==BA.indexOf(i)&&-1!==oA.indexOf(B)||-1!==oA.indexOf(i)&&-1!==BA.indexOf(B))return tA;if(-1!==[P,N].indexOf(i)&&(B===R||-1!==[V,x].indexOf(B)&&e[1+o]===R)||-1!==[V,x].indexOf(i)&&B===R||i===R&&-1!==[R,X,k].indexOf(B))return tA;if(-1!==[R,X,k,M,S].indexOf(B))for(var Q=n;0<=Q;){if((c=e[Q])===R)return tA;if(-1===[X,k].indexOf(c))break;Q--}if(-1!==[P,N].indexOf(B))for(var c,Q=-1!==[M,S].indexOf(i)?s:n;0<=Q;){if((c=e[Q])===R)return tA;if(-1===[X,k].indexOf(c))break;Q--}if(j===i&&-1!==[j,z,Z,_].indexOf(B)||-1!==[z,Z].indexOf(i)&&-1!==[z,$].indexOf(B)||-1!==[$,_].indexOf(i)&&B===$)return tA;if(-1!==QA.indexOf(i)&&-1!==[G,N].indexOf(B)||-1!==QA.indexOf(B)&&i===P)return tA;if(-1!==BA.indexOf(i)&&-1!==BA.indexOf(B))return tA;if(i===k&&-1!==BA.indexOf(B))return tA;if(-1!==BA.concat(R).indexOf(i)&&B===V&&-1===eA.indexOf(A[o])||-1!==BA.concat(R).indexOf(B)&&i===S)return tA;if(41===i&&41===B){for(var a=t[n],g=1;0<a&&41===e[--a];)g++;if(g%2!=0)return tA}return i===Y&&B===W?tA:"÷"}(t,B,r,++i,n))===tA;);if(A===tA&&i!==s)return{done:!0,value:null};var e=new aA(t,A,o,i);return o=i,{value:e,done:!1}}}}function UA(A){return 48<=A&&A<=57}function lA(A){return UA(A)||65<=A&&A<=70||97<=A&&A<=102}function CA(A){return 10===A||9===A||32===A}function uA(A){return 97<=(t=e=A)&&t<=122||65<=(e=e)&&e<=90||128<=A||95===A;var e,t}function FA(A){return uA(A)||UA(A)||45===A}function hA(A,e){return 92===A&&10!==e}function dA(A,e,t){return 45===A?uA(e)||hA(e,t):!!uA(A)||92===A&&10!==e}function fA(A,e,t){return 43===A||45===A?!!UA(e)||46===e&&UA(t):UA(46===A?e:A)}var HA={type:2},pA={type:3},EA={type:4},IA={type:13},yA={type:8},KA={type:21},mA={type:9},LA={type:10},bA={type:11},DA={type:12},vA={type:14},xA={type:23},MA={type:1},SA={type:25},TA={type:24},GA={type:26},OA={type:27},VA={type:28},kA={type:29},RA={type:31},NA={type:32},PA=(XA.prototype.write=function(A){this._value=this._value.concat(Q(A))},XA.prototype.read=function(){for(var A=[],e=this.consumeToken();e!==NA;)A.push(e),e=this.consumeToken();return A},XA.prototype.consumeToken=function(){var A=this.consumeCodePoint();switch(A){case 34:return this.consumeStringToken(34);case 35:var e=this.peekCodePoint(0),t=this.peekCodePoint(1),r=this.peekCodePoint(2);if(FA(e)||hA(t,r)){var B=dA(e,t,r)?2:1;return{type:5,value:this.consumeName(),flags:B}}break;case 36:if(61===this.peekCodePoint(0))return this.consumeCodePoint(),IA;break;case 39:return this.consumeStringToken(39);case 40:return HA;case 41:return pA;case 42:if(61===this.peekCodePoint(0))return this.consumeCodePoint(),vA;break;case 43:if(fA(A,this.peekCodePoint(0),this.peekCodePoint(1)))return this.reconsumeCodePoint(A),this.consumeNumericToken();break;case 44:return EA;case 45:var r=A,B=this.peekCodePoint(0),n=this.peekCodePoint(1);if(fA(r,B,n))return this.reconsumeCodePoint(A),this.consumeNumericToken();if(dA(r,B,n))return this.reconsumeCodePoint(A),this.consumeIdentLikeToken();if(45===B&&62===n)return this.consumeCodePoint(),this.consumeCodePoint(),TA;break;case 46:if(fA(A,this.peekCodePoint(0),this.peekCodePoint(1)))return this.reconsumeCodePoint(A),this.consumeNumericToken();break;case 47:if(42===this.peekCodePoint(0))for(this.consumeCodePoint();;){var s=this.consumeCodePoint();if(42===s&&47===(s=this.consumeCodePoint()))return this.consumeToken();if(-1===s)return this.consumeToken()}break;case 58:return GA;case 59:return OA;case 60:if(33===this.peekCodePoint(0)&&45===this.peekCodePoint(1)&&45===this.peekCodePoint(2))return this.consumeCodePoint(),this.consumeCodePoint(),SA;break;case 64:var n=this.peekCodePoint(0),o=this.peekCodePoint(1),i=this.peekCodePoint(2);if(dA(n,o,i))return{type:7,value:this.consumeName()};break;case 91:return VA;case 92:if(hA(A,this.peekCodePoint(0)))return this.reconsumeCodePoint(A),this.consumeIdentLikeToken();break;case 93:return kA;case 61:if(61===this.peekCodePoint(0))return this.consumeCodePoint(),yA;break;case 123:return bA;case 125:return DA;case 117:case 85:o=this.peekCodePoint(0),i=this.peekCodePoint(1);return 43!==o||!lA(i)&&63!==i||(this.consumeCodePoint(),this.consumeUnicodeRangeToken()),this.reconsumeCodePoint(A),this.consumeIdentLikeToken();case 124:if(61===this.peekCodePoint(0))return this.consumeCodePoint(),mA;if(124===this.peekCodePoint(0))return this.consumeCodePoint(),KA;break;case 126:if(61===this.peekCodePoint(0))return this.consumeCodePoint(),LA;break;case-1:return NA}return CA(A)?(this.consumeWhiteSpace(),RA):UA(A)?(this.reconsumeCodePoint(A),this.consumeNumericToken()):uA(A)?(this.reconsumeCodePoint(A),this.consumeIdentLikeToken()):{type:6,value:g(A)}},XA.prototype.consumeCodePoint=function(){var A=this._value.shift();return void 0===A?-1:A},XA.prototype.reconsumeCodePoint=function(A){this._value.unshift(A)},XA.prototype.peekCodePoint=function(A){return A>=this._value.length?-1:this._value[A]},XA.prototype.consumeUnicodeRangeToken=function(){for(var A=[],e=this.consumeCodePoint();lA(e)&&A.length<6;)A.push(e),e=this.consumeCodePoint();for(var t=!1;63===e&&A.length<6;)A.push(e),e=this.consumeCodePoint(),t=!0;if(t)return{type:30,start:parseInt(g.apply(void 0,A.map(function(A){return 63===A?48:A})),16),end:parseInt(g.apply(void 0,A.map(function(A){return 63===A?70:A})),16)};var r=parseInt(g.apply(void 0,A),16);if(45===this.peekCodePoint(0)&&lA(this.peekCodePoint(1))){this.consumeCodePoint();for(var e=this.consumeCodePoint(),B=[];lA(e)&&B.length<6;)B.push(e),e=this.consumeCodePoint();return{type:30,start:r,end:parseInt(g.apply(void 0,B),16)}}return{type:30,start:r,end:r}},XA.prototype.consumeIdentLikeToken=function(){var A=this.consumeName();return"url"===A.toLowerCase()&&40===this.peekCodePoint(0)?(this.consumeCodePoint(),this.consumeUrlToken()):40===this.peekCodePoint(0)?(this.consumeCodePoint(),{type:19,value:A}):{type:20,value:A}},XA.prototype.consumeUrlToken=function(){var A=[];if(this.consumeWhiteSpace(),-1===this.peekCodePoint(0))return{type:22,value:""};var e,t=this.peekCodePoint(0);if(39===t||34===t){t=this.consumeStringToken(this.consumeCodePoint());return 0===t.type&&(this.consumeWhiteSpace(),-1===this.peekCodePoint(0)||41===this.peekCodePoint(0))?(this.consumeCodePoint(),{type:22,value:t.value}):(this.consumeBadUrlRemnants(),xA)}for(;;){var r=this.consumeCodePoint();if(-1===r||41===r)return{type:22,value:g.apply(void 0,A)};if(CA(r))return this.consumeWhiteSpace(),-1===this.peekCodePoint(0)||41===this.peekCodePoint(0)?(this.consumeCodePoint(),{type:22,value:g.apply(void 0,A)}):(this.consumeBadUrlRemnants(),xA);if(34===r||39===r||40===r||(0<=(e=r)&&e<=8||11===e||14<=e&&e<=31||127===e))return this.consumeBadUrlRemnants(),xA;if(92===r){if(!hA(r,this.peekCodePoint(0)))return this.consumeBadUrlRemnants(),xA;A.push(this.consumeEscapedCodePoint())}else A.push(r)}},XA.prototype.consumeWhiteSpace=function(){for(;CA(this.peekCodePoint(0));)this.consumeCodePoint()},XA.prototype.consumeBadUrlRemnants=function(){for(;;){var A=this.consumeCodePoint();if(41===A||-1===A)return;hA(A,this.peekCodePoint(0))&&this.consumeEscapedCodePoint()}},XA.prototype.consumeStringSlice=function(A){for(var e="";0<A;){var t=Math.min(5e4,A);e+=g.apply(void 0,this._value.splice(0,t)),A-=t}return this._value.shift(),e},XA.prototype.consumeStringToken=function(A){for(var e="",t=0;;){var r,B=this._value[t];if(-1===B||void 0===B||B===A)return{type:0,value:e+=this.consumeStringSlice(t)};if(10===B)return this._value.splice(0,t),MA;92!==B||-1!==(r=this._value[t+1])&&void 0!==r&&(10===r?(e+=this.consumeStringSlice(t),t=-1,this._value.shift()):hA(B,r)&&(e+=this.consumeStringSlice(t),e+=g(this.consumeEscapedCodePoint()),t=-1)),t++}},XA.prototype.consumeNumber=function(){var A=[],e=4;for(43!==(t=this.peekCodePoint(0))&&45!==t||A.push(this.consumeCodePoint());UA(this.peekCodePoint(0));)A.push(this.consumeCodePoint());var t=this.peekCodePoint(0),r=this.peekCodePoint(1);if(46===t&&UA(r))for(A.push(this.consumeCodePoint(),this.consumeCodePoint()),e=8;UA(this.peekCodePoint(0));)A.push(this.consumeCodePoint());t=this.peekCodePoint(0);var r=this.peekCodePoint(1),B=this.peekCodePoint(2);if((69===t||101===t)&&((43===r||45===r)&&UA(B)||UA(r)))for(A.push(this.consumeCodePoint(),this.consumeCodePoint()),e=8;UA(this.peekCodePoint(0));)A.push(this.consumeCodePoint());return[function(A){var e=0,t=1;43!==A[e]&&45!==A[e]||(45===A[e]&&(t=-1),e++);for(var r=[];UA(A[e]);)r.push(A[e++]);var B=r.length?parseInt(g.apply(void 0,r),10):0;46===A[e]&&e++;for(var n=[];UA(A[e]);)n.push(A[e++]);var s=n.length,o=s?parseInt(g.apply(void 0,n),10):0;69!==A[e]&&101!==A[e]||e++;var i=1;43!==A[e]&&45!==A[e]||(45===A[e]&&(i=-1),e++);for(var Q=[];UA(A[e]);)Q.push(A[e++]);var c=Q.length?parseInt(g.apply(void 0,Q),10):0;return t*(B+o*Math.pow(10,-s))*Math.pow(10,i*c)}(A),e]},XA.prototype.consumeNumericToken=function(){var A=this.consumeNumber(),e=A[0],t=A[1],r=this.peekCodePoint(0),B=this.peekCodePoint(1),A=this.peekCodePoint(2);return dA(r,B,A)?{type:15,number:e,flags:t,unit:this.consumeName()}:37===r?(this.consumeCodePoint(),{type:16,number:e,flags:t}):{type:17,number:e,flags:t}},XA.prototype.consumeEscapedCodePoint=function(){var A,e=this.consumeCodePoint();if(lA(e)){for(var t=g(e);lA(this.peekCodePoint(0))&&t.length<6;)t+=g(this.consumeCodePoint());CA(this.peekCodePoint(0))&&this.consumeCodePoint();var r=parseInt(t,16);return 0===r||55296<=(A=r)&&A<=57343||1114111<r?65533:r}return-1===e?65533:e},XA.prototype.consumeName=function(){for(var A="";;){var e=this.consumeCodePoint();if(FA(e))A+=g(e);else{if(!hA(e,this.peekCodePoint(0)))return this.reconsumeCodePoint(e),A;A+=g(this.consumeEscapedCodePoint())}}},XA);function XA(){this._value=[]}var JA=(YA.create=function(A){var e=new PA;return e.write(A),new YA(e.read())},YA.parseValue=function(A){return YA.create(A).parseComponentValue()},YA.parseValues=function(A){return YA.create(A).parseComponentValues()},YA.prototype.parseComponentValue=function(){for(var A=this.consumeToken();31===A.type;)A=this.consumeToken();if(32===A.type)throw new SyntaxError("Error parsing CSS component value, unexpected EOF");this.reconsumeToken(A);for(var e=this.consumeComponentValue();31===(A=this.consumeToken()).type;);if(32===A.type)return e;throw new SyntaxError("Error parsing CSS component value, multiple values found when expecting only one")},YA.prototype.parseComponentValues=function(){for(var A=[];;){var e=this.consumeComponentValue();if(32===e.type)return A;A.push(e),A.push()}},YA.prototype.consumeComponentValue=function(){var A=this.consumeToken();switch(A.type){case 11:case 28:case 2:return this.consumeSimpleBlock(A.type);case 19:return this.consumeFunction(A)}return A},YA.prototype.consumeSimpleBlock=function(A){for(var e={type:A,values:[]},t=this.consumeToken();;){if(32===t.type||ce(t,A))return e;this.reconsumeToken(t),e.values.push(this.consumeComponentValue()),t=this.consumeToken()}},YA.prototype.consumeFunction=function(A){for(var e={name:A.value,values:[],type:18};;){var t=this.consumeToken();if(32===t.type||3===t.type)return e;this.reconsumeToken(t),e.values.push(this.consumeComponentValue())}},YA.prototype.consumeToken=function(){var A=this._tokens.shift();return void 0===A?NA:A},YA.prototype.reconsumeToken=function(A){this._tokens.unshift(A)},YA);function YA(A){this._tokens=A}function WA(A){return 15===A.type}function ZA(A){return 17===A.type}function _A(A){return 20===A.type}function qA(A){return 0===A.type}function jA(A,e){return _A(A)&&A.value===e}function zA(A){return 31!==A.type}function $A(A){return 31!==A.type&&4!==A.type}function Ae(A){var e=[],t=[];return A.forEach(function(A){if(4===A.type){if(0===t.length)throw new Error("Error parsing function args, zero tokens for arg");return e.push(t),void(t=[])}31!==A.type&&t.push(A)}),t.length&&e.push(t),e}function ee(A){return 17===A.type||15===A.type}function te(A){return 16===A.type||ee(A)}function re(A){return 1<A.length?[A[0],A[1]]:[A[0]]}function Be(A,e,t){var r=A[0],A=A[1];return[Ue(r,e),Ue(void 0!==A?A:r,t)]}function ne(A){return 15===A.type&&("deg"===A.unit||"grad"===A.unit||"rad"===A.unit||"turn"===A.unit)}function se(A){switch(A.filter(_A).map(function(A){return A.value}).join(" ")){case"to bottom right":case"to right bottom":case"left top":case"top left":return[ae,ae];case"to top":case"bottom":return Ce(0);case"to bottom left":case"to left bottom":case"right top":case"top right":return[ae,we];case"to right":case"left":return Ce(90);case"to top left":case"to left top":case"right bottom":case"bottom right":return[we,we];case"to bottom":case"top":return Ce(180);case"to top right":case"to right top":case"left bottom":case"bottom left":return[we,ae];case"to left":case"right":return Ce(270)}return 0}function oe(A){return 0==(255&A)}function ie(A){var e=255&A,t=255&A>>8,r=255&A>>16,A=255&A>>24;return e<255?"rgba("+A+","+r+","+t+","+e/255+")":"rgb("+A+","+r+","+t+")"}function Qe(A,e){if(17===A.type)return A.number;if(16!==A.type)return 0;var t=3===e?1:255;return 3===e?A.number/100*t:Math.round(A.number/100*t)}var ce=function(A,e){return 11===e&&12===A.type||(28===e&&29===A.type||2===e&&3===A.type)},ae={type:17,number:0,flags:4},ge={type:16,number:50,flags:4},we={type:16,number:100,flags:4},Ue=function(A,e){if(16===A.type)return A.number/100*e;if(WA(A))switch(A.unit){case"rem":case"em":return 16*A.number;default:return A.number}return A.number},le=function(A,e){if(15===e.type)switch(e.unit){case"deg":return Math.PI*e.number/180;case"grad":return Math.PI/200*e.number;case"rad":return e.number;case"turn":return 2*Math.PI*e.number}throw new Error("Unsupported angle type")},Ce=function(A){return Math.PI*A/180},ue=function(A,e){if(18===e.type){var t=me[e.name];if(void 0===t)throw new Error('Attempting to parse an unsupported color function "'+e.name+'"');return t(A,e.values)}if(5===e.type){if(3===e.value.length){var r=e.value.substring(0,1),B=e.value.substring(1,2),n=e.value.substring(2,3);return Fe(parseInt(r+r,16),parseInt(B+B,16),parseInt(n+n,16),1)}if(4===e.value.length){var r=e.value.substring(0,1),B=e.value.substring(1,2),n=e.value.substring(2,3),s=e.value.substring(3,4);return Fe(parseInt(r+r,16),parseInt(B+B,16),parseInt(n+n,16),parseInt(s+s,16)/255)}if(6===e.value.length){r=e.value.substring(0,2),B=e.value.substring(2,4),n=e.value.substring(4,6);return Fe(parseInt(r,16),parseInt(B,16),parseInt(n,16),1)}if(8===e.value.length){r=e.value.substring(0,2),B=e.value.substring(2,4),n=e.value.substring(4,6),s=e.value.substring(6,8);return Fe(parseInt(r,16),parseInt(B,16),parseInt(n,16),parseInt(s,16)/255)}}if(20===e.type){e=Le[e.value.toUpperCase()];if(void 0!==e)return e}return Le.TRANSPARENT},Fe=function(A,e,t,r){return(A<<24|e<<16|t<<8|Math.round(255*r)<<0)>>>0},he=function(A,e){e=e.filter($A);if(3===e.length){var t=e.map(Qe),r=t[0],B=t[1],t=t[2];return Fe(r,B,t,1)}if(4!==e.length)return 0;e=e.map(Qe),r=e[0],B=e[1],t=e[2],e=e[3];return Fe(r,B,t,e)};function de(A,e,t){return t<0&&(t+=1),1<=t&&--t,t<1/6?(e-A)*t*6+A:t<.5?e:t<2/3?6*(e-A)*(2/3-t)+A:A}function fe(A,e){return ue(A,JA.create(e).parseComponentValue())}function He(A,e){return A=ue(A,e[0]),(e=e[1])&&te(e)?{color:A,stop:e}:{color:A,stop:null}}function pe(A,t){var e=A[0],r=A[A.length-1];null===e.stop&&(e.stop=ae),null===r.stop&&(r.stop=we);for(var B=[],n=0,s=0;s<A.length;s++){var o=A[s].stop;null!==o?(n<(o=Ue(o,t))?B.push(o):B.push(n),n=o):B.push(null)}for(var i=null,s=0;s<B.length;s++){var Q=B[s];if(null===Q)null===i&&(i=s);else if(null!==i){for(var c=s-i,a=(Q-B[i-1])/(1+c),g=1;g<=c;g++)B[i+g-1]=a*g;i=null}}return A.map(function(A,e){return{color:A.color,stop:Math.max(Math.min(1,B[e]/t),0)}})}function Ee(A,e,t){var r="number"==typeof A?A:(s=e/2,r=(n=t)/2,s=Ue((B=A)[0],e)-s,n=r-Ue(B[1],n),(Math.atan2(n,s)+2*Math.PI)%(2*Math.PI)),B=Math.abs(e*Math.sin(r))+Math.abs(t*Math.cos(r)),n=e/2,s=t/2,e=B/2,t=Math.sin(r-Math.PI/2)*e,e=Math.cos(r-Math.PI/2)*e;return[B,n-e,n+e,s-t,s+t]}function Ie(A,e){return Math.sqrt(A*A+e*e)}function ye(A,e,B,n,s){return[[0,0],[0,e],[A,0],[A,e]].reduce(function(A,e){var t=e[0],r=e[1],r=Ie(B-t,n-r);return(s?r<A.optimumDistance:r>A.optimumDistance)?{optimumCorner:e,optimumDistance:r}:A},{optimumDistance:s?1/0:-1/0,optimumCorner:null}).optimumCorner}var Ke=function(A,e){var t=e.filter($A),r=t[0],B=t[1],n=t[2],e=t[3],t=(17===r.type?Ce(r.number):le(A,r))/(2*Math.PI),A=te(B)?B.number/100:0,r=te(n)?n.number/100:0,B=void 0!==e&&te(e)?Ue(e,1):1;if(0==A)return Fe(255*r,255*r,255*r,1);n=r<=.5?r*(1+A):r+A-r*A,e=2*r-n,A=de(e,n,t+1/3),r=de(e,n,t),t=de(e,n,t-1/3);return Fe(255*A,255*r,255*t,B)},me={hsl:Ke,hsla:Ke,rgb:he,rgba:he},Le={ALICEBLUE:4042850303,ANTIQUEWHITE:4209760255,AQUA:16777215,AQUAMARINE:2147472639,AZURE:4043309055,BEIGE:4126530815,BISQUE:4293182719,BLACK:255,BLANCHEDALMOND:4293643775,BLUE:65535,BLUEVIOLET:2318131967,BROWN:2771004159,BURLYWOOD:3736635391,CADETBLUE:1604231423,CHARTREUSE:2147418367,CHOCOLATE:3530104575,CORAL:4286533887,CORNFLOWERBLUE:1687547391,CORNSILK:4294499583,CRIMSON:3692313855,CYAN:16777215,DARKBLUE:35839,DARKCYAN:9145343,DARKGOLDENROD:3095837695,DARKGRAY:2846468607,DARKGREEN:6553855,DARKGREY:2846468607,DARKKHAKI:3182914559,DARKMAGENTA:2332068863,DARKOLIVEGREEN:1433087999,DARKORANGE:4287365375,DARKORCHID:2570243327,DARKRED:2332033279,DARKSALMON:3918953215,DARKSEAGREEN:2411499519,DARKSLATEBLUE:1211993087,DARKSLATEGRAY:793726975,DARKSLATEGREY:793726975,DARKTURQUOISE:13554175,DARKVIOLET:2483082239,DEEPPINK:4279538687,DEEPSKYBLUE:12582911,DIMGRAY:1768516095,DIMGREY:1768516095,DODGERBLUE:512819199,FIREBRICK:2988581631,FLORALWHITE:4294635775,FORESTGREEN:579543807,FUCHSIA:4278255615,GAINSBORO:3705462015,GHOSTWHITE:4177068031,GOLD:4292280575,GOLDENROD:3668254975,GRAY:2155905279,GREEN:8388863,GREENYELLOW:2919182335,GREY:2155905279,HONEYDEW:4043305215,HOTPINK:4285117695,INDIANRED:3445382399,INDIGO:1258324735,IVORY:4294963455,KHAKI:4041641215,LAVENDER:3873897215,LAVENDERBLUSH:4293981695,LAWNGREEN:2096890111,LEMONCHIFFON:4294626815,LIGHTBLUE:2916673279,LIGHTCORAL:4034953471,LIGHTCYAN:3774873599,LIGHTGOLDENRODYELLOW:4210742015,LIGHTGRAY:3553874943,LIGHTGREEN:2431553791,LIGHTGREY:3553874943,LIGHTPINK:4290167295,LIGHTSALMON:4288707327,LIGHTSEAGREEN:548580095,LIGHTSKYBLUE:2278488831,LIGHTSLATEGRAY:2005441023,LIGHTSLATEGREY:2005441023,LIGHTSTEELBLUE:2965692159,LIGHTYELLOW:4294959359,LIME:16711935,LIMEGREEN:852308735,LINEN:4210091775,MAGENTA:4278255615,MAROON:2147483903,MEDIUMAQUAMARINE:1724754687,MEDIUMBLUE:52735,MEDIUMORCHID:3126187007,MEDIUMPURPLE:2473647103,MEDIUMSEAGREEN:1018393087,MEDIUMSLATEBLUE:2070474495,MEDIUMSPRINGGREEN:16423679,MEDIUMTURQUOISE:1221709055,MEDIUMVIOLETRED:3340076543,MIDNIGHTBLUE:421097727,MINTCREAM:4127193855,MISTYROSE:4293190143,MOCCASIN:4293178879,NAVAJOWHITE:4292783615,NAVY:33023,OLDLACE:4260751103,OLIVE:2155872511,OLIVEDRAB:1804477439,ORANGE:4289003775,ORANGERED:4282712319,ORCHID:3664828159,PALEGOLDENROD:4008225535,PALEGREEN:2566625535,PALETURQUOISE:2951671551,PALEVIOLETRED:3681588223,PAPAYAWHIP:4293907967,PEACHPUFF:4292524543,PERU:3448061951,PINK:4290825215,PLUM:3718307327,POWDERBLUE:2967529215,PURPLE:2147516671,REBECCAPURPLE:1714657791,RED:4278190335,ROSYBROWN:3163525119,ROYALBLUE:1097458175,SADDLEBROWN:2336560127,SALMON:4202722047,SANDYBROWN:4104413439,SEAGREEN:780883967,SEASHELL:4294307583,SIENNA:2689740287,SILVER:3233857791,SKYBLUE:2278484991,SLATEBLUE:1784335871,SLATEGRAY:1887473919,SLATEGREY:1887473919,SNOW:4294638335,SPRINGGREEN:16744447,STEELBLUE:1182971135,TAN:3535047935,TEAL:8421631,THISTLE:3636451583,TOMATO:4284696575,TRANSPARENT:0,TURQUOISE:1088475391,VIOLET:4001558271,WHEAT:4125012991,WHITE:4294967295,WHITESMOKE:4126537215,YELLOW:4294902015,YELLOWGREEN:2597139199},be={name:"background-clip",initialValue:"border-box",prefix:!1,type:1,parse:function(A,e){return e.map(function(A){if(_A(A))switch(A.value){case"padding-box":return 1;case"content-box":return 2}return 0})}},De={name:"background-color",initialValue:"transparent",prefix:!1,type:3,format:"color"},Ke=function(t,A){var r=Ce(180),B=[];return Ae(A).forEach(function(A,e){if(0===e){e=A[0];if(20===e.type&&-1!==["top","left","right","bottom"].indexOf(e.value))return void(r=se(A));if(ne(e))return void(r=(le(t,e)+Ce(270))%Ce(360))}A=He(t,A);B.push(A)}),{angle:r,stops:B,type:1}},ve="closest-side",xe="farthest-side",Me="closest-corner",Se="farthest-corner",Te="ellipse",Ge="contain",he=function(r,A){var B=0,n=3,s=[],o=[];return Ae(A).forEach(function(A,e){var t=!0;0===e?t=A.reduce(function(A,e){if(_A(e))switch(e.value){case"center":return o.push(ge),!1;case"top":case"left":return o.push(ae),!1;case"right":case"bottom":return o.push(we),!1}else if(te(e)||ee(e))return o.push(e),!1;return A},t):1===e&&(t=A.reduce(function(A,e){if(_A(e))switch(e.value){case"circle":return B=0,!1;case Te:return!(B=1);case Ge:case ve:return n=0,!1;case xe:return!(n=1);case Me:return!(n=2);case"cover":case Se:return!(n=3)}else if(ee(e)||te(e))return(n=!Array.isArray(n)?[]:n).push(e),!1;return A},t)),t&&(A=He(r,A),s.push(A))}),{size:n,shape:B,stops:s,position:o,type:2}},Oe=function(A,e){if(22===e.type){var t={url:e.value,type:0};return A.cache.addImage(e.value),t}if(18!==e.type)throw new Error("Unsupported image type "+e.type);t=ke[e.name];if(void 0===t)throw new Error('Attempting to parse an unsupported image function "'+e.name+'"');return t(A,e.values)};var Ve,ke={"linear-gradient":function(t,A){var r=Ce(180),B=[];return Ae(A).forEach(function(A,e){if(0===e){e=A[0];if(20===e.type&&"to"===e.value)return void(r=se(A));if(ne(e))return void(r=le(t,e))}A=He(t,A);B.push(A)}),{angle:r,stops:B,type:1}},"-moz-linear-gradient":Ke,"-ms-linear-gradient":Ke,"-o-linear-gradient":Ke,"-webkit-linear-gradient":Ke,"radial-gradient":function(B,A){var n=0,s=3,o=[],i=[];return Ae(A).forEach(function(A,e){var t,r=!0;0===e&&(t=!1,r=A.reduce(function(A,e){if(t)if(_A(e))switch(e.value){case"center":return i.push(ge),A;case"top":case"left":return i.push(ae),A;case"right":case"bottom":return i.push(we),A}else(te(e)||ee(e))&&i.push(e);else if(_A(e))switch(e.value){case"circle":return n=0,!1;case Te:return!(n=1);case"at":return!(t=!0);case ve:return s=0,!1;case"cover":case xe:return!(s=1);case Ge:case Me:return!(s=2);case Se:return!(s=3)}else if(ee(e)||te(e))return(s=!Array.isArray(s)?[]:s).push(e),!1;return A},r)),r&&(A=He(B,A),o.push(A))}),{size:s,shape:n,stops:o,position:i,type:2}},"-moz-radial-gradient":he,"-ms-radial-gradient":he,"-o-radial-gradient":he,"-webkit-radial-gradient":he,"-webkit-gradient":function(r,A){var e=Ce(180),B=[],n=1;return Ae(A).forEach(function(A,e){var t,A=A[0];if(0===e){if(_A(A)&&"linear"===A.value)return void(n=1);if(_A(A)&&"radial"===A.value)return void(n=2)}18===A.type&&("from"===A.name?(t=ue(r,A.values[0]),B.push({stop:ae,color:t})):"to"===A.name?(t=ue(r,A.values[0]),B.push({stop:we,color:t})):"color-stop"!==A.name||2===(A=A.values.filter($A)).length&&(t=ue(r,A[1]),A=A[0],ZA(A)&&B.push({stop:{type:16,number:100*A.number,flags:A.flags},color:t})))}),1===n?{angle:(e+Ce(180))%Ce(360),stops:B,type:n}:{size:3,shape:0,stops:B,position:[],type:n}}},Re={name:"background-image",initialValue:"none",type:1,prefix:!1,parse:function(e,A){if(0===A.length)return[];var t=A[0];return 20===t.type&&"none"===t.value?[]:A.filter(function(A){return $A(A)&&!(20===(A=A).type&&"none"===A.value||18===A.type&&!ke[A.name])}).map(function(A){return Oe(e,A)})}},Ne={name:"background-origin",initialValue:"border-box",prefix:!1,type:1,parse:function(A,e){return e.map(function(A){if(_A(A))switch(A.value){case"padding-box":return 1;case"content-box":return 2}return 0})}},Pe={name:"background-position",initialValue:"0% 0%",type:1,prefix:!1,parse:function(A,e){return Ae(e).map(function(A){return A.filter(te)}).map(re)}},Xe={name:"background-repeat",initialValue:"repeat",prefix:!1,type:1,parse:function(A,e){return Ae(e).map(function(A){return A.filter(_A).map(function(A){return A.value}).join(" ")}).map(Je)}},Je=function(A){switch(A){case"no-repeat":return 1;case"repeat-x":case"repeat no-repeat":return 2;case"repeat-y":case"no-repeat repeat":return 3;default:return 0}};(he=Ve=Ve||{}).AUTO="auto",he.CONTAIN="contain";function Ye(A,e){return _A(A)&&"normal"===A.value?1.2*e:17===A.type?e*A.number:te(A)?Ue(A,e):e}var We,Ze,_e={name:"background-size",initialValue:"0",prefix:!(he.COVER="cover"),type:1,parse:function(A,e){return Ae(e).map(function(A){return A.filter(qe)})}},qe=function(A){return _A(A)||te(A)},he=function(A){return{name:"border-"+A+"-color",initialValue:"transparent",prefix:!1,type:3,format:"color"}},je=he("top"),ze=he("right"),$e=he("bottom"),At=he("left"),he=function(A){return{name:"border-radius-"+A,initialValue:"0 0",prefix:!1,type:1,parse:function(A,e){return re(e.filter(te))}}},et=he("top-left"),tt=he("top-right"),rt=he("bottom-right"),Bt=he("bottom-left"),he=function(A){return{name:"border-"+A+"-style",initialValue:"solid",prefix:!1,type:2,parse:function(A,e){switch(e){case"none":return 0;case"dashed":return 2;case"dotted":return 3;case"double":return 4}return 1}}},nt=he("top"),st=he("right"),ot=he("bottom"),it=he("left"),he=function(A){return{name:"border-"+A+"-width",initialValue:"0",type:0,prefix:!1,parse:function(A,e){return WA(e)?e.number:0}}},Qt=he("top"),ct=he("right"),at=he("bottom"),gt=he("left"),wt={name:"color",initialValue:"transparent",prefix:!1,type:3,format:"color"},Ut={name:"direction",initialValue:"ltr",prefix:!1,type:2,parse:function(A,e){return"rtl"!==e?0:1}},lt={name:"display",initialValue:"inline-block",prefix:!1,type:1,parse:function(A,e){return e.filter(_A).reduce(function(A,e){return A|Ct(e.value)},0)}},Ct=function(A){switch(A){case"block":case"-webkit-box":return 2;case"inline":return 4;case"run-in":return 8;case"flow":return 16;case"flow-root":return 32;case"table":return 64;case"flex":case"-webkit-flex":return 128;case"grid":case"-ms-grid":return 256;case"ruby":return 512;case"subgrid":return 1024;case"list-item":return 2048;case"table-row-group":return 4096;case"table-header-group":return 8192;case"table-footer-group":return 16384;case"table-row":return 32768;case"table-cell":return 65536;case"table-column-group":return 131072;case"table-column":return 262144;case"table-caption":return 524288;case"ruby-base":return 1048576;case"ruby-text":return 2097152;case"ruby-base-container":return 4194304;case"ruby-text-container":return 8388608;case"contents":return 16777216;case"inline-block":return 33554432;case"inline-list-item":return 67108864;case"inline-table":return 134217728;case"inline-flex":return 268435456;case"inline-grid":return 536870912}return 0},ut={name:"float",initialValue:"none",prefix:!1,type:2,parse:function(A,e){switch(e){case"left":return 1;case"right":return 2;case"inline-start":return 3;case"inline-end":return 4}return 0}},Ft={name:"letter-spacing",initialValue:"0",prefix:!1,type:0,parse:function(A,e){return!(20===e.type&&"normal"===e.value||17!==e.type&&15!==e.type)?e.number:0}},ht={name:"line-break",initialValue:(he=We=We||{}).NORMAL="normal",prefix:!(he.STRICT="strict"),type:2,parse:function(A,e){return"strict"!==e?We.NORMAL:We.STRICT}},dt={name:"line-height",initialValue:"normal",prefix:!1,type:4},ft={name:"list-style-image",initialValue:"none",type:0,prefix:!1,parse:function(A,e){return 20===e.type&&"none"===e.value?null:Oe(A,e)}},Ht={name:"list-style-position",initialValue:"outside",prefix:!1,type:2,parse:function(A,e){return"inside"!==e?1:0}},pt={name:"list-style-type",initialValue:"none",prefix:!1,type:2,parse:function(A,e){switch(e){case"disc":return 0;case"circle":return 1;case"square":return 2;case"decimal":return 3;case"cjk-decimal":return 4;case"decimal-leading-zero":return 5;case"lower-roman":return 6;case"upper-roman":return 7;case"lower-greek":return 8;case"lower-alpha":return 9;case"upper-alpha":return 10;case"arabic-indic":return 11;case"armenian":return 12;case"bengali":return 13;case"cambodian":return 14;case"cjk-earthly-branch":return 15;case"cjk-heavenly-stem":return 16;case"cjk-ideographic":return 17;case"devanagari":return 18;case"ethiopic-numeric":return 19;case"georgian":return 20;case"gujarati":return 21;case"gurmukhi":case"hebrew":return 22;case"hiragana":return 23;case"hiragana-iroha":return 24;case"japanese-formal":return 25;case"japanese-informal":return 26;case"kannada":return 27;case"katakana":return 28;case"katakana-iroha":return 29;case"khmer":return 30;case"korean-hangul-formal":return 31;case"korean-hanja-formal":return 32;case"korean-hanja-informal":return 33;case"lao":return 34;case"lower-armenian":return 35;case"malayalam":return 36;case"mongolian":return 37;case"myanmar":return 38;case"oriya":return 39;case"persian":return 40;case"simp-chinese-formal":return 41;case"simp-chinese-informal":return 42;case"tamil":return 43;case"telugu":return 44;case"thai":return 45;case"tibetan":return 46;case"trad-chinese-formal":return 47;case"trad-chinese-informal":return 48;case"upper-armenian":return 49;case"disclosure-open":return 50;case"disclosure-closed":return 51;default:return-1}}},he=function(A){return{name:"margin-"+A,initialValue:"0",prefix:!1,type:4}},Et=he("top"),It=he("right"),yt=he("bottom"),Kt=he("left"),mt={name:"overflow",initialValue:"visible",prefix:!1,type:1,parse:function(A,e){return e.filter(_A).map(function(A){switch(A.value){case"hidden":return 1;case"scroll":return 2;case"clip":return 3;case"auto":return 4;default:return 0}})}},Lt={name:"overflow-wrap",initialValue:"normal",prefix:!1,type:2,parse:function(A,e){return"break-word"!==e?"normal":"break-word"}},he=function(A){return{name:"padding-"+A,initialValue:"0",prefix:!1,type:3,format:"length-percentage"}},bt=he("top"),Dt=he("right"),vt=he("bottom"),xt=he("left"),Mt={name:"text-align",initialValue:"left",prefix:!1,type:2,parse:function(A,e){switch(e){case"right":return 2;case"center":case"justify":return 1;default:return 0}}},St={name:"position",initialValue:"static",prefix:!1,type:2,parse:function(A,e){switch(e){case"relative":return 1;case"absolute":return 2;case"fixed":return 3;case"sticky":return 4}return 0}},Tt={name:"text-shadow",initialValue:"none",type:1,prefix:!1,parse:function(n,A){return 1===A.length&&jA(A[0],"none")?[]:Ae(A).map(function(A){for(var e={color:Le.TRANSPARENT,offsetX:ae,offsetY:ae,blur:ae},t=0,r=0;r<A.length;r++){var B=A[r];ee(B)?(0===t?e.offsetX=B:1===t?e.offsetY=B:e.blur=B,t++):e.color=ue(n,B)}return e})}},Gt={name:"text-transform",initialValue:"none",prefix:!1,type:2,parse:function(A,e){switch(e){case"uppercase":return 2;case"lowercase":return 1;case"capitalize":return 3}return 0}},Ot={name:"transform",initialValue:"none",prefix:!0,type:0,parse:function(A,e){if(20===e.type&&"none"===e.value)return null;if(18!==e.type)return null;var t=Vt[e.name];if(void 0===t)throw new Error('Attempting to parse an unsupported transform function "'+e.name+'"');return t(e.values)}},Vt={matrix:function(A){A=A.filter(function(A){return 17===A.type}).map(function(A){return A.number});return 6===A.length?A:null},matrix3d:function(A){var e=A.filter(function(A){return 17===A.type}).map(function(A){return A.number}),t=e[0],r=e[1];e[2],e[3];var B=e[4],n=e[5];e[6],e[7],e[8],e[9],e[10],e[11];var s=e[12],A=e[13];return e[14],e[15],16===e.length?[t,r,B,n,s,A]:null}},he={type:16,number:50,flags:4},kt=[he,he],Rt={name:"transform-origin",initialValue:"50% 50%",prefix:!0,type:1,parse:function(A,e){e=e.filter(te);return 2!==e.length?kt:[e[0],e[1]]}},Nt={name:"visible",initialValue:"none",prefix:!1,type:2,parse:function(A,e){switch(e){case"hidden":return 1;case"collapse":return 2;default:return 0}}};(he=Ze=Ze||{}).NORMAL="normal",he.BREAK_ALL="break-all";function Pt(A,e){return 0!=(A&e)}function Xt(A,e,t){return(A=A&&A[Math.min(e,A.length-1)])?t?A.open:A.close:""}var Jt={name:"word-break",initialValue:"normal",prefix:!(he.KEEP_ALL="keep-all"),type:2,parse:function(A,e){switch(e){case"break-all":return Ze.BREAK_ALL;case"keep-all":return Ze.KEEP_ALL;default:return Ze.NORMAL}}},Yt={name:"z-index",initialValue:"auto",prefix:!1,type:0,parse:function(A,e){if(20===e.type)return{auto:!0,order:0};if(ZA(e))return{auto:!1,order:e.number};throw new Error("Invalid z-index number parsed")}},Wt=function(A,e){if(15===e.type)switch(e.unit.toLowerCase()){case"s":return 1e3*e.number;case"ms":return e.number}throw new Error("Unsupported time type")},Zt={name:"opacity",initialValue:"1",type:0,prefix:!1,parse:function(A,e){return ZA(e)?e.number:1}},_t={name:"text-decoration-color",initialValue:"transparent",prefix:!1,type:3,format:"color"},qt={name:"text-decoration-line",initialValue:"none",prefix:!1,type:1,parse:function(A,e){return e.filter(_A).map(function(A){switch(A.value){case"underline":return 1;case"overline":return 2;case"line-through":return 3;case"none":return 4}return 0}).filter(function(A){return 0!==A})}},jt={name:"font-family",initialValue:"",prefix:!1,type:1,parse:function(A,e){var t=[],r=[];return e.forEach(function(A){switch(A.type){case 20:case 0:t.push(A.value);break;case 17:t.push(A.number.toString());break;case 4:r.push(t.join(" ")),t.length=0}}),t.length&&r.push(t.join(" ")),r.map(function(A){return-1===A.indexOf(" ")?A:"'"+A+"'"})}},zt={name:"font-size",initialValue:"0",prefix:!1,type:3,format:"length"},$t={name:"font-weight",initialValue:"normal",type:0,prefix:!1,parse:function(A,e){return ZA(e)?e.number:!_A(e)||"bold"!==e.value?400:700}},Ar={name:"font-variant",initialValue:"none",type:1,prefix:!1,parse:function(A,e){return e.filter(_A).map(function(A){return A.value})}},er={name:"font-style",initialValue:"normal",prefix:!1,type:2,parse:function(A,e){switch(e){case"oblique":return"oblique";case"italic":return"italic";default:return"normal"}}},tr={name:"content",initialValue:"none",type:1,prefix:!1,parse:function(A,e){if(0===e.length)return[];var t=e[0];return 20===t.type&&"none"===t.value?[]:e}},rr={name:"counter-increment",initialValue:"none",prefix:!0,type:1,parse:function(A,e){if(0===e.length)return null;var t=e[0];if(20===t.type&&"none"===t.value)return null;for(var r=[],B=e.filter(zA),n=0;n<B.length;n++){var s=B[n],o=B[n+1];20===s.type&&(o=o&&ZA(o)?o.number:1,r.push({counter:s.value,increment:o}))}return r}},Br={name:"counter-reset",initialValue:"none",prefix:!0,type:1,parse:function(A,e){if(0===e.length)return[];for(var t=[],r=e.filter(zA),B=0;B<r.length;B++){var n=r[B],s=r[B+1];_A(n)&&"none"!==n.value&&(s=s&&ZA(s)?s.number:0,t.push({counter:n.value,reset:s}))}return t}},nr={name:"duration",initialValue:"0s",prefix:!1,type:1,parse:function(e,A){return A.filter(WA).map(function(A){return Wt(e,A)})}},sr={name:"quotes",initialValue:"none",prefix:!0,type:1,parse:function(A,e){if(0===e.length)return null;var t=e[0];if(20===t.type&&"none"===t.value)return null;var r=[],B=e.filter(qA);if(B.length%2!=0)return null;for(var n=0;n<B.length;n+=2){var s=B[n].value,o=B[n+1].value;r.push({open:s,close:o})}return r}},or={name:"box-shadow",initialValue:"none",type:1,prefix:!1,parse:function(n,A){return 1===A.length&&jA(A[0],"none")?[]:Ae(A).map(function(A){for(var e={color:255,offsetX:ae,offsetY:ae,blur:ae,spread:ae,inset:!1},t=0,r=0;r<A.length;r++){var B=A[r];jA(B,"inset")?e.inset=!0:ee(B)?(0===t?e.offsetX=B:1===t?e.offsetY=B:2===t?e.blur=B:e.spread=B,t++):e.color=ue(n,B)}return e})}},ir={name:"paint-order",initialValue:"normal",prefix:!1,type:1,parse:function(A,e){var t=[];return e.filter(_A).forEach(function(A){switch(A.value){case"stroke":t.push(1);break;case"fill":t.push(0);break;case"markers":t.push(2)}}),[0,1,2].forEach(function(A){-1===t.indexOf(A)&&t.push(A)}),t}},Qr={name:"-webkit-text-stroke-color",initialValue:"currentcolor",prefix:!1,type:3,format:"color"},cr={name:"-webkit-text-stroke-width",initialValue:"0",type:0,prefix:!1,parse:function(A,e){return WA(e)?e.number:0}},ar=(gr.prototype.isVisible=function(){return 0<this.display&&0<this.opacity&&0===this.visibility},gr.prototype.isTransparent=function(){return oe(this.backgroundColor)},gr.prototype.isTransformed=function(){return null!==this.transform},gr.prototype.isPositioned=function(){return 0!==this.position},gr.prototype.isPositionedWithZIndex=function(){return this.isPositioned()&&!this.zIndex.auto},gr.prototype.isFloating=function(){return 0!==this.float},gr.prototype.isInlineLevel=function(){return Pt(this.display,4)||Pt(this.display,33554432)||Pt(this.display,268435456)||Pt(this.display,536870912)||Pt(this.display,67108864)||Pt(this.display,134217728)},gr);function gr(A,e){this.animationDuration=lr(A,nr,e.animationDuration),this.backgroundClip=lr(A,be,e.backgroundClip),this.backgroundColor=lr(A,De,e.backgroundColor),this.backgroundImage=lr(A,Re,e.backgroundImage),this.backgroundOrigin=lr(A,Ne,e.backgroundOrigin),this.backgroundPosition=lr(A,Pe,e.backgroundPosition),this.backgroundRepeat=lr(A,Xe,e.backgroundRepeat),this.backgroundSize=lr(A,_e,e.backgroundSize),this.borderTopColor=lr(A,je,e.borderTopColor),this.borderRightColor=lr(A,ze,e.borderRightColor),this.borderBottomColor=lr(A,$e,e.borderBottomColor),this.borderLeftColor=lr(A,At,e.borderLeftColor),this.borderTopLeftRadius=lr(A,et,e.borderTopLeftRadius),this.borderTopRightRadius=lr(A,tt,e.borderTopRightRadius),this.borderBottomRightRadius=lr(A,rt,e.borderBottomRightRadius),this.borderBottomLeftRadius=lr(A,Bt,e.borderBottomLeftRadius),this.borderTopStyle=lr(A,nt,e.borderTopStyle),this.borderRightStyle=lr(A,st,e.borderRightStyle),this.borderBottomStyle=lr(A,ot,e.borderBottomStyle),this.borderLeftStyle=lr(A,it,e.borderLeftStyle),this.borderTopWidth=lr(A,Qt,e.borderTopWidth),this.borderRightWidth=lr(A,ct,e.borderRightWidth),this.borderBottomWidth=lr(A,at,e.borderBottomWidth),this.borderLeftWidth=lr(A,gt,e.borderLeftWidth),this.boxShadow=lr(A,or,e.boxShadow),this.color=lr(A,wt,e.color),this.direction=lr(A,Ut,e.direction),this.display=lr(A,lt,e.display),this.float=lr(A,ut,e.cssFloat),this.fontFamily=lr(A,jt,e.fontFamily),this.fontSize=lr(A,zt,e.fontSize),this.fontStyle=lr(A,er,e.fontStyle),this.fontVariant=lr(A,Ar,e.fontVariant),this.fontWeight=lr(A,$t,e.fontWeight),this.letterSpacing=lr(A,Ft,e.letterSpacing),this.lineBreak=lr(A,ht,e.lineBreak),this.lineHeight=lr(A,dt,e.lineHeight),this.listStyleImage=lr(A,ft,e.listStyleImage),this.listStylePosition=lr(A,Ht,e.listStylePosition),this.listStyleType=lr(A,pt,e.listStyleType),this.marginTop=lr(A,Et,e.marginTop),this.marginRight=lr(A,It,e.marginRight),this.marginBottom=lr(A,yt,e.marginBottom),this.marginLeft=lr(A,Kt,e.marginLeft),this.opacity=lr(A,Zt,e.opacity);var t=lr(A,mt,e.overflow);this.overflowX=t[0],this.overflowY=t[1<t.length?1:0],this.overflowWrap=lr(A,Lt,e.overflowWrap),this.paddingTop=lr(A,bt,e.paddingTop),this.paddingRight=lr(A,Dt,e.paddingRight),this.paddingBottom=lr(A,vt,e.paddingBottom),this.paddingLeft=lr(A,xt,e.paddingLeft),this.paintOrder=lr(A,ir,e.paintOrder),this.position=lr(A,St,e.position),this.textAlign=lr(A,Mt,e.textAlign),this.textDecorationColor=lr(A,_t,null!==(t=e.textDecorationColor)&&void 0!==t?t:e.color),this.textDecorationLine=lr(A,qt,null!==(t=e.textDecorationLine)&&void 0!==t?t:e.textDecoration),this.textShadow=lr(A,Tt,e.textShadow),this.textTransform=lr(A,Gt,e.textTransform),this.transform=lr(A,Ot,e.transform),this.transformOrigin=lr(A,Rt,e.transformOrigin),this.visibility=lr(A,Nt,e.visibility),this.webkitTextStrokeColor=lr(A,Qr,e.webkitTextStrokeColor),this.webkitTextStrokeWidth=lr(A,cr,e.webkitTextStrokeWidth),this.wordBreak=lr(A,Jt,e.wordBreak),this.zIndex=lr(A,Yt,e.zIndex)}for(var wr=function(A,e){this.content=lr(A,tr,e.content),this.quotes=lr(A,sr,e.quotes)},Ur=function(A,e){this.counterIncrement=lr(A,rr,e.counterIncrement),this.counterReset=lr(A,Br,e.counterReset)},lr=function(A,e,t){var r=new PA,t=null!=t?t.toString():e.initialValue;r.write(t);var B=new JA(r.read());switch(e.type){case 2:var n=B.parseComponentValue();return e.parse(A,_A(n)?n.value:e.initialValue);case 0:return e.parse(A,B.parseComponentValue());case 1:return e.parse(A,B.parseComponentValues());case 4:return B.parseComponentValue();case 3:switch(e.format){case"angle":return le(A,B.parseComponentValue());case"color":return ue(A,B.parseComponentValue());case"image":return Oe(A,B.parseComponentValue());case"length":var s=B.parseComponentValue();return ee(s)?s:ae;case"length-percentage":s=B.parseComponentValue();return te(s)?s:ae;case"time":return Wt(A,B.parseComponentValue())}}},Cr=function(A,e){A=function(A){switch(A.getAttribute("data-html2canvas-debug")){case"all":return 1;case"clone":return 2;case"parse":return 3;case"render":return 4;default:return 0}}(A);return 1===A||e===A},ur=function(A,e){this.context=A,this.textNodes=[],this.elements=[],this.flags=0,Cr(e,3),this.styles=new ar(A,window.getComputedStyle(e,null)),JB(e)&&(this.styles.animationDuration.some(function(A){return 0<A})&&(e.style.animationDuration="0s"),null!==this.styles.transform&&(e.style.transform="none")),this.bounds=f(this.context,e),Cr(e,4)&&(this.flags|=16)},Fr="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",hr="undefined"==typeof Uint8Array?[]:new Uint8Array(256),dr=0;dr<Fr.length;dr++)hr[Fr.charCodeAt(dr)]=dr;function fr(A,e,t){return A.slice?A.slice(e,t):new Uint16Array(Array.prototype.slice.call(A,e,t))}var Hr=(pr.prototype.get=function(A){var e;if(0<=A){if(A<55296||56319<A&&A<=65535)return e=this.index[A>>5],this.data[e=(e<<2)+(31&A)];if(A<=65535)return e=this.index[2048+(A-55296>>5)],this.data[e=(e<<2)+(31&A)];if(A<this.highStart)return e=this.index[e=2080+(A>>11)],e=this.index[e+=A>>5&63],this.data[e=(e<<2)+(31&A)];if(A<=1114111)return this.data[this.highValueIndex]}return this.errorValue},pr);function pr(A,e,t,r,B,n){this.initialValue=A,this.errorValue=e,this.highStart=t,this.highValueIndex=r,this.index=B,this.data=n}for(var Er="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",Ir="undefined"==typeof Uint8Array?[]:new Uint8Array(256),yr=0;yr<Er.length;yr++)Ir[Er.charCodeAt(yr)]=yr;function Kr(A){return kr.get(A)}function mr(A){var t=function(A){for(var e=[],t=0,r=A.length;t<r;){var B,n=A.charCodeAt(t++);55296<=n&&n<=56319&&t<r?56320==(64512&(B=A.charCodeAt(t++)))?e.push(((1023&n)<<10)+(1023&B)+65536):(e.push(n),t--):e.push(n)}return e}(A),r=t.length,B=0,n=0,s=t.map(Kr);return{next:function(){if(r<=B)return{done:!0,value:null};for(var A=Rr;B<r&&(A=function(A,e){var t=e-2,r=A[t],B=A[e-1],e=A[e];if(2===B&&3===e)return Rr;if(2===B||3===B||4===B)return"÷";if(2===e||3===e||4===e)return"÷";if(B===Tr&&-1!==[Tr,Gr,Or,Vr].indexOf(e))return Rr;if(!(B!==Or&&B!==Gr||e!==Gr&&10!==e))return Rr;if((B===Vr||10===B)&&10===e)return Rr;if(13===e||5===e)return Rr;if(7===e)return Rr;if(1===B)return Rr;if(13===B&&14===e){for(;5===r;)r=A[--t];if(14===r)return Rr}if(15===B&&15===e){for(var n=0;15===r;)n++,r=A[--t];if(n%2==0)return Rr}return"÷"}(s,++B))===Rr;);if(A===Rr&&B!==r)return{done:!0,value:null};var e=function(){for(var A=[],e=0;e<arguments.length;e++)A[e]=arguments[e];if(String.fromCodePoint)return String.fromCodePoint.apply(String,A);var t=A.length;if(!t)return"";for(var r=[],B=-1,n="";++B<t;){var s=A[B];s<=65535?r.push(s):(s-=65536,r.push(55296+(s>>10),s%1024+56320)),(B+1===t||16384<r.length)&&(n+=String.fromCharCode.apply(String,r),r.length=0)}return n}.apply(null,t.slice(n,B));return n=B,{value:e,done:!1}}}}function Lr(A){return 0===A[0]&&255===A[1]&&0===A[2]&&255===A[3]}var br,Dr,vr,xr,Mr,Sr,Tr=8,Gr=9,Or=11,Vr=12,kr=(vr=function(A){var e,t,r,B,n=.75*A.length,s=A.length,o=0;"="===A[A.length-1]&&(n--,"="===A[A.length-2]&&n--);for(var n=new("undefined"!=typeof ArrayBuffer&&"undefined"!=typeof Uint8Array&&void 0!==Uint8Array.prototype.slice?ArrayBuffer:Array)(n),i=Array.isArray(n)?n:new Uint8Array(n),Q=0;Q<s;Q+=4)e=hr[A.charCodeAt(Q)],t=hr[A.charCodeAt(Q+1)],r=hr[A.charCodeAt(Q+2)],B=hr[A.charCodeAt(Q+3)],i[o++]=e<<2|t>>4,i[o++]=(15&t)<<4|r>>2,i[o++]=(3&r)<<6|63&B;return n}(br="AAAAAAAAAAAAEA4AGBkAAFAaAAACAAAAAAAIABAAGAAwADgACAAQAAgAEAAIABAACAAQAAgAEAAIABAACAAQAAgAEAAIABAAQABIAEQATAAIABAACAAQAAgAEAAIABAAVABcAAgAEAAIABAACAAQAGAAaABwAHgAgACIAI4AlgAIABAAmwCjAKgAsAC2AL4AvQDFAMoA0gBPAVYBWgEIAAgACACMANoAYgFkAWwBdAF8AX0BhQGNAZUBlgGeAaMBlQGWAasBswF8AbsBwwF0AcsBYwHTAQgA2wG/AOMBdAF8AekB8QF0AfkB+wHiAHQBfAEIAAMC5gQIAAsCEgIIAAgAFgIeAggAIgIpAggAMQI5AkACygEIAAgASAJQAlgCYAIIAAgACAAKBQoFCgUTBRMFGQUrBSsFCAAIAAgACAAIAAgACAAIAAgACABdAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACABoAmgCrwGvAQgAbgJ2AggAHgEIAAgACADnAXsCCAAIAAgAgwIIAAgACAAIAAgACACKAggAkQKZAggAPADJAAgAoQKkAqwCsgK6AsICCADJAggA0AIIAAgACAAIANYC3gIIAAgACAAIAAgACABAAOYCCAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAkASoB+QIEAAgACAA8AEMCCABCBQgACABJBVAFCAAIAAgACAAIAAgACAAIAAgACABTBVoFCAAIAFoFCABfBWUFCAAIAAgACAAIAAgAbQUIAAgACAAIAAgACABzBXsFfQWFBYoFigWKBZEFigWKBYoFmAWfBaYFrgWxBbkFCAAIAAgACAAIAAgACAAIAAgACAAIAMEFCAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAMgFCADQBQgACAAIAAgACAAIAAgACAAIAAgACAAIAO4CCAAIAAgAiQAIAAgACABAAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAD0AggACAD8AggACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIANYFCAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAMDvwAIAAgAJAIIAAgACAAIAAgACAAIAAgACwMTAwgACAB9BOsEGwMjAwgAKwMyAwsFYgE3A/MEPwMIAEUDTQNRAwgAWQOsAGEDCAAIAAgACAAIAAgACABpAzQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFIQUoBSwFCAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACABtAwgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACABMAEwACAAIAAgACAAIABgACAAIAAgACAC/AAgACAAyAQgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACACAAIAAwAAgACAAIAAgACAAIAAgACAAIAAAARABIAAgACAAIABQASAAIAAgAIABwAEAAjgCIABsAqAC2AL0AigDQAtwC+IJIQqVAZUBWQqVAZUBlQGVAZUBlQGrC5UBlQGVAZUBlQGVAZUBlQGVAXsKlQGVAbAK6wsrDGUMpQzlDJUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAfAKAAuZA64AtwCJALoC6ADwAAgAuACgA/oEpgO6AqsD+AAIAAgAswMIAAgACAAIAIkAuwP5AfsBwwPLAwgACAAIAAgACADRA9kDCAAIAOED6QMIAAgACAAIAAgACADuA/YDCAAIAP4DyQAIAAgABgQIAAgAXQAOBAgACAAIAAgACAAIABMECAAIAAgACAAIAAgACAD8AAQBCAAIAAgAGgQiBCoECAExBAgAEAEIAAgACAAIAAgACAAIAAgACAAIAAgACAA4BAgACABABEYECAAIAAgATAQYAQgAVAQIAAgACAAIAAgACAAIAAgACAAIAFoECAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgAOQEIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAB+BAcACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAEABhgSMBAgACAAIAAgAlAQIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAwAEAAQABAADAAMAAwADAAQABAAEAAQABAAEAAQABHATAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgAdQMIAAgACAAIAAgACAAIAMkACAAIAAgAfQMIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACACFA4kDCAAIAAgACAAIAOcBCAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAIcDCAAIAAgACAAIAAgACAAIAAgACAAIAJEDCAAIAAgACADFAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACABgBAgAZgQIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgAbAQCBXIECAAIAHkECAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACABAAJwEQACjBKoEsgQIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAC6BMIECAAIAAgACAAIAAgACABmBAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgAxwQIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAGYECAAIAAgAzgQIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgAigWKBYoFigWKBYoFigWKBd0FXwUIAOIF6gXxBYoF3gT5BQAGCAaKBYoFigWKBYoFigWKBYoFigWKBYoFigXWBIoFigWKBYoFigWKBYoFigWKBYsFEAaKBYoFigWKBYoFigWKBRQGCACKBYoFigWKBQgACAAIANEECAAIABgGigUgBggAJgYIAC4GMwaKBYoF0wQ3Bj4GigWKBYoFigWKBYoFigWKBYoFigWKBYoFigUIAAgACAAIAAgACAAIAAgAigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWLBf///////wQABAAEAAQABAAEAAQABAAEAAQAAwAEAAQAAgAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAQADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAUAAAAFAAUAAAAFAAUAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEAAQABAAEAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUAAQAAAAUABQAFAAUABQAFAAAAAAAFAAUAAAAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAFAAUAAQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABwAFAAUABQAFAAAABwAHAAcAAAAHAAcABwAFAAEAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAFAAUABQAFAAcABwAFAAUAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAQABAAAAAAAAAAAAAAAFAAUABQAFAAAABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAHAAcABwAHAAcAAAAHAAcAAAAAAAUABQAHAAUAAQAHAAEABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABwABAAUABQAFAAUAAAAAAAAAAAAAAAEAAQABAAEAAQABAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABwAFAAUAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUAAQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQABQANAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQABAAEAAQABAAEAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEAAQABAAEAAQABAAEAAQABAAEAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAABQAHAAUABQAFAAAAAAAAAAcABQAFAAUABQAFAAQABAAEAAQABAAEAAQABAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUAAAAFAAUABQAFAAUAAAAFAAUABQAAAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAAAAAAAAAAAAUABQAFAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAHAAUAAAAHAAcABwAFAAUABQAFAAUABQAFAAUABwAHAAcABwAFAAcABwAAAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABwAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAUABwAHAAUABQAFAAUAAAAAAAcABwAAAAAABwAHAAUAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAABQAFAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAABwAHAAcABQAFAAAAAAAAAAAABQAFAAAAAAAFAAUABQAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAFAAUABQAFAAUAAAAFAAUABwAAAAcABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAFAAUABwAFAAUABQAFAAAAAAAHAAcAAAAAAAcABwAFAAAAAAAAAAAAAAAAAAAABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAcABwAAAAAAAAAHAAcABwAAAAcABwAHAAUAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAABQAHAAcABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABwAHAAcABwAAAAUABQAFAAAABQAFAAUABQAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAcABQAHAAcABQAHAAcAAAAFAAcABwAAAAcABwAFAAUAAAAAAAAAAAAAAAAAAAAFAAUAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAUABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAFAAcABwAFAAUABQAAAAUAAAAHAAcABwAHAAcABwAHAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAHAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAABwAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAUAAAAFAAAAAAAAAAAABwAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABwAFAAUABQAFAAUAAAAFAAUAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABwAFAAUABQAFAAUABQAAAAUABQAHAAcABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABQAFAAAAAAAAAAAABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAcABQAFAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAHAAUABQAFAAUABQAFAAUABwAHAAcABwAHAAcABwAHAAUABwAHAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABwAHAAcABwAFAAUABwAHAAcAAAAAAAAAAAAHAAcABQAHAAcABwAHAAcABwAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAcABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABQAHAAUABQAFAAUABQAFAAUAAAAFAAAABQAAAAAABQAFAAUABQAFAAUABQAFAAcABwAHAAcABwAHAAUABQAFAAUABQAFAAUABQAFAAUAAAAAAAUABQAFAAUABQAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABwAFAAcABwAHAAcABwAFAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAUABQAFAAUABwAHAAUABQAHAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAcABQAFAAcABwAHAAUABwAFAAUABQAHAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAcABwAHAAcABwAHAAUABQAFAAUABQAFAAUABQAHAAcABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUAAAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAcABQAFAAUABQAFAAUABQAAAAAAAAAAAAUAAAAAAAAAAAAAAAAABQAAAAAABwAFAAUAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAAABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUAAAAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAABQAAAAAAAAAFAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAUABQAHAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABwAHAAcABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAFAAUABQAHAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAcABwAFAAUABQAFAAcABwAFAAUABwAHAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAcABwAFAAUABwAHAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAFAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAFAAUABQAAAAAABQAFAAAAAAAAAAAAAAAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABQAFAAcABwAAAAAAAAAAAAAABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABwAFAAcABwAFAAcABwAAAAcABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAAAAAAAAAAAAAAAAAFAAUABQAAAAUABQAAAAAAAAAAAAAABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABQAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABwAFAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAcABQAFAAUABQAFAAUABQAFAAUABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAFAAUABQAHAAcABQAHAAUABQAAAAAAAAAAAAAAAAAFAAAABwAHAAcABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABwAHAAcABwAAAAAABwAHAAAAAAAHAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAAAAAAFAAUABQAFAAUABQAFAAAAAAAAAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAFAAUABQAFAAUABQAFAAUABwAHAAUABQAFAAcABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAHAAcABQAFAAUABQAFAAUABwAFAAcABwAFAAcABQAFAAcABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAHAAcABQAFAAUABQAAAAAABwAHAAcABwAFAAUABwAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABwAHAAUABQAFAAUABQAFAAUABQAHAAcABQAHAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABwAFAAcABwAFAAUABQAFAAUABQAHAAUAAAAAAAAAAAAAAAAAAAAAAAcABwAFAAUABQAFAAcABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAFAAUABQAFAAUABQAFAAUABQAHAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAFAAUABQAFAAAAAAAFAAUABwAHAAcABwAFAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABwAHAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABQAFAAUABQAFAAUABQAAAAUABQAFAAUABQAFAAcABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAAAHAAUABQAFAAUABQAFAAUABwAFAAUABwAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUAAAAAAAAABQAAAAUABQAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAHAAcAAAAFAAUAAAAHAAcABQAHAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABwAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAAAAAAAAAAAAAAAAAAABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAUABQAFAAAAAAAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAAAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAAAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAAABQAFAAUABQAFAAUABQAAAAUABQAAAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAFAAUABQAFAAUADgAOAA4ADgAOAA4ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAAAAAAAAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAMAAwADAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkAAAAAAAAAAAAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAAAAAAAAAAAAsADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwACwAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAOAAAAAAAAAAAADgAOAA4AAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAAAA4ADgAOAA4ADgAOAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4AAAAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4AAAAAAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAAAA4AAAAOAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAADgAAAAAAAAAAAA4AAAAOAAAAAAAAAAAADgAOAA4AAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAAAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAA4ADgAOAA4ADgAOAA4ADgAOAAAADgAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4AAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4AAAAAAAAAAAAAAAAAAAAAAA4ADgAOAA4ADgAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4AAAAOAA4ADgAOAA4ADgAAAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4AAAAAAAAAAAA="),xr=Array.isArray(vr)?function(A){for(var e=A.length,t=[],r=0;r<e;r+=4)t.push(A[r+3]<<24|A[r+2]<<16|A[r+1]<<8|A[r]);return t}(vr):new Uint32Array(vr),Mr=Array.isArray(vr)?function(A){for(var e=A.length,t=[],r=0;r<e;r+=2)t.push(A[r+1]<<8|A[r]);return t}(vr):new Uint16Array(vr),br=fr(Mr,12,xr[4]/2),Dr=2===xr[5]?fr(Mr,(24+xr[4])/2):(vr=xr,Mr=Math.ceil((24+xr[4])/4),vr.slice?vr.slice(Mr,Dr):new Uint32Array(Array.prototype.slice.call(vr,Mr,Dr))),new Hr(xr[0],xr[1],xr[2],xr[3],br,Dr)),Rr="×",Nr=function(A,e,t,r,B){var n="http://www.w3.org/2000/svg",s=document.createElementNS(n,"svg"),n=document.createElementNS(n,"foreignObject");return s.setAttributeNS(null,"width",A.toString()),s.setAttributeNS(null,"height",e.toString()),n.setAttributeNS(null,"width","100%"),n.setAttributeNS(null,"height","100%"),n.setAttributeNS(null,"x",t.toString()),n.setAttributeNS(null,"y",r.toString()),n.setAttributeNS(null,"externalResourcesRequired","true"),s.appendChild(n),n.appendChild(B),s},Pr=function(r){return new Promise(function(A,e){var t=new Image;t.onload=function(){return A(t)},t.onerror=e,t.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent((new XMLSerializer).serializeToString(r))})},Xr={get SUPPORT_RANGE_BOUNDS(){var A=function(A){if(A.createRange){var e=A.createRange();if(e.getBoundingClientRect){var t=A.createElement("boundtest");t.style.height="123px",t.style.display="block",A.body.appendChild(t),e.selectNode(t);e=e.getBoundingClientRect(),e=Math.round(e.height);if(A.body.removeChild(t),123===e)return!0}}return!1}(document);return Object.defineProperty(Xr,"SUPPORT_RANGE_BOUNDS",{value:A}),A},get SUPPORT_WORD_BREAKING(){var A=Xr.SUPPORT_RANGE_BOUNDS&&function(A){var e=A.createElement("boundtest");e.style.width="50px",e.style.display="block",e.style.fontSize="12px",e.style.letterSpacing="0px",e.style.wordSpacing="0px",A.body.appendChild(e);var r=A.createRange();e.innerHTML="function"==typeof"".repeat?"&#128104;".repeat(10):"";var B=e.firstChild,t=Q(B.data).map(function(A){return g(A)}),n=0,s={},t=t.every(function(A,e){r.setStart(B,n),r.setEnd(B,n+A.length);var t=r.getBoundingClientRect();n+=A.length;A=t.x>s.x||t.y>s.y;return s=t,0===e||A});return A.body.removeChild(e),t}(document);return Object.defineProperty(Xr,"SUPPORT_WORD_BREAKING",{value:A}),A},get SUPPORT_SVG_DRAWING(){var A=function(A){var e=new Image,t=A.createElement("canvas"),A=t.getContext("2d");if(!A)return!1;e.src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'></svg>";try{A.drawImage(e,0,0),t.toDataURL()}catch(A){return!1}return!0}(document);return Object.defineProperty(Xr,"SUPPORT_SVG_DRAWING",{value:A}),A},get SUPPORT_FOREIGNOBJECT_DRAWING(){var A="function"==typeof Array.from&&"function"==typeof window.fetch?function(t){var A=t.createElement("canvas"),r=100;A.width=r,A.height=r;var B=A.getContext("2d");if(!B)return Promise.reject(!1);B.fillStyle="rgb(0, 255, 0)",B.fillRect(0,0,r,r);var e=new Image,n=A.toDataURL();e.src=n;e=Nr(r,r,0,0,e);return B.fillStyle="red",B.fillRect(0,0,r,r),Pr(e).then(function(A){B.drawImage(A,0,0);var e=B.getImageData(0,0,r,r).data;B.fillStyle="red",B.fillRect(0,0,r,r);A=t.createElement("div");return A.style.backgroundImage="url("+n+")",A.style.height="100px",Lr(e)?Pr(Nr(r,r,0,0,A)):Promise.reject(!1)}).then(function(A){return B.drawImage(A,0,0),Lr(B.getImageData(0,0,r,r).data)}).catch(function(){return!1})}(document):Promise.resolve(!1);return Object.defineProperty(Xr,"SUPPORT_FOREIGNOBJECT_DRAWING",{value:A}),A},get SUPPORT_CORS_IMAGES(){var A=void 0!==(new Image).crossOrigin;return Object.defineProperty(Xr,"SUPPORT_CORS_IMAGES",{value:A}),A},get SUPPORT_RESPONSE_TYPE(){var A="string"==typeof(new XMLHttpRequest).responseType;return Object.defineProperty(Xr,"SUPPORT_RESPONSE_TYPE",{value:A}),A},get SUPPORT_CORS_XHR(){var A="withCredentials"in new XMLHttpRequest;return Object.defineProperty(Xr,"SUPPORT_CORS_XHR",{value:A}),A},get SUPPORT_NATIVE_TEXT_SEGMENTATION(){var A=!("undefined"==typeof Intl||!Intl.Segmenter);return Object.defineProperty(Xr,"SUPPORT_NATIVE_TEXT_SEGMENTATION",{value:A}),A}},Jr=function(A,e){this.text=A,this.bounds=e},Yr=function(A,e){var t=e.ownerDocument;if(t){var r=t.createElement("html2canvaswrapper");r.appendChild(e.cloneNode(!0));t=e.parentNode;if(t){t.replaceChild(r,e);A=f(A,r);return r.firstChild&&t.replaceChild(r.firstChild,r),A}}return d.EMPTY},Wr=function(A,e,t){var r=A.ownerDocument;if(!r)throw new Error("Node has no owner document");r=r.createRange();return r.setStart(A,e),r.setEnd(A,e+t),r},Zr=function(A){if(Xr.SUPPORT_NATIVE_TEXT_SEGMENTATION){var e=new Intl.Segmenter(void 0,{granularity:"grapheme"});return Array.from(e.segment(A)).map(function(A){return A.segment})}return function(A){for(var e,t=mr(A),r=[];!(e=t.next()).done;)e.value&&r.push(e.value.slice());return r}(A)},_r=function(A,e){return 0!==e.letterSpacing?Zr(A):function(A,e){if(Xr.SUPPORT_NATIVE_TEXT_SEGMENTATION){var t=new Intl.Segmenter(void 0,{granularity:"word"});return Array.from(t.segment(A)).map(function(A){return A.segment})}return jr(A,e)}(A,e)},qr=[32,160,4961,65792,65793,4153,4241],jr=function(A,e){for(var t,r=wA(A,{lineBreak:e.lineBreak,wordBreak:"break-word"===e.overflowWrap?"break-word":e.wordBreak}),B=[];!(t=r.next()).done;)!function(){var A,e;t.value&&(A=t.value.slice(),A=Q(A),e="",A.forEach(function(A){-1===qr.indexOf(A)?e+=g(A):(e.length&&B.push(e),B.push(g(A)),e="")}),e.length&&B.push(e))}();return B},zr=function(A,e,t){var B,n,s,o,i;this.text=$r(e.data,t.textTransform),this.textBounds=(B=A,A=this.text,s=e,A=_r(A,n=t),o=[],i=0,A.forEach(function(A){var e,t,r;n.textDecorationLine.length||0<A.trim().length?Xr.SUPPORT_RANGE_BOUNDS?1<(r=Wr(s,i,A.length).getClientRects()).length?(e=Zr(A),t=0,e.forEach(function(A){o.push(new Jr(A,d.fromDOMRectList(B,Wr(s,t+i,A.length).getClientRects()))),t+=A.length})):o.push(new Jr(A,d.fromDOMRectList(B,r))):(r=s.splitText(A.length),o.push(new Jr(A,Yr(B,s))),s=r):Xr.SUPPORT_RANGE_BOUNDS||(s=s.splitText(A.length)),i+=A.length}),o)},$r=function(A,e){switch(e){case 1:return A.toLowerCase();case 3:return A.replace(AB,eB);case 2:return A.toUpperCase();default:return A}},AB=/(^|\s|:|-|\(|\))([a-z])/g,eB=function(A,e,t){return 0<A.length?e+t.toUpperCase():A},tB=(A(rB,Sr=ur),rB);function rB(A,e){A=Sr.call(this,A,e)||this;return A.src=e.currentSrc||e.src,A.intrinsicWidth=e.naturalWidth,A.intrinsicHeight=e.naturalHeight,A.context.cache.addImage(A.src),A}var BB,nB=(A(sB,BB=ur),sB);function sB(A,e){A=BB.call(this,A,e)||this;return A.canvas=e,A.intrinsicWidth=e.width,A.intrinsicHeight=e.height,A}var oB,iB=(A(QB,oB=ur),QB);function QB(A,e){var t=oB.call(this,A,e)||this,r=new XMLSerializer,A=f(A,e);return e.setAttribute("width",A.width+"px"),e.setAttribute("height",A.height+"px"),t.svg="data:image/svg+xml,"+encodeURIComponent(r.serializeToString(e)),t.intrinsicWidth=e.width.baseVal.value,t.intrinsicHeight=e.height.baseVal.value,t.context.cache.addImage(t.svg),t}var cB,aB=(A(gB,cB=ur),gB);function gB(A,e){A=cB.call(this,A,e)||this;return A.value=e.value,A}var wB,UB=(A(lB,wB=ur),lB);function lB(A,e){A=wB.call(this,A,e)||this;return A.start=e.start,A.reversed="boolean"==typeof e.reversed&&!0===e.reversed,A}var CB,uB=[{type:15,flags:0,unit:"px",number:3}],FB=[{type:16,flags:0,number:50}],hB="checkbox",dB="radio",fB="password",HB=707406591,pB=(A(EB,CB=ur),EB);function EB(A,e){var t=CB.call(this,A,e)||this;switch(t.type=e.type.toLowerCase(),t.checked=e.checked,t.value=0===(e=(A=e).type===fB?new Array(A.value.length+1).join("•"):A.value).length?A.placeholder||"":e,t.type!==hB&&t.type!==dB||(t.styles.backgroundColor=3739148031,t.styles.borderTopColor=t.styles.borderRightColor=t.styles.borderBottomColor=t.styles.borderLeftColor=2779096575,t.styles.borderTopWidth=t.styles.borderRightWidth=t.styles.borderBottomWidth=t.styles.borderLeftWidth=1,t.styles.borderTopStyle=t.styles.borderRightStyle=t.styles.borderBottomStyle=t.styles.borderLeftStyle=1,t.styles.backgroundClip=[0],t.styles.backgroundOrigin=[0],t.bounds=(e=t.bounds).width>e.height?new d(e.left+(e.width-e.height)/2,e.top,e.height,e.height):e.width<e.height?new d(e.left,e.top+(e.height-e.width)/2,e.width,e.width):e),t.type){case hB:t.styles.borderTopRightRadius=t.styles.borderTopLeftRadius=t.styles.borderBottomRightRadius=t.styles.borderBottomLeftRadius=uB;break;case dB:t.styles.borderTopRightRadius=t.styles.borderTopLeftRadius=t.styles.borderBottomRightRadius=t.styles.borderBottomLeftRadius=FB}return t}var IB,yB=(A(KB,IB=ur),KB);function KB(A,e){A=IB.call(this,A,e)||this,e=e.options[e.selectedIndex||0];return A.value=e&&e.text||"",A}var mB,LB=(A(bB,mB=ur),bB);function bB(A,e){A=mB.call(this,A,e)||this;return A.value=e.value,A}var DB,vB=(A(xB,DB=ur),xB);function xB(A,e){var t,r,B=DB.call(this,A,e)||this;B.src=e.src,B.width=parseInt(e.width,10)||0,B.height=parseInt(e.height,10)||0,B.backgroundColor=B.styles.backgroundColor;try{e.contentWindow&&e.contentWindow.document&&e.contentWindow.document.documentElement&&(B.tree=kB(A,e.contentWindow.document.documentElement),t=e.contentWindow.document.documentElement?fe(A,getComputedStyle(e.contentWindow.document.documentElement).backgroundColor):Le.TRANSPARENT,r=e.contentWindow.document.body?fe(A,getComputedStyle(e.contentWindow.document.body).backgroundColor):Le.TRANSPARENT,B.backgroundColor=oe(t)?oe(r)?B.styles.backgroundColor:r:t)}catch(A){}return B}function MB(A){return"VIDEO"===A.tagName}function SB(A){return"STYLE"===A.tagName}function TB(A){return 0<A.tagName.indexOf("-")}var GB=["OL","UL","MENU"],OB=function(e,A,t,r){for(var B=A.firstChild;B;B=s){var n,s=B.nextSibling;PB(B)&&0<B.data.trim().length?t.textNodes.push(new zr(e,B,t.styles)):XB(B)&&(rn(B)&&B.assignedNodes?B.assignedNodes().forEach(function(A){return OB(e,A,t,r)}):(n=VB(e,B)).styles.isVisible()&&(RB(B,n,r)?n.flags|=4:NB(n.styles)&&(n.flags|=2),-1!==GB.indexOf(B.tagName)&&(n.flags|=8),t.elements.push(n),B.slot,B.shadowRoot?OB(e,B.shadowRoot,n,r):en(B)||qB(B)||tn(B)||OB(e,B,n,r)))}},VB=function(A,e){return new($B(e)?tB:zB(e)?nB:qB(e)?iB:WB(e)?aB:ZB(e)?UB:_B(e)?pB:tn(e)?yB:en(e)?LB:An(e)?vB:ur)(A,e)},kB=function(A,e){var t=VB(A,e);return t.flags|=4,OB(A,e,t,t),t},RB=function(A,e,t){return e.styles.isPositionedWithZIndex()||e.styles.opacity<1||e.styles.isTransformed()||jB(A)&&t.styles.isTransparent()},NB=function(A){return A.isPositioned()||A.isFloating()},PB=function(A){return A.nodeType===Node.TEXT_NODE},XB=function(A){return A.nodeType===Node.ELEMENT_NODE},JB=function(A){return XB(A)&&void 0!==A.style&&!YB(A)},YB=function(A){return"object"==typeof A.className},WB=function(A){return"LI"===A.tagName},ZB=function(A){return"OL"===A.tagName},_B=function(A){return"INPUT"===A.tagName},qB=function(A){return"svg"===A.tagName},jB=function(A){return"BODY"===A.tagName},zB=function(A){return"CANVAS"===A.tagName},$B=function(A){return"IMG"===A.tagName},An=function(A){return"IFRAME"===A.tagName},en=function(A){return"TEXTAREA"===A.tagName},tn=function(A){return"SELECT"===A.tagName},rn=function(A){return"SLOT"===A.tagName},Bn=(nn.prototype.getCounterValue=function(A){A=this.counters[A];return A&&A.length?A[A.length-1]:1},nn.prototype.getCounterValues=function(A){A=this.counters[A];return A||[]},nn.prototype.pop=function(A){var e=this;A.forEach(function(A){return e.counters[A].pop()})},nn.prototype.parse=function(A){var t=this,e=A.counterIncrement,A=A.counterReset,r=!0;null!==e&&e.forEach(function(A){var e=t.counters[A.counter];e&&0!==A.increment&&(r=!1,e.length||e.push(1),e[Math.max(0,e.length-1)]+=A.increment)});var B=[];return r&&A.forEach(function(A){var e=t.counters[A.counter];B.push(A.counter),(e=e||(t.counters[A.counter]=[])).push(A.reset)}),B},nn);function nn(){this.counters={}}function sn(r,A,e,B,t,n){return r<A||e<r?Fn(r,t,0<n.length):B.integers.reduce(function(A,e,t){for(;e<=r;)r-=e,A+=B.values[t];return A},"")+n}function on(A,e,t,r){for(var B="";t||A--,B=r(A)+B,e<=(A/=e)*e;);return B}function Qn(A,e,t,r,B){var n=t-e+1;return(A<0?"-":"")+(on(Math.abs(A),n,r,function(A){return g(Math.floor(A%n)+e)})+B)}function cn(A,e,t){void 0===t&&(t=". ");var r=e.length;return on(Math.abs(A),r,!1,function(A){return e[Math.floor(A%r)]})+t}function an(A,e,t,r,B,n){if(A<-9999||9999<A)return Fn(A,4,0<B.length);var s=Math.abs(A),o=B;if(0===s)return e[0]+o;for(var i=0;0<s&&i<=4;i++){var Q=s%10;0==Q&&Pt(n,1)&&""!==o?o=e[Q]+o:1<Q||1==Q&&0===i||1==Q&&1===i&&Pt(n,2)||1==Q&&1===i&&Pt(n,4)&&100<A||1==Q&&1<i&&Pt(n,8)?o=e[Q]+(0<i?t[i-1]:"")+o:1==Q&&0<i&&(o=t[i-1]+o),s=Math.floor(s/10)}return(A<0?r:"")+o}var gn,wn={integers:[1e3,900,500,400,100,90,50,40,10,9,5,4,1],values:["M","CM","D","CD","C","XC","L","XL","X","IX","V","IV","I"]},Un={integers:[9e3,8e3,7e3,6e3,5e3,4e3,3e3,2e3,1e3,900,800,700,600,500,400,300,200,100,90,80,70,60,50,40,30,20,10,9,8,7,6,5,4,3,2,1],values:["Ք","Փ","Ւ","Ց","Ր","Տ","Վ","Ս","Ռ","Ջ","Պ","Չ","Ո","Շ","Ն","Յ","Մ","Ճ","Ղ","Ձ","Հ","Կ","Ծ","Խ","Լ","Ի","Ժ","Թ","Ը","Է","Զ","Ե","Դ","Գ","Բ","Ա"]},ln={integers:[1e4,9e3,8e3,7e3,6e3,5e3,4e3,3e3,2e3,1e3,400,300,200,100,90,80,70,60,50,40,30,20,19,18,17,16,15,10,9,8,7,6,5,4,3,2,1],values:["י׳","ט׳","ח׳","ז׳","ו׳","ה׳","ד׳","ג׳","ב׳","א׳","ת","ש","ר","ק","צ","פ","ע","ס","נ","מ","ל","כ","יט","יח","יז","טז","טו","י","ט","ח","ז","ו","ה","ד","ג","ב","א"]},Cn={integers:[1e4,9e3,8e3,7e3,6e3,5e3,4e3,3e3,2e3,1e3,900,800,700,600,500,400,300,200,100,90,80,70,60,50,40,30,20,10,9,8,7,6,5,4,3,2,1],values:["ჵ","ჰ","ჯ","ჴ","ხ","ჭ","წ","ძ","ც","ჩ","შ","ყ","ღ","ქ","ფ","ჳ","ტ","ს","რ","ჟ","პ","ო","ჲ","ნ","მ","ლ","კ","ი","თ","ჱ","ზ","ვ","ე","დ","გ","ბ","ა"]},un="마이너스",Fn=function(A,e,t){var r=t?". ":"",B=t?"、":"",n=t?", ":"",s=t?" ":"";switch(e){case 0:return"•"+s;case 1:return"◦"+s;case 2:return"◾"+s;case 5:var o=Qn(A,48,57,!0,r);return o.length<4?"0"+o:o;case 4:return cn(A,"〇一二三四五六七八九",B);case 6:return sn(A,1,3999,wn,3,r).toLowerCase();case 7:return sn(A,1,3999,wn,3,r);case 8:return Qn(A,945,969,!1,r);case 9:return Qn(A,97,122,!1,r);case 10:return Qn(A,65,90,!1,r);case 11:return Qn(A,1632,1641,!0,r);case 12:case 49:return sn(A,1,9999,Un,3,r);case 35:return sn(A,1,9999,Un,3,r).toLowerCase();case 13:return Qn(A,2534,2543,!0,r);case 14:case 30:return Qn(A,6112,6121,!0,r);case 15:return cn(A,"子丑寅卯辰巳午未申酉戌亥",B);case 16:return cn(A,"甲乙丙丁戊己庚辛壬癸",B);case 17:case 48:return an(A,"零一二三四五六七八九","十百千萬","負",B,14);case 47:return an(A,"零壹貳參肆伍陸柒捌玖","拾佰仟萬","負",B,15);case 42:return an(A,"零一二三四五六七八九","十百千萬","负",B,14);case 41:return an(A,"零壹贰叁肆伍陆柒捌玖","拾佰仟萬","负",B,15);case 26:return an(A,"〇一二三四五六七八九","十百千万","マイナス",B,0);case 25:return an(A,"零壱弐参四伍六七八九","拾百千万","マイナス",B,7);case 31:return an(A,"영일이삼사오육칠팔구","십백천만",un,n,7);case 33:return an(A,"零一二三四五六七八九","十百千萬",un,n,0);case 32:return an(A,"零壹貳參四五六七八九","拾百千",un,n,7);case 18:return Qn(A,2406,2415,!0,r);case 20:return sn(A,1,19999,Cn,3,r);case 21:return Qn(A,2790,2799,!0,r);case 22:return Qn(A,2662,2671,!0,r);case 22:return sn(A,1,10999,ln,3,r);case 23:return cn(A,"あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわゐゑをん");case 24:return cn(A,"いろはにほへとちりぬるをわかよたれそつねならむうゐのおくやまけふこえてあさきゆめみしゑひもせす");case 27:return Qn(A,3302,3311,!0,r);case 28:return cn(A,"アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヰヱヲン",B);case 29:return cn(A,"イロハニホヘトチリヌルヲワカヨタレソツネナラムウヰノオクヤマケフコエテアサキユメミシヱヒモセス",B);case 34:return Qn(A,3792,3801,!0,r);case 37:return Qn(A,6160,6169,!0,r);case 38:return Qn(A,4160,4169,!0,r);case 39:return Qn(A,2918,2927,!0,r);case 40:return Qn(A,1776,1785,!0,r);case 43:return Qn(A,3046,3055,!0,r);case 44:return Qn(A,3174,3183,!0,r);case 45:return Qn(A,3664,3673,!0,r);case 46:return Qn(A,3872,3881,!0,r);default:return Qn(A,48,57,!0,r)}},hn="data-html2canvas-ignore",dn=(fn.prototype.toIFrame=function(A,r){var e=this,B=pn(A,r);if(!B.contentWindow)return Promise.reject("Unable to find iframe window");var t=A.defaultView.pageXOffset,n=A.defaultView.pageYOffset,s=B.contentWindow,o=s.document,A=In(B).then(function(){return a(e,void 0,void 0,function(){var e,t;return H(this,function(A){switch(A.label){case 0:return this.scrolledElements.forEach(bn),s&&(s.scrollTo(r.left,r.top),!/(iPad|iPhone|iPod)/g.test(navigator.userAgent)||s.scrollY===r.top&&s.scrollX===r.left||(this.context.logger.warn("Unable to restore scroll position for cloned document"),this.context.windowBounds=this.context.windowBounds.add(s.scrollX-r.left,s.scrollY-r.top,0,0))),e=this.options.onclone,void 0===(t=this.clonedReferenceElement)?[2,Promise.reject("Error finding the "+this.referenceElement.nodeName+" in the cloned document")]:o.fonts&&o.fonts.ready?[4,o.fonts.ready]:[3,2];case 1:A.sent(),A.label=2;case 2:return/(AppleWebKit)/g.test(navigator.userAgent)?[4,En(o)]:[3,4];case 3:A.sent(),A.label=4;case 4:return"function"==typeof e?[2,Promise.resolve().then(function(){return e(o,t)}).then(function(){return B})]:[2,B]}})})});return o.open(),o.write(mn(document.doctype)+"<html></html>"),Ln(this.referenceElement.ownerDocument,t,n),o.replaceChild(o.adoptNode(this.documentElement),o.documentElement),o.close(),A},fn.prototype.createElementClone=function(A){if(Cr(A,2),zB(A))return this.createCanvasClone(A);if(MB(A))return this.createVideoClone(A);if(SB(A))return this.createStyleClone(A);var e=A.cloneNode(!1);return $B(e)&&($B(A)&&A.currentSrc&&A.currentSrc!==A.src&&(e.src=A.currentSrc,e.srcset=""),"lazy"===e.loading&&(e.loading="eager")),TB(e)?this.createCustomElementClone(e):e},fn.prototype.createCustomElementClone=function(A){var e=document.createElement("html2canvascustomelement");return Kn(A.style,e),e},fn.prototype.createStyleClone=function(A){try{var e=A.sheet;if(e&&e.cssRules){var t=[].slice.call(e.cssRules,0).reduce(function(A,e){return e&&"string"==typeof e.cssText?A+e.cssText:A},""),r=A.cloneNode(!1);return r.textContent=t,r}}catch(A){if(this.context.logger.error("Unable to access cssRules property",A),"SecurityError"!==A.name)throw A}return A.cloneNode(!1)},fn.prototype.createCanvasClone=function(e){var A;if(this.options.inlineImages&&e.ownerDocument){var t=e.ownerDocument.createElement("img");try{return t.src=e.toDataURL(),t}catch(A){this.context.logger.info("Unable to inline canvas contents, canvas is tainted",e)}}t=e.cloneNode(!1);try{t.width=e.width,t.height=e.height;var r,B,n=e.getContext("2d"),s=t.getContext("2d");return s&&(!this.options.allowTaint&&n?s.putImageData(n.getImageData(0,0,e.width,e.height),0,0):(!(r=null!==(A=e.getContext("webgl2"))&&void 0!==A?A:e.getContext("webgl"))||!1===(null==(B=r.getContextAttributes())?void 0:B.preserveDrawingBuffer)&&this.context.logger.warn("Unable to clone WebGL context as it has preserveDrawingBuffer=false",e),s.drawImage(e,0,0))),t}catch(A){this.context.logger.info("Unable to clone canvas as it is tainted",e)}return t},fn.prototype.createVideoClone=function(e){var A=e.ownerDocument.createElement("canvas");A.width=e.offsetWidth,A.height=e.offsetHeight;var t=A.getContext("2d");try{return t&&(t.drawImage(e,0,0,A.width,A.height),this.options.allowTaint||t.getImageData(0,0,A.width,A.height)),A}catch(A){this.context.logger.info("Unable to clone video as it is tainted",e)}A=e.ownerDocument.createElement("canvas");return A.width=e.offsetWidth,A.height=e.offsetHeight,A},fn.prototype.appendChildNode=function(A,e,t){XB(e)&&("SCRIPT"===e.tagName||e.hasAttribute(hn)||"function"==typeof this.options.ignoreElements&&this.options.ignoreElements(e))||this.options.copyStyles&&XB(e)&&SB(e)||A.appendChild(this.cloneNode(e,t))},fn.prototype.cloneChildNodes=function(A,e,t){for(var r,B=this,n=(A.shadowRoot||A).firstChild;n;n=n.nextSibling)XB(n)&&rn(n)&&"function"==typeof n.assignedNodes?(r=n.assignedNodes()).length&&r.forEach(function(A){return B.appendChildNode(e,A,t)}):this.appendChildNode(e,n,t)},fn.prototype.cloneNode=function(A,e){if(PB(A))return document.createTextNode(A.data);if(!A.ownerDocument)return A.cloneNode(!1);var t=A.ownerDocument.defaultView;if(t&&XB(A)&&(JB(A)||YB(A))){var r=this.createElementClone(A);r.style.transitionProperty="none";var B=t.getComputedStyle(A),n=t.getComputedStyle(A,":before"),s=t.getComputedStyle(A,":after");this.referenceElement===A&&JB(r)&&(this.clonedReferenceElement=r),jB(r)&&Mn(r);t=this.counters.parse(new Ur(this.context,B)),n=this.resolvePseudoContent(A,r,n,gn.BEFORE);TB(A)&&(e=!0),MB(A)||this.cloneChildNodes(A,r,e),n&&r.insertBefore(n,r.firstChild);s=this.resolvePseudoContent(A,r,s,gn.AFTER);return s&&r.appendChild(s),this.counters.pop(t),(B&&(this.options.copyStyles||YB(A))&&!An(A)||e)&&Kn(B,r),0===A.scrollTop&&0===A.scrollLeft||this.scrolledElements.push([r,A.scrollLeft,A.scrollTop]),(en(A)||tn(A))&&(en(r)||tn(r))&&(r.value=A.value),r}return A.cloneNode(!1)},fn.prototype.resolvePseudoContent=function(o,A,e,t){var i=this;if(e){var r=e.content,Q=A.ownerDocument;if(Q&&r&&"none"!==r&&"-moz-alt-content"!==r&&"none"!==e.display){this.counters.parse(new Ur(this.context,e));var c=new wr(this.context,e),a=Q.createElement("html2canvaspseudoelement");Kn(e,a),c.content.forEach(function(A){if(0===A.type)a.appendChild(Q.createTextNode(A.value));else if(22===A.type){var e=Q.createElement("img");e.src=A.value,e.style.opacity="1",a.appendChild(e)}else if(18===A.type){var t,r,B,n,s;"attr"===A.name?(e=A.values.filter(_A)).length&&a.appendChild(Q.createTextNode(o.getAttribute(e[0].value)||"")):"counter"===A.name?(B=(r=A.values.filter($A))[0],r=r[1],B&&_A(B)&&(t=i.counters.getCounterValue(B.value),s=r&&_A(r)?pt.parse(i.context,r.value):3,a.appendChild(Q.createTextNode(Fn(t,s,!1))))):"counters"===A.name&&(B=(t=A.values.filter($A))[0],s=t[1],r=t[2],B&&_A(B)&&(B=i.counters.getCounterValues(B.value),n=r&&_A(r)?pt.parse(i.context,r.value):3,s=s&&0===s.type?s.value:"",s=B.map(function(A){return Fn(A,n,!1)}).join(s),a.appendChild(Q.createTextNode(s))))}else if(20===A.type)switch(A.value){case"open-quote":a.appendChild(Q.createTextNode(Xt(c.quotes,i.quoteDepth++,!0)));break;case"close-quote":a.appendChild(Q.createTextNode(Xt(c.quotes,--i.quoteDepth,!1)));break;default:a.appendChild(Q.createTextNode(A.value))}}),a.className=Dn+" "+vn;t=t===gn.BEFORE?" "+Dn:" "+vn;return YB(A)?A.className.baseValue+=t:A.className+=t,a}}},fn.destroy=function(A){return!!A.parentNode&&(A.parentNode.removeChild(A),!0)},fn);function fn(A,e,t){if(this.context=A,this.options=t,this.scrolledElements=[],this.referenceElement=e,this.counters=new Bn,this.quoteDepth=0,!e.ownerDocument)throw new Error("Cloned element does not have an owner document");this.documentElement=this.cloneNode(e.ownerDocument.documentElement,!1)}(he=gn=gn||{})[he.BEFORE=0]="BEFORE",he[he.AFTER=1]="AFTER";function Hn(e){return new Promise(function(A){!e.complete&&e.src?(e.onload=A,e.onerror=A):A()})}var pn=function(A,e){var t=A.createElement("iframe");return t.className="html2canvas-container",t.style.visibility="hidden",t.style.position="fixed",t.style.left="-10000px",t.style.top="0px",t.style.border="0",t.width=e.width.toString(),t.height=e.height.toString(),t.scrolling="no",t.setAttribute(hn,"true"),A.body.appendChild(t),t},En=function(A){return Promise.all([].slice.call(A.images,0).map(Hn))},In=function(B){return new Promise(function(e,A){var t=B.contentWindow;if(!t)return A("No window assigned for iframe");var r=t.document;t.onload=B.onload=function(){t.onload=B.onload=null;var A=setInterval(function(){0<r.body.childNodes.length&&"complete"===r.readyState&&(clearInterval(A),e(B))},50)}})},yn=["all","d","content"],Kn=function(A,e){for(var t=A.length-1;0<=t;t--){var r=A.item(t);-1===yn.indexOf(r)&&e.style.setProperty(r,A.getPropertyValue(r))}return e},mn=function(A){var e="";return A&&(e+="<!DOCTYPE ",A.name&&(e+=A.name),A.internalSubset&&(e+=A.internalSubset),A.publicId&&(e+='"'+A.publicId+'"'),A.systemId&&(e+='"'+A.systemId+'"'),e+=">"),e},Ln=function(A,e,t){A&&A.defaultView&&(e!==A.defaultView.pageXOffset||t!==A.defaultView.pageYOffset)&&A.defaultView.scrollTo(e,t)},bn=function(A){var e=A[0],t=A[1],A=A[2];e.scrollLeft=t,e.scrollTop=A},Dn="___html2canvas___pseudoelement_before",vn="___html2canvas___pseudoelement_after",xn='{\n    content: "" !important;\n    display: none !important;\n}',Mn=function(A){Sn(A,"."+Dn+":before"+xn+"\n         ."+vn+":after"+xn)},Sn=function(A,e){var t=A.ownerDocument;t&&((t=t.createElement("style")).textContent=e,A.appendChild(t))},Tn=(Gn.getOrigin=function(A){var e=Gn._link;return e?(e.href=A,e.href=e.href,e.protocol+e.hostname+e.port):"about:blank"},Gn.isSameOrigin=function(A){return Gn.getOrigin(A)===Gn._origin},Gn.setContext=function(A){Gn._link=A.document.createElement("a"),Gn._origin=Gn.getOrigin(A.location.href)},Gn._origin="about:blank",Gn);function Gn(){}var On=(Vn.prototype.addImage=function(A){var e=Promise.resolve();return this.has(A)||(Yn(A)||Pn(A))&&(this._cache[A]=this.loadImage(A)).catch(function(){}),e},Vn.prototype.match=function(A){return this._cache[A]},Vn.prototype.loadImage=function(s){return a(this,void 0,void 0,function(){var e,r,t,B,n=this;return H(this,function(A){switch(A.label){case 0:return(e=Tn.isSameOrigin(s),r=!Xn(s)&&!0===this._options.useCORS&&Xr.SUPPORT_CORS_IMAGES&&!e,t=!Xn(s)&&!e&&!Yn(s)&&"string"==typeof this._options.proxy&&Xr.SUPPORT_CORS_XHR&&!r,e||!1!==this._options.allowTaint||Xn(s)||Yn(s)||t||r)?(B=s,t?[4,this.proxy(B)]:[3,2]):[2];case 1:B=A.sent(),A.label=2;case 2:return this.context.logger.debug("Added image "+s.substring(0,256)),[4,new Promise(function(A,e){var t=new Image;t.onload=function(){return A(t)},t.onerror=e,(Jn(B)||r)&&(t.crossOrigin="anonymous"),t.src=B,!0===t.complete&&setTimeout(function(){return A(t)},500),0<n._options.imageTimeout&&setTimeout(function(){return e("Timed out ("+n._options.imageTimeout+"ms) loading image")},n._options.imageTimeout)})];case 3:return[2,A.sent()]}})})},Vn.prototype.has=function(A){return void 0!==this._cache[A]},Vn.prototype.keys=function(){return Promise.resolve(Object.keys(this._cache))},Vn.prototype.proxy=function(s){var o=this,i=this._options.proxy;if(!i)throw new Error("No proxy defined");var Q=s.substring(0,256);return new Promise(function(e,t){var r=Xr.SUPPORT_RESPONSE_TYPE?"blob":"text",B=new XMLHttpRequest;B.onload=function(){var A;200===B.status?"text"==r?e(B.response):((A=new FileReader).addEventListener("load",function(){return e(A.result)},!1),A.addEventListener("error",function(A){return t(A)},!1),A.readAsDataURL(B.response)):t("Failed to proxy resource "+Q+" with status code "+B.status)},B.onerror=t;var A,n=-1<i.indexOf("?")?"&":"?";B.open("GET",i+n+"url="+encodeURIComponent(s)+"&responseType="+r),"text"!=r&&B instanceof XMLHttpRequest&&(B.responseType=r),o._options.imageTimeout&&(A=o._options.imageTimeout,B.timeout=A,B.ontimeout=function(){return t("Timed out ("+A+"ms) proxying "+Q)}),B.send()})},Vn);function Vn(A,e){this.context=A,this._options=e,this._cache={}}var kn=/^data:image\/svg\+xml/i,Rn=/^data:image\/.*;base64,/i,Nn=/^data:image\/.*/i,Pn=function(A){return Xr.SUPPORT_SVG_DRAWING||!Wn(A)},Xn=function(A){return Nn.test(A)},Jn=function(A){return Rn.test(A)},Yn=function(A){return"blob"===A.substr(0,4)},Wn=function(A){return"svg"===A.substr(-3).toLowerCase()||kn.test(A)},Zn=(_n.prototype.add=function(A,e){return new _n(this.x+A,this.y+e)},_n);function _n(A,e){this.type=0,this.x=A,this.y=e}function qn(A,e,t){return new Zn(A.x+(e.x-A.x)*t,A.y+(e.y-A.y)*t)}var jn=(zn.prototype.subdivide=function(A,e){var t=qn(this.start,this.startControl,A),r=qn(this.startControl,this.endControl,A),B=qn(this.endControl,this.end,A),n=qn(t,r,A),r=qn(r,B,A),A=qn(n,r,A);return e?new zn(this.start,t,n,A):new zn(A,r,B,this.end)},zn.prototype.add=function(A,e){return new zn(this.start.add(A,e),this.startControl.add(A,e),this.endControl.add(A,e),this.end.add(A,e))},zn.prototype.reverse=function(){return new zn(this.end,this.endControl,this.startControl,this.start)},zn);function zn(A,e,t,r){this.type=1,this.start=A,this.startControl=e,this.endControl=t,this.end=r}function $n(A){return 1===A.type}var As,es=function(A){var e=A.styles,t=A.bounds,r=(C=Be(e.borderTopLeftRadius,t.width,t.height))[0],B=C[1],n=(u=Be(e.borderTopRightRadius,t.width,t.height))[0],s=u[1],o=(F=Be(e.borderBottomRightRadius,t.width,t.height))[0],i=F[1],Q=(h=Be(e.borderBottomLeftRadius,t.width,t.height))[0],c=h[1];(d=[]).push((r+n)/t.width),d.push((Q+o)/t.width),d.push((B+c)/t.height),d.push((s+i)/t.height),1<(f=Math.max.apply(Math,d))&&(r/=f,B/=f,n/=f,s/=f,o/=f,i/=f,Q/=f,c/=f);var a=t.width-n,g=t.height-i,w=t.width-o,U=t.height-c,l=e.borderTopWidth,C=e.borderRightWidth,u=e.borderBottomWidth,F=e.borderLeftWidth,h=Ue(e.paddingTop,A.bounds.width),d=Ue(e.paddingRight,A.bounds.width),f=Ue(e.paddingBottom,A.bounds.width),A=Ue(e.paddingLeft,A.bounds.width);this.topLeftBorderDoubleOuterBox=0<r||0<B?ss(t.left+F/3,t.top+l/3,r-F/3,B-l/3,As.TOP_LEFT):new Zn(t.left+F/3,t.top+l/3),this.topRightBorderDoubleOuterBox=0<r||0<B?ss(t.left+a,t.top+l/3,n-C/3,s-l/3,As.TOP_RIGHT):new Zn(t.left+t.width-C/3,t.top+l/3),this.bottomRightBorderDoubleOuterBox=0<o||0<i?ss(t.left+w,t.top+g,o-C/3,i-u/3,As.BOTTOM_RIGHT):new Zn(t.left+t.width-C/3,t.top+t.height-u/3),this.bottomLeftBorderDoubleOuterBox=0<Q||0<c?ss(t.left+F/3,t.top+U,Q-F/3,c-u/3,As.BOTTOM_LEFT):new Zn(t.left+F/3,t.top+t.height-u/3),this.topLeftBorderDoubleInnerBox=0<r||0<B?ss(t.left+2*F/3,t.top+2*l/3,r-2*F/3,B-2*l/3,As.TOP_LEFT):new Zn(t.left+2*F/3,t.top+2*l/3),this.topRightBorderDoubleInnerBox=0<r||0<B?ss(t.left+a,t.top+2*l/3,n-2*C/3,s-2*l/3,As.TOP_RIGHT):new Zn(t.left+t.width-2*C/3,t.top+2*l/3),this.bottomRightBorderDoubleInnerBox=0<o||0<i?ss(t.left+w,t.top+g,o-2*C/3,i-2*u/3,As.BOTTOM_RIGHT):new Zn(t.left+t.width-2*C/3,t.top+t.height-2*u/3),this.bottomLeftBorderDoubleInnerBox=0<Q||0<c?ss(t.left+2*F/3,t.top+U,Q-2*F/3,c-2*u/3,As.BOTTOM_LEFT):new Zn(t.left+2*F/3,t.top+t.height-2*u/3),this.topLeftBorderStroke=0<r||0<B?ss(t.left+F/2,t.top+l/2,r-F/2,B-l/2,As.TOP_LEFT):new Zn(t.left+F/2,t.top+l/2),this.topRightBorderStroke=0<r||0<B?ss(t.left+a,t.top+l/2,n-C/2,s-l/2,As.TOP_RIGHT):new Zn(t.left+t.width-C/2,t.top+l/2),this.bottomRightBorderStroke=0<o||0<i?ss(t.left+w,t.top+g,o-C/2,i-u/2,As.BOTTOM_RIGHT):new Zn(t.left+t.width-C/2,t.top+t.height-u/2),this.bottomLeftBorderStroke=0<Q||0<c?ss(t.left+F/2,t.top+U,Q-F/2,c-u/2,As.BOTTOM_LEFT):new Zn(t.left+F/2,t.top+t.height-u/2),this.topLeftBorderBox=0<r||0<B?ss(t.left,t.top,r,B,As.TOP_LEFT):new Zn(t.left,t.top),this.topRightBorderBox=0<n||0<s?ss(t.left+a,t.top,n,s,As.TOP_RIGHT):new Zn(t.left+t.width,t.top),this.bottomRightBorderBox=0<o||0<i?ss(t.left+w,t.top+g,o,i,As.BOTTOM_RIGHT):new Zn(t.left+t.width,t.top+t.height),this.bottomLeftBorderBox=0<Q||0<c?ss(t.left,t.top+U,Q,c,As.BOTTOM_LEFT):new Zn(t.left,t.top+t.height),this.topLeftPaddingBox=0<r||0<B?ss(t.left+F,t.top+l,Math.max(0,r-F),Math.max(0,B-l),As.TOP_LEFT):new Zn(t.left+F,t.top+l),this.topRightPaddingBox=0<n||0<s?ss(t.left+Math.min(a,t.width-C),t.top+l,a>t.width+C?0:Math.max(0,n-C),Math.max(0,s-l),As.TOP_RIGHT):new Zn(t.left+t.width-C,t.top+l),this.bottomRightPaddingBox=0<o||0<i?ss(t.left+Math.min(w,t.width-F),t.top+Math.min(g,t.height-u),Math.max(0,o-C),Math.max(0,i-u),As.BOTTOM_RIGHT):new Zn(t.left+t.width-C,t.top+t.height-u),this.bottomLeftPaddingBox=0<Q||0<c?ss(t.left+F,t.top+Math.min(U,t.height-u),Math.max(0,Q-F),Math.max(0,c-u),As.BOTTOM_LEFT):new Zn(t.left+F,t.top+t.height-u),this.topLeftContentBox=0<r||0<B?ss(t.left+F+A,t.top+l+h,Math.max(0,r-(F+A)),Math.max(0,B-(l+h)),As.TOP_LEFT):new Zn(t.left+F+A,t.top+l+h),this.topRightContentBox=0<n||0<s?ss(t.left+Math.min(a,t.width+F+A),t.top+l+h,a>t.width+F+A?0:n-F+A,s-(l+h),As.TOP_RIGHT):new Zn(t.left+t.width-(C+d),t.top+l+h),this.bottomRightContentBox=0<o||0<i?ss(t.left+Math.min(w,t.width-(F+A)),t.top+Math.min(g,t.height+l+h),Math.max(0,o-(C+d)),i-(u+f),As.BOTTOM_RIGHT):new Zn(t.left+t.width-(C+d),t.top+t.height-(u+f)),this.bottomLeftContentBox=0<Q||0<c?ss(t.left+F+A,t.top+U,Math.max(0,Q-(F+A)),c-(u+f),As.BOTTOM_LEFT):new Zn(t.left+F+A,t.top+t.height-(u+f))};(he=As=As||{})[he.TOP_LEFT=0]="TOP_LEFT",he[he.TOP_RIGHT=1]="TOP_RIGHT",he[he.BOTTOM_RIGHT=2]="BOTTOM_RIGHT",he[he.BOTTOM_LEFT=3]="BOTTOM_LEFT";function ts(A){return[A.topLeftBorderBox,A.topRightBorderBox,A.bottomRightBorderBox,A.bottomLeftBorderBox]}function rs(A){return[A.topLeftPaddingBox,A.topRightPaddingBox,A.bottomRightPaddingBox,A.bottomLeftPaddingBox]}function Bs(A){return 1===A.type}function ns(A,t){return A.length===t.length&&A.some(function(A,e){return A===t[e]})}var ss=function(A,e,t,r,B){var n=(Math.sqrt(2)-1)/3*4,s=t*n,o=r*n,i=A+t,Q=e+r;switch(B){case As.TOP_LEFT:return new jn(new Zn(A,Q),new Zn(A,Q-o),new Zn(i-s,e),new Zn(i,e));case As.TOP_RIGHT:return new jn(new Zn(A,e),new Zn(A+s,e),new Zn(i,Q-o),new Zn(i,Q));case As.BOTTOM_RIGHT:return new jn(new Zn(i,e),new Zn(i,e+o),new Zn(A+s,Q),new Zn(A,Q));default:As.BOTTOM_LEFT;return new jn(new Zn(i,Q),new Zn(i-s,Q),new Zn(A,e+o),new Zn(A,e))}},os=function(A,e,t){this.offsetX=A,this.offsetY=e,this.matrix=t,this.type=0,this.target=6},is=function(A,e){this.path=A,this.target=e,this.type=1},Qs=function(A){this.opacity=A,this.type=2,this.target=6},cs=function(A){this.element=A,this.inlineLevel=[],this.nonInlineLevel=[],this.negativeZIndex=[],this.zeroOrAutoZIndexOrTransformedOrOpacity=[],this.positiveZIndex=[],this.nonPositionedFloats=[],this.nonPositionedInlineLevel=[]},as=(gs.prototype.getEffects=function(e){for(var A=-1===[2,3].indexOf(this.container.styles.position),t=this.parent,r=this.effects.slice(0);t;){var B,n,s=t.effects.filter(function(A){return!Bs(A)});A||0!==t.container.styles.position||!t.parent?(r.unshift.apply(r,s),A=-1===[2,3].indexOf(t.container.styles.position),0!==t.container.styles.overflowX&&(B=ts(t.curves),n=rs(t.curves),ns(B,n)||r.unshift(new is(n,6)))):r.unshift.apply(r,s),t=t.parent}return r.filter(function(A){return Pt(A.target,e)})},gs);function gs(A,e){var t,r;this.container=A,this.parent=e,this.effects=[],this.curves=new es(this.container),this.container.styles.opacity<1&&this.effects.push(new Qs(this.container.styles.opacity)),null!==this.container.styles.transform&&(e=this.container.bounds.left+this.container.styles.transformOrigin[0].number,t=this.container.bounds.top+this.container.styles.transformOrigin[1].number,r=this.container.styles.transform,this.effects.push(new os(e,t,r))),0!==this.container.styles.overflowX&&(t=ts(this.curves),r=rs(this.curves),ns(t,r)?this.effects.push(new is(t,6)):(this.effects.push(new is(t,2)),this.effects.push(new is(r,4))))}function ws(A,e){switch(e){case 0:return Hs(A.topLeftBorderBox,A.topLeftPaddingBox,A.topRightBorderBox,A.topRightPaddingBox);case 1:return Hs(A.topRightBorderBox,A.topRightPaddingBox,A.bottomRightBorderBox,A.bottomRightPaddingBox);case 2:return Hs(A.bottomRightBorderBox,A.bottomRightPaddingBox,A.bottomLeftBorderBox,A.bottomLeftPaddingBox);default:return Hs(A.bottomLeftBorderBox,A.bottomLeftPaddingBox,A.topLeftBorderBox,A.topLeftPaddingBox)}}function Us(A){var e=A.bounds,A=A.styles;return e.add(A.borderLeftWidth,A.borderTopWidth,-(A.borderRightWidth+A.borderLeftWidth),-(A.borderTopWidth+A.borderBottomWidth))}function ls(A){var e=A.styles,t=A.bounds,r=Ue(e.paddingLeft,t.width),B=Ue(e.paddingRight,t.width),n=Ue(e.paddingTop,t.width),A=Ue(e.paddingBottom,t.width);return t.add(r+e.borderLeftWidth,n+e.borderTopWidth,-(e.borderRightWidth+e.borderLeftWidth+r+B),-(e.borderTopWidth+e.borderBottomWidth+n+A))}function Cs(A,e,t){var r=(B=Es(A.styles.backgroundOrigin,e),n=A,0===B?n.bounds:(2===B?ls:Us)(n)),B=(s=Es(A.styles.backgroundClip,e),o=A,0===s?o.bounds:(2===s?ls:Us)(o)),n=ps(Es(A.styles.backgroundSize,e),t,r),s=n[0],o=n[1],t=Be(Es(A.styles.backgroundPosition,e),r.width-s,r.height-o);return[Is(Es(A.styles.backgroundRepeat,e),t,n,r,B),Math.round(r.left+t[0]),Math.round(r.top+t[1]),s,o]}function us(A){return _A(A)&&A.value===Ve.AUTO}function Fs(A){return"number"==typeof A}var hs=function(Q,c,a,g){Q.container.elements.forEach(function(A){var e=Pt(A.flags,4),t=Pt(A.flags,2),r=new as(A,Q);Pt(A.styles.display,2048)&&g.push(r);var B,n,s,o,i=Pt(A.flags,8)?[]:g;e||t?(B=e||A.styles.isPositioned()?a:c,t=new cs(r),A.styles.isPositioned()||A.styles.opacity<1||A.styles.isTransformed()?(n=A.styles.zIndex.order)<0?(s=0,B.negativeZIndex.some(function(A,e){return n>A.element.container.styles.zIndex.order?(s=e,!1):0<s}),B.negativeZIndex.splice(s,0,t)):0<n?(o=0,B.positiveZIndex.some(function(A,e){return n>=A.element.container.styles.zIndex.order?(o=e+1,!1):0<o}),B.positiveZIndex.splice(o,0,t)):B.zeroOrAutoZIndexOrTransformedOrOpacity.push(t):(A.styles.isFloating()?B.nonPositionedFloats:B.nonPositionedInlineLevel).push(t),hs(r,t,e?t:a,i)):((A.styles.isInlineLevel()?c.inlineLevel:c.nonInlineLevel).push(r),hs(r,c,a,i)),Pt(A.flags,8)&&ds(A,i)})},ds=function(A,e){for(var t=A instanceof UB?A.start:1,r=A instanceof UB&&A.reversed,B=0;B<e.length;B++){var n=e[B];n.container instanceof aB&&"number"==typeof n.container.value&&0!==n.container.value&&(t=n.container.value),n.listValue=Fn(t,n.container.styles.listStyleType,!0),t+=r?-1:1}},fs=function(A,e){var t=[];return $n(A)?t.push(A.subdivide(.5,!1)):t.push(A),$n(e)?t.push(e.subdivide(.5,!0)):t.push(e),t},Hs=function(A,e,t,r){var B=[];return $n(A)?B.push(A.subdivide(.5,!1)):B.push(A),$n(t)?B.push(t.subdivide(.5,!0)):B.push(t),$n(r)?B.push(r.subdivide(.5,!0).reverse()):B.push(r),$n(e)?B.push(e.subdivide(.5,!1).reverse()):B.push(e),B},ps=function(A,e,t){var r=e[0],B=e[1],n=e[2],s=A[0],o=A[1];if(!s)return[0,0];if(te(s)&&o&&te(o))return[Ue(s,t.width),Ue(o,t.height)];var i=Fs(n);if(_A(s)&&(s.value===Ve.CONTAIN||s.value===Ve.COVER))return Fs(n)?t.width/t.height<n!=(s.value===Ve.COVER)?[t.width,t.width/n]:[t.height*n,t.height]:[t.width,t.height];var Q=Fs(r),e=Fs(B),A=Q||e;if(us(s)&&(!o||us(o)))return Q&&e?[r,B]:i||A?A&&i?[Q?r:B*n,e?B:r/n]:[Q?r:t.width,e?B:t.height]:[t.width,t.height];if(i){var c=0,a=0;return te(s)?c=Ue(s,t.width):te(o)&&(a=Ue(o,t.height)),us(s)?c=a*n:o&&!us(o)||(a=c/n),[c,a]}c=null,a=null;if(te(s)?c=Ue(s,t.width):o&&te(o)&&(a=Ue(o,t.height)),null!==(c=null!==(a=null!==c&&(!o||us(o))?Q&&e?c/r*B:t.height:a)&&us(s)?Q&&e?a/B*r:t.width:c)&&null!==a)return[c,a];throw new Error("Unable to calculate background-size for element")},Es=function(A,e){e=A[e];return void 0===e?A[0]:e},Is=function(A,e,t,r,B){var n=e[0],s=e[1],o=t[0],i=t[1];switch(A){case 2:return[new Zn(Math.round(r.left),Math.round(r.top+s)),new Zn(Math.round(r.left+r.width),Math.round(r.top+s)),new Zn(Math.round(r.left+r.width),Math.round(i+r.top+s)),new Zn(Math.round(r.left),Math.round(i+r.top+s))];case 3:return[new Zn(Math.round(r.left+n),Math.round(r.top)),new Zn(Math.round(r.left+n+o),Math.round(r.top)),new Zn(Math.round(r.left+n+o),Math.round(r.height+r.top)),new Zn(Math.round(r.left+n),Math.round(r.height+r.top))];case 1:return[new Zn(Math.round(r.left+n),Math.round(r.top+s)),new Zn(Math.round(r.left+n+o),Math.round(r.top+s)),new Zn(Math.round(r.left+n+o),Math.round(r.top+s+i)),new Zn(Math.round(r.left+n),Math.round(r.top+s+i))];default:return[new Zn(Math.round(B.left),Math.round(B.top)),new Zn(Math.round(B.left+B.width),Math.round(B.top)),new Zn(Math.round(B.left+B.width),Math.round(B.height+B.top)),new Zn(Math.round(B.left),Math.round(B.height+B.top))]}},ys="Hidden Text",Ks=(ms.prototype.parseMetrics=function(A,e){var t=this._document.createElement("div"),r=this._document.createElement("img"),B=this._document.createElement("span"),n=this._document.body;t.style.visibility="hidden",t.style.fontFamily=A,t.style.fontSize=e,t.style.margin="0",t.style.padding="0",t.style.whiteSpace="nowrap",n.appendChild(t),r.src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",r.width=1,r.height=1,r.style.margin="0",r.style.padding="0",r.style.verticalAlign="baseline",B.style.fontFamily=A,B.style.fontSize=e,B.style.margin="0",B.style.padding="0",B.appendChild(this._document.createTextNode(ys)),t.appendChild(B),t.appendChild(r);e=r.offsetTop-B.offsetTop+2;t.removeChild(B),t.appendChild(this._document.createTextNode(ys)),t.style.lineHeight="normal",r.style.verticalAlign="super";r=r.offsetTop-t.offsetTop+2;return n.removeChild(t),{baseline:e,middle:r}},ms.prototype.getMetrics=function(A,e){var t=A+" "+e;return void 0===this._data[t]&&(this._data[t]=this.parseMetrics(A,e)),this._data[t]},ms);function ms(A){this._data={},this._document=A}var Ls,he=function(A,e){this.context=A,this.options=e},bs=(A(Ds,Ls=he),Ds.prototype.applyEffects=function(A){for(var e=this;this._activeEffects.length;)this.popEffect();A.forEach(function(A){return e.applyEffect(A)})},Ds.prototype.applyEffect=function(A){this.ctx.save(),2===A.type&&(this.ctx.globalAlpha=A.opacity),0===A.type&&(this.ctx.translate(A.offsetX,A.offsetY),this.ctx.transform(A.matrix[0],A.matrix[1],A.matrix[2],A.matrix[3],A.matrix[4],A.matrix[5]),this.ctx.translate(-A.offsetX,-A.offsetY)),Bs(A)&&(this.path(A.path),this.ctx.clip()),this._activeEffects.push(A)},Ds.prototype.popEffect=function(){this._activeEffects.pop(),this.ctx.restore()},Ds.prototype.renderStack=function(e){return a(this,void 0,void 0,function(){return H(this,function(A){switch(A.label){case 0:return e.element.container.styles.isVisible()?[4,this.renderStackContent(e)]:[3,2];case 1:A.sent(),A.label=2;case 2:return[2]}})})},Ds.prototype.renderNode=function(e){return a(this,void 0,void 0,function(){return H(this,function(A){switch(A.label){case 0:return Pt(e.container.flags,16),e.container.styles.isVisible()?[4,this.renderNodeBackgroundAndBorders(e)]:[3,3];case 1:return A.sent(),[4,this.renderNodeContent(e)];case 2:A.sent(),A.label=3;case 3:return[2]}})})},Ds.prototype.renderTextWithLetterSpacing=function(t,A,r){var B=this;0===A?this.ctx.fillText(t.text,t.bounds.left,t.bounds.top+r):Zr(t.text).reduce(function(A,e){return B.ctx.fillText(e,A,t.bounds.top+r),A+B.ctx.measureText(e).width},t.bounds.left)},Ds.prototype.createFontStyle=function(A){var e=A.fontVariant.filter(function(A){return"normal"===A||"small-caps"===A}).join(""),t=Gs(A.fontFamily).join(", "),r=WA(A.fontSize)?""+A.fontSize.number+A.fontSize.unit:A.fontSize.number+"px";return[[A.fontStyle,e,A.fontWeight,r,t].join(" "),t,r]},Ds.prototype.renderTextNode=function(i,Q){return a(this,void 0,void 0,function(){var e,t,r,B,n,s,o=this;return H(this,function(A){return r=this.createFontStyle(Q),e=r[0],t=r[1],r=r[2],this.ctx.font=e,this.ctx.direction=1===Q.direction?"rtl":"ltr",this.ctx.textAlign="left",this.ctx.textBaseline="alphabetic",r=this.fontMetrics.getMetrics(t,r),B=r.baseline,n=r.middle,s=Q.paintOrder,i.textBounds.forEach(function(t){s.forEach(function(A){switch(A){case 0:o.ctx.fillStyle=ie(Q.color),o.renderTextWithLetterSpacing(t,Q.letterSpacing,B);var e=Q.textShadow;e.length&&t.text.trim().length&&(e.slice(0).reverse().forEach(function(A){o.ctx.shadowColor=ie(A.color),o.ctx.shadowOffsetX=A.offsetX.number*o.options.scale,o.ctx.shadowOffsetY=A.offsetY.number*o.options.scale,o.ctx.shadowBlur=A.blur.number,o.renderTextWithLetterSpacing(t,Q.letterSpacing,B)}),o.ctx.shadowColor="",o.ctx.shadowOffsetX=0,o.ctx.shadowOffsetY=0,o.ctx.shadowBlur=0),Q.textDecorationLine.length&&(o.ctx.fillStyle=ie(Q.textDecorationColor||Q.color),Q.textDecorationLine.forEach(function(A){switch(A){case 1:o.ctx.fillRect(t.bounds.left,Math.round(t.bounds.top+B),t.bounds.width,1);break;case 2:o.ctx.fillRect(t.bounds.left,Math.round(t.bounds.top),t.bounds.width,1);break;case 3:o.ctx.fillRect(t.bounds.left,Math.ceil(t.bounds.top+n),t.bounds.width,1)}}));break;case 1:Q.webkitTextStrokeWidth&&t.text.trim().length&&(o.ctx.strokeStyle=ie(Q.webkitTextStrokeColor),o.ctx.lineWidth=Q.webkitTextStrokeWidth,o.ctx.lineJoin=window.chrome?"miter":"round",o.ctx.strokeText(t.text,t.bounds.left,t.bounds.top+B)),o.ctx.strokeStyle="",o.ctx.lineWidth=0,o.ctx.lineJoin="miter"}})}),[2]})})},Ds.prototype.renderReplacedElement=function(A,e,t){var r;t&&0<A.intrinsicWidth&&0<A.intrinsicHeight&&(r=ls(A),e=rs(e),this.path(e),this.ctx.save(),this.ctx.clip(),this.ctx.drawImage(t,0,0,A.intrinsicWidth,A.intrinsicHeight,r.left,r.top,r.width,r.height),this.ctx.restore())},Ds.prototype.renderNodeContent=function(w){return a(this,void 0,void 0,function(){var e,t,r,B,n,s,o,i,Q,c,a,g;return H(this,function(A){switch(A.label){case 0:this.applyEffects(w.getEffects(4)),e=w.container,t=w.curves,r=e.styles,B=0,n=e.textNodes,A.label=1;case 1:return B<n.length?(s=n[B],[4,this.renderTextNode(s,r)]):[3,4];case 2:A.sent(),A.label=3;case 3:return B++,[3,1];case 4:if(!(e instanceof tB))return[3,8];A.label=5;case 5:return A.trys.push([5,7,,8]),[4,this.context.cache.match(e.src)];case 6:return Q=A.sent(),this.renderReplacedElement(e,t,Q),[3,8];case 7:return A.sent(),this.context.logger.error("Error loading image "+e.src),[3,8];case 8:if(e instanceof nB&&this.renderReplacedElement(e,t,e.canvas),!(e instanceof iB))return[3,12];A.label=9;case 9:return A.trys.push([9,11,,12]),[4,this.context.cache.match(e.svg)];case 10:return Q=A.sent(),this.renderReplacedElement(e,t,Q),[3,12];case 11:return A.sent(),this.context.logger.error("Error loading svg "+e.svg.substring(0,255)),[3,12];case 12:return e instanceof vB&&e.tree?[4,new Ds(this.context,{scale:this.options.scale,backgroundColor:e.backgroundColor,x:0,y:0,width:e.width,height:e.height}).render(e.tree)]:[3,14];case 13:s=A.sent(),e.width&&e.height&&this.ctx.drawImage(s,0,0,e.width,e.height,e.bounds.left,e.bounds.top,e.bounds.width,e.bounds.height),A.label=14;case 14:if(e instanceof pB&&(i=Math.min(e.bounds.width,e.bounds.height),e.type===hB?e.checked&&(this.ctx.save(),this.path([new Zn(e.bounds.left+.39363*i,e.bounds.top+.79*i),new Zn(e.bounds.left+.16*i,e.bounds.top+.5549*i),new Zn(e.bounds.left+.27347*i,e.bounds.top+.44071*i),new Zn(e.bounds.left+.39694*i,e.bounds.top+.5649*i),new Zn(e.bounds.left+.72983*i,e.bounds.top+.23*i),new Zn(e.bounds.left+.84*i,e.bounds.top+.34085*i),new Zn(e.bounds.left+.39363*i,e.bounds.top+.79*i)]),this.ctx.fillStyle=ie(HB),this.ctx.fill(),this.ctx.restore()):e.type===dB&&e.checked&&(this.ctx.save(),this.ctx.beginPath(),this.ctx.arc(e.bounds.left+i/2,e.bounds.top+i/2,i/4,0,2*Math.PI,!0),this.ctx.fillStyle=ie(HB),this.ctx.fill(),this.ctx.restore())),xs(e)&&e.value.length){switch(c=this.createFontStyle(r),a=c[0],i=c[1],c=this.fontMetrics.getMetrics(a,i).baseline,this.ctx.font=a,this.ctx.fillStyle=ie(r.color),this.ctx.textBaseline="alphabetic",this.ctx.textAlign=Ss(e.styles.textAlign),g=ls(e),o=0,e.styles.textAlign){case 1:o+=g.width/2;break;case 2:o+=g.width}i=g.add(o,0,0,-g.height/2+1),this.ctx.save(),this.path([new Zn(g.left,g.top),new Zn(g.left+g.width,g.top),new Zn(g.left+g.width,g.top+g.height),new Zn(g.left,g.top+g.height)]),this.ctx.clip(),this.renderTextWithLetterSpacing(new Jr(e.value,i),r.letterSpacing,c),this.ctx.restore(),this.ctx.textBaseline="alphabetic",this.ctx.textAlign="left"}if(!Pt(e.styles.display,2048))return[3,20];if(null===e.styles.listStyleImage)return[3,19];if(0!==(c=e.styles.listStyleImage).type)return[3,18];Q=void 0,c=c.url,A.label=15;case 15:return A.trys.push([15,17,,18]),[4,this.context.cache.match(c)];case 16:return Q=A.sent(),this.ctx.drawImage(Q,e.bounds.left-(Q.width+10),e.bounds.top),[3,18];case 17:return A.sent(),this.context.logger.error("Error loading list-style-image "+c),[3,18];case 18:return[3,20];case 19:w.listValue&&-1!==e.styles.listStyleType&&(a=this.createFontStyle(r)[0],this.ctx.font=a,this.ctx.fillStyle=ie(r.color),this.ctx.textBaseline="middle",this.ctx.textAlign="right",g=new d(e.bounds.left,e.bounds.top+Ue(e.styles.paddingTop,e.bounds.width),e.bounds.width,Ye(r.lineHeight,r.fontSize.number)/2+1),this.renderTextWithLetterSpacing(new Jr(w.listValue,g),r.letterSpacing,Ye(r.lineHeight,r.fontSize.number)/2+2),this.ctx.textBaseline="bottom",this.ctx.textAlign="left"),A.label=20;case 20:return[2]}})})},Ds.prototype.renderStackContent=function(C){return a(this,void 0,void 0,function(){var e,t,r,B,n,s,o,i,Q,c,a,g,w,U,l;return H(this,function(A){switch(A.label){case 0:return Pt(C.element.container.flags,16),[4,this.renderNodeBackgroundAndBorders(C.element)];case 1:A.sent(),e=0,t=C.negativeZIndex,A.label=2;case 2:return e<t.length?(l=t[e],[4,this.renderStack(l)]):[3,5];case 3:A.sent(),A.label=4;case 4:return e++,[3,2];case 5:return[4,this.renderNodeContent(C.element)];case 6:A.sent(),r=0,B=C.nonInlineLevel,A.label=7;case 7:return r<B.length?(l=B[r],[4,this.renderNode(l)]):[3,10];case 8:A.sent(),A.label=9;case 9:return r++,[3,7];case 10:n=0,s=C.nonPositionedFloats,A.label=11;case 11:return n<s.length?(l=s[n],[4,this.renderStack(l)]):[3,14];case 12:A.sent(),A.label=13;case 13:return n++,[3,11];case 14:o=0,i=C.nonPositionedInlineLevel,A.label=15;case 15:return o<i.length?(l=i[o],[4,this.renderStack(l)]):[3,18];case 16:A.sent(),A.label=17;case 17:return o++,[3,15];case 18:Q=0,c=C.inlineLevel,A.label=19;case 19:return Q<c.length?(l=c[Q],[4,this.renderNode(l)]):[3,22];case 20:A.sent(),A.label=21;case 21:return Q++,[3,19];case 22:a=0,g=C.zeroOrAutoZIndexOrTransformedOrOpacity,A.label=23;case 23:return a<g.length?(l=g[a],[4,this.renderStack(l)]):[3,26];case 24:A.sent(),A.label=25;case 25:return a++,[3,23];case 26:w=0,U=C.positiveZIndex,A.label=27;case 27:return w<U.length?(l=U[w],[4,this.renderStack(l)]):[3,30];case 28:A.sent(),A.label=29;case 29:return w++,[3,27];case 30:return[2]}})})},Ds.prototype.mask=function(A){this.ctx.beginPath(),this.ctx.moveTo(0,0),this.ctx.lineTo(this.canvas.width,0),this.ctx.lineTo(this.canvas.width,this.canvas.height),this.ctx.lineTo(0,this.canvas.height),this.ctx.lineTo(0,0),this.formatPath(A.slice(0).reverse()),this.ctx.closePath()},Ds.prototype.path=function(A){this.ctx.beginPath(),this.formatPath(A),this.ctx.closePath()},Ds.prototype.formatPath=function(A){var r=this;A.forEach(function(A,e){var t=$n(A)?A.start:A;0===e?r.ctx.moveTo(t.x,t.y):r.ctx.lineTo(t.x,t.y),$n(A)&&r.ctx.bezierCurveTo(A.startControl.x,A.startControl.y,A.endControl.x,A.endControl.y,A.end.x,A.end.y)})},Ds.prototype.renderRepeat=function(A,e,t,r){this.path(A),this.ctx.fillStyle=e,this.ctx.translate(t,r),this.ctx.fill(),this.ctx.translate(-t,-r)},Ds.prototype.resizeImage=function(A,e,t){if(A.width===e&&A.height===t)return A;var r=(null!==(r=this.canvas.ownerDocument)&&void 0!==r?r:document).createElement("canvas");return r.width=Math.max(1,e),r.height=Math.max(1,t),r.getContext("2d").drawImage(A,0,0,A.width,A.height,0,0,e,t),r},Ds.prototype.renderBackgroundImage=function(f){return a(this,void 0,void 0,function(){var h,e,d,t,r,B;return H(this,function(A){switch(A.label){case 0:h=f.styles.backgroundImage.length-1,e=function(e){var t,r,B,n,s,o,i,Q,c,a,g,w,U,l,C,u,F;return H(this,function(A){switch(A.label){case 0:if(0!==e.type)return[3,5];t=void 0,r=e.url,A.label=1;case 1:return A.trys.push([1,3,,4]),[4,d.context.cache.match(r)];case 2:return t=A.sent(),[3,4];case 3:return A.sent(),d.context.logger.error("Error loading background-image "+r),[3,4];case 4:return t&&(B=Cs(f,h,[t.width,t.height,t.width/t.height]),o=B[0],g=B[1],w=B[2],c=B[3],a=B[4],s=d.ctx.createPattern(d.resizeImage(t,c,a),"repeat"),d.renderRepeat(o,s,g,w)),[3,6];case 5:1===e.type?(F=Cs(f,h,[null,null,null]),o=F[0],g=F[1],w=F[2],c=F[3],a=F[4],C=Ee(e.angle,c,a),l=C[0],B=C[1],i=C[2],u=C[3],Q=C[4],(F=document.createElement("canvas")).width=c,F.height=a,C=F.getContext("2d"),n=C.createLinearGradient(B,u,i,Q),pe(e.stops,l).forEach(function(A){return n.addColorStop(A.stop,ie(A.color))}),C.fillStyle=n,C.fillRect(0,0,c,a),0<c&&0<a&&(s=d.ctx.createPattern(F,"repeat"),d.renderRepeat(o,s,g,w))):2===e.type&&(u=Cs(f,h,[null,null,null]),o=u[0],i=u[1],Q=u[2],c=u[3],a=u[4],l=0===e.position.length?[ge]:e.position,g=Ue(l[0],c),w=Ue(l[l.length-1],a),C=function(A,e,t,r,B){var n,s,o,i,Q=0,c=0;switch(A.size){case 0:0===A.shape?Q=c=Math.min(Math.abs(e),Math.abs(e-r),Math.abs(t),Math.abs(t-B)):1===A.shape&&(Q=Math.min(Math.abs(e),Math.abs(e-r)),c=Math.min(Math.abs(t),Math.abs(t-B)));break;case 2:0===A.shape?Q=c=Math.min(Ie(e,t),Ie(e,t-B),Ie(e-r,t),Ie(e-r,t-B)):1===A.shape&&(n=Math.min(Math.abs(t),Math.abs(t-B))/Math.min(Math.abs(e),Math.abs(e-r)),o=(s=ye(r,B,e,t,!0))[0],i=s[1],c=n*(Q=Ie(o-e,(i-t)/n)));break;case 1:0===A.shape?Q=c=Math.max(Math.abs(e),Math.abs(e-r),Math.abs(t),Math.abs(t-B)):1===A.shape&&(Q=Math.max(Math.abs(e),Math.abs(e-r)),c=Math.max(Math.abs(t),Math.abs(t-B)));break;case 3:0===A.shape?Q=c=Math.max(Ie(e,t),Ie(e,t-B),Ie(e-r,t),Ie(e-r,t-B)):1===A.shape&&(n=Math.max(Math.abs(t),Math.abs(t-B))/Math.max(Math.abs(e),Math.abs(e-r)),o=(s=ye(r,B,e,t,!1))[0],i=s[1],c=n*(Q=Ie(o-e,(i-t)/n)))}return Array.isArray(A.size)&&(Q=Ue(A.size[0],r),c=2===A.size.length?Ue(A.size[1],B):Q),[Q,c]}(e,g,w,c,a),F=C[0],u=C[1],0<F&&0<u&&(U=d.ctx.createRadialGradient(i+g,Q+w,0,i+g,Q+w,F),pe(e.stops,2*F).forEach(function(A){return U.addColorStop(A.stop,ie(A.color))}),d.path(o),d.ctx.fillStyle=U,F!==u?(l=f.bounds.left+.5*f.bounds.width,C=f.bounds.top+.5*f.bounds.height,F=1/(u=u/F),d.ctx.save(),d.ctx.translate(l,C),d.ctx.transform(1,0,0,u,0,0),d.ctx.translate(-l,-C),d.ctx.fillRect(i,F*(Q-C)+C,c,a*F),d.ctx.restore()):d.ctx.fill())),A.label=6;case 6:return h--,[2]}})},d=this,t=0,r=f.styles.backgroundImage.slice(0).reverse(),A.label=1;case 1:return t<r.length?(B=r[t],[5,e(B)]):[3,4];case 2:A.sent(),A.label=3;case 3:return t++,[3,1];case 4:return[2]}})})},Ds.prototype.renderSolidBorder=function(e,t,r){return a(this,void 0,void 0,function(){return H(this,function(A){return this.path(ws(r,t)),this.ctx.fillStyle=ie(e),this.ctx.fill(),[2]})})},Ds.prototype.renderDoubleBorder=function(t,r,B,n){return a(this,void 0,void 0,function(){var e;return H(this,function(A){switch(A.label){case 0:return r<3?[4,this.renderSolidBorder(t,B,n)]:[3,2];case 1:return A.sent(),[2];case 2:return e=function(A,e){switch(e){case 0:return Hs(A.topLeftBorderBox,A.topLeftBorderDoubleOuterBox,A.topRightBorderBox,A.topRightBorderDoubleOuterBox);case 1:return Hs(A.topRightBorderBox,A.topRightBorderDoubleOuterBox,A.bottomRightBorderBox,A.bottomRightBorderDoubleOuterBox);case 2:return Hs(A.bottomRightBorderBox,A.bottomRightBorderDoubleOuterBox,A.bottomLeftBorderBox,A.bottomLeftBorderDoubleOuterBox);default:return Hs(A.bottomLeftBorderBox,A.bottomLeftBorderDoubleOuterBox,A.topLeftBorderBox,A.topLeftBorderDoubleOuterBox)}}(n,B),this.path(e),this.ctx.fillStyle=ie(t),this.ctx.fill(),e=function(A,e){switch(e){case 0:return Hs(A.topLeftBorderDoubleInnerBox,A.topLeftPaddingBox,A.topRightBorderDoubleInnerBox,A.topRightPaddingBox);case 1:return Hs(A.topRightBorderDoubleInnerBox,A.topRightPaddingBox,A.bottomRightBorderDoubleInnerBox,A.bottomRightPaddingBox);case 2:return Hs(A.bottomRightBorderDoubleInnerBox,A.bottomRightPaddingBox,A.bottomLeftBorderDoubleInnerBox,A.bottomLeftPaddingBox);default:return Hs(A.bottomLeftBorderDoubleInnerBox,A.bottomLeftPaddingBox,A.topLeftBorderDoubleInnerBox,A.topLeftPaddingBox)}}(n,B),this.path(e),this.ctx.fill(),[2]}})})},Ds.prototype.renderNodeBackgroundAndBorders=function(c){return a(this,void 0,void 0,function(){var e,t,r,B,n,s,o,i,Q=this;return H(this,function(A){switch(A.label){case 0:return(this.applyEffects(c.getEffects(2)),e=c.container.styles,t=!oe(e.backgroundColor)||e.backgroundImage.length,r=[{style:e.borderTopStyle,color:e.borderTopColor,width:e.borderTopWidth},{style:e.borderRightStyle,color:e.borderRightColor,width:e.borderRightWidth},{style:e.borderBottomStyle,color:e.borderBottomColor,width:e.borderBottomWidth},{style:e.borderLeftStyle,color:e.borderLeftColor,width:e.borderLeftWidth}],B=Ms(Es(e.backgroundClip,0),c.curves),t||e.boxShadow.length)?(this.ctx.save(),this.path(B),this.ctx.clip(),oe(e.backgroundColor)||(this.ctx.fillStyle=ie(e.backgroundColor),this.ctx.fill()),[4,this.renderBackgroundImage(c.container)]):[3,2];case 1:A.sent(),this.ctx.restore(),e.boxShadow.slice(0).reverse().forEach(function(A){Q.ctx.save();var t,r,B,n,e=ts(c.curves),s=A.inset?0:1e4,o=(t=-s+(A.inset?1:-1)*A.spread.number,r=(A.inset?1:-1)*A.spread.number,B=A.spread.number*(A.inset?-2:2),n=A.spread.number*(A.inset?-2:2),e.map(function(A,e){switch(e){case 0:return A.add(t,r);case 1:return A.add(t+B,r);case 2:return A.add(t+B,r+n);case 3:return A.add(t,r+n)}return A}));A.inset?(Q.path(e),Q.ctx.clip(),Q.mask(o)):(Q.mask(e),Q.ctx.clip(),Q.path(o)),Q.ctx.shadowOffsetX=A.offsetX.number+s,Q.ctx.shadowOffsetY=A.offsetY.number,Q.ctx.shadowColor=ie(A.color),Q.ctx.shadowBlur=A.blur.number,Q.ctx.fillStyle=A.inset?ie(A.color):"rgba(0,0,0,1)",Q.ctx.fill(),Q.ctx.restore()}),A.label=2;case 2:s=n=0,o=r,A.label=3;case 3:return s<o.length?0!==(i=o[s]).style&&!oe(i.color)&&0<i.width?2!==i.style?[3,5]:[4,this.renderDashedDottedBorder(i.color,i.width,n,c.curves,2)]:[3,11]:[3,13];case 4:return A.sent(),[3,11];case 5:return 3!==i.style?[3,7]:[4,this.renderDashedDottedBorder(i.color,i.width,n,c.curves,3)];case 6:return A.sent(),[3,11];case 7:return 4!==i.style?[3,9]:[4,this.renderDoubleBorder(i.color,i.width,n,c.curves)];case 8:return A.sent(),[3,11];case 9:return[4,this.renderSolidBorder(i.color,n,c.curves)];case 10:A.sent(),A.label=11;case 11:n++,A.label=12;case 12:return s++,[3,3];case 13:return[2]}})})},Ds.prototype.renderDashedDottedBorder=function(g,w,U,l,C){return a(this,void 0,void 0,function(){var e,t,r,B,n,s,o,i,Q,c,a;return H(this,function(A){return this.ctx.save(),Q=function(A,e){switch(e){case 0:return fs(A.topLeftBorderStroke,A.topRightBorderStroke);case 1:return fs(A.topRightBorderStroke,A.bottomRightBorderStroke);case 2:return fs(A.bottomRightBorderStroke,A.bottomLeftBorderStroke);default:return fs(A.bottomLeftBorderStroke,A.topLeftBorderStroke)}}(l,U),e=ws(l,U),2===C&&(this.path(e),this.ctx.clip()),s=$n(e[0])?(t=e[0].start.x,e[0].start.y):(t=e[0].x,e[0].y),o=$n(e[1])?(r=e[1].end.x,e[1].end.y):(r=e[1].x,e[1].y),B=0===U||2===U?Math.abs(t-r):Math.abs(s-o),this.ctx.beginPath(),3===C?this.formatPath(Q):this.formatPath(e.slice(0,2)),n=w<3?3*w:2*w,s=w<3?2*w:w,3===C&&(s=n=w),o=!0,B<=2*n?o=!1:B<=2*n+s?(n*=i=B/(2*n+s),s*=i):(Q=Math.floor((B+s)/(n+s)),i=(B-Q*n)/(Q-1),s=(Q=(B-(Q+1)*n)/Q)<=0||Math.abs(s-i)<Math.abs(s-Q)?i:Q),o&&(3===C?this.ctx.setLineDash([0,n+s]):this.ctx.setLineDash([n,s])),3===C?(this.ctx.lineCap="round",this.ctx.lineWidth=w):this.ctx.lineWidth=2*w+1.1,this.ctx.strokeStyle=ie(g),this.ctx.stroke(),this.ctx.setLineDash([]),2===C&&($n(e[0])&&(c=e[3],a=e[0],this.ctx.beginPath(),this.formatPath([new Zn(c.end.x,c.end.y),new Zn(a.start.x,a.start.y)]),this.ctx.stroke()),$n(e[1])&&(c=e[1],a=e[2],this.ctx.beginPath(),this.formatPath([new Zn(c.end.x,c.end.y),new Zn(a.start.x,a.start.y)]),this.ctx.stroke())),this.ctx.restore(),[2]})})},Ds.prototype.render=function(B){return a(this,void 0,void 0,function(){return H(this,function(A){switch(A.label){case 0:return this.options.backgroundColor&&(this.ctx.fillStyle=ie(this.options.backgroundColor),this.ctx.fillRect(this.options.x,this.options.y,this.options.width,this.options.height)),t=new as(e=B,null),r=new cs(t),hs(t,r,r,e=[]),ds(t.container,e),[4,this.renderStack(r)];case 1:return A.sent(),this.applyEffects([]),[2,this.canvas]}var e,t,r})})},Ds);function Ds(A,e){A=Ls.call(this,A,e)||this;return A._activeEffects=[],A.canvas=e.canvas||document.createElement("canvas"),A.ctx=A.canvas.getContext("2d"),e.canvas||(A.canvas.width=Math.floor(e.width*e.scale),A.canvas.height=Math.floor(e.height*e.scale),A.canvas.style.width=e.width+"px",A.canvas.style.height=e.height+"px"),A.fontMetrics=new Ks(document),A.ctx.scale(A.options.scale,A.options.scale),A.ctx.translate(-e.x,-e.y),A.ctx.textBaseline="bottom",A._activeEffects=[],A.context.logger.debug("Canvas renderer initialized ("+e.width+"x"+e.height+") with scale "+e.scale),A}var vs,xs=function(A){return A instanceof LB||(A instanceof yB||A instanceof pB&&A.type!==dB&&A.type!==hB)},Ms=function(A,e){switch(A){case 0:return ts(e);case 2:return[e.topLeftContentBox,e.topRightContentBox,e.bottomRightContentBox,e.bottomLeftContentBox];default:return rs(e)}},Ss=function(A){switch(A){case 1:return"center";case 2:return"right";default:return"left"}},Ts=["-apple-system","system-ui"],Gs=function(A){return/iPhone OS 15_(0|1)/.test(window.navigator.userAgent)?A.filter(function(A){return-1===Ts.indexOf(A)}):A},Os=(A(Vs,vs=he),Vs.prototype.render=function(t){return a(this,void 0,void 0,function(){var e;return H(this,function(A){switch(A.label){case 0:return e=Nr(this.options.width*this.options.scale,this.options.height*this.options.scale,this.options.scale,this.options.scale,t),[4,ks(e)];case 1:return e=A.sent(),this.options.backgroundColor&&(this.ctx.fillStyle=ie(this.options.backgroundColor),this.ctx.fillRect(0,0,this.options.width*this.options.scale,this.options.height*this.options.scale)),this.ctx.drawImage(e,-this.options.x*this.options.scale,-this.options.y*this.options.scale),[2,this.canvas]}})})},Vs);function Vs(A,e){A=vs.call(this,A,e)||this;return A.canvas=e.canvas||document.createElement("canvas"),A.ctx=A.canvas.getContext("2d"),A.options=e,A.canvas.width=Math.floor(e.width*e.scale),A.canvas.height=Math.floor(e.height*e.scale),A.canvas.style.width=e.width+"px",A.canvas.style.height=e.height+"px",A.ctx.scale(A.options.scale,A.options.scale),A.ctx.translate(-e.x,-e.y),A.context.logger.debug("EXPERIMENTAL ForeignObject renderer initialized ("+e.width+"x"+e.height+" at "+e.x+","+e.y+") with scale "+e.scale),A}var ks=function(r){return new Promise(function(A,e){var t=new Image;t.onload=function(){A(t)},t.onerror=e,t.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent((new XMLSerializer).serializeToString(r))})},Rs=(Ns.prototype.debug=function(){for(var A=[],e=0;e<arguments.length;e++)A[e]=arguments[e];this.enabled&&("undefined"!=typeof window&&window.console&&"function"==typeof console.debug?console.debug.apply(console,t([this.id,this.getTime()+"ms"],A)):this.info.apply(this,A))},Ns.prototype.getTime=function(){return Date.now()-this.start},Ns.prototype.info=function(){for(var A=[],e=0;e<arguments.length;e++)A[e]=arguments[e];this.enabled&&"undefined"!=typeof window&&window.console&&"function"==typeof console.info&&console.info.apply(console,t([this.id,this.getTime()+"ms"],A))},Ns.prototype.warn=function(){for(var A=[],e=0;e<arguments.length;e++)A[e]=arguments[e];this.enabled&&("undefined"!=typeof window&&window.console&&"function"==typeof console.warn?console.warn.apply(console,t([this.id,this.getTime()+"ms"],A)):this.info.apply(this,A))},Ns.prototype.error=function(){for(var A=[],e=0;e<arguments.length;e++)A[e]=arguments[e];this.enabled&&("undefined"!=typeof window&&window.console&&"function"==typeof console.error?console.error.apply(console,t([this.id,this.getTime()+"ms"],A)):this.info.apply(this,A))},Ns.instances={},Ns);function Ns(A){var e=A.id,A=A.enabled;this.id=e,this.enabled=A,this.start=Date.now()}var Ps=(Xs.instanceCount=1,Xs);function Xs(A,e){this.windowBounds=e,this.instanceName="#"+Xs.instanceCount++,this.logger=new Rs({id:this.instanceName,enabled:A.logging}),this.cache=null!==(e=A.cache)&&void 0!==e?e:new On(this,A)}"undefined"!=typeof window&&Tn.setContext(window);var Js=function(u,F){return a(void 0,void 0,void 0,function(){var e,t,r,B,n,s,o,i,Q,c,a,g,w,U,l,C;return H(this,function(A){switch(A.label){case 0:if(!u||"object"!=typeof u)return[2,Promise.reject("Invalid element provided as first argument")];if(!(e=u.ownerDocument))throw new Error("Element is not attached to a Document");if(!(t=e.defaultView))throw new Error("Document is not attached to a Window");return w={allowTaint:null!==(U=F.allowTaint)&&void 0!==U&&U,imageTimeout:null!==(c=F.imageTimeout)&&void 0!==c?c:15e3,proxy:F.proxy,useCORS:null!==(a=F.useCORS)&&void 0!==a&&a},U=h({logging:null===(g=F.logging)||void 0===g||g,cache:F.cache},w),c={windowWidth:null!==(c=F.windowWidth)&&void 0!==c?c:t.innerWidth,windowHeight:null!==(a=F.windowHeight)&&void 0!==a?a:t.innerHeight,scrollX:null!==(g=F.scrollX)&&void 0!==g?g:t.pageXOffset,scrollY:null!==(w=F.scrollY)&&void 0!==w?w:t.pageYOffset},a=new d(c.scrollX,c.scrollY,c.windowWidth,c.windowHeight),g=new Ps(U,a),c=null!==(w=F.foreignObjectRendering)&&void 0!==w&&w,w={allowTaint:null!==(U=F.allowTaint)&&void 0!==U&&U,onclone:F.onclone,ignoreElements:F.ignoreElements,inlineImages:c,copyStyles:c},g.logger.debug("Starting document clone with size "+a.width+"x"+a.height+" scrolled to "+-a.left+","+-a.top),U=new dn(g,u,w),(w=U.clonedReferenceElement)?[4,U.toIFrame(e,a)]:[2,Promise.reject("Unable to find element in cloned iframe")];case 1:return(r=A.sent(),l=jB(w)||"HTML"===w.tagName?function(A){var e=A.body,t=A.documentElement;if(!e||!t)throw new Error("Unable to get document size");A=Math.max(Math.max(e.scrollWidth,t.scrollWidth),Math.max(e.offsetWidth,t.offsetWidth),Math.max(e.clientWidth,t.clientWidth)),t=Math.max(Math.max(e.scrollHeight,t.scrollHeight),Math.max(e.offsetHeight,t.offsetHeight),Math.max(e.clientHeight,t.clientHeight));return new d(0,0,A,t)}(w.ownerDocument):f(g,w),B=l.width,n=l.height,s=l.left,o=l.top,i=Ys(g,w,F.backgroundColor),l={canvas:F.canvas,backgroundColor:i,scale:null!==(l=null!==(l=F.scale)&&void 0!==l?l:t.devicePixelRatio)&&void 0!==l?l:1,x:(null!==(l=F.x)&&void 0!==l?l:0)+s,y:(null!==(l=F.y)&&void 0!==l?l:0)+o,width:null!==(l=F.width)&&void 0!==l?l:Math.ceil(B),height:null!==(l=F.height)&&void 0!==l?l:Math.ceil(n)},c)?(g.logger.debug("Document cloned, using foreign object rendering"),[4,new Os(g,l).render(w)]):[3,3];case 2:return Q=A.sent(),[3,5];case 3:return g.logger.debug("Document cloned, element located at "+s+","+o+" with size "+B+"x"+n+" using computed rendering"),g.logger.debug("Starting DOM parsing"),C=kB(g,w),i===C.styles.backgroundColor&&(C.styles.backgroundColor=Le.TRANSPARENT),g.logger.debug("Starting renderer for element at "+l.x+","+l.y+" with size "+l.width+"x"+l.height),[4,new bs(g,l).render(C)];case 4:Q=A.sent(),A.label=5;case 5:return null!==(C=F.removeContainer)&&void 0!==C&&!C||dn.destroy(r)||g.logger.error("Cannot detach cloned iframe as it is not in the DOM anymore"),g.logger.debug("Finished rendering"),[2,Q]}})})},Ys=function(A,e,t){var r=e.ownerDocument,B=r.documentElement?fe(A,getComputedStyle(r.documentElement).backgroundColor):Le.TRANSPARENT,n=r.body?fe(A,getComputedStyle(r.body).backgroundColor):Le.TRANSPARENT,t="string"==typeof t?fe(A,t):null===t?Le.TRANSPARENT:4294967295;return e===r.documentElement?oe(B)?oe(n)?t:n:B:t};return function(A,e){return Js(A,e=void 0===e?{}:e)}});
// html2canvas 1.4.1, MIT license (notice retained above). Bundled locally; no external service.
const captureDOM=globalThis.html2canvas;

return {captureDOM};})();
modules["src/components/share-card.js"]=(()=>{const {captureDOM}=modules["src/vendor/dom-capture.js"];
// Render the actual research DOM locally, excluding personal like/save controls.
async function createResearchImages(card,{all=false}={}){
 const original=card.element;if(!original?.isConnected)throw Error('Research card is unavailable');
 const panels=[...original.querySelectorAll('.carousel-slide')],current=Math.max(0,panels.findIndex(p=>p.dataset.current==='true'||p.getAttribute('aria-hidden')==='false'&&!original.querySelector('[data-current=true]')));
 const indices=all?panels.map((_,i)=>i):[current],files=[];
 for(const index of indices){const host=document.createElement('div');host.className='share-capture';host.style.cssText=`position:fixed;left:-10000px;top:0;width:${original.getBoundingClientRect().width}px;background:var(--card);padding:12px 0;`;
 const brand=document.createElement('div');brand.textContent='IPO WISE';brand.style.cssText='font-weight:800;padding:0 12px 8px;font-size:16px';host.append(brand);const clone=original.cloneNode(true);clone.querySelector('.card-actions')?.remove();const copies=[...clone.querySelectorAll('.carousel-slide')];copies.forEach((p,i)=>{if(i!==index)p.remove();else{p.inert=false;p.removeAttribute('aria-hidden');p.style.transform='none';}});clone.querySelector('.carousel-dots')?.remove();clone.querySelector('.slide-counter').textContent=`${index+1} / ${panels.length}`;host.append(clone);document.body.append(host);
 try{const canvas=await captureDOM(host,{backgroundColor:getComputedStyle(original).backgroundColor==='rgba(0, 0, 0, 0)'?getComputedStyle(document.body).getPropertyValue('--card'):getComputedStyle(original).backgroundColor,scale:Math.max(2,1080/host.clientWidth),logging:false,useCORS:false,allowTaint:false});const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Image export unavailable')),'image/png'));files.push(new File([blob],`ipo-radar-${card.issuer.replace(/[^a-z0-9]+/gi,'-').slice(0,60)}-${String(index+1).padStart(2,'0')}.png`,{type:'image/png'}));}finally{host.remove();}
 }
 return files;
}

return {createResearchImages};})();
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
modules["src/components/share-menu.js"]=(()=>{const {createResearchImages}=modules["src/components/share-card.js"];
const {shareLinks,isLocalShare}=modules["src/domain/sharing.js"];
const {shareResearch}=modules["src/domain/research-actions.js"];
const {copyText}=modules["src/domain/clipboard.js"];
const {toast}=modules["src/components/toaster.js"];

function openShareMenu(payload, caption) {
  const trigger = document.activeElement;
  let imageFile = null, imageFiles = [], imageURLs = [], generation = 0;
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
  const image = make('img', null, 'share-card-preview');
  image.alt = payload.card ? payload.card.issuer + ' share card' : '';
  image.hidden = true;
  const download = make('div', null, 'share-download');
  download.hidden = true;
  cardBody.append(image, download);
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

  const copyMessage = async () => {
    haptic(8);
    if (await copyText(previewText.value, navigator.clipboard)) {
      toast.success('Message & link copied to clipboard');
      feedback.textContent = 'Copied to clipboard. Ready to paste.';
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

  // Background card image generator (non-blocking)
  const renderImages = async () => {
    const token = ++generation;
    try {
      const files = await createResearchImages(payload.card, { all: false });
      if (!dialog.isConnected || token !== generation) return;
      for (const url of imageURLs) URL.revokeObjectURL(url);
      imageFiles = files;
      imageFile = files[0];
      imageURLs = files.map(file => URL.createObjectURL(file));
      image.src = imageURLs[0];
      image.hidden = false;
      download.replaceChildren();
      download.hidden = false;
      files.forEach((file, i) => {
        const link = make('a', files.length === 1 ? 'Download share card image' : `Download slide ${i + 1}`, 'share-img-download-link');
        link.href = imageURLs[i];
        link.download = file.name;
        download.append(link);
      });
    } catch {}
  };
  if (payload.card) renderImages();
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

  const promoterHeading = el('div', undefined, 'promoters-heading-row');
  promoterHeading.append(
    el('h5', 'Who are the promoters?', 'promoters-heading'),
    el('span', ipo.promoters?.length ? `${ipo.promoters.length} Disclosed` : 'Professionally managed', 'promoters-count-badge')
  );
  promoterSection.append(promoterHeading);

  const rawPromoters = ipo.promoters || [];

  if (!rawPromoters.length) {
    const emptyPromoters = el('div', undefined, 'promoter-empty-card');
    emptyPromoters.append(
      el('p', 'Professionally managed company with no identified promoter (as disclosed in official filings).', 'promoter-empty-text')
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
  const nowYear = (now instanceof Date ? now : new Date(now)).getFullYear();
  const dYear = d.getFullYear();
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
  const priceBandCaption = el('span', priceBandSub, 'metric-subcaption');
  priceBandTile.append(priceBandDt, priceBandDd, priceBandCaption);

  // 2. Lot Size
  const lotSizeTile = el('div', undefined, 'metric metric-lot-size');
  const lotSizeDt = el('dt', 'Lot size');
  const lotSizeVal = Number.isFinite(ipo.lotSize) && ipo.lotSize > 0;
  const lotSizeText = lotSizeVal ? `${ipo.lotSize.toLocaleString('en-IN')} ${ipo.lotSize === 1 ? 'share' : 'shares'}` : 'Unavailable';
  const lotSizeDd = el('dd', lotSizeText, !lotSizeVal ? 'value-unavailable' : undefined);
  const lotSizeCaption = el('span', lotSizeVal ? '1 retail application lot' : 'Pending announcement', 'metric-subcaption');
  lotSizeTile.append(lotSizeDt, lotSizeDd, lotSizeCaption);

  // 3. Minimum Investment (Prominently explained with formula)
  const minInvest = calculateMinimumInvestment(ipo.priceBand, ipo.lotSize);
  const minInvestTile = el('div', undefined, 'metric metric-minimum-investment');
  const minInvestDt = el('dt', 'Minimum investment');
  const minInvestDd = el('dd', minInvest.formattedAmount, !minInvest.isAvailable ? 'value-unavailable' : undefined);
  const minInvestCaption = el('span', minInvest.formula, 'metric-subcaption min-invest-formula');
  minInvestTile.append(minInvestDt, minInvestDd, minInvestCaption);

  // 4. Issue Size (Up to)
  const issueSizeInfo = getIssueSizeDetails(ipo);
  const issueSizeTile = el('div', undefined, 'metric metric-issue-size');
  const issueSizeDt = el('dt', issueSizeInfo.label);
  const issueSizeDd = el('dd', issueSizeInfo.value, !issueSizeInfo.isAvailable ? 'value-unavailable' : undefined);
  const issueSizeCaption = el('span', issueSizeInfo.note, 'metric-subcaption');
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
function el(tag,text,className) {const node=document.createElement(tag); if(text!==undefined)node.textContent=text; if(className)node.className=className; return node;}
function formatDate(value) {return value && Number.isFinite(Date.parse(value)) ? dates.format(new Date(value))+' IST' : 'Unavailable';}
function safeLink(label,url) {let parsed;try{parsed=new URL(url);}catch{return el('span',label+': Unavailable');}if(parsed.protocol!=='https:'||parsed.username||parsed.password)return el('span',label+': Unavailable');const a=el('a',label+' ↗');a.href=parsed.href;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',label+' (opens in a new tab)');return a;}
function isUnavailable(value){if(value===undefined||value===null)return true;if(typeof value==='string'){const v=value.trim().toLowerCase();return v==='unavailable'||v.includes('unavailable');}return false;}
function metric(label,value){const item=el('div',undefined,'metric');const unavail=isUnavailable(value);const dd=el('dd',value,unavail?'value-unavailable':undefined);if(unavail)item.classList.add('metric-unavailable');if(value!==undefined&&value!==null)dd.title=String(value);item.append(el('dt',label),dd);return item;}
function observationValue(o){if(o.value===null)return 'Unavailable';const val=Number.isFinite(o.value)?Number(o.value.toFixed(2)):o.value;return o.unit==='INR_cr'?`₹${val.toLocaleString('en-IN')} crore`:o.unit==='multiple'?`${val}×`:o.unit==='percent'?`${val}%`:`${val} ${o.unit}`;}
function formatSubscriptionCategory(label='',key=''){const l=(label||'').toLowerCase(),k=(key||'').toLowerCase();if(l.includes('qualified')||l.includes('qib')||k.includes('qib'))return 'QIB';if(l.includes('non-institutional')||l.includes('nii')||k.includes('nii')||l.includes('hni'))return 'NII';if(l.includes('shareholder')||k.includes('shareholder'))return 'Shareholder';if(l.includes('employee')||k.includes('employee'))return 'Employee';if(l.includes('retail')||k.includes('retail'))return 'Retail';if(l.includes('total')||l.includes('overall')||k.includes('total'))return 'Total';return label.replace(/\s+subscription(?:\s+after\s+rejections)?/gi,'').trim()||label;}
function sourceLine(ipo,ids,at){const line=el('details',undefined,'source-line');line.append(el('summary','Sources · As of '+(at&&ipo.timelinePrecision==='date'?dayDates.format(new Date(at))+' IST':formatDate(at))));for(const id of ids || []){const source=ipo.sources.find(s=>s.id===id);if(source)line.append(source.url?safeLink(source.label,source.url):el('span',source.label));}if(!ids?.length)line.append(el('span','Source: Unavailable'));return line;}
function createIPOCard(ipo,{now=new Date().toISOString(),onSave=()=>{},onApply=()=>{},onShare=()=>{},onLike=()=>{},onComment=()=>{},currentPreview=false,minimalCards=false}={}) {
 const item=el('li',undefined,'ipo-card');item.id='ipo-'+ipo.id;item.dataset.ipoId=ipo.id;item.dataset.segment=ipo.segment==='sme'?'sme':'mainboard';
 const article=el('article');article.setAttribute('aria-labelledby',item.id+'-name');
 const index=el('button','1/5','slide-counter');index.type='button';index.setAttribute('aria-live','polite');index.setAttribute('aria-label','Slide 1 of 5. Tap to advance.');
 const header=el('header',undefined,'card-heading');const mark=el('div',ipo.issuer.slice(0,1),'issuer-mark');mark.setAttribute('aria-hidden','true');mark.dataset.issuer=ipo.id;const identity=el('div',undefined,'card-identity');const heading=el('h3',ipo.issuer);heading.id=item.id+'-name';heading.title=ipo.issuer;const bizDetails=getReportedBusinessDetails(ipo);const hasOfficialSector=ipo.sector&&ipo.sector!=='null'&&ipo.sector.toLowerCase()!=='unavailable';const sectorLabel=hasOfficialSector?ipo.sector:(bizDetails.reportedActivity?`${bizDetails.reportedActivity} · Sector pending`:'Sector pending');const subtitleRow=el('p');if(ipo.segment==='sme'){const segChip=el('span','SME','segment-chip segment-chip-sme');segChip.title='SME board IPO';subtitleRow.append(segChip,' ');}subtitleRow.append(sectorLabel);identity.append(heading,subtitleRow);const statusBlock=el('div',undefined,'card-status-block');const badge=el('span',undefined,'lifecycle');const monitoringStatus=el('span',undefined,'monitoring-status');monitoringStatus.hidden=true;statusBlock.append(badge,monitoringStatus);header.append(mark,identity,statusBlock,index);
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
 const controls=el('div',undefined,'carousel-controls');const dots=el('div',undefined,'carousel-dots');dots.setAttribute('aria-label','Choose research slide');const previous=el('button','←','research-step research-previous'),next=el('button','→','research-step research-next'),sectionTitle=el('span',undefined,'research-section-title');previous.type=next.type='button';previous.setAttribute('aria-label','Previous research slide');next.setAttribute('aria-label','Next research slide');controls.append(previous,dots,sectionTitle,next);let current=0,measuredWidth=0,researchLayout=false;const panels=[...slider.children];index.textContent=`1/${panels.length}`;index.setAttribute('aria-label',`Slide 1 of ${panels.length}. Tap to advance.`);const goTo=targetIndex=>{const target=Math.max(0,Math.min(panels.length-1,targetIndex));if(typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate(8);}catch{}slider.scrollTo({left:target*slider.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});};const go=delta=>goTo(current+delta);previous.onclick=()=>go(-1);next.onclick=()=>go(1);index.onclick=()=>goTo((current+1)%panels.length);const dotButtons=panels.map((panel,i)=>{const dot=el('button');dot.type='button';dot.setAttribute('aria-label',`Slide ${i+1}: ${panel.querySelector('h4').textContent}`);dot.onclick=()=>goTo(i);dots.append(dot);return dot;});const sync=()=>{index.textContent=`${current+1}/${panels.length}`;index.setAttribute('aria-label',`Slide ${current+1} of ${panels.length}. Tap to advance.`);controls.dataset.slide=String(current+1);sectionTitle.textContent=panels[current].querySelector('h4').textContent;previous.disabled=current===0;next.disabled=current===panels.length-1;panels.forEach((panel,i)=>{panel.inert=!researchLayout&&i!==current;panel.dataset.current=String(i===current);panel.setAttribute('aria-hidden',String(!researchLayout&&i!==current));panel.setAttribute('role','group');panel.setAttribute('aria-roledescription','slide');panel.setAttribute('aria-label',`${i+1} of ${panels.length}`);dotButtons[i].setAttribute('aria-pressed',String(i===current));dotButtons[i].hidden=panels.length>7&&Math.abs(i-Math.max(3,Math.min(panels.length-4,current)))>3;});};slider.addEventListener('scroll',()=>{if(researchLayout||slider.clientWidth!==measuredWidth)return;current=Math.max(0,Math.min(panels.length-1,Math.round(slider.scrollLeft/Math.max(1,slider.clientWidth))));sync();},{passive:true});slider.addEventListener('keydown',e=>{if(!researchLayout&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();go(e.key==='ArrowLeft'?-1:1);}});let gesture=null;slider.addEventListener('pointerdown',e=>{if(researchLayout){const panel=e.target.closest('.carousel-slide');if(panel){current=panels.indexOf(panel);sync();}return;}if(e.pointerType!=='mouse'||!e.isPrimary||e.button!==0||e.target.closest('a,button,input,summary'))return;gesture={x:e.clientX,y:e.clientY,id:e.pointerId,left:slider.scrollLeft,index:current};});slider.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(!gesture.horizontal&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.4){gesture.horizontal=true;slider.setPointerCapture(e.pointerId);slider.classList.add('mouse-dragging');}if(gesture.horizontal){if(e.cancelable)e.preventDefault();slider.scrollLeft=gesture.left-dx;}});slider.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const delta=swipeDirection(e.clientX-gesture.x,e.clientY-gesture.y),target=gesture.index+delta;gesture=null;slider.classList.remove('mouse-dragging');if(slider.hasPointerCapture(e.pointerId))slider.releasePointerCapture(e.pointerId);go(target-current);});slider.addEventListener('pointercancel',()=>{gesture=null;slider.classList.remove('mouse-dragging');go(0);});let touchOrigin=null;slider.addEventListener('touchstart',e=>{if(researchLayout||e.touches.length!==1||e.target.closest('a,button,input,summary')){touchOrigin=null;return;}const t=e.touches[0];touchOrigin={x:t.clientX,y:t.clientY};},{passive:true});slider.addEventListener('touchend',e=>{if(!touchOrigin)return;const t=e.changedTouches[0],delta=swipeDirection(t.clientX-touchOrigin.x,t.clientY-touchOrigin.y);touchOrigin=null;if(delta)go(delta);},{passive:true});if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(!slider.isConnected||!slider.clientWidth)return;measuredWidth=slider.clientWidth;if(researchLayout)return;slider.scrollTo({left:current*measuredWidth,behavior:'instant'});sync();}).observe(slider);sync();
 const refs=el('details',undefined,'company-links');refs.setAttribute('aria-label','Company and source documents');refs.append(el('summary','Company & offer documents'),ipo.companyWebsite?safeLink('Company website',ipo.companyWebsite):el('span','Company website: Unavailable','value-unavailable'));if(ipo.documents.length)for(const doc of ipo.documents)refs.append(safeLink(doc.label,doc.url));else refs.append(el('span','Offer documents, exchange notices & registrar: Unavailable','value-unavailable'));
 for(const story of stories)for(const o of story.observations)evidence.append(sourceLine(ipo,o.sourceIds,o.observedAt));
 const researchSources=el('details',undefined,'research-sources');researchSources.append(el('summary','Sources & observation dates'));const freshness=el('div',undefined,'information-freshness');researchSources.append(freshness);const uniqueSources=new Map();for(const panel of panels){for(const line of panel.querySelectorAll('.source-line')){const key=line.textContent+'|'+[...line.querySelectorAll('a')].map(a=>a.href).join('|');if(!uniqueSources.has(key))uniqueSources.set(key,line);line.remove();}}for(const line of uniqueSources.values())researchSources.append(line);const auditAccordions=el('div',undefined,'evidence-audit-container');refs.hidden=true;auditAccordions.append(refs,researchSources);const history=el('details',undefined,'financial-history');history.append(el('summary','All disclosed financial periods'));for(const story of stories){history.append(el('h5',story.title));const table=el('dl');for(const o of story.observations)table.append(metric(financialPeriod(o.period).label,financialValue(o)));history.append(table);}if(stories.length)auditAccordions.append(history);evidence.append(auditAccordions);
 const actions=el('div',undefined,'card-actions');const action=(name,paths,className)=>{const button=el('button',undefined,className);button.type='button';button.setAttribute('aria-label',name+' '+ipo.issuer);button.title=name;button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+paths+'</svg>';return button;};const like=action('Like','<path d="M16.792 3.904A4.989 4.989 0 0 1 21.5 9.122c0 3.072-2.652 4.959-5.197 7.222-2.512 2.243-3.865 3.469-4.303 3.752-.477-.309-2.143-1.823-4.303-3.752C5.141 14.072 2.5 12.167 2.5 9.122a4.989 4.989 0 0 1 4.708-5.218 4.21 4.21 0 0 1 3.675 1.941c.84 1.175.98 1.543 1.117 1.543s.277-.368 1.117-1.543a4.21 4.21 0 0 1 3.675-1.941z"/>','like-button');like.onclick=()=>{if(typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate(10);}catch{}onLike(ipo.id);};const comment=action('Comment on','<path d="M20.656 17.008a9.993 9.993 0 1 0-3.59 3.615L22 22Z"/>','comment-button');comment.setAttribute('aria-disabled','true');comment.title='Comments coming soon';comment.onclick=()=>{};const share=action('Share','<line x1="22" x2="9.218" y1="3" y2="10.083"/><polygon points="11.698 20.334 22 3.001 2 3.001 9.218 10.084 11.698 20.334"/>','share-button');share.onclick=()=>onShare(ipo.id);const initialApplyLabel=getLifecycle(ipo,now).status==='upcoming'?'Pre Applied?':'Applied?';const applyBtn=el('button',initialApplyLabel,'apply-quick-button');applyBtn.type='button';applyBtn.setAttribute('aria-label',(getLifecycle(ipo,now).status==='upcoming'?'Mark pre-applied for ':'Mark applied for ')+ipo.issuer);applyBtn.title=getLifecycle(ipo,now).status==='upcoming'?'Mark whether you pre-applied for this IPO':'Mark whether you applied for this IPO';applyBtn.onclick=()=>{if(typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate([8,25,12]);}catch{}onApply(ipo.id);};applyBtn.hidden=true;const save=action('Save','<polygon points="20 21 12 13.44 4 21 4 3 20 3 20 21"/>','save-button');save.onclick=()=>{if(typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate(12);}catch{}onSave(ipo.id);};actions.append(like,comment,share,applyBtn,save);
 slider.addEventListener('focusin',e=>{if(researchLayout){const panel=e.target.closest('.carousel-slide');if(panel){current=panels.indexOf(panel);sync();}}});
 item.setResearchLayout=enabled=>{if(researchLayout===enabled)return;researchLayout=enabled;slider.setAttribute('aria-roledescription',enabled?'research sections':'carousel');slider.setAttribute('aria-label',ipo.issuer+(enabled?' research sections': ' details; use arrow keys or swipe'));sync();slider.scrollTo({left:enabled?0:current*slider.clientWidth,behavior:'instant'});};
 const identityPanel=el('div',undefined,'research-identity');identityPanel.append(header,label);article.append(identityPanel,slider,controls,actions);item.append(article);
 item.setFreshness=(health,clock=new Date().toISOString())=>{const values=informationFreshness(ipo,health,Date.parse(clock));const text=(name,v)=>name+': '+v.state+(v.sourceAt?' · Source observed '+formatDate(v.sourceAt):'')+(v.checkedAt?' · Collector checked '+formatDate(v.checkedAt):'');subscriptionFreshness.textContent=text('Subscription',values.subscription);freshness.replaceChildren(...[['Company / offer',values.company],['Subscription',values.subscription],['Allotment / listing',values.events]].map(([name,v])=>el('p',text(name,v))));};if(currentPreview)item.setFreshness(null,now);
 item.setSaved=(saved,applied=false)=>{isSaved=Boolean(saved);isApplied=Boolean(applied);item.dataset.saved=String(isSaved);item.dataset.applied=String(isApplied);save.setAttribute('aria-label',isSaved?'Remove '+ipo.issuer+' from watchlist':'Save '+ipo.issuer+' to watchlist');save.setAttribute('aria-pressed',String(isSaved));syncMilestones();};item.setSocial=state=>{like.setAttribute('aria-pressed',String(state.liked));like.setAttribute('aria-label',(state.liked?'Unlike ':'Like ')+ipo.issuer);comment.setAttribute('aria-label','Comments coming soon for '+ipo.issuer);};item.setEvidence=enabled=>{item.classList.toggle('evidence-active',enabled);if(enabled){current=panels.length-1;sync();if(researchLayout){if(item.dataset.researchSelected==='true'&&!item.hidden)evidence.scrollIntoView({block:'start',behavior:'instant'});}else slider.scrollTo({left:current*slider.clientWidth,behavior:'instant'});}else{current=0;sync();if(!researchLayout)slider.scrollTo({left:0,behavior:'instant'});}};item.resetSlide=()=>{current=0;sync();if(!researchLayout)slider.scrollTo({left:0,behavior:'instant'});};item.updateLifecycle=clock=>{currentClock=clock;const state=getLifecycle(ipo,clock);badge.textContent=state.label;badge.dataset.status=state.status;item.dataset.lifecycle=state.status;const cta=slideAllotmentCta(ipo,state.status,clock);allotmentCta.hidden=!cta.show;if(cta.show){allotmentCtaLink.href=cta.url;allotmentCtaLink.setAttribute('aria-label',`Check allotment status for ${ipo.issuer} on official registrar (opens in a new tab)`);}syncMilestones();};item.updateLifecycle(now);item.setSaved(false,false);return item;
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
    getState: () => clone(state), getWarning: () => warning,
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

function safeHttpsOrNull(value) {
  if (value === null || value === undefined) return true;
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password && !parsed.port;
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
      if (!isObject(entry) || typeof entry.ipoId !== 'string' || entry.ipoId !== key || !entry.ipoId.trim()) {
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

  const isSubscribed = ipoId => Boolean(state.subscriptions[ipoId]);
  const shouldAlert = (ipoId, isSaved) => Boolean(isSaved && (state.followAllSaved || state.subscriptions[ipoId]));

  return {
    getState: () => clone(state),
    getWarning: () => warning,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    isSubscribed,
    shouldAlert,
    setSubscribed(ipoId, enabled, issuer = ipoId) {
      if (typeof ipoId !== 'string' || !ipoId.trim()) throw new Error('Issue identifier is required.');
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
modules["src/components/records-panel.js"]=(()=>{const {isApplied,allotmentStatus}=modules["src/domain/allotment-status.js"];
const {getLifecycle}=modules["src/domain/lifecycle.js"];
const {alertPermissionState,requestAlertPermission,isQuietHours}=modules["src/storage/alerts.js"];
const el = (tag, text, className) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (className) node.className = className; return node; };
const button = (text, action) => { const node = el('button', text); node.type = 'button'; node.addEventListener('click', action); return node; };
const formatIstDate = iso => new Intl.DateTimeFormat('en-IN', {timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric'}).format(new Date(iso)) + ' IST';
function createRecordsPanel({store, catalogue, onView = () => {}, alertStore = null, flags = null}) {
  const section = el('section', undefined, 'records-panel');
  section.setAttribute('aria-label', 'My watchlist');
  const title = el('h2', 'My watchlist'), stats = el('div', undefined, 'record-stats'), warning = el('p', undefined, 'record-warning');
  const alertsSlot = el('div', undefined, 'alerts-preview-slot');
  const alertsEnabled = Boolean(flags?.allotmentAlerts && alertStore);
  alertsSlot.hidden = !alertsEnabled;
  const feedback = el('p', '', 'record-feedback'); feedback.setAttribute('aria-live', 'polite');
  const list = el('div', undefined, 'record-list');
  section.append(title, el('p', 'IPOs you save from the feed appear here. Your watchlist stays in this browser on this device.'), stats, alertsSlot, warning, feedback, list);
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
        const nextPerm = await requestAlertPermission();
        show(nextPerm.permission === 'granted' ? 'Browser notifications enabled on this device.' : nextPerm.label);
        render();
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
        if (item.url) {
          const link = el('a', 'Check allotment ↗');
          link.href = item.url;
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
    const alertState = renderAlertsPreview(renderClock);
    list.replaceChildren(el('h3', 'Saved IPOs'));
    if (!saved.length) list.append(el('p', 'No saved IPOs yet. Save an IPO from the feed to see it here.'));
    for (const record of saved) {
      const issuer = catalogue.ipos.find(ipo => ipo.id === record.ipoId);
      const card = el('article', undefined, 'record-card');card.dataset.ipoId=record.ipoId; const heading=el('div',undefined,'record-heading');const headingCopy=el('div',undefined,'record-heading-copy');headingCopy.append(el('h4', issuer?.issuer || `Missing issuer: ${record.ipoId}`));if(issuer){const segTag=el('span',issuer.segment==='sme'?'SME':'Mainboard',`segment-chip ${issuer.segment==='sme'?'segment-chip-sme':'segment-chip-mainboard'}`);headingCopy.append(segTag);}heading.append(headingCopy);card.append(heading);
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
const updateClock=()=>{$('#live-clock').textContent=formatLiveClock();$('#live-clock').dateTime=new Date().toISOString();};updateClock();setInterval(updateClock,1000);document.addEventListener('visibilitychange',updateClock);
const status=$('#status');const finder=$('#discovery-dialog');let finderTrigger=null;
function closeFinder(){if(finder.open)finder.close();}
try {
 const requested='live';
 const mode=['demo','curated','preview','live'].includes(requested)?requested:(requested==='worst'||new URL(location.href).searchParams.get('data')==='worst')?'worst':(requested==='one'||new URL(location.href).searchParams.get('data')==='one')?'one':location.protocol==='file:'?'demo':'live';
 const connected=mode==='live'?createConnectedFeed():null;
 const [initial,response]=await Promise.all([connected?connected.poll():Promise.resolve(null),fetch('./schemas/user-records.schema.json?v=65e439295aac14540838c78d7171988086bea5ebcb855f8ab83ae681d0131dfe',{cache:'no-store'})]);
 if(connected&&!initial.catalogue)throw Error(initial.message);
 if($('#catalogue-mode')) {
  if(!$('#catalogue-mode').querySelector(`option[value="${mode}"]`)){
    const opt=document.createElement('option');opt.value=mode;opt.textContent=mode==='worst'?'Worst-case stress test':mode==='one'?'Single item test':mode;$('#catalogue-mode').append(opt);
  }
  $('#catalogue-mode').value=mode;
  $('#catalogue-mode').onchange=()=>{const url=new URL(location.href);url.searchParams.set('catalogue',$('#catalogue-mode').value);url.hash='';location.href=url.href;};
 }$('#engine-preview-notice').hidden=!['preview','live'].includes(mode);const preview=mode==='preview'?await loadEnginePreview():null;const catalogue=initial?.catalogue||(preview?preview.catalogue:await loadCatalogue(mode));let isolatedStorage;if(['preview','live'].includes(mode)){try{isolatedStorage=previewStorage(window.localStorage);}catch{isolatedStorage=null;}}if(!response.ok)throw new Error('Personal record schema could not load.');const schema=await response.json();const store=createRecordStore({schema,catalogue,...(['preview','live'].includes(mode)?{storage:isolatedStorage}:{})});const alertStore=flags.allotmentAlerts?createAlertStore(['preview','live'].includes(mode)?{storage:isolatedStorage}:{}):null;const clock=()=>catalogue.mode==='demo'?catalogue.referenceAt:new Date().toISOString();
 if(catalogue.mode==='demo')$('#reference-clock').textContent=`Fixed demo clock: ${formatDate(catalogue.referenceAt)} · Catalogue updated ${formatDate(catalogue.updatedAt)}`;else{$('#dataset-badge').textContent='HISTORICAL REFERENCE';$('#dataset-description').textContent=catalogue.datasetLabel||'2024 IPOs · No live market data';$('#reference-clock').textContent=`Sources reflect historical observations · Source review ${new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'}).format(new Date(catalogue.reviewedAt||catalogue.updatedAt))} · Historical figures are not current fundamentals · Lifecycle uses current IST time`;}
 let researchLayout;const cards=new Map();const feed=$('#feed-section'),records=$('#records-section');const announce=(message,type='info')=>{status.textContent=message;if(type==='error'||type==='warning')toast.error(message);};let storyFilter='all';let activeSegment=normalizeSegment(new URL(location.href).searchParams.get('segment'));const social=createSocialStore(isolatedStorage);
 function updateSegmentOutline(){const bar=document.querySelector('.section-heading.segment-tabs-bar'),svg=bar?.querySelector('.segment-tabs-outline'),fillPath=svg?.querySelector('.segment-outline-fill'),strokePath=svg?.querySelector('.segment-outline-stroke'),tab=bar?.querySelector('.segment-tab[aria-selected="true"]');if(!bar||!svg||!fillPath||!strokePath||!tab)return;const W=bar.clientWidth,H=bar.clientHeight;if(W<=0||H<=0||tab.offsetWidth<=0)return;const br=bar.getBoundingClientRect(),tr=tab.getBoundingClientRect();const tLeft=tab.offsetParent===bar?tab.offsetLeft:tr.left-br.left,tTop=tab.offsetParent===bar?tab.offsetTop:tr.top-br.top,tW=tab.offsetParent===bar?tab.offsetWidth:tr.width;const x0=Math.round(tLeft)+0.5,x1=Math.round(tLeft+tW)-0.5,yt=Math.max(0.5,Math.round(tTop)+0.5),yb=H-0.5,R=Math.max(6,Math.min(17,Math.floor((yb-yt)/2),Math.floor(x0-1),Math.floor((x1-x0)/2-1)));const yEarTop=yb-R,yDomeBot=yt+R;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);const arch=`A ${R} ${R} 0 0 0 ${x0} ${yEarTop} L ${x0} ${yDomeBot} A ${R} ${R} 0 0 1 ${x0+R} ${yt} L ${x1-R} ${yt} A ${R} ${R} 0 0 1 ${x1} ${yDomeBot} L ${x1} ${yEarTop} A ${R} ${R} 0 0 0 ${x1+R} ${yb}`;strokePath.setAttribute('d',`M 0 ${yb} L ${x0-R} ${yb} ${arch} L ${W} ${yb}`);fillPath.setAttribute('d',`M ${x0-R} ${H} L ${x0-R} ${yb} ${arch} L ${x1+R} ${H} Z`);}
 function syncSegmentTabs(){document.body.dataset.segmentTheme=activeSegment;document.querySelectorAll('[data-segment]').forEach(tab=>tab.setAttribute('aria-selected',String(tab.dataset.segment===activeSegment)));document.querySelectorAll('[data-finder-segment]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.finderSegment===activeSegment)));const heading=$('#feed-heading');if(heading)heading.textContent=activeSegment==='sme'?'SME feed':'Mainboard feed';updateSegmentOutline();}
 function setSegment(nextSegment,{openFeed=false}={}){activeSegment=normalizeSegment(nextSegment);syncSegmentTabs();if(openFeed){navigate('feed');$('#main')?.scrollTo({top:0,behavior:'instant'});}filter();}
 function navigate(view){if(view==='records'){suggestions.close();closeFinder();}feed.hidden=view!=='feed';records.hidden=view!=='records';$('#feed-nav').setAttribute('aria-pressed',String(view==='feed'));$('#records-nav').setAttribute('aria-pressed',String(view==='records'));researchLayout?.refresh();if(view==='feed')requestAnimationFrame(updateSegmentOutline);}
 function viewIPO(id){const issue=catalogue.ipos.find(i=>i.id===id);if(issue)activeSegment=normalizeSegment(issue.segment);syncSegmentTabs();storyFilter='all';navigate('feed');$('#search').value='';$('#lifecycle-filter').value='all';filter();researchLayout?.select(id);const card=cards.get(id);if(card){card.scrollIntoView({behavior:'smooth',block:'start'});card.querySelector('h3').tabIndex=-1;card.querySelector('h3').focus({preventScroll:true});}else announce('This issue is not present in the current catalogue.');}
 async function share(id){const ipo=catalogue.ipos.find(issue=>issue.id===id);if(!ipo)return;const url=new URL(location.href);url.searchParams.delete('refresh');url.searchParams.set('view','user');url.searchParams.set('segment',normalizeSegment(ipo.segment));url.hash='ipo='+encodeURIComponent(id);const shareDate=date=>date?new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'}).format(new Date(date))+' IST':'Unavailable';const lines=[ipo.priceBand?`Price band: ₹${ipo.priceBand.min}–₹${ipo.priceBand.max}`:'Price band unavailable',`Lot size: ${ipo.lotSize??'Unavailable'} shares`,`Opens: ${shareDate(ipo.timeline.opensAt)}`,`Closes: ${shareDate(ipo.timeline.closesAt)}`,`Allotment: ${shareDate(ipo.timeline.allotmentPublishedAt||ipo.timeline.allotmentExpectedAt)}${ipo.timeline.allotmentPublishedAt?' · published':' · expected'}`];const text=[`${ipo.issuer} · IPO WISE`,ipo.isDemo?'Fictional demo':ipo.sector||(ipo.segment==='sme'?'SME IPO':'Mainboard IPO'),...lines,'Take a closer look at the business, key figures and offer documents.'].join('\n');openShareMenu({title:ipo.issuer+' · IPO WISE',text,url:url.href,card:{issuer:ipo.issuer,sector:ipo.sector,lines,element:cards.get(id).querySelector('article')}},`${ipo.issuer} · Explore the offer and business on IPO WISE.`);}

 function openComments(id){const trigger=document.activeElement;const ipo=catalogue.ipos.find(issue=>issue.id===id);const dialog=document.createElement('dialog');dialog.className='comments-dialog';dialog.setAttribute('aria-labelledby','comments-title');const title=document.createElement('h2');title.id='comments-title';title.textContent=ipo.issuer+' · Your comments';const info=document.createElement('p');info.textContent='Personal comments, saved only in this browser on this device.';const list=document.createElement('div');list.className='personal-comments';const render=()=>{list.replaceChildren();const comments=social.get(id).comments;if(!comments.length){const empty=document.createElement('p');empty.textContent='What stood out in the research?';list.append(empty);}for(const comment of comments){const entry=document.createElement('article');const text=document.createElement('p');text.textContent=comment.text;const time=document.createElement('small');time.textContent=formatDate(comment.at);entry.append(text,time);list.append(entry);}};const label=document.createElement('label');label.textContent='Your comment';const input=document.createElement('textarea');input.maxLength=1000;input.placeholder='Add your take…';input.setAttribute('aria-label','Your comment');label.append(input);const feedback=document.createElement('p');feedback.setAttribute('role','status');const add=document.createElement('button');add.textContent='Add comment';add.type='button';add.onclick=()=>{try{const state=social.addComment(id,input.value);cards.get(id).setSocial(state);input.value='';render();feedback.textContent=social.getWarning()||'Comment saved on this device.';toast.success('Comment saved on this device');}catch(error){feedback.textContent=error.message;toast.error(error.message);}};const close=document.createElement('button');close.textContent='Close';close.type='button';close.onclick=()=>dialog.close();dialog.append(title,info,list,label,feedback,add,close);document.body.append(dialog);render();dialog.addEventListener('close',()=>{dialog.remove();trigger?.focus({preventScroll:true});});dialog.showModal();input.focus();}
 function renderCards(){const pulseTrackerNav=()=>{const btn=$('#records-nav');if(!btn)return;btn.classList.remove('tracker-glow-pulse');void btn.offsetWidth;btn.classList.add('tracker-glow-pulse');setTimeout(()=>btn.classList.remove('tracker-glow-pulse'),1850);};cards.clear();const frag=document.createDocumentFragment();const evidenceOn=document.body.classList.contains('evidence-mode');for(const ipo of catalogue.ipos){const card=createIPOCard(ipo,{now:clock(),onSave:id=>{try{const wasSaved=store.isSaved(id);store.toggleSaved(id);const issue=catalogue.ipos.find(i=>i.id===id);const name=issue?issue.issuer:'Issue';if(!wasSaved){toast.saved('Saved to Watchlist',{description:'View in My tracker below',action:{label:'Open →',onClick:()=>$('#records-nav').click()}});pulseTrackerNav();}else toast.removed('Removed from watchlist',{description:name});}catch(error){refreshSaved();announce(error.message,'error');}},onApply:id=>{try{const rec=store.getState().records.find(r=>r.ipoId===id);const currentApplied=rec?isApplied(rec):false;store.setApplied(id,!currentApplied);refreshSaved();const issue=catalogue.ipos.find(i=>i.id===id);const isUpcoming=issue?getLifecycle(issue,clock()).status==='upcoming':false;const msg=!currentApplied?(isUpcoming?'Marked as pre-applied on this device.':'Marked as applied on this device.'):(isUpcoming?'Pre-applied marker removed.':'Applied marker removed.');announce(msg);if(!currentApplied){toast.applied(!isUpcoming?'Marked Applied':'Marked Pre-applied',{description:'Check My tracker when allotment is out',action:{label:'My Tracker →',onClick:()=>$('#records-nav').click()}});pulseTrackerNav();}else toast.info('Applied marker removed',{description:issue?.issuer});}catch(error){announce(error.message,'error');}},onShare:share,onComment:openComments,currentPreview:catalogue.previewScope==='current',minimalCards:flags.minimalCards,onLike:id=>{try{const state=social.toggleLike(id);cards.get(id).setSocial(state);const issue=catalogue.ipos.find(i=>i.id===id);if(state.liked)toast.liked('Liked issue',{description:issue?.issuer});else toast.info('Like removed',{description:issue?.issuer});announce(social.getWarning()||(state.liked?'Liked on this device.':'Like removed.'));}catch(error){announce(error.message,'error');}}});card.setSocial(social.get(ipo.id));cards.set(ipo.id,card);if(evidenceOn)card.setEvidence(true);frag.append(card);}$('#catalogue').replaceChildren(frag);}renderCards();
 function updateStoryRing(buttonId,count){const btn=document.getElementById(buttonId);if(!btn)return;const ring=btn.querySelector('.story-ring');if(!ring)return;btn.dataset.count=String(count);let svg=ring.querySelector('.story-ring-svg');if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','story-ring-svg');svg.setAttribute('viewBox','0 0 54 54');svg.setAttribute('aria-hidden','true');const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');circle.setAttribute('class','story-ring-circle');circle.setAttribute('cx','27');circle.setAttribute('cy','27');circle.setAttribute('r','24.5');circle.setAttribute('fill','none');circle.setAttribute('stroke-width','2.5');circle.setAttribute('stroke-linecap','round');svg.appendChild(circle);ring.prepend(svg);}const circle=svg.querySelector('.story-ring-circle');if(!circle)return;const C=2*Math.PI*24.5;if(count<=0){circle.setAttribute('stroke','url(#ig-story-muted)');circle.setAttribute('stroke-dasharray','none');circle.setAttribute('stroke-dashoffset','0');circle.setAttribute('stroke-opacity','0.6');}else if(count===1){circle.setAttribute('stroke','url(#ig-story-gradient)');circle.setAttribute('stroke-dasharray','none');circle.setAttribute('stroke-dashoffset','0');circle.setAttribute('stroke-opacity','1');}else{circle.setAttribute('stroke','url(#ig-story-gradient)');circle.setAttribute('stroke-opacity','1');const gap=8;const dash=Math.max(6,(C/count)-gap);circle.setAttribute('stroke-dasharray',`${dash.toFixed(2)} ${gap.toFixed(2)}`);circle.setAttribute('stroke-dashoffset',`${(-(gap/2)).toFixed(2)}`);}}
 function updateAllStoryRings(scopedIpos=catalogue.ipos.filter(i=>matchesSegment(i,activeSegment))){const now=clock();updateStoryRing('story-walkthrough',1);updateStoryRing('story-all',scopedIpos.length);updateStoryRing('story-closing',scopedIpos.filter(i=>matchesStory(i,'closing',now)).length);updateStoryRing('story-upcoming',scopedIpos.filter(i=>matchesStory(i,'upcoming',now)).length);updateStoryRing('story-open',scopedIpos.filter(i=>matchesStory(i,'open',now)).length);updateStoryRing('story-allotment',scopedIpos.filter(i=>matchesStory(i,'allotment',now)).length);updateStoryRing('story-listing',scopedIpos.filter(i=>matchesStory(i,'listing',now)).length);}
 function filter(){const ordered=sortFeed(catalogue.ipos,clock());if(ordered.some((ipo,i)=>$('#catalogue').children[i]!==cards.get(ipo.id)))for(const ipo of ordered)$('#catalogue').append(cards.get(ipo.id));const query=$('#search').value.trim().toLocaleLowerCase();const stage=$('#lifecycle-filter').value;const segmentIpos=catalogue.ipos.filter(i=>matchesSegment(i,activeSegment));let count=0;for(const ipo of catalogue.ipos){const card=cards.get(ipo.id);const visible=matchesSegment(ipo,activeSegment)&&ipo.issuer.toLocaleLowerCase().includes(query)&&(stage==='all'||card.dataset.lifecycle===stage)&&matchesStory(ipo,storyFilter,clock());card.hidden=!visible;if(visible)count++;}document.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.stage===stage)));syncSegmentTabs();$('#count').textContent=`${count} of ${segmentIpos.length} issues`;$('#empty').hidden=count!==0;if(catalogue.previewScope==='current')$('#empty').textContent=`No matching ${activeSegment==='sme'?'SME':'Mainboard'} IPOs in the available source coverage. Other sources or event dates are unverified; this does not establish that no IPOs exist.`;else $('#empty').textContent=`No matching ${activeSegment==='sme'?'SME':'Mainboard'} IPOs in this catalogue.`;$('#finder-results').textContent=`Show ${count} ${count===1?'IPO':'IPOs'}`;document.querySelectorAll('.story:not(#story-walkthrough)').forEach(button=>button.setAttribute('aria-pressed',String(button.id===({closing:'story-closing',allotment:'story-allotment',listing:'story-listing'}[storyFilter]||(stage==='open'?'story-open':stage==='upcoming'?'story-upcoming':'story-all')))));suggestions?.update(segmentIpos);researchLayout?.refresh();updateAllStoryRings(segmentIpos);}
 function refreshSaved(){const records=store.getState().records;for(const [id,card]of cards){const rec=records.find(r=>r.ipoId===id);card.setSaved(store.isSaved(id),rec?isApplied(rec):false);}syncAllotmentAlerts(false);const warning=store.getWarning();$('#storage-warning').hidden=!warning;$('#storage-warning').textContent=warning||'';}
 function syncAllotmentAlerts(notifyNew=false){if(!alertStore)return;try{const {added}=alertStore.syncConfirmedAllotments(catalogue,store.getState().records,clock());if(notifyNew&&added.length){toast.info(added.length===1?`Allotment out: ${added[0].issuer}`:`${added.length} allotments published`,{description:'Official registrar link logged in My tracker',action:{label:'My Tracker →',onClick:()=>$('#records-nav').click()}});}}catch{/* Alert history warning is displayed inside My tracker. */}}
 syncAllotmentAlerts(false);
 const recordsPanel=createRecordsPanel({store,catalogue,onView:viewIPO,alertStore,flags});records.append(recordsPanel);store.subscribe(refreshSaved);
 const suggestions=attachSearchSuggestions($('#search'),catalogue.ipos,{onChange:filter,onSelect:ipo=>{viewIPO(ipo.id);$('#search').value=ipo.issuer;filter();closeFinder();}});
 refreshSaved();filter();$('#lifecycle-filter').addEventListener('change',filter);$('#reset').onclick=()=>{suggestions.close();$('#search').value='';$('#lifecycle-filter').value='all';filter();};$('#feed-nav').onclick=()=>navigate('feed');$('#records-nav').onclick=()=>navigate('records');$('#evidence-toggle').onclick=()=>{const viewport=$('#main').getBoundingClientRect();const anchor=[...cards.values()].find(card=>!card.hidden&&card.getBoundingClientRect().bottom>viewport.top&&card.getBoundingClientRect().top<viewport.bottom);const anchorTop=anchor?.getBoundingClientRect().top;const enabled=$('#evidence-toggle').getAttribute('aria-pressed')!=='true';$('#evidence-toggle').setAttribute('aria-pressed',String(enabled));document.body.classList.toggle('evidence-mode',enabled);$('#evidence-state').textContent=enabled?'Evidence on':'Show sources';$('#evidence-toggle').setAttribute('aria-label',enabled?'Hide evidence view':'Show facts, risks and sources');for(const card of cards.values())card.setEvidence(enabled);if(anchor)$('#main').scrollBy(0,anchor.getBoundingClientRect().top-anchorTop);announce(enabled?'Evidence view enabled. Sources, facts and editorial analysis are labelled on each issue.':'Standard view enabled.');};
 function deepLink(){const match=location.hash.match(/^#ipo=(.+)$/);if(match){try{viewIPO(decodeURIComponent(match[1]));}catch{announce('This issue link is invalid.');}}}window.addEventListener('hashchange',deepLink);if(preview)$('#engine-preview-notice').textContent=preview.message;announce((preview?(preview.previewLoaded?'Engine snapshot loaded: '+catalogue.ipos.length+(catalogue.previewScope==='current'?' current IPOs from available sources.':' historical IPOs.'):'Preview unavailable; historical catalogue loaded.'):null)||`${catalogue.mode==='demo'?'Demo catalogue':'Historical reference'} ready. Swipe research or choose a slide dot.`);deepLink();
 const haptic=ms=>{if(typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate(ms);}catch{}};
 $('#share-nav').onclick=()=>{haptic(8);const url=new URL(location.href);url.hash='';url.search='?catalogue='+mode+'&view=user';openShareMenu({title:'Share IPO WISE',text:'Before the buzz, check the evidence.\n\nI thought you’d like IPO WISE: swipe through IPO dates, key figures and sourced risks, then save interesting companies to your watchlist.\n\n'+(catalogue.mode==='demo'?'This link opens a fictional product demo.':mode==='live'?'This link opens connected official-source IPO discovery with partial research coverage.':'This link opens historical IPO research, not current market data.')+'\nInformational research; not investment advice.',url:url.href},'Before the buzz, check the evidence. Explore IPO research with IPO WISE.');};const main=$('#main');researchLayout=attachResearchLayout(main);const showFeed=()=>{navigate('feed');main.scrollTo({top:0,behavior:'smooth'});};const resetFeed=()=>{haptic(8);storyFilter='all';$('#reset').click();showFeed();};$('#story-closing').onclick=()=>{haptic(8);storyFilter='closing';$('#search').value='';$('#lifecycle-filter').value='all';filter();showFeed();announce('Showing IPOs closing today in IST.');};$('#story-upcoming').onclick=()=>{haptic(8);storyFilter='all';$('#search').value='';$('#lifecycle-filter').value='upcoming';filter();showFeed();announce('Showing upcoming IPOs from available source coverage.');};$('#story-open').onclick=()=>{haptic(8);storyFilter='all';$('#search').value='';$('#lifecycle-filter').value='open';filter();showFeed();announce('Showing open IPOs from available source coverage.');};const eventStory=kind=>{haptic(8);storyFilter=kind;$('#search').value='';$('#lifecycle-filter').value='all';filter();showFeed();announce(kind==='allotment'?'Showing recent confirmed allotments awaiting listing.':'Showing IPOs scheduled or confirmed to list today or tomorrow in IST.');};$('#story-allotment').onclick=()=>eventStory('allotment');$('#story-listing').onclick=()=>eventStory('listing');$('#story-all').onclick=resetFeed;$('#story-walkthrough').onclick=()=>{haptic(8);openAppWalkthrough();};const tapStory=btn=>{btn.classList.remove('story-tapped');void btn.offsetWidth;btn.classList.add('story-tapped');clearTimeout(btn._tapTimer);btn._tapTimer=setTimeout(()=>btn.classList.remove('story-tapped'),260);};document.querySelectorAll('.story').forEach(btn=>btn.addEventListener('click',()=>tapStory(btn)));const openFinder=()=>{haptic(8);finderTrigger=document.activeElement;storyFilter='all';navigate('feed');filter();finder.showModal();$('#search').focus();};$('#search-nav').onclick=openFinder;$('#finder-open').onclick=openFinder;document.querySelectorAll('[data-segment]').forEach(tab=>tab.addEventListener('click',()=>{haptic(8);setSegment(tab.dataset.segment,{openFeed:true});}));document.querySelectorAll('[data-finder-segment]').forEach(btn=>btn.addEventListener('click',()=>{haptic(6);setSegment(btn.dataset.finderSegment);}));syncSegmentTabs();if(typeof ResizeObserver==='function'){const bar=document.querySelector('.section-heading.segment-tabs-bar');if(bar)new ResizeObserver(updateSegmentOutline).observe(bar);}requestAnimationFrame(updateSegmentOutline);const returnToFeed=()=>{suggestions.close();storyFilter='all';$('#search').value='';$('#lifecycle-filter').value='all';filter();closeFinder();showFeed();};$('#finder-close').onclick=returnToFeed;$('#finder-back').onclick=returnToFeed;document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{haptic(6);$('#lifecycle-filter').value=b.dataset.stage;$('#lifecycle-filter').dispatchEvent(new Event('change',{bubbles:true}));});finder.addEventListener('click',e=>{if(e.target===finder){const r=finder.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)returnToFeed();}});finder.addEventListener('cancel',e=>{e.preventDefault();returnToFeed();});$('#finder-results').onclick=()=>{closeFinder();showFeed();};finder.addEventListener('close',()=>{suggestions.close();if(finderTrigger?.isConnected)finderTrigger.focus({preventScroll:true});});$('#feed-nav').addEventListener('click',()=>{haptic(8);main.scrollTo({top:0,behavior:'smooth'});});$('#records-nav').addEventListener('click',()=>{haptic(8);main.scrollTop=0;});$('#reset').addEventListener('click',()=>{storyFilter='all';filter();});$('#lifecycle-filter').addEventListener('change',()=>{storyFilter='all';filter();});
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
 if(connected){
  function describeConnection(result){$('#engine-preview-notice').textContent=result.message;$('#dataset-badge').textContent=result.state==='stale'?'CONNECTED · STALE':'CONNECTED FEED';$('#dataset-description').textContent='Official-source discovery · Partial research coverage';$('#reference-clock').textContent=result.message;for(const card of cards.values())card.setFreshness(result.health,clock());}
  describeConnection(initial);announce('Connected feed loaded: '+catalogue.ipos.length+' IPOs from available official sources.');
  async function refreshFeed(){const result=await connected.poll();if(result.changed&&result.catalogue){const anchor=[...cards.values()].find(card=>!card.hidden&&card.getBoundingClientRect().bottom>$('#main').getBoundingClientRect().top);const anchorId=anchor?.id,top=anchor?.getBoundingClientRect().top;Object.assign(catalogue,result.catalogue);renderCards();suggestions.update(catalogue.ipos);syncAllotmentAlerts(true);recordsPanel.refresh();refreshSaved();filter();const replacement=anchorId&&document.getElementById(anchorId);if(replacement)$('#main').scrollBy(0,replacement.getBoundingClientRect().top-top);announce('Connected feed updated: '+catalogue.ipos.length+' IPOs.');}describeConnection(result);}
  setInterval(()=>{if(!document.hidden&&!finder.open&&!document.querySelector('dialog[open],.walkthrough-coach'))refreshFeed();},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!document.querySelector('dialog[open],.walkthrough-coach'))refreshFeed();});
 }
 if(catalogue.mode!=='demo')setInterval(()=>{for(const card of cards.values())card.updateLifecycle(clock());filter();},60000);
} catch(error) {status.textContent='The app could not load. '+error.message+' Restart the local preview and reload.';status.classList.add('warning');const retry=document.createElement('button');retry.type='button';retry.textContent='Retry feed connection';retry.onclick=()=>location.reload();status.append(' ',retry);}
})();