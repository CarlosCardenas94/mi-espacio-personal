/* Cálculos de hábitos por fecha civil, sin conversiones horarias. */
(function(root){'use strict';
const C=typeof module!=='undefined'?require('./calendar-core.js'):root.CalendarCore;
const categories=['Estudio','Salud','Lectura','Trabajo','Personal','Otro'],units=['minutos','páginas','sesiones','veces'];
const weekday=d=>((C.parse(d).getUTCDay()+6)%7)+1;
const scheduled=(h,d)=>C.valid(d)&&d>=h.start_date&&(!h.end_date||d<=h.end_date)&&h.weekdays.includes(weekday(d));
const entry=(h,d)=>{const x=h.logs?.[d];return x&&Number.isInteger(x.value)&&x.value>=0&&x.value<=100000?x:null;};
const complete=(h,d)=>scheduled(h,d)&&(entry(h,d)?.value??0)>=h.target;
function valid(h){return typeof h.title==='string'&&h.title.trim().length>0&&h.title.length<=160&&categories.includes(h.category)&&units.includes(h.unit)&&Number.isInteger(h.target)&&h.target>=1&&h.target<=100000&&Array.isArray(h.weekdays)&&h.weekdays.length>=1&&h.weekdays.length<=7&&new Set(h.weekdays).size===h.weekdays.length&&h.weekdays.every(n=>Number.isInteger(n)&&n>=1&&n<=7)&&C.valid(h.start_date);}
function range(a,b){const out=[];for(let d=a;d<=b;d=C.add(d,1))out.push(d);return out;}
function report(habits,a,b,today=C.today()) {let planned=0,done=0,minutes=0,study=0;const days={};for(const d of range(a,b<today?b:today)){let p=0,c=0;for(const h of habits){if(!scheduled(h,d))continue;p++;if(complete(h,d))c++;const val=entry(h,d)?.value??0;if(h.unit==='minutos'){minutes+=val;if(h.category==='Estudio')study+=val;}}days[d]={planned:p,done:c};planned+=p;done+=c;}return {planned,done,minutes,study,percent:planned?Math.round(done/planned*100):null,days};}
function streak(h,today=C.today()){const end=h.end_date&&h.end_date<today?h.end_date:today;let current=0,best=0,run=0;for(const d of range(h.start_date,end)){if(!scheduled(h,d))continue;if(complete(h,d)){run++;best=Math.max(best,run);}else if(d!==today)run=0;}current=run;return {current,best};}
function period(kind,anchor){const a=kind==='week'?C.monday(anchor):kind==='month'?anchor.slice(0,7)+'-01':anchor.slice(0,4)+'-01-01';const b=kind==='week'?C.add(a,6):kind==='month'?C.add(C.monthShift(a,1),-1):anchor.slice(0,4)+'-12-31';return [a,b];}
const api={...C,categories,units,weekday,scheduled,entry,complete,valid,range,report,streak,period};root.HabitsCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
