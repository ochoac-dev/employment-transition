const areas = {contract:'Current contract', teaching:'Teaching', studio:'Studio / portfolio', jobs:'Full-time search', outreach:'Freelance outreach', personal:'Personal / buffer'};
const allocation = Object.keys(areas).slice(0, 5);
const levels = ['Tentative', 'Planned', 'Confirmed'];
const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const initial = {
  version: 1,
  income: {low:null, high:null, rate:null, netRate:null, runwayLow:null, runwayHigh:null, floor:null, teaching:null, reserve:null, invoice:null, invoiceDate:'', deadline:''},
  jobs: [],
  contracts: [],
  weeks: {}, external:'',
  templates: {
    post: 'I’m open to contract work in [your field].\n\nI can help with [services]. Recent work includes [relevant example].\n\nIf your team needs help shipping a site, prototyping an experience, or improving a creative workflow, send me a message. I’d be happy to hear what you’re working on.\n\nPortfolio: [link]',
    linkedin: 'Hey [name], hope you’ve been well. I’m taking on contract projects and thought of you because [shared connection or relevant project]. I can help with [specific need], particularly [relevant example]. If that’s on your radar, I’d love to catch up and hear what you’re working on.\n\n[Your name]',
    followup: 'Hey [name], I wanted to follow up on [specific project or conversation]. If the timing still works, I can send over a short scope for [deliverable]. Happy to reconnect when it’s useful.\n\n[Your name]',
    proposal: 'Hi [name],\n\nBased on our conversation, I can help [team] achieve [outcome] by delivering [deliverables].\n\nScope: [included work, revisions, handoff, and exclusions]\nTimeline: [start, milestones, review dates, and dependencies]\nFee and payment: [project fee or hourly cap, deposit or invoicing schedule, and due dates]\nAvailability: [hours per week and earliest start]\n\nIf this fits, let’s confirm the scope, schedule, and payment terms before kickoff.\n\n[Your name]\n[Studio or business]\n[Portfolio link]',
  }
};
const templateTitles = {post:'LinkedIn availability post', linkedin:'LinkedIn warm outreach', followup:'Follow-up message', proposal:'Project proposal'};
const stages = {jobs:['Researching','Preparing','Applied','Interviewing','Offer','Closed'],contracts:['Lead','Contacted','Discovery','Proposal sent','Booked','Closed']};
const trackLabels = {jobs:'Full-time',contracts:'Freelance'};

const date = key => new Date(key+'T12:00:00Z');
const asKey = dt => dt.toISOString().slice(0,10);
function monday(key) { const dt=date(key); dt.setUTCDate(dt.getUTCDate()-((dt.getUTCDay()+6)%7)); return asKey(dt); }
function isDate(value) {
  return value==='' || (typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date(value).valueOf()) && asKey(date(value))===value);
}
function validate(data) {
  function requireValid(ok) {
    if(!ok) throw new Error('This file is not a valid transition workspace backup.');
  }
  const obj = x=>x !== null && typeof x==='object' && !Array.isArray(x);
  const isText = x=>typeof x==='string';
  const nullable = (x,max=1000000)=>x===null || (Number.isFinite(x)&&x>=0&&x<=max);
  const strings = (x, keys)=>keys.every(k=>isText(x[k]));
  const list = (x,check)=>Array.isArray(x) && x.every(item=>obj(item)&&isText(item.id)&&check(item)) && new Set(x.map(i=>i.id)).size===x.length;
  requireValid(obj(data)&&data.version===1&&obj(data.income)&&obj(data.weeks)&&obj(data.templates)&&isText(data.external));
  const i=data.income;
  i.netRate ??= null;
  requireValid(['low','high','rate','netRate','runwayLow','runwayHigh','floor','teaching','reserve','invoice'].every(k=>nullable(i[k])) && isDate(i.invoiceDate) && isDate(i.deadline));
  requireValid(strings(data.templates,Object.keys(templateTitles)));
  for(const track of Object.keys(stages)) {
    requireValid(list(data[track], r=>strings(r,['title','org','contact','terms','url','next','notes'])&&stages[track].includes(r.stage)&&[r.touch,r.due,r.start].every(isDate)));
  }
  for(const [key,w] of Object.entries(data.weeks)) {
    requireValid(key && isDate(key) && monday(key)===key && obj(w) && strings(w,['notes','decision']));
    requireValid(['booked','limit','bridgeTarget','jobMinimum'].every(k=>nullable(w[k],168)));
    requireValid(list(w.actions,a=>strings(a,['title','lane'])&&isDate(a.date)&&typeof a.done==='boolean'));
    requireValid(list(w.blocks,b=>isText(b.title)&&isText(b.start)&&/^(\d{2}:\d{2})?$/.test(b.start)&&Number.isInteger(b.day)&&b.day>=0&&b.day<7&&Object.hasOwn(areas,b.area)&&levels.includes(b.level)&&nullable(b.minutes,1440)));
  }
  return data;
}

export { initial, validate, monday, isDate, stages };
