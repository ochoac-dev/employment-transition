import { initial, validate, isDate } from './schema.js';

'use strict';

const KEY = 'employment-transition-starter-v1';
const sections = [
  ['search-setup', 'Resume & search setup', '<path d="M6 3h9l4 4v14H6zM9 12h7m-7 4h7"/>'],
  ['overview', 'Weekly review', '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>'],
  ['schedule', 'Weekly schedule', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>'],
  ['income', 'Income continuity', '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M5 12h1m12 0h1"/>'],
  ['jobs', 'Full-time search', '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 13h18m-9-1v3"/>'],
  ['shortlist', 'Job shortlist', '<circle cx="9.5" cy="9.5" r="5.5"/><path d="m14 14 5 5"/>'],
  ['contracts', 'Contract & freelance', '<path d="M4 20h16M6 16l5-12h2l5 12M8 12h8"/>'],
  ['decision', 'Time decisions', '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/><circle cx="10" cy="18" r="2" fill="white"/>'],
  ['templates', 'Templates', '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h7"/>'],
];
const areas = {contract:'Current contract', teaching:'Teaching', studio:'Studio / portfolio', jobs:'Full-time search', outreach:'Freelance outreach', personal:'Personal / buffer'};
const allocation = Object.keys(areas).slice(0, 5);
const levels = ['Tentative', 'Planned', 'Confirmed'];
const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const templateTitles = {post:'LinkedIn availability post', linkedin:'LinkedIn warm outreach', followup:'Follow-up message', proposal:'Project proposal'};
const stages = {jobs:['Researching','Preparing','Applied','Interviewing','Offer','Closed'],contracts:['Lead','Contacted','Discovery','Proposal sent','Booked','Closed']};
const trackLabels = {jobs:'Full-time',contracts:'Freelance'};
const $ = s => document.querySelector(s);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = new Intl.NumberFormat('en-US',{style:'currency', currency:'USD', maximumFractionDigits:0});
const usd = n => n == null ? 'To confirm' : fmt.format(n);
const hours = n => n == null ? '—' : `${Math.round(n * 100) / 100} h`;
const range = (a,b,suffix='') => a == null || b == null ? 'To confirm' : `${a === b ? a : a+'–'+b}${suffix}`;
const date = key => new Date(key+'T12:00:00Z');
const asKey = dt => dt.toISOString().slice(0,10);
function addDays(key, offset) {
  const dt = date(key); dt.setUTCDate(dt.getUTCDate()+offset); return asKey(dt);
}
function monday(key) {
  return addDays(key, -((date(key).getUTCDay()+6)%7));
}
function today() {
  return new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
}
const dateFmt = new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric'});
const shortDate = key => key ? dateFmt.format(date(key)) : 'Date to confirm';
const weekLabel = key => `${shortDate(key)} – ${shortDate(addDays(key,6))}, ${addDays(key,6).slice(0,4)}`;
let storageIssue = false;
let state;
try {
  const saved = localStorage.getItem(KEY);
  state = saved ? validate(JSON.parse(saved)) : structuredClone(initial);
} catch {
  storageIssue = true;
  state = structuredClone(initial);
}
let weekKey = monday(today());
let current = 'overview';
let filters = {jobs:'Open',contracts:'Open'};
let editorHandler;
let noticeTimer;
const main = $('#main');
const dialog = $('#editor');
const uid = () => crypto.randomUUID();
function week() {
  return state.weeks[weekKey] ??= {
    actions: [],
    blocks: [],
    booked:null, limit:null, bridgeTarget:null, jobMinimum:null, notes:'', decision:''
  };
}
function toast(message) {
  $('#notice').textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(()=>$('#notice').textContent='', 4200);
}
let hosted=false, revision=0, profileRevision=0, profile=null, syncing=false, syncBlocked=false;
let saveQueue=Promise.resolve(),pendingWrites=0;
const syncStatus=message=>{ $('#sync-status').textContent=message; };
async function api(path,options={}) {
  const response=await fetch(path,{cache:'no-store',...options});
  const data=await response.json();
  if(!response.ok) throw new Error(data.error??'Workspace request failed.');
  return data;
}
function save(message) {
  const snapshot=structuredClone(state);
  try {localStorage.setItem(KEY,JSON.stringify(snapshot)); storageIssue=false;} catch {storageIssue=true;}
  if(!hosted) {if(message) toast(message);return;}
  if(syncBlocked) {syncStatus('Not synced · download backup, then reload');return;}
  pendingWrites++;syncing=true;syncStatus('Saving…');
  saveQueue=saveQueue.then(async()=>{
    if(syncBlocked) return;
    try {
      const result=await api('/api/plan',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({data:snapshot,expectedRevision:revision})});
      revision=result.revision;syncStatus('Saved to private workspace');if(message) toast(message);
    } catch(e) {syncBlocked=true;syncStatus('Not synced · download backup, then reload');toast(e.message);}
  }).finally(()=>{pendingWrites--;syncing=pendingWrites>0;});
}
async function startWorkspace() {
  try {
    const response=await fetch('/api/plan',{cache:'no-store'});
    if(response.status===404 && !location.hostname.endsWith('.chatgpt.site')) {syncStatus('Local browser only');routing();return;}
    if(!response.ok) throw new Error('Could not load private workspace. Sign in or reload to retry.');
    const doc=await response.json();state=validate(doc.data);revision=doc.revision;hosted=true;
    const setup=await api('/api/profile');profile=setup.data;profileRevision=setup.revision;
    syncStatus('Private workspace connected');routing();
  } catch(e) { syncStatus('Connection unavailable');main.textContent=e.message; }
}
async function refreshWorkspace() {
  if(!hosted||syncing||syncBlocked||dialog.open||current==='search-setup'||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)) return;
  try {
    const doc=await api('/api/plan');
    if(doc.revision!==revision) {state=validate(doc.data);revision=doc.revision;render();syncStatus('Updated from private workspace');}
    if(current==='shortlist') await loadShortlist(shortlist.date);
  } catch {syncStatus('Connection unavailable · retrying');}
}
setInterval(refreshWorkspace,15000);
window.addEventListener('focus',refreshWorkspace);
window.addEventListener('beforeunload',event=>{if(syncing||syncBlocked){event.preventDefault();event.returnValue='';}});
function safeLink(value) {
  try {
    const url = new URL(value);
    return ['https:','http:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}
const button = (label, act, style='', extra='') => `<button type="button" class="${style}" data-act="${act}" ${extra}>${label}</button>`;
const navLink = (label, route) => `<a class="button subtle compact" href="#${route}">${label}</a>`;
const field = (label, name, value='', type='text', attrs='') => `<label class="field"><span>${label}</span><input name="${name}" type="${type}" value="${escapeHTML(value)}" ${attrs}></label>`;
const numField = (label, name, value, max=1000000, step='0.01') => field(label,name,value,'number',`min="0" max="${max}" step="${step}" placeholder="To confirm"`);
const select = (label, name, options, selected) => `<label class="field"><span>${label}</span><select name="${name}">${options.map(([v,t])=>`<option value="${escapeHTML(v)}" ${String(v)===String(selected)?'selected':''}>${escapeHTML(t)}</option>`).join('')}</select></label>`;
const textarea = (label,name,value='',attrs='') => `<label class="field"><span>${label}</span><textarea name="${name}" ${attrs}>${escapeHTML(value)}</textarea></label>`;
const pill = (label, kind='') => `<span class="pill ${kind}">${escapeHTML(label)}</span>`;
const metric = (label, value, desc) => `<div class="card"><p class="metric-label">${label}</p><p class="metric">${value}</p><p class="muted small">${desc}</p></div>`;
const section = (name, content, controls='', style='') => `<section class="card ${style}"><div class="section-head"><h2>${name}</h2>${controls}</div>${content}</section>`;
const title = (h, sub, controls='') => `<div class="page-head"><div><h1>${h}</h1><p class="muted">${sub}</p></div>${controls}</div>`;
const withId = id => `data-id="${escapeHTML(id)}"`;
const num = (form,key) => form.get(key) === '' ? null : Number(form.get(key));
const text = (form,key) => String(form.get(key) ?? '').trim();
const sectionsById = Object.fromEntries(sections.map(([id,label])=>[id,label]));
function scheduleHours(predicate) {
  return week().blocks.filter(predicate).reduce((total, block)=>total+(block.minutes ?? 0)/60,0);
}
function pay(h) {
  return h == null || state.income.rate == null ? null : h * state.income.rate;
}
function incomeMetrics() {
  const i = state.income;
  const bridge = pay(week().booked);
  const coverageRate = i.netRate ?? i.rate;
  const base = week().booked == null || coverageRate == null || i.teaching == null ? null : week().booked*coverageRate*52/12+i.teaching;
  const gap = base == null || i.floor == null ? null : Math.max(0,i.floor - base);
  const runway = gap == null || gap === 0 || i.reserve == null ? null : i.reserve/gap;
  return {bridge,base,gap,runway};
}
function dueRecords() {
  const end = addDays(weekKey, 6);
  return Object.keys(stages).flatMap(track => state[track].filter(r=>r.due && r.due<=end && r.stage!=='Closed').map(r=>({...r,track}))).sort((a,b)=>a.due.localeCompare(b.due));
}
function weekControl() {
  return `<div class="week-form" aria-label="Review week">${button('Previous','prev','subtle compact')}<input type="date" aria-label="Select a date in the review week" id="week-date" min="2000-01-01" max="2100-12-31" value="${weekKey}">${button('Next','next','subtle compact')}${button('Current week','today','subtle compact')}</div>`;
}
function renderOverview() {
  const w = week();
  const i = state.income;
  const {gap} = incomeMetrics();
  const done = w.actions.filter(a=>a.done).length;
  const due = dueRecords();
  const schedule = w.blocks.slice().sort((a,b)=>a.day-b.day || a.start.localeCompare(b.start));
  const note = [w.notes,w.decision].filter(Boolean).map(escapeHTML).join('</p><p class="prewrap">');
  return `<section class="hero"><div><p class="eyebrow">Employment transition</p><h1>Weekly review</h1><p>Keep paid work steady while making room for a full-time role.</p></div>${button('Edit week priorities','week-notes')}</section>
  <div class="section-head"><h2>Week of ${weekLabel(weekKey)}</h2>${weekControl()}</div>
  <div class="grid three">
    ${metric('Reported contract workload',range(i.low,i.high,' h/wk'),w.booked == null ? 'This week’s booked hours to confirm' : hours(w.booked)+' booked this week')}
    ${metric('Runway if income drops',range(i.runwayLow,i.runwayHigh,' months'),'Reported estimate · review in Income continuity')}
    ${metric(gap==null?'Monthly income gap':'Projected monthly gap',usd(gap),gap==null?'Enter booked hours, teaching income and income floor':'Based on this week’s hours at your entered rate')}
  </div>
  <div class="grid overview-grid section-gap"><div class="stack">
   ${section('This week’s actions',`<p class="muted small" style="margin-bottom:10px">${done} of ${w.actions.length} complete</p>${w.actions.length ? w.actions.map(a=>`<div class="item"><div><label class="check"><input type="checkbox" data-toggle="action" ${withId(a.id)} ${a.done?'checked':''}><span class="${a.done?'completed':''}">${escapeHTML(a.title)}</span></label><p class="muted small">${escapeHTML(a.lane)}${a.date?' · '+shortDate(a.date):''}</p></div>${button('Edit','action','subtle compact',withId(a.id))}</div>`).join(''):'<p class="empty">Add an action for this week.</p>'}`,button('+ Add action','action','compact'))}
   ${section('Follow-ups',due.length ? due.map(r=>`<div class="item"><div><h3>${escapeHTML(r.title)}</h3><p class="small muted">${trackLabels[r.track]} · ${shortDate(r.due)}${r.due<today()?' · Overdue':''}</p><p class="small">${escapeHTML(r.next || 'Next action to define')}</p></div>${button('Open','record','subtle compact',`data-track="${r.track}" ${withId(r.id)}`)}</div>`).join('') : '<p class="empty">Follow-up dates from both trackers appear here through the end of the selected week.</p>')}
  </div><div class="stack">
    ${section('Weekly schedule',schedule.length ? schedule.slice(0,5).map(b=>`<div class="item"><div><h3>${escapeHTML(b.title)}</h3><p class="muted small">${days[b.day]}${b.start?' · '+b.start:''}${b.minutes!=null?' · '+hours(b.minutes/60):''}</p></div>${pill(b.level,b.level==='Confirmed'?'green':b.level==='Tentative'?'amber':'')}</div>`).join('') : '<p class="empty">Add work blocks and track the time available for applications.</p>',navLink('Open schedule','schedule'))}
    ${section('Priority decision',note?`<p class="prewrap">${note}</p>`:'<p class="empty">Choose what to protect this week and what to defer if work expands.</p>',navLink('Review time','decision'))}
  </div></div>`;
}
function renderSchedule() {
  const w = week();
  return title('Weekly schedule','Plan around paid work, teaching and time for applications.',button('+ Add block','block','primary')) +
    `<div class="section-head"><h2>Week of ${weekLabel(weekKey)}</h2>${weekControl()}</div>
    <div class="notice-box small">Tentative blocks are suggestions. Start times and unconfirmed teaching commitments can stay blank.</div>` +
    section('Week at a glance',`<div class="agenda">${days.map((day,index)=> {
      const blocks = w.blocks.filter(b=>b.day===index).sort((a,b)=>(a.start || '99').localeCompare(b.start || '99'));
      return `<div class="day"><div><h3>${day}</h3><p class="muted small">${shortDate(addDays(weekKey,index))}</p></div><div class="day-blocks">${blocks.map(b=>`<button class="block ${b.area}" data-act="block" ${withId(b.id)}><span>${escapeHTML(b.title)}</span><small>${[b.start || 'Time TBD', b.minutes!=null?hours(b.minutes/60):'Duration TBD',b.level].join(' · ')}</small></button>`).join('')}${button('+ Block','block','subtle compact',`data-day="${index}" aria-label="Add block for ${day}"`)}</div></div>`;
    }).join('')}</div>`,`<div class="inline">${button('Copy prior week','copy-week','subtle compact')}${pill(hours(scheduleHours(()=>true))+' scheduled')}</div>`);
}
function renderIncome() {
  const i = state.income;
  const w = week();
  const {bridge,base,gap,runway} = incomeMetrics();
  const remainder = w.bridgeTarget == null || w.booked == null ? null : Math.max(0,w.bridgeTarget-w.booked);
  const projection = i.low == null || i.high == null || i.rate == null ? 'To confirm' : `${usd(pay(i.low))}–${usd(pay(i.high))}/wk`;
  return title('Income continuity','Review booked hours, expected payments and the income you need to cover.',button('Edit income assumptions','income','primary')) +
    `<div class="section-head"><h2>Week of ${weekLabel(weekKey)}</h2>${weekControl()}</div>
    <div class="grid three">${metric('Reported contract range',projection,'Gross estimate at the entered rate')}${metric('Booked contractor earnings',usd(bridge),w.booked==null?'Enter booked hours for the selected week':hours(w.booked)+' booked · gross weekly estimate')}${metric('Projected monthly gap',usd(gap),gap==null?'Enter the income floor, teaching income and booked hours':gap===0?'Projected income covers the floor':'Income floor less projected monthly income')}</div>
    <div class="grid two section-gap">${section('Current capacity',`<dl class="timeline"><dt>Reported hours</dt><dd>${range(i.low,i.high,' h/week')}</dd><dt>Contract rate</dt><dd>${i.rate==null?'To confirm':usd(i.rate)+'/hour'}</dd><dt>Booked this week</dt><dd>${w.booked==null?'To confirm':hours(w.booked)}</dd><dt>Desired paid hours</dt><dd>${w.bridgeTarget==null?'To confirm':hours(w.bridgeTarget)}</dd><dt>Hours to fill</dt><dd>${remainder==null?'To confirm':hours(remainder)}</dd></dl>`,button('Edit week capacity','capacity','compact'))}
    ${section('Monthly coverage',`<dl class="timeline"><dt>Essential income floor</dt><dd>${usd(i.floor)}</dd><dt>Teaching income</dt><dd>${usd(i.teaching)}</dd><dt>Projected income</dt><dd>${usd(base)}</dd><dt>Reported runway</dt><dd>${range(i.runwayLow,i.runwayHigh,' months')}</dd><dt>Modeled runway</dt><dd>${gap===0?'No projected shortfall':runway==null?'To confirm':runway.toFixed(1)+' months'}</dd></dl><p class="muted small section-gap">Projection uses booked hours × hourly rate × 52 ÷ 12, plus entered teaching income. ${i.netRate==null?'The estimate uses the gross rate. Enter a take-home rate for a closer comparison to expenses.':'The estimate uses your entered take-home rate.'} Modeled runway divides reserves by the projected gap.</p>`)}
    ${section('Cash timing',`<dl class="timeline"><dt>Next expected invoice payment</dt><dd>${usd(i.invoice)}</dd><dt>Expected payment date</dt><dd>${shortDate(i.invoiceDate)}</dd><dt>Income decision date</dt><dd>${shortDate(i.deadline)}</dd></dl><p class="muted small section-gap">Use the decision date to reassess which paid work to pursue if expected hours or payments slip.</p>`)}
    ${section('Bridge actions',`<div class="item"><div><h3>Confirm existing work</h3><p class="muted small">Ask for the next block of approved hours and confirm invoice timing.</p></div></div><div class="item"><div><h3>Scope a short paid project</h3><p class="muted small">Pitch a focused build, site audit or production sprint to a warm contact.</p></div></div>`,navLink('Open freelance leads','contracts'))}</div>`;
}


const targets = [
  ['Creative Technologist / Creative Developer','Interactive sites, installations and creative production tools','Show a case study that connects creative direction to a working prototype.'],
  ['Front-End / Full-Stack Developer','React, TypeScript and AI-assisted product workflows','Show a feature you shipped end to end, including tradeoffs.'],
  ['Technical Artist / Interactive Developer','Real-time 3D, XR and artist-facing pipelines','Show a Blender pipeline or prior XR work with your contribution identified.'],
];
const offers = [
  ['Site build or redesign sprint','Define one page or feature, handoff and revision limits.'],
  ['Interactive prototype','Scope one experience, demo and client review.'],
  ['Creative production workflow','Offer an audit or small automation using approved assets.'],
];
const channels = [
  ['Warm clients and studio contacts','Start with a specific project need and a relevant example.'],
  ['Staffing and agency channels','Research Aquent, Onward Search or Creative Circle. Verify listings and terms.'],
  ['Independent project marketplaces','Consider Contra or Braintrust when there’s a clear paid brief.'],
];
function cards(items) {
  return items.map(([name,desc,evidence])=>`<div class="item"><div><h3>${name}</h3><p class="small muted">${desc}</p>${evidence?`<p class="small">${evidence}</p>`:''}</div></div>`).join('');
}
function renderPipeline(track) {
  const job = track==='jobs';
  const records=state[track];
  const shown=records.filter(r=>filters[track]==='All'||(filters[track]==='Open'&&r.stage!=='Closed')||r.stage===filters[track]).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999') || a.title.localeCompare(b.title));
  const controls = `data-track="${track}"`;
  return title(job?'Full-time search':'Contract & freelance',
    job?'Review role targets and log the applications you want to revisit here.':'Build a pipeline of paid projects and track conversations through booking.',
    (`<div class="inline">${job?navLink('Browse shortlist','shortlist'):''}${button(job?'+ Add application':'+ Add opportunity','record','primary',controls)}</div>`))+
  `<div class="grid two">
    ${section(job?'Role targets':'Services to pitch',cards(job?targets:offers))}
    ${job?section('Existing job-search workspace',
      `<p class="muted">Use your existing workspace for the full application history. Add its link below for quick access from the weekly review.</p>
      <div class="inline section-gap">${safeLink(state.external)?`<a class="button subtle" target="_blank" rel="noopener noreferrer" href="${escapeHTML(safeLink(state.external))}">Open job-search workspace</a>`:''}${button(state.external?'Edit workspace link':'Add workspace link','external','subtle')}</div>
      <p class="muted small section-gap">Confirm compensation, location and role fit for each opportunity.</p>`)
      :section('Where to look',`<p class="small muted">Suggested sources to investigate.</p>${cards(channels)}`)}
  </div><div class="section-gap">
  ${section(job?'Application tracker':'Outreach and opportunity tracker',
    shown.length?shown.map(r=>{
      const link=safeLink(r.url);
      const dates = [[job?'Applied':'Last contacted',r.touch],['Follow-up',r.due],...(!job?[['Earliest start',r.start]]:[])].filter(([,value])=>value).map(([label,value])=>label+' '+shortDate(value));
      return `<div class="item"><div><h3>${escapeHTML(r.title)}</h3>
      <p class="muted small record-meta">${[r.org,r.contact,r.terms].filter(Boolean).map(escapeHTML).join(' · ') || 'Contact and terms to confirm'}</p>
      ${dates.length?`<p class="muted small">${dates.join(' · ')}</p>`:''}
      ${r.next?`<p class="small"><strong>Next</strong> ${escapeHTML(r.next)}</p>`:''}
      ${r.notes?`<p class="small muted prewrap">${escapeHTML(r.notes)}</p>`:''}
      ${link?`<p class="small"><a target="_blank" rel="noopener noreferrer" href="${escapeHTML(link)}">Open reference</a></p>`:''}</div>
      <div class="inline">${pill(r.stage,r.stage==='Booked'||r.stage==='Offer'?'green':'')}${button('Edit','record','subtle compact',controls+' '+withId(r.id))}</div></div>`;
    }).join('') : `<p class="empty">${records.length?'No records match this filter.':job?'Add a priority application when you want a follow-up here.':'Add a real lead or contact to start tracking the conversation.'}</p>`,
    select('Filter by stage','stage-filter',['Open','All',...stages[track]].map(x=>[x,x]),filters[track]))}
  </div>`;
}
function renderDecision() {
  const w=week();
  const confirmedTeaching=scheduleHours(b=>b.area==='teaching'&&b.level==='Confirmed');
  const planned=Object.fromEntries(allocation.map(area=>[area,scheduleHours(b=>b.area===area)]));
  const scheduledTotal=scheduleHours(()=>true);
  const total=scheduledTotal-planned.contract+Math.max(planned.contract,w.booked??0);
  const jobShort=w.jobMinimum==null?null:Math.max(0,w.jobMinimum-planned.jobs);
  const remaining=w.limit==null?null:w.limit-total;
  const gap=incomeMetrics().gap;
  const max=Math.max(1,total,w.limit??0);
  return title('Time decisions','Choose what to protect, what to fund and what to defer this week.',button('Edit time budget','capacity','primary'))+
    `<div class="section-head"><h2>Week of ${weekLabel(weekKey)}</h2>${weekControl()}</div>
    <div class="grid three">${metric('Hours allocated',hours(total),'Scheduled blocks, including any booked contract time not on the schedule')}${metric('Remaining capacity',remaining==null?'To confirm':hours(remaining),remaining==null?'Enter a weekly time budget':remaining<0?'Over your time budget':'Within your time budget')}${metric('Full-time search minimum',w.jobMinimum==null?'To confirm':hours(w.jobMinimum),jobShort==null?'Set protected search time':jobShort>0?hours(jobShort)+' still to schedule':'Scheduled search time meets the minimum')}</div>
    <div class="grid two section-gap">
    ${section('Time by commitment',allocation.map(area=>{
      const amount=area==='contract'?Math.max(planned.contract,w.booked??0):planned[area];
      return `<div><div class="inline" style="justify-content:space-between"><strong>${areas[area]}</strong><span class="small">${hours(amount)}</span></div><div class="bar" aria-hidden="true"><span style="width:${100*amount/max}%"></span></div></div>`;
    }).join('')+`<p class="muted small">Confirmed teaching on the schedule: ${hours(confirmedTeaching)}. Tentative blocks with a duration count toward the budget. Personal and buffer blocks count in the total.</p>`,navLink('Open schedule','schedule'))}
    ${section('This week’s tradeoff',`<div class="stack">
      <p>${gap==null?'Confirm booked work and coverage before committing available hours.':gap>0?'The current projection leaves a '+usd(gap)+' monthly gap. Consider using open time for near-term paid work.':state.income.netRate==null?'The gross projection meets the floor. Enter a take-home rate before relying on that estimate.':'The entered income assumptions cover the essential floor. Review how much time to protect for applications.'}</p>
      <p class="muted">Confirm teaching first, then choose which application block to protect and which studio task can move if paid work expands.</p>
      ${w.decision?`<p class="notice-box prewrap">${escapeHTML(w.decision)}</p>`:'<p class="muted small">No decision recorded for this week.</p>'}</div>`,button('Record decision','week-notes','compact'))}</div>`;
}
function renderTemplates() {
  return title('Templates','Edit and copy reusable drafts for LinkedIn, follow-ups and proposals.')+
    `<div class="grid two">${Object.entries(templateTitles).map(([key,label])=>section(label,
    `<label class="field"><span>Draft</span><textarea class="template" data-template="${key}">${escapeHTML(state.templates[key])}</textarea></label>`,
    button('Copy draft','copy-template','compact',withId(key)))).join('')}</div>`;
}

const shortlistCategories = {teaching:'Teaching',creative:'Creative Technology',web:'Web Development',other:'Other roles'};
const shortlist = {date:'',dates:[],issue:null,filter:'all',status:'idle',runs:{}};
async function loadShortlist(date='') {
  shortlist.date=date;
  shortlist.status='loading';
  if(current==='shortlist') render();
  try {
    const response=await fetch('./shortlist.json',{cache:'no-store'});
    if(!response.ok) throw new Error('Unable to load shortlist');
    const data=await response.json();
    const {issues}=data;
    shortlist.runs=data.runs??{};
    const dates=Object.keys(issues).filter(key=>key && isDate(key)).sort().reverse();
    const selectedDate=date || dates[0];
    if(shortlist.date!==date) return;
    shortlist.dates=dates;
    shortlist.issue=selectedDate && Object.hasOwn(issues, selectedDate)
      ? {date:selectedDate,roles:issues[selectedDate]}
      : null;
    shortlist.status='ready';
  } catch {
    if(shortlist.date!==date) return;
    shortlist.status='error';
  }
  if(current==='shortlist') render();
}
function tidyJobUrl(value) {
  const link=safeLink(value);
  if(!link) return '';
  const parsed=new URL(link);
  for(const key of [...parsed.searchParams.keys()]) {
    if(key.startsWith('utm_')) parsed.searchParams.delete(key);
  }
  parsed.hash='';
  return parsed.href.replace(/\/$/,'');
}
function trackedJob(role) {
  const link=tidyJobUrl(role.url);
  const key=(company,title)=>(company+' '+title).toLowerCase().replace(/[^a-z0-9]+/g,' ');
  return state.jobs.find(record=>(link && link===tidyJobUrl(record.url))||key(role.company,role.title)===key(record.org,record.title));
}
function openShortlistRole(index) {
  const role=shortlist.issue?.roles[Number(index)];
  if(!role) return;
  const existing=trackedJob(role);
  recordEditor('jobs',existing?.id,{title:role.title,org:role.company,terms:[role.location,role.employment,role.compensation].filter(Boolean).join(' · '),url:role.url,next:role.next,notes:shortlistCategories[role.category]+': '+role.fit+(role.deadline?' Deadline: '+role.deadline:'')});
}
function shortlistCard(role,index) {
  const href=safeLink(role.url);
  const existing=trackedJob(role);
  const details=[role.location,role.employment,role.compensation].filter(Boolean).map(escapeHTML).join(' · ');
  return `<article class="card shortlist-card"><div class="section-head">
    ${pill(role.priority,role.priority==='Priority'?'green':'') }
    ${existing ? pill(existing.stage) : ''}
    </div><h3>${escapeHTML(role.title)}</h3><p class="shortlist-company">${escapeHTML(role.company)}</p>
    ${details?`<p class="muted small record-meta">${details}</p>`:''}
    ${role.deadline?`<p class="small record-meta"><strong>Deadline</strong> ${escapeHTML(role.deadline)}</p>`:''}
    <p class="section-gap">${escapeHTML(role.fit)}</p>
    ${role.qualificationsToConfirm?`<p class="small"><strong>Confirm</strong> ${escapeHTML(role.qualificationsToConfirm)}</p>`:''}
    ${role.verifiedAt?`<p class="small muted">Verified ${escapeHTML(role.verifiedAt)}</p>`:''}
    <p class="small"><strong>Next step</strong> ${escapeHTML(role.next)}</p>
    <div class="inline section-gap">${href?`<a class="button subtle compact" href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">View posting</a>`:''}${button(existing?'Open tracked application':'Track application','shortlist-role','compact',withId(index))}</div></article>`;
}
function renderShortlist() {
  const heading=title('Job shortlist','Review verified openings matched to your active resume and preferences.',navLink('Application tracker','jobs'));
  const controls=`<div class="shortlist-controls">
    ${select('Category','shortlist-category',[['all','All categories'],...Object.entries(shortlistCategories)],shortlist.filter)}
    ${select('Issue date','shortlist-date',[['','Latest issue'],...shortlist.dates.map(d=>[d,d])],shortlist.date)}
    </div>`;
  if(shortlist.status==='idle'||shortlist.status==='loading') return heading+controls+'<p class="card" role="status">Loading the shortlist…</p>';
  if(shortlist.status==='error') return heading+controls+section('Shortlist unavailable','<p>Try loading this issue again.</p>',button('Retry','shortlist-retry','compact'));
  const latestRun=Object.entries(shortlist.runs).sort(([a],[b])=>b.localeCompare(a))[0];
  const runNotice=latestRun?'<p class="card" role="status"><strong>Last search · '+escapeHTML(latestRun[0])+' · '+escapeHTML(latestRun[1].status)+'</strong><br>'+escapeHTML(latestRun[1].summary)+'</p>':'';
  if(!shortlist.issue) return heading+controls+runNotice+'<p class="card">No shortlist has been added yet. Save your resume and preferences in Resume &amp; search setup.</p>';
  const {issue}=shortlist;
  const groups=Object.entries(shortlistCategories).filter(([key])=>shortlist.filter==='all'||shortlist.filter===key);
  return heading+controls+runNotice
    +`<p class="small muted" role="status">Issue dated ${escapeHTML(issue.date)}. Check the employer posting before applying.</p>`
    +groups.map(([key,label])=>{
      const rows=issue.roles.map((role,index)=>[role,index]).filter(([role])=>role.category===key);
      return `<section class="section-gap"><div class="section-head"><h2>${label}</h2>${pill(rows.length+' '+(rows.length===1?'role':'roles'))}</div>
        ${rows.length?`<div class="grid two">${rows.map(([role,i])=>shortlistCard(role,i)).join('')}</div>`:'<p class="card muted">No verified matches in this issue.</p>'}</section>`;
    }).join('');
}


function renderSearchSetup() {
  if(!hosted||!profile) return title('Resume & search setup','Connect the private hosted workspace to save a resume and enable weekly searches.')+'<p class="card">This local static preview stores planner data in this browser. Resume-based weekly searches use the private ChatGPT Site.</p>';
  const p=profile.preferences,r=profile.resume;
  return title('Resume & search setup','Monday job searches use your saved resume and required preferences.')+
    '<section class="card stack"><h2>Active resume</h2><p>Upload PDF, DOCX, TXT or Markdown (up to 5 MB). Review and correct the extracted text before saving. Only the text is stored privately; the original file stays on your device. Scanned PDFs need pasted text.</p><label class="field"><span>Resume file</span><input id="resume-file" type="file" accept=".pdf,.docx,.txt,.md"></label>'+field('Resume name','resume-name',r?.name,'text','id="resume-name" maxlength="200"')+
    textarea('Resume text · review before saving','resume-text',r?.text,'id="resume-text" rows="12" maxlength="100000"')+
    button('Clear resume','clear-resume','subtle')+'<h2>Job preferences</h2><div class="grid two">'+
    field('Target roles','roles',p.roles)+field('Location / remote rules','location',p.location)+field('Employment type','employment',p.employment)+field('Compensation requirements','compensation',p.compensation)+'</div>'+
    textarea('Required qualifications or constraints','required',p.required)+textarea('Preferred qualities','preferred',p.preferred)+textarea('Exclude these roles or employers','excluded',p.excluded)+textarea('Other search notes','notes',p.notes)+
    '<label><input id="search-enabled" type="checkbox" '+(profile.searchEnabled?'checked':'')+'> Enable resume-based searches</label><p class="muted">Weekly timing: Mondays, 9:00 a.m. Pacific. This preference controls whether the agent searches; schedule creation and timing are managed through chat.</p>'+button('Save resume & search preferences','save-profile','primary')+'</section>';
}
async function saveProfile() {
  const el=document.querySelector('[data-act="save-profile"]');if(el.disabled)return;el.disabled=true;
  try {
    const text=$('#resume-text').value.trim(),previous=profile.resume;
    const next={resume:text?{name:$('#resume-name').value.trim()||'My resume',text,updatedAt:text===previous?.text?previous.updatedAt:new Date().toISOString()}:null,preferences:Object.fromEntries(['roles','location','employment','compensation','required','preferred','excluded','notes'].map(k=>[k,document.querySelector('[name="'+k+'"]').value.trim()])),searchEnabled:$('#search-enabled').checked};
    const doc=await api('/api/profile',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({data:next,expectedRevision:profileRevision})});
    profile=doc.data;profileRevision=doc.revision;toast('Resume and preferences saved privately.');syncStatus('Search setup saved');
  } catch(e) {toast(e.message+' Reload before retrying if the setup changed elsewhere.');}finally{el.disabled=false;}
}
async function extractResume(file) {
  try {
    if(file.size>5000000) throw new Error('Choose a resume smaller than 5 MB.');
    let text='';const extension=file.name.split('.').pop().toLowerCase();
    if(['txt','md'].includes(extension)) text=await file.text();
    else if(extension==='pdf') {
      const pdfjs=await import('./vendor/pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc='./vendor/pdf.worker.mjs';
      const pdf=await pdfjs.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;
      try {if(pdf.numPages>30) throw new Error('Choose a resume with 30 pages or fewer.');
      for(let n=1;n<=pdf.numPages;n++) {const page=await pdf.getPage(n);const content=await page.getTextContent();text+=content.items.map(item=>item.str+(item.hasEOL?'\n':' ')).join('')+'\n';}}
      finally {await pdf.destroy();}
    } else if(extension==='docx') {
      if(!window.mammoth) await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='./vendor/mammoth.js';script.onload=resolve;script.onerror=reject;document.head.append(script);});
      text=(await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})).value;
    } else throw new Error('Use PDF, DOCX, TXT or Markdown.');
    if(!text.trim()) throw new Error('No readable text found. Paste the resume text below.');
    if(text.length>100000) throw new Error('Resume text exceeds 100,000 characters.');
    $('#resume-text').value=text.trim();$('#resume-name').value=file.name;toast('Review the extracted text, then save your setup.');
  }catch(e){toast(e.message||'Could not read this file. Paste the resume text instead.');}
}

const views = {'search-setup':renderSearchSetup,shortlist:renderShortlist,overview:renderOverview,schedule:renderSchedule,income:renderIncome,jobs:()=>renderPipeline('jobs'),contracts:()=>renderPipeline('contracts'),decision:renderDecision,templates:renderTemplates};
function render() {
  $('#nav').innerHTML=sections.map(([key,label,icon])=>`<a href="#${key}" ${current===key?'aria-current="page"':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>${label}</a>`).join('');
  $('#crumb').textContent = 'Transition Plan / '+sectionsById[current];
  main.innerHTML=(storageIssue?'<p class="notice-box">Saved data could not be accessed. Use Data &amp; backup to restore a copy before continuing.</p>':'')+views[current]();
}
function routing(focus=false) {
  const requested=location.hash.slice(1);
  current=Object.hasOwn(views,requested)?requested:'overview';
  if(current==='shortlist' && shortlist.status==='idle') loadShortlist(); else render();
  if(focus && requested!=='main') { main.focus(); window.scrollTo(0,0); }
}
function editor(label, fields, onSave, onDelete) {
  if(dialog.open) dialog.close();
  editorHandler=onSave;
  dialog.innerHTML=`<div class="section-head"><h2 id="dialog-title">${label}</h2>${button('Close','close','subtle compact')}</div><form id="edit-form">${fields}<p class="small muted section-gap" id="form-error" role="alert" hidden></p><div class="actions"><button class="primary" type="submit">Save changes</button>${onDelete?button('Delete','delete','danger'):''}</div></form>`;
  if(onDelete) dialog.querySelector('[data-act="delete"]').addEventListener('click',()=>confirmEditor('Delete this item?', onDelete));
  dialog.showModal();
}
function confirmEditor(label, onConfirm) {
  if(dialog.open) dialog.close();
  editorHandler=onConfirm;
  dialog.innerHTML=`<h2 id="dialog-title">${label}</h2><form id="edit-form"><div class="actions"><button class="primary" type="submit">Confirm</button>${button('Cancel','close','subtle')}</div></form>`;
  dialog.showModal();
}
function updateList(list, item) {
  const index=list.findIndex(x=>x.id===item.id);
  if(index<0) list.push(item); else list[index]=item;
}
function removeItem(list,id) {
  const index=list.findIndex(x=>x.id===id);
  if(index>=0) list.splice(index,1);
}
function actionEditor(id) {
  const w=week();
  const a=w.actions.find(x=>x.id===id);
  editor(a?'Edit weekly action':'Add weekly action',`<div class="stack">${field('Action','title',a?.title,'text','required maxlength="140"')}<div class="grid two">${select('Area','lane',['Income','Freelance','Full-time','Teaching','Studio / portfolio','General'].map(x=>[x,x]),a?.lane??'General')}${field('Due date','date',a?.date,'date')}</div></div>`,f=>{
    if(!text(f,'title')) return 'Enter an action.';
    updateList(w.actions,{id:a?.id??uid(),title:text(f,'title'),lane:text(f,'lane'),date:text(f,'date'),done:a?.done??false});
  },a?()=>removeItem(w.actions,a.id):null);
}
function blockEditor(id, day) {
  const w=week();
  const b=w.blocks.find(x=>x.id===id);
  editor(b?'Edit schedule block':'Add schedule block',`<div class="stack">${field('Block name','title',b?.title,'text','required maxlength="110"')}<div class="grid two">${select('Day','day',days.map((name,i)=>[i,name]),b?.day??day??0)}${select('Area','area',Object.entries(areas),b?.area??'contract')}${field('Start time (local)','start',b?.start,'time')}${numField('Duration (minutes)','minutes',b?.minutes,1440,1)}${select('Status','level',levels.map(x=>[x,x]),b?.level??'Planned')}</div></div>`,f=>{
    if(!text(f,'title')) return 'Enter a block name.';
    updateList(w.blocks,{id:b?.id??uid(),title:text(f,'title'),day:num(f,'day'),area:text(f,'area'),start:text(f,'start'),minutes:num(f,'minutes'),level:text(f,'level')});
  },b?()=>removeItem(w.blocks,b.id):null);
}
function incomeEditor() {
  const i=state.income;
  const n=['low','high','rate','netRate','runwayLow','runwayHigh','floor','teaching','reserve','invoice'];
  editor('Income assumptions',`<div class="grid two">
  ${numField('Reported hours per week · low','low',i.low,168)}
  ${numField('Reported hours per week · high','high',i.high,168)}
  ${numField('Gross contract rate ($/h)','rate',i.rate)}
  ${numField('Estimated take-home contract rate ($/h)','netRate',i.netRate)}
  ${numField('Essential monthly income floor ($)','floor',i.floor)}
  ${numField('Reported runway · low (months)','runwayLow',i.runwayLow,120)}
  ${numField('Reported runway · high (months)','runwayHigh',i.runwayHigh,120)}
  ${numField('Monthly teaching take-home income ($)','teaching',i.teaching)}
  ${numField('Cash reserves available ($)','reserve',i.reserve)}
  ${numField('Next expected invoice payment ($)','invoice',i.invoice)}
  ${field('Expected payment date','invoiceDate',i.invoiceDate,'date')}
  ${field('Income decision date','deadline',i.deadline,'date')}
  </div><p class="small muted section-gap">Leave unknown values blank. Enter zero when the amount is confirmed to be zero.</p>`,f=>{
    const updated=Object.fromEntries(n.map(k=>[k,num(f,k)]));
    if(updated.low!=null && updated.high!=null && updated.low>updated.high) return 'Reported low hours must be at or below high hours.';
    if(updated.runwayLow!=null && updated.runwayHigh!=null && updated.runwayLow>updated.runwayHigh) return 'Reported low runway must be at or below high runway.';
    state.income={...updated,invoiceDate:text(f,'invoiceDate'),deadline:text(f,'deadline')};
  });
}
function capacityEditor() {
  const w=week();
  editor('Weekly capacity and priorities',`<div class="grid two">
    ${numField('Booked current contract hours','booked',w.booked,168)}
    ${numField('Desired paid contract hours','bridgeTarget',w.bridgeTarget,168)}
    ${numField('Total time budget (hours)','limit',w.limit,168)}
    ${numField('Protected search hours','jobMinimum',w.jobMinimum,168)}
  </div><p class="small muted section-gap">Use booked hours for approved work. Desired hours can include freelance work you still need to secure.</p>`,f=>{
    for(const k of ['booked','bridgeTarget','limit','jobMinimum']) w[k]=num(f,k);
  });
}
function recordEditor(track,id,lead) {
  if(!Object.hasOwn(stages,track)) return;
  const job=track==='jobs';
  const existing=state[track].find(x=>x.id===id);
  const r=existing??lead;
  editor(existing?(job?'Edit application':'Edit opportunity'):(job?'Add application':'Add opportunity'),
    `<div class="stack">${field(job?'Role':'Project or lead','title',r?.title,'text','required maxlength="140"')}
    <div class="grid two">${field('Company or client','org',r?.org)}${field('Contact / channel','contact',r?.contact)}${select('Stage','stage',stages[track].map(x=>[x,x]),r?.stage??stages[track][0])}${field(job?'Salary / location':'Rate / scope','terms',r?.terms)}
    ${field(job?'Applied date':'Last contact date','touch',r?.touch,'date')}${field('Follow-up date','due',r?.due,'date')}
    ${!job?field('Earliest start','start',r?.start,'date'):''}</div>
    ${field('Reference URL','url',r?.url,'url')}
    ${field('Next action','next',r?.next)}
    ${textarea('Notes / details to confirm','notes',r?.notes)}</div>`,f=>{
      if(!text(f,'title')) return 'Enter a title for this record.';
      if(text(f,'url')&&!safeLink(text(f,'url'))) return 'Use an HTTP or HTTPS URL.';
      const values=Object.fromEntries(['title','org','contact','stage','terms','touch','due','start','url','next','notes'].map(k=>[k,text(f,k)]));
      updateList(state[track],{id:r?.id??uid(),...values});
      if(filters[track]!=='All' && (filters[track]==='Open'?values.stage==='Closed':filters[track]!==values.stage)) filters[track]='All';
  },existing?()=>removeItem(state[track],existing.id):null);
}


function showBackup() {
  if(dialog.open) dialog.close();
  dialog.innerHTML=`<div class="section-head"><h2 id="dialog-title">Data &amp; backup</h2>${button('Close','close','subtle compact')}</div>
    <p>${hosted?'Planner changes sync to your private workspace.':'Changes are saved in this browser.'} Download a planner backup before restoring data. Resume and search settings are managed separately in Resume &amp; search setup.</p>
    <div class="stack section-gap"><div>${button('Download backup','export','primary')}</div>
    <label class="field"><span>Restore from a backup</span><input id="import-file" type="file" accept=".json,application/json"></label>
    <p class="muted small">Restoring replaces this planner, including its hosted copy when connected. It does not replace your resume or shortlists.</p><p class="muted small" id="import-error" role="alert" hidden></p></div>`;
  dialog.showModal();
}
function download() {
  const blob = new Blob([JSON.stringify(state,null,2)+'\n'],{type:'application/json'});
  const href=URL.createObjectURL(blob);
  const a=Object.assign(document.createElement('a'),{href,download:'transition-plan-'+today()+'.json'});
  document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(href),1000);
}
async function importFile(file) {
  const error=$('#import-error');
  try {
    if(file.size>10_000_000) throw new Error('Choose a backup smaller than 10 MB.');
    const incoming=validate(JSON.parse(await file.text()));
    confirmEditor('Replace this browser’s workspace with the backup?',()=>{state=incoming;});
  } catch(err) {
    if(error?.isConnected) {
      error.textContent=err instanceof SyntaxError?'Choose a valid JSON workspace backup.':err.message;
      error.hidden=false;
      $('#import-file').value='';
    }
  }
}
async function copyDraft(id) {
  const area=document.querySelector('textarea[data-template="'+id+'"]');
  if(!area) return;
  try {
    await navigator.clipboard.writeText(area.value);
    toast('Draft copied.');
  } catch {
    area.focus(); area.select();
    toast('Draft selected. Copy it using your browser.');
  }
}
function changeWeek(next) {
  weekKey=next;
  render();
}
const handlers={
  'save-profile':saveProfile,
  'clear-resume':()=>{ $('#resume-text').value='';$('#resume-name').value='';toast('Resume cleared from this form. Save setup to confirm.'); },
  prev:()=>changeWeek(addDays(weekKey,-7)),
  next:()=>changeWeek(addDays(weekKey,7)),
  today:()=>changeWeek(monday(today())),
  action:el=>actionEditor(el.dataset.id),
  block:el=>blockEditor(el.dataset.id,el.dataset.day),
  record:el=>recordEditor(el.dataset.track,el.dataset.id),
  income:incomeEditor,
  capacity:capacityEditor,
  'week-notes':()=>{
    const w=week();
    editor('Weekly priorities',`<div class="stack">${textarea('Priorities and notes','notes',w.notes)}${textarea('Decision and tradeoff','decision',w.decision,'placeholder="What will you protect? What can move?"')}</div>`,f=>{
      w.notes=text(f,'notes');
      w.decision=text(f,'decision');
    });
  },
  'copy-week':()=>{
    const source=state.weeks[addDays(weekKey,-7)];
    if(!source?.blocks.length) { toast('No schedule blocks in the prior week.'); return; }
    confirmEditor('Add tentative copies of last week’s blocks?',()=>{
      const target=week();
      const match=(a,b)=>['title','day','area','start','minutes'].every(key=>a[key]===b[key]);
      for(const block of source.blocks) {
        if(!target.blocks.some(existing=>match(existing,block))) target.blocks.push({...block,id:uid(),level:'Tentative'});
      }
    });
  },
  external:()=>editor('Existing job-search workspace',field('Workspace URL','external',state.external,'url','placeholder="https://…"'),f=>{
    const value=text(f,'external');
    if(value&&!safeLink(value)) return 'Use an HTTP or HTTPS URL.';
    state.external=value;
  }),
  'shortlist-role':el=>openShortlistRole(el.dataset.id),
  'shortlist-retry':()=>loadShortlist(shortlist.date),
  'copy-template':el=>copyDraft(el.dataset.id),
  backup:showBackup,
  export:download,
  close:()=>dialog.close()
};
document.addEventListener('click',event=>{
  const el=event.target.closest('button[data-act]');
  if(el&&Object.hasOwn(handlers,el.dataset.act)) handlers[el.dataset.act](el);
});
document.addEventListener('submit',event=>{
  if(event.target.id!=='edit-form') return;
  event.preventDefault();
  const error=editorHandler(new FormData(event.target));
  if(error) {
    $('#form-error').textContent=error;
    $('#form-error').hidden=false;
    return;
  }
  dialog.close();
  save('Changes saved.');
  render();
});
document.addEventListener('change',event=>{
  const el=event.target;
  if(el.id==='resume-file'&&el.files[0]) {extractResume(el.files[0]);return;}
  if(el.id==='week-date') {
    if(el.value && el.validity.valid) changeWeek(monday(el.value));
    return;
  }
  if(el.name==='shortlist-category') {
    shortlist.filter=el.value;
    render();
    $('[name="shortlist-category"]').focus();
    return;
  }
  if(el.name==='shortlist-date') {
    loadShortlist(el.value);
    return;
  }
  if(el.name==='stage-filter') {
    filters[current]=el.value;
    render();
    $('[name="stage-filter"]').focus();
    return;
  }
  if(el.dataset.toggle==='action') {
    week().actions.find(a=>a.id===el.dataset.id).done=el.checked;
    save();
    render();
    Array.from(document.querySelectorAll('[data-toggle="action"]')).find(input=>input.dataset.id===el.dataset.id)?.focus();
    return;
  }
  if(el.id==='import-file'&&el.files[0]) importFile(el.files[0]);
});
document.addEventListener('input',event=>{
  const key=event.target.dataset.template;
  if(key&&Object.hasOwn(templateTitles,key)) {
    state.templates[key]=event.target.value;
    save();
  }
});
window.addEventListener('hashchange',()=>routing(true));
startWorkspace();

