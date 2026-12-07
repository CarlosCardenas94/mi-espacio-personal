/* Diario de lectura: modelo puro, compartido por la interfaz y la validación. */
(() => {
  'use strict';
  const sequence = n => Array.from({length:n},(_,i)=>i+1);
  function journal(segment) {
    return segment.journal ? {done:[...segment.journal.done],notes:{...segment.journal.notes}} : {done:sequence(segment.read),notes:{}};
  }
  function validate(value,total,read) {
    if (!value || !Array.isArray(value.done) || !value.notes || typeof value.notes!=='object' || Array.isArray(value.notes)) throw Error('Diario de lectura inválido.');
    const done=[...new Set(value.done)];
    if(done.length!==value.done.length||done.length!==read||done.some(n=>!Number.isInteger(n)||n<1||n>total))throw Error('Los capítulos marcados no coinciden con el progreso.');
    const notes={};
    for(const [key,text] of Object.entries(value.notes)){
      if(!/^[1-9]\d*$/.test(key)||Number(key)>total||typeof text!=='string'||text.length>10000)throw Error('Nota de lectura inválida.');
      if(text)notes[key]=text;
    }
    if(Object.values(notes).reduce((n,s)=>n+s.length,0)>200000)throw Error('El diario de esta parte supera el límite de notas (200.000 caracteres).');
    return {done:done.sort((a,b)=>a-b),notes};
  }
  function withCount(segment,count){
    count=Math.max(0,Math.min(segment.total,count));
    if(!segment.journal)return {...segment,read:count};
    const j=journal(segment), done=new Set(j.done);
    if(count<done.size){for(const n of [...done].sort((a,b)=>b-a)){if(done.size===count)break;done.delete(n);}}
    else for(let n=1;n<=segment.total&&done.size<count;n++)done.add(n);
    return {...segment,read:count,journal:{...j,done:[...done].sort((a,b)=>a-b)}};
  }
  function update(book,index,fn){
    if(!book.parts)return fn(book);
    const parts=book.parts.map((p,i)=>i===index?fn(p):p);
    return {...book,parts,read:parts.reduce((n,p)=>n+p.read,0)};
  }
  function toggle(segment,n){if(!Number.isInteger(n)||n<1||n>segment.total)throw Error('Unidad fuera del rango.');const j=journal(segment),done=new Set(j.done);done.has(n)?done.delete(n):done.add(n);return {...segment,read:done.size,journal:{...j,done:[...done].sort((a,b)=>a-b)}};}
  function note(segment,n,text){if(!Number.isInteger(n)||n<1||n>segment.total)throw Error('Unidad fuera del rango.');const j=journal(segment);if(text)j.notes[n]=text;else delete j.notes[n];return {...segment,journal:validate(j,segment.total,segment.read)};}
  const detailed=b=>!!b&&(!!b.journal||!!b.parts?.some(p=>p.journal));
  const sameStructure=(a,b)=>a.unit===b.unit&&!!a.parts===!!b.parts&&(a.parts? a.parts.length===b.parts.length&&a.parts.every((p,i)=>p.name===b.parts[i].name&&p.total===b.parts[i].total):a.total===b.total);
  function preserve(old,next){if(!detailed(old)||!sameStructure(old,next))return next;
    const carry=(a,b)=>a.journal?{...b,journal:withCount(a,b.read).journal}:b;
    return old.parts?{...next,parts:next.parts.map((p,i)=>carry(old.parts[i],p))}:carry(old,next);
  }
  function ranges(nums){const out=[];for(const n of nums){const last=out[out.length-1];if(last&&last[1]+1===n)last[1]=n;else out.push([n,n]);}return out.map(([a,b])=>a===b?String(a):`${a}–${b}`).join(", ")||"ninguna";}
  function summary(b){const segments=b.parts||[b];return [`Mi avance en ${b.title}${b.author?' — '+b.author:''}:`,`${b.read}/${b.total} ${b.unit} (${Math.round(b.read/b.total*100)}%).`,...segments.flatMap((p,i)=>{const j=journal(p),set=new Set(j.done),next=sequence(p.total).find(n=>!set.has(n));return [`\n${b.parts?p.name:'Lectura'}: ${p.read}/${p.total} ${b.unit}.`,`Unidades marcadas: ${ranges(j.done)}.`,`Próxima unidad pendiente: ${next??'Completada'}.`,...Object.entries(j.notes).sort((a,b)=>Number(a[0])-Number(b[0])).map(([n,t])=>`Unidad ${n}${set.has(Number(n))?' (leída)':' (pendiente)'}: ${t}`)];}),...(b.notes?['\nNotas generales:',b.notes]:[]),'\nConversemos solo sobre las unidades marcadas como leídas, sin spoilers de las demás.'].join('\n');}
  globalThis.Reading={journal,validate,withCount,update,toggle,note,detailed,sameStructure,preserve,summary};
})();
