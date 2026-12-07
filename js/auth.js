/* Selección de perfil y autenticación. La identidad efectiva procede de Supabase. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const say=(text)=>{$('auth-status').textContent=text;};
  const base=location.href.split('#')[0].split('?')[0];
  let selected='',opened=false,busy=false,recovery=new URLSearchParams(location.search).has('recovery');
  if(!window.supabase){say('No se pudo cargar Supabase. Comprueba tu conexión y recarga.');return;}
  const db=supabase.createClient(SUPABASE_CONFIG.url,SUPABASE_CONFIG.key,{auth:{storage:sessionStorage,storageKey:'nuestro-espacio-v2-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  function choose(){selected='';$('login-form').hidden=true;$('recovery-form').hidden=true;$('profiles').hidden=false;$('password').value='';say('Selecciona tu perfil.');}
  async function enter(expected){
    const {data:{user},error}=await db.auth.getUser();if(error||!user)throw Error('No se pudo verificar tu sesión.');
    const result=await db.from('user_data').select('user_id,display_name,data,revision').eq('user_id',user.id).maybeSingle();
    if(result.error)throw Error('No se pudo consultar el perfil. Comprueba el SQL y las políticas de seguridad.');
    const row=result.data;if(!row||!['Carlos','Tatiana'].includes(row.display_name))throw Error('La cuenta no tiene perfil asignado. Ejecuta 02-perfiles.sql.');
    if(expected&&row.display_name!==expected)throw Error('Esta cuenta corresponde a otro perfil. Selecciona el perfil correcto.');
    await Store.init(db,row);window.activeProfile=row.display_name;$('profile-name').textContent=row.display_name;$('home-title').textContent=`Hola, ${row.display_name}.`;
    const script=document.createElement('script');script.src='js/app.js?v=2.4';
    await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=()=>reject(Error('No se pudo cargar el panel.'));document.body.append(script);});
    $('password').value='';$('email').value='';opened=true;$('gate').hidden=true;$('private-app').hidden=false;window.Shared?.init(db,user.id);window.Calendar?.init(db,user.id);window.Finance?.init(db,user.id);
  }
  async function leave(){if(busy)return;if((window.Shared?.busy()||window.Calendar?.busy()||window.Finance?.busy())){alert('Hay una operación del calendario, finanzas o espacio compartido en curso. Intenta cerrar sesión cuando termine.');return;}busy=true;try{const ok=await Store.flush();if(!ok){alert('No se pudieron guardar todos los cambios. Descarga una copia antes de salir.');$('discard-logout').hidden=false;return;}const {error}=await db.auth.signOut({scope:'local'});if(error)throw error;window.Finance?.deactivate();window.Calendar?.deactivate();window.Shared?.deactivate();Store.deactivate();$('private-app').hidden=true;location.replace(base);}catch{alert('No se pudo cerrar sesión. Intenta de nuevo.');}finally{busy=false;}}
  $('logout').onclick=leave;
  $('discard-logout').onclick=async()=>{if(busy||(window.Shared?.busy()||window.Calendar?.busy()||window.Finance?.busy())||!confirm('¿Salir descartando cambios no sincronizados? Descarga una copia primero si los necesitas.'))return;busy=true;try{const {error}=await db.auth.signOut({scope:'local'});if(error)throw error;window.Finance?.deactivate();window.Calendar?.deactivate();window.Shared?.deactivate();Store.deactivate();$('private-app').hidden=true;location.replace(base);}catch{alert('No se pudo cerrar sesión.');}finally{busy=false;}};
  document.querySelectorAll('[data-profile]').forEach(b=>b.onclick=()=>{selected=b.dataset.profile;$('profiles').hidden=true;$('login-form').hidden=false;$('login-title').textContent=`Ingresar como ${selected}`;say('Escribe el correo y la contraseña de tu cuenta.');$('email').focus();});
  $('back-profile').onclick=()=>{if(!busy)choose();};
  $('login-form').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const name=selected;const submit=e.target.querySelector('[type=submit]');submit.disabled=true;say('Verificando credenciales…');try{const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error)throw Error('No se pudo iniciar sesión. Comprueba tu correo y contraseña.');await enter(name);}catch(err){window.Finance?.deactivate();window.Calendar?.deactivate();window.Shared?.deactivate();Store.deactivate();await db.auth.signOut({scope:'local'});say(err.message);$('password').value='';}finally{busy=false;submit.disabled=false;}};
  $('forgot').onclick=async()=>{if(busy)return;const email=$('email');if(!email.value||!email.checkValidity()){say('Escribe primero tu correo electrónico.');email.focus();return;}busy=true;try{const {error}=await db.auth.resetPasswordForEmail(email.value.trim(),{redirectTo:base+'?recovery=1'});if(error)throw error;say('Si la cuenta admite recuperación, recibirás un correo con las instrucciones.');}catch{say('No se pudo solicitar el correo. Consulta la configuración de correo de Supabase.');}finally{busy=false;}};
  function showRecovery(){recovery=true;$('profiles').hidden=true;$('login-form').hidden=true;$('recovery-form').hidden=false;say('Define una nueva contraseña para tu cuenta.');}
  $('recovery-form').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;try{const {error}=await db.auth.updateUser({password:$('new-password').value});if(error)throw error;await db.auth.signOut({scope:'local'});location.replace(base);}catch{say('No se pudo cambiar la contraseña. Solicita un enlace nuevo.');}finally{busy=false;}};
  db.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY')showRecovery();if(event==='SIGNED_OUT'&&opened){window.Finance?.deactivate();window.Calendar?.deactivate();window.Shared?.deactivate();Store.deactivate();$('private-app').hidden=true;location.replace(base);}});
  (async()=>{try{const {data:{session},error}=await db.auth.getSession();if(error)throw error;if(recovery){if(session)showRecovery();else{say('El enlace de recuperación no es válido. Vuelve a iniciar sesión.');$('profiles').hidden=false;}}else if(session){await enter();}else choose();}catch(err){window.Finance?.deactivate();window.Calendar?.deactivate();window.Shared?.deactivate();Store.deactivate();await db.auth.signOut({scope:'local'});choose();say(err.message||'No se pudo verificar la sesión.');}})();
})();
