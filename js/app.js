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
  function commit(next, msg) { try { Store.save(next);state=next;if(msg)notice(msg);return true; } catch { notice('No se pudo preparar el cambio. Descarga una copia si es necesario.',true);return false; } }
  function button(text, cb, cls='small') { const b=el('button',cls,text);b.type='button';b.addEventListener('click',cb);return b; }
  function link(text, href) { const a=el('a','button-link',text);a.href=href;return a; }
  function empty(text) { return el('p','empty',text); }
  function books() { return [{id:'quijote',title:'Don Quijote de la Mancha',author:'Miguel de Cervantes',unit:'capítulos',total:126,read:Store.quijote().done.length,original:true},...state.books].filter(b=>!b.original||Store.hasQuijote()); }
  const sumParts = (parts, field) => parts.reduce((n,p)=>n+p[field],0);
  function updatePart(b,index,delta) {
    const parts=b.parts.map((p,i)=>i===index?Reading.withCount(p,p.read+delta):p);
    const updated={...b,parts,read:sumParts(parts,'read'),total:sumParts(parts,'total')};
    if(commit({...state,books:state.books.map(x=>x.id===b.id?updated:x)},'Progreso actualizado.')) { $('book-form').hidden=true; render(); }
  }
  function bookCard(b, compact=false) {
    const card=el('article',compact?'':'book-card'), info=el('div','book-info'), cover=el('div','book-cover',b.original?'DQ':b.title.slice(0,2).toUpperCase());cover.setAttribute('aria-hidden','true');
    const meta=el('div','book-meta');meta.append(el('h3','',b.title),el('p','',b.author||'Autor sin especificar'));
    const progress=el('progress','progress');progress.max=b.total;progress.value=b.read;progress.setAttribute('aria-label',`Progreso de ${b.title}`);
    meta.append(progress,el('p','',`${b.read} / ${b.total} ${b.unit} · ${Math.round(b.read/b.total*100)}%`));info.append(cover,meta);card.append(info);
    if(b.parts && !compact) {
      const list=el('div','book-part-list');
      b.parts.forEach((p,i)=>{
        const row=el('section','book-part'), head=el('div','part-head'), text=el('div','part-description');
        text.append(el('strong','',p.name),el('p','',`${p.read} / ${p.total} ${b.unit} · ${Math.round(p.read/p.total*100)}%`));
        const actions=el('div','part-actions'), minus=button('−1',()=>updatePart(b,i,-1)), plus=button('+1 leído',()=>updatePart(b,i,1));
        minus.disabled=p.read===0; plus.disabled=p.read===p.total;
        minus.setAttribute('aria-label',`Restar uno a ${p.name}`);plus.setAttribute('aria-label',`Añadir uno a ${p.name}`);
        actions.append(minus,plus);head.append(text,actions);
        const bar=el('progress','progress');bar.max=p.total;bar.value=p.read;bar.setAttribute('aria-label',`Progreso de ${p.name}`);
        row.append(head,bar);list.append(row);
      });card.append(list);
    }
    const actions=el('div','actions');
    if(b.original)actions.append(link('Abrir diario','#quijote'));
    else if(compact)actions.append(link('Abrir diario','#diario/'+encodeURIComponent(b.id)));
    else { actions.append(link('Abrir diario','#diario/'+encodeURIComponent(b.id))); if(!b.parts && b.read<b.total)actions.append(button('+1 leído',()=>{if(commit({...state,books:state.books.map(x=>x.id===b.id?Reading.withCount(x,x.read+1):x)},'Progreso actualizado.'))render();}));actions.append(button('Editar / notas',()=>editBook(b)),button('Eliminar',()=>{if(confirm(`¿Eliminar «${b.title}», su diario y todas sus notas?`)&&commit({...state,books:state.books.filter(x=>x.id!==b.id)},'Libro eliminado.')){ $('book-form').hidden=true;render(); }},'small danger')); }
    card.append(actions);return card;
  }
  function renderBooks() { $('enable-quijote').hidden=Store.hasQuijote(); $('books-list').replaceChildren(...books().map(b=>bookCard(b))); }
  function partValues() {
    return [...$('part-list').children].map(row=>({name:row.querySelector('.part-name').value.trim(),total:row.querySelector('.part-total').valueAsNumber,read:row.querySelector('.part-read').valueAsNumber}));
  }
  function partsTotal() {
    const parts=partValues(),total=sumParts(parts,'total'),read=sumParts(parts,'read');
    $('parts-total').textContent=Number.isFinite(total)&&Number.isFinite(read)?`Total: ${read} / ${total} ${$('book-unit').value}`:'Completa los datos de las partes.';
  }
  function addPart(p={name:'',total:1,read:0}) {
    if($('part-list').children.length>=100){notice('Puedes añadir hasta 100 partes.',true);return;}
    const row=el('div','part-editor'), fields=el('div','fields');
    function field(label,cls,value,type,min) {
      const wrapper=el('label','',label),input=el('input',cls);input.type=type;input.required=true;input.value=value;
      if(type==='number'){input.min=min;input.max=100000;input.step=1;}else input.maxLength=160;
      input.oninput=partsTotal;wrapper.append(input);fields.append(wrapper);
    }
    field('Nombre de la parte','part-name',p.name,'text');field('Total','part-total',p.total,'number',1);field('Leídos','part-read',p.read,'number',0);
    const remove=button('Quitar parte',()=>{if($('part-list').children.length===1){notice('Conserva al menos una parte o cambia a libro simple.',true);return;}if(Number(row.querySelector('.part-read').value)>0&&!confirm('¿Quitar esta parte y su progreso?'))return;row.remove();partsTotal();},'small danger');
    row.append(fields,remove);$('part-list').append(row);partsTotal();
  }
  function setBookMode() {
    const parts=$('book-mode').value==='parts';$('book-simple').hidden=parts;$('book-parts').hidden=!parts;
    $('book-simple').querySelectorAll('input').forEach(x=>x.disabled=parts);
    $('part-list').querySelectorAll('input').forEach(x=>x.disabled=!parts);
    if(parts && !$('part-list').children.length) addPart({name:'Parte 1',total:Number($('book-total').value)||1,read:Number($('book-read').value)||0});
    partsTotal();
  }
  function editBook(b) {
    const f=$('book-form');f.reset();$('part-list').replaceChildren();$('book-form-title').textContent=b?'Editar libro':'Nuevo libro';$('book-id').value=b?.id||'';$('book-title').value=b?.title||'';$('book-author').value=b?.author||'';$('book-unit').value=b?.unit||'capítulos';$('book-total').value=b?.total||100;$('book-read').value=b?.read||0;$('book-notes').value=b?.notes||'';
    $('book-mode').value=b?.parts?'parts':'simple';if(b?.parts)b.parts.forEach(addPart);setBookMode();f.hidden=false;$('book-title').focus();
  }
  $('book-mode').onchange=()=>{
    if($('book-mode').value==='simple'&&$('part-list').children.length){const ps=partValues(),total=sumParts(ps,'total'),read=sumParts(ps,'read');if(Number.isFinite(total)&&total>=1)$('book-total').value=total;if(Number.isFinite(read)&&read>=0)$('book-read').value=read;}
    setBookMode();
  };
  $('book-unit').onchange=partsTotal;
  $('add-part').onclick=()=>addPart();
  $('dante-template').onclick=()=>{
    if(($('book-id').value||$('book-title').value||partValues().some(p=>p.read>0))&&!confirm('¿Aplicar la plantilla? Se reemplazarán el título, autor, unidad y las partes del formulario. Las notas generales se conservan.'))return;
    $('book-title').value='La Divina Comedia';$('book-author').value='Dante Alighieri';$('book-unit').value='cantos';$('book-mode').value='parts';$('part-list').replaceChildren();
    [{name:'Infierno',total:34,read:0},{name:'Purgatorio',total:33,read:0},{name:'Paraíso',total:33,read:0}].forEach(addPart);setBookMode();
  };
  $('new-book').onclick=()=>editBook();$('cancel-book').onclick=()=>$('book-form').hidden=true;
  $('book-form').onsubmit=e=>{
    e.preventDefault();const key=$('book-id').value,title=$('book-title').value.trim(),divided=$('book-mode').value==='parts';
    const parts=divided?partValues():undefined;
    const total=divided?sumParts(parts,'total'):Number($('book-total').value),read=divided?sumParts(parts,'read'):Number($('book-read').value);
    if(!title||!Number.isInteger(total)||total<1||total>100000||!Number.isInteger(read)||read<0||read>total||(divided&&(!parts.length||parts.some(p=>!p.name||!Number.isInteger(p.total)||p.total<1||!Number.isInteger(p.read)||p.read<0||p.read>p.total)))){notice('Comprueba el título, los nombres y las cantidades. Lo leído no puede superar el total de cada parte.',true);return;}
    if(!divided&&state.books.find(b=>b.id===key)?.parts&&!confirm('¿Convertir a libro simple? Se conservará el total leído indicado, pero no el detalle de las partes.'))return;
    let b={id:key||id(),title,author:$('book-author').value.trim(),unit:$('book-unit').value,total,read,notes:$('book-notes').value,...(divided?{parts}:{})};
    const old=state.books.find(x=>x.id===key);
    if(Reading.detailed(old)&&!Reading.sameStructure(old,b)&&!confirm('Cambiar la unidad, el tamaño o la estructura borrará las marcas individuales y las reflexiones por unidad de este libro. Se conservarán los totales indicados y las notas generales. ¿Continuar?'))return;
    b=Reading.preserve(old,b);
    if(commit({...state,books:key?state.books.map(x=>x.id===key?b:x):[...state.books,b]},'Libro actualizado; consulta el estado de sincronización.')){$('book-form').hidden=true;render();}
  };
  function taskRow(t, compact=false) { const row=el('div',`task-row${t.done?' completed':''}`);const check=el('input');check.type='checkbox';check.checked=t.done;check.setAttribute('aria-label',`Marcar ${t.title} como ${t.done?'pendiente':'completada'}`);check.onchange=()=>{if(commit({...state,tasks:state.tasks.map(x=>x.id===t.id?{...x,done:check.checked}:x)},check.checked?'Tarea completada.':'Tarea reabierta.'))render();else check.checked=t.done;};const body=el('div','task-body');body.append(el('div','task-title',t.title));const meta=el('div','task-meta');meta.append(el('span','priority '+t.priority,`Prioridad ${t.priority}`),el('span','',t.category),el('span',overdue(t)?'overdue':'',`${overdue(t)?'Vencida · ':''}${niceDate(t.date)}`));body.append(meta);if(t.notes&&!compact)body.append(el('p','task-details',t.notes));row.append(check,body);if(!compact){const actions=el('div','task-actions');actions.append(button('Editar',()=>editTask(t)),button('Eliminar',()=>{if(confirm(`¿Eliminar «${t.title}»?`)&&commit({...state,tasks:state.tasks.filter(x=>x.id!==t.id)},'Tarea eliminada.')){$('task-form').hidden=true;render();}},'small danger'));row.append(actions);}return row; }
  function renderTasks() { const filter=$('task-filter').value,cat=$('category-filter').value;const tasks=sorted(state.tasks).filter(t=>(cat==='all'||t.category===cat)&&(filter==='all'||(filter==='done'&&t.done)||(filter==='pending'&&!t.done)||(filter==='overdue'&&overdue(t))));$('task-list').replaceChildren(...(tasks.length?tasks.map(t=>taskRow(t)):[empty('No hay tareas en esta vista. Añade una o cambia los filtros.')])); }
  function editTask(t) {const f=$('task-form');f.reset();$('task-form-title').textContent=t?'Editar tarea':'Nueva tarea';$('task-id').value=t?.id||'';$('task-title').value=t?.title||'';$('task-category').value=t?.category||'Personal';$('task-priority').value=t?.priority||'media';$('task-date').value=t?.date||'';$('task-notes').value=t?.notes||'';f.hidden=false;$('task-title').focus();}
  $('new-task').onclick=()=>editTask();$('cancel-task').onclick=()=>$('task-form').hidden=true;
  $('task-form').onsubmit=e=>{e.preventDefault();const title=$('task-title').value.trim();if(!title){notice('Escribe el nombre de la tarea.',true);return;}const key=$('task-id').value,old=state.tasks.find(t=>t.id===key);const t={id:key||id(),title,category:$('task-category').value,priority:$('task-priority').value,date:$('task-date').value,notes:$('task-notes').value,done:old?.done||false};if(commit({...state,tasks:key?state.tasks.map(x=>x.id===key?t:x):[...state.tasks,t]},'Tarea actualizada; consulta el estado de sincronización.')){$('task-form').hidden=true;$('task-filter').value=t.done?'done':'pending';$('category-filter').value='all';render();}};
  $('task-filter').onchange=renderTasks;$('category-filter').onchange=renderTasks;
  function renderHome(){const bs=books(),active=bs.filter(b=>b.read<b.total),pending=sorted(state.tasks.filter(t=>!t.done));$('stat-books').textContent=active.length;$('stat-tasks').textContent=pending.length;$('stat-done').textContent=state.tasks.length-pending.length;$('home-book').replaceChildren(active.length?bookCard(active[0],true):empty('¡Has terminado todos tus libros! Añade una nueva lectura.'));$('home-tasks').replaceChildren(...(pending.length?pending.slice(0,4).map(t=>taskRow(t,true)):[empty('No tienes tareas pendientes. Crea una desde el planificador.')]));}
  function render(){renderHome();renderBooks();renderTasks();window.Dashboard?.personalChanged();}
  function personal(){ $('goals').value=state.goals;$('personal-notes').value=state.notes; }
  $('goals').oninput=()=>commit({...state,goals:$('goals').value});$('personal-notes').oninput=()=>commit({...state,notes:$('personal-notes').value});
  $('export-all').onclick=()=>{const blob=new Blob([JSON.stringify(Store.exportAll(state),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download=`mi-espacio-${dateKey()}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  $('import-all').onclick=()=>$('backup-file').click();$('backup-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(confirm('¿Reemplazar los datos actuales por los de esta copia? Exporta tus datos actuales antes si quieres conservarlos.')){state=Store.importAll(data);$('task-form').hidden=true;$('book-form').hidden=true;personal();render();renderQ();notice('Copia importada en memoria; espera el guardado en la nube.');}}catch(err){notice(`No se pudo importar: ${err.message}`,true);}finally{e.target.value='';}};
  function route(){const pages=['inicio','lecturas','tareas','personal','quijote','pareja','diario','calendario','finanzas','habitos','recordatorios'],raw=location.hash.slice(1),isJournal=raw.startsWith('diario/'),current=isJournal?'diario':pages.includes(raw)&&raw!=='diario'?raw:'inicio';for(const p of pages)$(p).hidden=p!==current;document.querySelectorAll('[data-nav]').forEach(a=>{if(a.dataset.nav===(['diario','quijote'].includes(current)?'lecturas':current))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});document.title=`${current[0].toUpperCase()+current.slice(1)} | Nuestro espacio`;window.scrollTo(0,0);render();if(current==='quijote')renderQ();if(current==='diario'){let key;try{key=decodeURIComponent(raw.slice(7));}catch{}if(!state.books.some(b=>b.id===key)){location.hash='lecturas';return;}if(journalId!==key){journalId=key;partIndex=0;pageIndex=0;selectedUnit=null;$('journal-summary').value='';}renderJournal();}else{journalId=null;$('journal-summary').value='';}}
  // Diario dinámico: las marcas y notas viajan con el libro en user_data.
  let journalId=null,partIndex=0,pageIndex=0,selectedUnit=null;
  const pageSize=35;
  const journalBook=()=>state.books.find(b=>b.id===journalId);
  const segment=b=>b.parts?b.parts[partIndex]:b;
  const unitName=b=>({'capítulos':'Capítulo','páginas':'Página','cantos':'Canto'})[b.unit];
  function journalChange(fn,msg){const b=journalBook();if(!b)return false;try{const updated=fn(b);const ok=commit({...state,books:state.books.map(x=>x.id===b.id?updated:x)},msg);if(ok){$('journal-summary').value='';render();}return ok;}catch(err){notice(err.message,true);return false;}}
  function renderJournal(){const b=journalBook();if(!b)return;partIndex=Math.min(partIndex,(b.parts?.length||1)-1);const p=segment(b),j=Reading.journal(p),marks=new Set(j.done);pageIndex=Math.max(0,Math.min(pageIndex,Math.ceil(p.total/pageSize)-1));const first=pageIndex*pageSize+1,last=Math.min(p.total,first+pageSize-1);
    $('journal-title').textContent=b.title;$('journal-author').textContent=b.author||'Autor sin especificar';$('journal-total').textContent=`${b.read} / ${b.total} ${b.unit} · ${Math.round(b.read/b.total*100)}%`;$('journal-progress').max=b.total;$('journal-progress').value=b.read;
    $('journal-hint').textContent=!(b.parts?b.parts.every(p=>p.journal||!p.read):b.journal||!b.read)?'Avance anterior: se suponen leídas las primeras unidades de cada parte. Puedes corregir las marcas.':'Las marcas y reflexiones se guardan en tu perfil.';
    $('journal-part-label').hidden=!b.parts;$('journal-part').replaceChildren(...(b.parts||[]).map((p,i)=>{const o=el('option','',`${p.name} · ${p.read}/${p.total}`);o.value=String(i);return o;}));$('journal-part').value=String(partIndex);
    $('journal-part-progress').textContent=`${p.read} de ${p.total} ${b.unit} · ${Math.round(p.read/p.total*100)}%`;$('journal-range').textContent=`${first}–${last} de ${p.total}`;$('journal-prev').disabled=pageIndex===0;$('journal-forward').disabled=last===p.total;$('journal-next').disabled=p.read===p.total;
    const cells=[];for(let n=first;n<=last;n++){const cell=el('div','journal-cell'),mark=button(`${marks.has(n)?'✓ ':''}${n}`,()=>{if(journalChange(x=>Reading.update(x,partIndex,p=>Reading.toggle(p,n))))renderJournal();},'journal-mark'+(marks.has(n)?' checked':''));mark.setAttribute('aria-pressed',String(marks.has(n)));mark.setAttribute('aria-label',`${unitName(b)} ${n}, ${marks.has(n)?'leído':'pendiente'}`);const note=button(j.notes[n]?'Ver nota':'Anotar',()=>{selectedUnit=n;renderJournal();$('journal-note').focus();},'journal-annotate');note.setAttribute('aria-label',`Anotar ${unitName(b).toLowerCase()} ${n}`);note.setAttribute('aria-pressed',String(selectedUnit===n));cell.append(mark,note);cells.push(cell);}$('journal-grid').replaceChildren(...cells);
    $('journal-general').value=b.notes;if(selectedUnit>p.total)selectedUnit=null;$('journal-note-title').textContent=selectedUnit?`${p.name?p.name+' · ':''}${unitName(b)} ${selectedUnit}`:'Notas por unidad';$('journal-note').disabled=!selectedUnit;$('journal-save-note').disabled=!selectedUnit;$('journal-note').value=selectedUnit?j.notes[selectedUnit]||'':'';$('journal-note-status').textContent=selectedUnit?'Los cambios se guardan automáticamente.':'';
  }
  $('journal-part').onchange=()=>{partIndex=Number($('journal-part').value);pageIndex=0;selectedUnit=null;renderJournal();};
  $('journal-prev').onclick=()=>{pageIndex--;renderJournal();};$('journal-forward').onclick=()=>{pageIndex++;renderJournal();};
  $('journal-next').onclick=()=>{const b=journalBook(),p=segment(b),set=new Set(Reading.journal(p).done);let n=1;while(n<=p.total&&set.has(n))n++;if(n<=p.total){pageIndex=Math.floor((n-1)/pageSize);selectedUnit=n;renderJournal();}};
  $('journal-note').oninput=()=>{if(!selectedUnit)return;const text=$('journal-note').value;if(journalChange(x=>Reading.update(x,partIndex,p=>Reading.note(p,selectedUnit,text)))){$('journal-note-status').textContent='Reflexión registrada; consulta el estado de sincronización.';}else{$('journal-note').value=Reading.journal(segment(journalBook())).notes[selectedUnit]||'';$('journal-note-status').textContent='No se aceptó el cambio; se conservó la nota anterior.';}};
  $('journal-general').oninput=()=>{if(!journalChange(b=>({...b,notes:$('journal-general').value})))$('journal-general').value=journalBook().notes;};
  $('journal-save-note').onclick=async()=>{await Store.flush();if(journalBook()&&location.hash.startsWith('#diario/'))renderJournal();};$('journal-save-general').onclick=()=>Store.flush();
  $('journal-copy').onclick=async()=>{const b=journalBook();if(!b)return;const text=Reading.summary(b);$('journal-summary').value=text;try{await navigator.clipboard.writeText(text);notice('Resumen copiado.');}catch{$('journal-summary').focus();$('journal-summary').select();notice('Resumen seleccionado; cópialo manualmente.');}};
  window.PersonalRefresh=()=>{
    state=Store.load();personal();render();
    if(location.hash==='#quijote'){renderQ();$('q-summary').value='';}
    if(location.hash.startsWith('#diario/')){
      if(!journalBook()){location.hash='lecturas';return;}
      $('journal-summary').value='';renderJournal();
    }
  };
  window.addEventListener('hashchange',route);
  $('sync-backup').onclick=()=>$('export-all').click();
  $('retry-sync').onclick=()=>Store.flush();
  $('enable-quijote').onclick=()=>{Store.saveQuijote({done:[],notes:''});render();location.hash='quijote';};
  function downloadQ(data){const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=el('a');a.href=u;a.download='mi-progreso-quijote.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
  function renderQ(){const q=Store.quijote();const set=new Set(q.done);$('q-count').textContent=`${set.size} / 126 · ${Math.round(set.size/126*100)}%`;$('q-progress').value=set.size;$('q-pending').textContent=`${126-set.size} capítulos pendientes`;$('q-notes').value=q.notes;const weeks=[];
    const dates=['27 nov – 3 dic 2026','4 – 10 dic 2026','11 – 17 dic 2026','18 – 24 dic 2026','25 – 31 dic 2026','1 – 7 ene 2027','8 – 14 ene 2027','15 – 21 ene 2027','22 – 28 ene 2027','29 ene – 4 feb 2027','5 – 11 feb 2027','12 – 18 feb 2027','19 – 25 feb 2027','26 feb – 4 mar 2027','5 – 11 mar 2027','12 – 18 mar 2027','19 – 25 mar 2027','26 mar – 1 abr 2027'];
    for(let w=0;w<18;w++){const card=el('article','panel q-week');card.append(el('h3','',`Semana ${w+1}`));if(window.activeProfile==='Carlos')card.append(el('p','muted',dates[w]));const days=el('div','q-days');for(let n=w*7+1;n<=w*7+7;n++){const b=button(String(n),()=>{const current=Store.quijote(),done=new Set(current.done);done.has(n)?done.delete(n):done.add(n);Store.saveQuijote({...current,done:[...done]});renderQ();render();},set.has(n)?'q-day checked':'q-day');b.setAttribute('aria-pressed',String(set.has(n)));b.setAttribute('aria-label',`Capítulo ${n}`);days.append(b);}card.append(days,el('p','muted',`${[...set].filter(n=>n>w*7&&n<=w*7+7).length}/7 completados`));weeks.push(card);}$('q-weeks').replaceChildren(...weeks);}
  $('q-notes').oninput=()=>Store.saveQuijote({...Store.quijote(),notes:$('q-notes').value});
  $('q-export').onclick=()=>downloadQ(Store.quijote());$('q-import').onclick=()=>$('q-file').click();
  $('q-file').onchange=async e=>{try{const f=e.target.files[0];if(f&&confirm('¿Reemplazar el diario de este perfil?')){Store.saveQuijote(JSON.parse(await f.text()));renderQ();render();}}catch(err){notice(err.message,true);}finally{e.target.value='';}};
  $('q-reset').onclick=()=>{if(confirm('¿Borrar el progreso y las notas del diario de este perfil?')){Store.saveQuijote({done:[],notes:''});renderQ();render();}};
  $('q-copy').onclick=async()=>{const q=Store.quijote(),next=Array.from({length:126},(_,i)=>i+1).find(n=>!q.done.includes(n));const text=`Mi avance en Don Quijote de la Mancha:\n- Capítulos leídos: ${q.done.length}/126 (${Math.round(q.done.length/126*100)}%).\n- Capítulos marcados: ${q.done.join(', ')||'ninguno'}.\n- Próximo capítulo pendiente: ${next||'Terminé la novela'}.\n- Mis notas:\n${q.notes}\nConversemos sin spoilers.`;$('q-summary').value=text;try{await navigator.clipboard.writeText(text);notice('Resumen copiado.');}catch{$('q-summary').select();}};
  $('today').dateTime=dateKey();$('today').textContent=new Date().toLocaleDateString('es-CO',{weekday:'long',day:'numeric',month:'long',year:'numeric'});personal();route();
})();
