/* Cálculo local de recordatorios; no realiza consultas ni escribe datos. */
(function(root){'use strict';
const C=typeof module!=='undefined'?require('./calendar-core.js'):root.CalendarCore;
const F=typeof module!=='undefined'?require('./finance-core.js'):root.FinanceCore;
const H=typeof module!=='undefined'?require('./habits-core.js'):root.HabitsCore;
const labels={task:'Tarea personal',home:'Tarea del hogar',plan:'Plan en pareja',event:'Evento',bill:'Obligación prevista',habit:'Hábito'};
function collect({tasks=[],shared=[],events=[],bills=[],habits=[]},profile,today,days=7){
 const end=C.add(today,days),out=[];
 function push(kind,r,date,time,scope){if(!C.valid(date)||date>end)return;out.push({key:kind+':'+r.id+':'+date,kind,title:r.title,date,time:time||'09:00',scope,label:labels[kind]});}
 for(const r of tasks)if(!r.done&&r.date)push('task',r,r.date,null,'private');
 for(const r of shared)if(!r.done&&r.due_date&&(r.kind==='plan'||(r.kind==='task'&&[profile,'Ambos'].includes(r.assignee))))push(r.kind==='plan'?'plan':'home',r,r.due_date,null,'shared');
 for(let d=today;d<=end;d=C.add(d,1))for(const r of events)if(C.occurs(r,d))push('event',r,d,r.start_time?.slice(0,5),r.scope);
 for(const r of bills)if(r.kind==='bill'&&C.valid(r.item_date)){
   const months=[...new Set([today.slice(0,7),end.slice(0,7)])];
   for(const m of months){const date=F.dueDate(r.item_date,m);if(date>=r.item_date&&date>=today)push('bill',r,date,null,r.scope);}
 }
 for(const r of habits)if(H.scheduled(r,today)&&!H.complete(r,today))push('habit',r,today,'19:00','private');
 return out.sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.title.localeCompare(b.title,'es'));
}
function localDate(date,time){if(!C.valid(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('Fecha u hora inválida.');const d=new Date(date+'T'+time+':00');if(!Number.isFinite(+d))throw Error('Fecha inválida.');return d;}
function due(items,now,lead=15){return items.filter(i=>+localDate(i.date,i.time)-lead*60000<=+now);}
const esc=s=>String(s).replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
function fold(line){const enc=new TextEncoder();let lines=[],part='',bytes=0;for(const ch of line){const n=enc.encode(ch).length;if(bytes+n>75){lines.push(part);part=' ';bytes=1;}part+=ch;bytes+=n;}lines.push(part);return lines.join('\r\n');}
function ics({title,date,time,lead,uid,now=new Date()}){if(![0,5,15,30,60,1440].includes(lead)||!/^[A-Za-z0-9-]{1,100}$/.test(uid))throw Error('Configuración inválida.');const start=localDate(date,time),end=new Date(+start+15*60000);const summary=esc(title||'Recordatorio de Nuestro espacio');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Nuestro espacio//Recordatorios//ES','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+uid+'@nuestro-espacio','DTSTAMP:'+stamp(now),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:'+summary,'CLASS:PRIVATE','TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+summary,'TRIGGER:'+(lead?'-PT'+lead+'M':'PT0M'),'END:VALARM','END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';}
const api={collect,due,ics,localDate};if(typeof module!=='undefined')module.exports=api;else root.RemindersCore=api;
})(typeof window!=='undefined'?window:globalThis);
