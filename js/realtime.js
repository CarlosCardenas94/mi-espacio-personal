/* V4.1: una suscripción privada por sesión. Los mensajes son avisos, no datos. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const modules=['user_data','couple_items','calendar_events','finance_items','habits'];
  const views={pareja:'couple_items',calendario:'calendar_events',finanzas:'finance_items',habitos:'habits'};
  const descriptors={couple_items:['Shared','shared-form'],calendar_events:['Calendar','cal-form'],finance_items:['Finance','fin-form'],habits:['Habits','hab-form']};
  const preference='nuestro-espacio-live-v41:'+location.pathname.replace(/index\.html$/,'');
  let db,uid,channel,active=false,enabled=true,connected=false,generation=0,timer=null,running=false,manual=false,failed=false;
  const pending=new Set();
  let detaching=Promise.resolve();
  function current(){return views[location.hash.slice(1)];}
  function wanted(){return ['user_data',current()].filter(Boolean).filter(k=>pending.has(k));}
  function status(text){$('live-status').textContent=text;}
  function label(){if(!active)return;if(navigator.onLine===false){status('Sin conexión · la consulta manual estará disponible al reconectar.');return;}
    if(failed){status('No se pudieron consultar cambios. Usa Consultar cambios para reintentar.');return;}
    if(wanted().length&&blockedAny()){status('Cambios pendientes de consultar · termina o cancela la edición.');return;}
    if(running||wanted().length){status('Consultando cambios…');return;}
    status(!enabled?'Sincronización automática desactivada':connected?'Sincronización en tiempo real activa':'Realtime conectando o no disponible · puedes consultar manualmente.');}
  function editableFocused(){const e=document.activeElement;return !!(e?.closest('.view')&&e.matches('textarea:not([readonly]),input:not([readonly]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),select,[contenteditable=true]'));}
  const openForm=id=>!$(id).hidden;
  function blocked(k){if(editableFocused())return true;
    if(k==='user_data')return Store.pending()||openForm('book-form')||openForm('task-form');
    const [name,form]=descriptors[k];const mod=window[name];return !mod||mod.busy()||openForm(form)||(name==='Habits'&&mod.hasDraft());}
  function blockedAny(){return wanted().some(blocked);}
  function add(k){if(!modules.includes(k))return;pending.add(k);if(k==='couple_items')pending.add('calendar_events');if(k==='user_data'&&current()==='calendar_events')pending.add('calendar_events');}
  function all(){modules.forEach(add);}
  function schedule(delay=300){if(!active||(!enabled&&!manual)||document.hidden||navigator.onLine===false||running)return;clearTimeout(timer);timer=setTimeout(drain,delay);}
  async function drain(){timer=null;if(!active||(!enabled&&!manual)||document.hidden||navigator.onLine===false||running)return;
    const ticket=generation;running=true;failed=false;let error=false;label();
    try{for(const k of wanted()){
      if(ticket!==generation||!active||(!enabled&&!manual))return;
      if(blocked(k))continue;
      pending.delete(k);
      try{
        if(k==='user_data'){
          const result=await Store.pull(()=>active&&ticket===generation&&(enabled||manual)&&!blocked(k)&&!document.hidden);
          if(ticket!==generation)return;
          if(result==='blocked'&&(enabled||manual))pending.add(k);
          if(result==='changed') {window.PersonalRefresh();window.Reminders?.invalidate('user_data');if(current()==='calendar_events')pending.add('calendar_events');}
        }else{
          if(k!==current()){pending.add(k);continue;}
          const result=await window[descriptors[k][0]].refresh();
          if(ticket!==generation)return;
          if(!result)throw Error('Consulta no completada');
        }
      }catch(_){if(ticket!==generation)return;pending.add(k);error=true;}
    }}finally{if(ticket===generation){running=false;failed=error;if(!wanted().length||error)manual=false;label();
      // Solo se reevalúa el bloqueo local mientras haya avisos; no se consulta por intervalo.
      // Después de un error de red se espera otro aviso, reconexión o acción manual.
      if(!error&&wanted().length)schedule(blockedAny()?1200:300);
    }}
  }
  function detach(){const old=channel;channel=null;connected=false;if(old&&db){const client=db;detaching=detaching.then(()=>client.removeChannel(old)).catch(()=>{});}}
  async function connect(){if(!active||!enabled||channel)return;const ticket=generation;try{
    await detaching;if(!active||!enabled||ticket!==generation||channel)return;
    await db.realtime.setAuth();if(!active||!enabled||ticket!==generation||channel)return;
    const c=db.channel('ne41:user:'+uid,{config:{private:true}});channel=c;
    c.on('broadcast',{event:'invalidate'},message=>{if(!active||!enabled||ticket!==generation||channel!==c)return;const k=message?.payload?.module;if(!modules.includes(k))return;add(k);window.Reminders?.invalidate(k);failed=false;schedule();label();});
    c.subscribe(state=>{if(!active||!enabled||ticket!==generation||channel!==c)return;connected=state==='SUBSCRIBED';if(connected){all();window.Reminders?.reconnect();failed=false;schedule();}label();});
  }catch(_){if(ticket===generation){detach();label();}}}
  function setEnabled(value){enabled=value;try{localStorage.setItem(preference,value?'1':'0');}catch(_){}if(enabled){all();failed=false;connect();schedule();}else{detach();clearTimeout(timer);timer=null;manual=false;pending.clear();failed=false;}label();}
  function wake(){if(!active||!enabled)return;all();failed=false;connect();schedule();label();}
  $('live-enabled').onchange=e=>setEnabled(e.target.checked);
  $('live-refresh').onclick=()=>{if(!active)return;manual=true;failed=false;all();window.Reminders?.reconnect();schedule(0);label();};
  window.addEventListener('hashchange',()=>{if(active&&(enabled||manual)){schedule();label();}});
  document.addEventListener('focusout',()=>{if(active&&wanted().length&&!failed)schedule(100);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);timer=null;}else wake();});
  window.addEventListener('online',wake);window.addEventListener('offline',()=>{clearTimeout(timer);timer=null;connected=false;label();});
  window.LiveSync={init(client,user){this.stop();db=client;uid=user;active=true;try{enabled=localStorage.getItem(preference)!=='0';}catch(_){enabled=true;}$('live-enabled').checked=enabled;if(enabled){all();connect();schedule();}label();},stop(){generation++;active=false;clearTimeout(timer);timer=null;detach();pending.clear();running=false;manual=false;failed=false;db=null;uid=null;status('Sincronización desconectada');}};
})();
