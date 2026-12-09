/* Formato integral v1: validación y preparación de restauración. */
(function(root){'use strict';
const sections=[['books','Biblioteca y diarios'],['tasks','Tareas personales'],['notes','Notas y objetivos'],['quijote','Don Quijote'],['couple_items','Espacio compartido'],['calendar_private','Calendario personal'],['calendar_shared','Calendario compartido'],['finance_private','Finanzas personales'],['finance_shared','Finanzas del hogar'],['habits','Hábitos e historial']];
const personalKeys=sections.slice(0,4).map(x=>x[0]),tables=['couple_items','calendar_events','finance_items','habits'];
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const fail=m=>{throw Error(m);};
const limit=10*1024*1024;
function personal(p,name,store){if(!obj(p))fail('Datos personales inválidos.');if(!Object.keys(p).length)return {data:{books:[],tasks:[],notes:'',goals:''},quijote:{done:[],notes:''},hasQuijote:name==='Carlos'};if(!obj(p.quijote)||!Array.isArray(p.quijote.done)||new Set(p.quijote.done).size!==p.quijote.done.length||p.quijote.done.some(n=>!Number.isInteger(n)||n<1||n>126))fail('Progreso de Don Quijote inválido.');const q=store.validateQuijote(p.quijote);if(p.hasQuijote!==undefined&&typeof p.hasQuijote!=='boolean')fail('Indicador de diario inválido.');return {data:store.validateState(p.data),quijote:q,hasQuijote:typeof p.hasQuijote==='boolean'?p.hasQuijote:name==='Carlos'||q.done.length>0||!!q.notes};}
function validate(b,uid,store){if(!obj(b)||b.application!=='nuestro-espacio-integral'||b.version!==1||!uuid(b.user_id)||b.user_id!==uid||!uuid(b.revision)||!['Carlos','Tatiana'].includes(b.display_name)||typeof b.created_at!=='string'||!Number.isFinite(Date.parse(b.created_at)))fail('Formato incompatible o copia de otro perfil.');
 const clean={...b,personal:personal(b.personal,b.display_name,store)};
 for(const t of tables){const rows=b[t];if(!Array.isArray(rows))fail('Falta el módulo '+t);const ids=new Set();for(const r of rows){if(!obj(r)||!uuid(r.id)||ids.has(r.id)||typeof r.title!=='string'||!r.title.trim())fail('Registro inválido o duplicado en '+t);ids.add(r.id);
 if(t==='calendar_events'||t==='finance_items'){if(!['private','shared'].includes(r.scope)||!uuid(r.owner_id)||(r.scope==='private'&&r.owner_id!==uid))fail('Ámbito o propietario inválido en '+t);}
 if(t==='habits'){if(r.owner_id!==uid||!root.HabitsCore.valid(r)||!obj(r.logs)||(r.end_date!==null&&(!root.CalendarCore.valid(r.end_date)||r.end_date<r.start_date)))fail('Hábito inválido.');for(const [d,v] of Object.entries(r.logs)){if(!root.CalendarCore.valid(d)||!obj(v)||!Number.isInteger(v.value)||v.value<0||v.value>100000||typeof v.note!=='string'||v.note.length>2000)fail('Historial de hábitos inválido.');}}
 if(t==='couple_items'&&!['task','shopping','plan'].includes(r.kind))fail('Elemento compartido inválido.');
 if(t==='calendar_events'&&!root.CalendarCore.valid(r.event_date))fail('Fecha de evento inválida.');
 if(t==='finance_items'&&(!['income','expense','budget','bill','goal'].includes(r.kind)||!Number.isSafeInteger(r.amount)||r.amount<1||r.amount>1e12||!Number.isSafeInteger(r.saved)||r.saved<0||r.saved>1e12))fail('Movimiento financiero inválido.');
 }clean[t]=rows;}
 return clean;
}
function counts(b){const p=b.personal;return {books:p.data.books.length,tasks:p.data.tasks.length,notes:Number(!!p.data.notes)+Number(!!p.data.goals),quijote:p.hasQuijote?1:0,couple_items:b.couple_items.length,calendar_private:b.calendar_events.filter(r=>r.scope==='private').length,calendar_shared:b.calendar_events.filter(r=>r.scope==='shared').length,finance_private:b.finance_items.filter(r=>r.scope==='private').length,finance_shared:b.finance_items.filter(r=>r.scope==='shared').length,habits:b.habits.length};}
function merge(current,backup,selected){const a=current.personal,b=backup.personal,s=new Set(selected);return {data:{books:s.has('books')?b.data.books:a.data.books,tasks:s.has('tasks')?b.data.tasks:a.data.tasks,notes:s.has('notes')?b.data.notes:a.data.notes,goals:s.has('notes')?b.data.goals:a.data.goals},quijote:s.has('quijote')?b.quijote:a.quijote,hasQuijote:s.has('quijote')?b.hasQuijote:a.hasQuijote};}
root.BackupCore={sections,personalKeys,tables,limit,validate,counts,merge};if(typeof module!=='undefined')module.exports=root.BackupCore;
})(typeof window!=='undefined'?window:globalThis);
