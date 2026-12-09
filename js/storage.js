/* Estado en memoria y persistencia en Supabase con control de revisión. */
(() => {
  'use strict';
  const empty = () => ({books: [], tasks: [], goals: '', notes: ''});
  function validQuijote(d) {
    if (!d || !Array.isArray(d.done) || typeof d.notes !== 'string') throw Error('Copia de Don Quijote inválida.');
    return {done: [...new Set(d.done.filter(n => Number.isInteger(n) && n >= 1 && n <= 126))].sort((a,b) => a-b), notes: d.notes};
  }
  const str = (v, max) => typeof v === 'string' && v.length <= max;
  const cats = ['Personal','Trabajo','Estudio','Salud','Lectura','Otro'];
  function validState(s) {
    if (!s || !Array.isArray(s.books) || !Array.isArray(s.tasks) || !str(s.goals,50000) || !str(s.notes,50000)) throw Error('La estructura de la copia no es válida.');
    const books = s.books.map(b => {
      if (!b || !str(b.id,100) || !b.id || !str(b.title,160) || !b.title.trim() || !str(b.author,120) || !['capítulos','páginas','cantos'].includes(b.unit) || !Number.isInteger(b.total) || b.total < 1 || b.total > 100000 || !Number.isInteger(b.read) || b.read < 0 || b.read > b.total || !str(b.notes,50000)) throw Error('La copia contiene un libro inválido.');
      const book = {id:b.id,title:b.title,author:b.author,unit:b.unit,total:b.total,read:b.read,notes:b.notes};
      if (b.parts !== undefined) {
        if (!Array.isArray(b.parts) || b.parts.length < 1 || b.parts.length > 100) throw Error('Partes del libro inválidas.');
        book.parts = b.parts.map(p => {
          if (!p || !str(p.name,160) || !p.name.trim() || !Number.isInteger(p.total) || p.total < 1 || p.total > 100000 || !Number.isInteger(p.read) || p.read < 0 || p.read > p.total) throw Error('Una parte del libro es inválida.');
          return {name:p.name,total:p.total,read:p.read,...(p.journal!==undefined?{journal:Reading.validate(p.journal,p.total,p.read)}:{})};
        });
        if (book.parts.reduce((n,p)=>n+p.total,0)!==b.total || book.parts.reduce((n,p)=>n+p.read,0)!==b.read) throw Error('Los totales de las partes no coinciden.');
      }
      if(b.journal!==undefined){if(book.parts)throw Error("Diario general incompatible con las partes.");book.journal=Reading.validate(b.journal,b.total,b.read);}
      return book;
    });
    const tasks = s.tasks.map(t => {
      if (!t || !str(t.id,100) || !t.id || !str(t.title,200) || !t.title.trim() || !cats.includes(t.category) || !['alta','media','baja'].includes(t.priority) || !str(t.date,10) || (t.date && !/^\d{4}-\d{2}-\d{2}$/.test(t.date)) || !str(t.notes,10000) || typeof t.done !== 'boolean') throw Error('La copia contiene una tarea inválida.');
      return {id:t.id,title:t.title,category:t.category,priority:t.priority,date:t.date,notes:t.notes,done:t.done};
    });
    if (new Set(books.map(b=>b.id)).size !== books.length || new Set(tasks.map(t=>t.id)).size !== tasks.length) throw Error('La copia contiene identificadores duplicados.');
    return {books,tasks,goals:s.goals,notes:s.notes};
  }
  let client, uid, revision, state, q, hasQ, active=false, dirty=false, timer, running=null, conflict=false;
  const clone = x=>JSON.parse(JSON.stringify(x));
  const status = (msg, bad=false)=>{const e=document.getElementById('sync-status');e.textContent=msg;e.classList.toggle('sync-error',bad);};
  async function init(db,row) {
    client=db;uid=row.user_id;revision=row.revision;
    const d=row.data;
    state=Object.keys(d).length ? validState(d.data) : empty();
    q=Object.keys(d).length ? validQuijote(d.quijote) : {done:[],notes:''};
    hasQ=typeof d.hasQuijote==='boolean'?d.hasQuijote:row.display_name==='Carlos'||q.done.length>0||!!q.notes;
    active=true;status('Conectado · datos de la nube');
  }
  function assertActive(){if(!active)throw Error('La sesión ha terminado.');}
  function load(){assertActive();return clone(state);}
  function quijote(){assertActive();return clone(q);}
  function hasQuijote(){return hasQ;}
  function exportAll(s=state){assertActive();return {version:3,application:'mi-espacio-personal',data:validState(s),quijote:validQuijote(q),hasQuijote:hasQ};}
  function payload(){return {data:clone(state),quijote:clone(q),hasQuijote:hasQ};}
  function schedule(){assertActive();dirty=true;status(conflict?'Conflicto: descarga tu copia antes de recargar.':'Cambios pendientes de guardar',conflict);clearTimeout(timer);if(!conflict)timer=setTimeout(()=>flush(),450);}
  function save(s){assertActive();state=validState(s);schedule();}
  function saveQuijote(value){assertActive();q=validQuijote(value);hasQ=true;schedule();}
  function importAll(d){assertActive();if(!d||![1,2,3].includes(d.version)||d.application!=='mi-espacio-personal')throw Error('Selecciona una copia de Mi espacio personal.');const next=validState(d.data),nextQ=validQuijote(d.quijote);state=next;q=nextQ;hasQ=typeof d.hasQuijote==='boolean'?d.hasQuijote:true;schedule();return clone(state);}
  async function flush(){
    clearTimeout(timer);if(!active||conflict)return false;
    if(running){const ok=await running;return ok&&!dirty;}
    if(!dirty)return true;
    running=(async()=>{
      try{
        while(dirty&&active&&!conflict){
          dirty=false;const snapshot=payload(),next=crypto.randomUUID();status('Guardando en Supabase…');
          const {data,error}=await client.from('user_data').update({data:snapshot,revision:next,updated_at:new Date().toISOString()}).eq('user_id',uid).eq('revision',revision).select('revision').maybeSingle();
          if(!active)return false;
          if(error)throw error;
          if(!data){conflict=true;throw Error('Otra sesión modificó los datos.');}
          revision=data.revision;
        }
        status('Guardado en la nube');return true;
      }catch(e){dirty=true;if(active)status(conflict?'Conflicto entre dispositivos. Descarga una copia y recarga; no se sobrescribió la nube.':'No se pudo guardar. Reintenta o descarga una copia.',true);return false;}
    })();
    try{return await running;}finally{running=null;}
  }
  // Consulta optimista: jamás reemplaza datos mientras se edita o guarda.
  async function pull(canApply=()=>true){
    if(!active||pending()||conflict||!canApply())return 'blocked';
    const before=revision, owner=uid, db=client;
    const {data:row,error}=await db.from('user_data').select('user_id,display_name,data,revision').eq('user_id',owner).maybeSingle();
    if(!active||uid!==owner||client!==db||pending()||conflict||revision!==before||!canApply())return 'blocked';
    if(error||!row)throw Error('No se pudo consultar el perfil.');
    if(row.revision===revision)return 'unchanged';
    const d=row.data;
    const next=Object.keys(d).length?validState(d.data):empty();
    const nextQ=Object.keys(d).length?validQuijote(d.quijote):{done:[],notes:''};
    state=next;q=nextQ;hasQ=typeof d.hasQuijote==='boolean'?d.hasQuijote:row.display_name==='Carlos'||q.done.length>0||!!q.notes;
    revision=row.revision;status('Datos actualizados desde la nube');return 'changed';
  }
  function pending(){return dirty||!!running;}
  function deactivate(){active=false;clearTimeout(timer);state=null;q=null;hasQ=false;}
  window.addEventListener('beforeunload',e=>{if(active&&pending()){e.preventDefault();e.returnValue='';}});
  window.Store={validateState:validState,validateQuijote:validQuijote,init,load,save,quijote,hasQuijote,saveQuijote,exportAll,importAll,flush,pull,pending,deactivate};
})();
