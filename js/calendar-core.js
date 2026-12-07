/* Fechas civiles: UTC solo para aritmética, no para convertir horarios locales. */
(function(root){'use strict';
const pad=n=>String(n).padStart(2,'0');
const key=d=>`${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;
const parse=s=>new Date(`${s}T00:00:00Z`);
const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;};
function add(s,n){const d=parse(s);d.setUTCDate(d.getUTCDate()+n);return key(d);}
function valid(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>='1900-01-01'&&s<='2100-12-31'&&!isNaN(+parse(s))&&key(parse(s))===s;}
function monday(s){return add(s,-((parse(s).getUTCDay()+6)%7));}
function monthShift(s,n){const d=parse(s);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);return key(d);}
function days(s,view){const first=view==='week'?monday(s):monday(s.slice(0,7)+'-01');return Array.from({length:view==='week'?7:42},(_,i)=>add(first,i));}
function occurs(e,s){if(!valid(s)||s<e.event_date||(e.repeat_until&&s>e.repeat_until))return false;if(e.recurrence==='none')return s===e.event_date;if(e.recurrence==='daily')return true;if(e.recurrence==='weekly')return (parse(s)-parse(e.event_date))/86400000%7===0;if(e.recurrence==='monthly')return s.slice(8)===e.event_date.slice(8);return false;}
function agenda(events,tasks,shared,s,filter='all',completed=false){
 const visible=scope=>filter==='all'||scope===filter;
 const out=events.filter(e=>visible(e.scope)&&occurs(e,s)).map(e=>({...e,source:'event'}));
 if(visible('private'))for(const t of tasks)if(t.date===s&&(completed||!t.done))out.push({id:t.id,title:t.title,scope:'private',source:'task',done:t.done,notes:t.notes});
 if(visible('shared'))for(const t of shared)if(['task','plan'].includes(t.kind)&&t.due_date===s&&(completed||!t.done))out.push({id:t.id,title:t.title,scope:'shared',source:t.kind==='plan'?'plan':'home',done:t.done,notes:t.notes,assignee:t.assignee});
 return out.sort((a,b)=>(a.start_time||'').localeCompare(b.start_time||'')||a.title.localeCompare(b.title,'es'));
}
const api={key,parse,today,add,valid,monday,monthShift,days,occurs,agenda};root.CalendarCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
