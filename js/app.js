/* Interfaz y lógica de la biblioteca, el planificador y las notas. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (tag, cls, txt) => { const e=document.createElement(tag); if(cls)e.className=cls; if(txt!==undefined)e.textContent=txt; return e; };
  const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const dateKey = () => { const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const niceDate = s => s ? new Date(`${s}T12:00:00`).toLocaleDateString('es-CO',{day:'numeric',month:'short',year:'numeric'}) : 'Sin fecha límite';
  const overdue = t => !t.done && t.date && t.date < dateKey();
  const priority = {alta:0,media:1,baja:2};
  const sorted = ts => [...ts].sort((a,b)=>Number(a.done)-Number(b.done)||(a.date||'9999').localeCompare(b.date||'9999')||priority[a.priority]-priority[b.priority]);
  let state=Store.load();
  function notice(msg, error=false) { const n=$('notice');n.textContent=msg;n.hidden=false;n.classList.toggle('error',error); }
  function commit(next, msg) { try { Store.save(next);state=next;if(msg)notice(msg);return true; } catch { notice('No se pudo guardar. Comprueba el almacenamiento del navegador y descarga una copia si es necesario.',true);return false; } }
  function button(text, cb, cls='small') { const b=el('button',cls,text);b.type='button';b.addEventListener('click',cb);return b; }
  function link(text, href) { const a=el('a','button-link',text);a.href=href;return a; }
  function empty(text) { return el('p','empty',text); }
  function books() { return [{id:'quijote',title:'Don Quijote de la Mancha',author:'Miguel de Cervantes',unit:'capítulos',total:126,read:Store.quijote().done.length,original:true},...state.books]; }
  function bookCard(b, compact=false) {
    const card=el('article',compact?'':'book-card'), info=el('div','book-info'), cover=el('div','book-cover',b.original?'DQ':b.title.slice(0,2).toUpperCase());cover.setAttribute('aria-hidden','true');
    const meta=el('div','book-meta');meta.append(el('h3','',b.title),el('p','',b.author||'Autor sin especificar'));
    const progress=el('progress','progress');progress.max=b.total;progress.value=b.read;progress.setAttribute('aria-label',`Progreso de ${b.title}`);
    meta.append(progress,el('p','',`${b.read} / ${b.total} ${b.unit} · ${Math.round(b.read/b.total*100)}%`));info.append(cover,meta);card.append(info);
    const actions=el('div','actions');
    if(b.original)actions.append(link('Abrir diario','lecturas/quijote.html'));
    else if(compact)actions.append(link('Ver biblioteca','#lecturas'));
    else { if(b.read<b.total)actions.append(button('+1 leído',()=>{if(commit({...state,books:state.books.map(x=>x.id===b.id?{...x,read:Math.min(x.total,x.read+1)}:x)},'Progreso actualizado.'))render();}));actions.append(button('Editar / notas',()=>editBook(b)),button('Eliminar',()=>{if(confirm(`¿Eliminar «${b.title}» y sus notas?`)&&commit({...state,books:state.books.filter(x=>x.id!==b.id)},'Libro eliminado.')){ $('book-form').hidden=true;render(); }},'small danger')); }
    card.append(actions);return card;
  }
  function renderBooks() { $('books-list').replaceChildren(...books().map(b=>bookCard(b))); }
  function editBook(b) { const f=$('book-form');f.reset();$('book-form-title').textContent=b?'Editar libro':'Nuevo libro';$('book-id').value=b?.id||'';$('book-title').value=b?.title||'';$('book-author').value=b?.author||'';$('book-unit').value=b?.unit||'capítulos';$('book-total').value=b?.total||100;$('book-read').value=b?.read||0;$('book-notes').value=b?.notes||'';f.hidden=false;$('book-title').focus(); }
  $('new-book').onclick=()=>editBook();$('cancel-book').onclick=()=>$('book-form').hidden=true;
  $('book-form').onsubmit=e=>{e.preventDefault();const total=Number($('book-total').value),read=Number($('book-read').value),title=$('book-title').value.trim();if(!title||read>total){notice('Escribe un título y verifica que lo leído no supere el total.',true);return;}const key=$('book-id').value;const b={id:key||id(),title,author:$('book-author').value.trim(),unit:$('book-unit').value,total,read,notes:$('book-notes').value};if(commit({...state,books:key?state.books.map(x=>x.id===key?b:x):[...state.books,b]},'Libro guardado.')){$('book-form').hidden=true;render();}};
  function taskRow(t, compact=false) { const row=el('div',`task-row${t.done?' completed':''}`);const check=el('input');check.type='checkbox';check.checked=t.done;check.setAttribute('aria-label',`Marcar ${t.title} como ${t.done?'pendiente':'completada'}`);check.onchange=()=>{if(commit({...state,tasks:state.tasks.map(x=>x.id===t.id?{...x,done:check.checked}:x)},check.checked?'Tarea completada.':'Tarea reabierta.'))render();else check.checked=t.done;};const body=el('div','task-body');body.append(el('div','task-title',t.title));const meta=el('div','task-meta');meta.append(el('span','priority '+t.priority,`Prioridad ${t.priority}`),el('span','',t.category),el('span',overdue(t)?'overdue':'',`${overdue(t)?'Vencida · ':''}${niceDate(t.date)}`));body.append(meta);if(t.notes&&!compact)body.append(el('p','task-details',t.notes));row.append(check,body);if(!compact){const actions=el('div','task-actions');actions.append(button('Editar',()=>editTask(t)),button('Eliminar',()=>{if(confirm(`¿Eliminar «${t.title}»?`)&&commit({...state,tasks:state.tasks.filter(x=>x.id!==t.id)},'Tarea eliminada.')){$('task-form').hidden=true;render();}},'small danger'));row.append(actions);}return row; }
  function renderTasks() { const filter=$('task-filter').value,cat=$('category-filter').value;const tasks=sorted(state.tasks).filter(t=>(cat==='all'||t.category===cat)&&(filter==='all'||(filter==='done'&&t.done)||(filter==='pending'&&!t.done)||(filter==='overdue'&&overdue(t))));$('task-list').replaceChildren(...(tasks.length?tasks.map(t=>taskRow(t)):[empty('No hay tareas en esta vista. Añade una o cambia los filtros.')])); }
  function editTask(t) {const f=$('task-form');f.reset();$('task-form-title').textContent=t?'Editar tarea':'Nueva tarea';$('task-id').value=t?.id||'';$('task-title').value=t?.title||'';$('task-category').value=t?.category||'Personal';$('task-priority').value=t?.priority||'media';$('task-date').value=t?.date||'';$('task-notes').value=t?.notes||'';f.hidden=false;$('task-title').focus();}
  $('new-task').onclick=()=>editTask();$('cancel-task').onclick=()=>$('task-form').hidden=true;
  $('task-form').onsubmit=e=>{e.preventDefault();const title=$('task-title').value.trim();if(!title){notice('Escribe el nombre de la tarea.',true);return;}const key=$('task-id').value,old=state.tasks.find(t=>t.id===key);const t={id:key||id(),title,category:$('task-category').value,priority:$('task-priority').value,date:$('task-date').value,notes:$('task-notes').value,done:old?.done||false};if(commit({...state,tasks:key?state.tasks.map(x=>x.id===key?t:x):[...state.tasks,t]},'Tarea guardada.')){$('task-form').hidden=true;$('task-filter').value=t.done?'done':'pending';$('category-filter').value='all';render();}};
  $('task-filter').onchange=renderTasks;$('category-filter').onchange=renderTasks;
  function renderHome(){const bs=books(),active=bs.filter(b=>b.read<b.total),pending=sorted(state.tasks.filter(t=>!t.done));$('stat-books').textContent=active.length;$('stat-tasks').textContent=pending.length;$('stat-done').textContent=state.tasks.length-pending.length;$('home-book').replaceChildren(active.length?bookCard(active[0],true):empty('¡Has terminado todos tus libros! Añade una nueva lectura.'));$('home-tasks').replaceChildren(...(pending.length?pending.slice(0,4).map(t=>taskRow(t,true)):[empty('No tienes tareas pendientes. Crea una desde el planificador.')]));}
  function render(){renderHome();renderBooks();renderTasks();}
  function personal(){ $('goals').value=state.goals;$('personal-notes').value=state.notes; }
  $('goals').oninput=()=>commit({...state,goals:$('goals').value});$('personal-notes').oninput=()=>commit({...state,notes:$('personal-notes').value});
  $('export-all').onclick=()=>{const blob=new Blob([JSON.stringify(Store.exportAll(state),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download=`mi-espacio-${dateKey()}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  $('import-all').onclick=()=>$('backup-file').click();$('backup-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(confirm('¿Reemplazar los datos actuales por los de esta copia? Exporta tus datos actuales antes si quieres conservarlos.')){state=Store.importAll(data);$('task-form').hidden=true;$('book-form').hidden=true;personal();render();notice('Copia importada correctamente.');}}catch(err){notice(`No se pudo importar: ${err.message}`,true);}finally{e.target.value='';}};
  function route(){const pages=['inicio','lecturas','tareas','personal'],raw=location.hash.slice(1),current=pages.includes(raw)?raw:'inicio';for(const p of pages)$(p).hidden=p!==current;document.querySelectorAll('[data-nav]').forEach(a=>{if(a.dataset.nav===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});document.title=`${current[0].toUpperCase()+current.slice(1)} | Mi espacio personal`;window.scrollTo(0,0);render();}
  window.addEventListener('hashchange',route);window.addEventListener('pageshow',()=>{state=Store.load();personal();render();});window.addEventListener('storage',()=>{state=Store.load();personal();render();});
  $('today').dateTime=dateKey();$('today').textContent=new Date().toLocaleDateString('es-CO',{weekday:'long',day:'numeric',month:'long',year:'numeric'});personal();route();
})();
