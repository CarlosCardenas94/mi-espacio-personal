/* Almacenamiento local. No se envía información a ningún servidor. */
(() => {
  'use strict';
  const KEY = 'miEspacioPersonal_v1';
  const QUIJOTE_KEY = 'quijoteReadingTracker_v1'; // Compatible con el diario original.
  const empty = () => ({books: [], tasks: [], goals: '', notes: ''});
  function parse(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
    catch { return fallback; }
  }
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
          return {name:p.name,total:p.total,read:p.read};
        });
        if (book.parts.reduce((n,p)=>n+p.total,0)!==b.total || book.parts.reduce((n,p)=>n+p.read,0)!==b.read) throw Error('Los totales de las partes no coinciden.');
      }
      return book;
    });
    const tasks = s.tasks.map(t => {
      if (!t || !str(t.id,100) || !t.id || !str(t.title,200) || !t.title.trim() || !cats.includes(t.category) || !['alta','media','baja'].includes(t.priority) || !str(t.date,10) || (t.date && !/^\d{4}-\d{2}-\d{2}$/.test(t.date)) || !str(t.notes,10000) || typeof t.done !== 'boolean') throw Error('La copia contiene una tarea inválida.');
      return {id:t.id,title:t.title,category:t.category,priority:t.priority,date:t.date,notes:t.notes,done:t.done};
    });
    if (new Set(books.map(b=>b.id)).size !== books.length || new Set(tasks.map(t=>t.id)).size !== tasks.length) throw Error('La copia contiene identificadores duplicados.');
    return {books,tasks,goals:s.goals,notes:s.notes};
  }
  function load() { try { return validState(parse(KEY,empty())); } catch { return empty(); } }
  function quijote() { try { return validQuijote(parse(QUIJOTE_KEY,{done:[],notes:''})); } catch { return {done:[],notes:''}; } }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(validState(s))); }
  function exportAll(s) { return {version:2,application:'mi-espacio-personal',data:validState(s),quijote:quijote()}; }
  function importAll(d) {
    if (!d || ![1,2].includes(d.version) || d.application !== 'mi-espacio-personal') throw Error('Selecciona una copia exportada desde Mi espacio personal.');
    const state = validState(d.data), q = validQuijote(d.quijote);
    const oldState = localStorage.getItem(KEY), oldQ = localStorage.getItem(QUIJOTE_KEY);
    try { localStorage.setItem(KEY,JSON.stringify(state)); localStorage.setItem(QUIJOTE_KEY,JSON.stringify(q)); }
    catch(e) { try { oldState===null?localStorage.removeItem(KEY):localStorage.setItem(KEY,oldState); oldQ===null?localStorage.removeItem(QUIJOTE_KEY):localStorage.setItem(QUIJOTE_KEY,oldQ); } catch {} throw e; }
    return state;
  }
  window.Store = {load,save,quijote,exportAll,importAll};
})();
