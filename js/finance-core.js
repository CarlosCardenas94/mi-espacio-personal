/* Cálculos financieros: montos enteros en COP, sin mezclar ámbitos. */
(()=>{'use strict';
const categories=['Vivienda','Alimentación','Transporte','Servicios','Salud','Educación','Ocio','Deudas','Otros'];
const incomeCategories=['Salario','Otros ingresos'];
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const validMonth=m=>/^(19\d{2}|20\d{2}|2100)-(0[1-9]|1[0-2])$/.test(m);
const validDate=d=>typeof d==='string'&&validMonth(d.slice(0,7))&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number(d.slice(8))>=1&&Number(d.slice(8))<=new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7),0)).getUTCDate();
const money=n=>new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0,minimumFractionDigits:0}).format(n);
const sum=a=>a.reduce((s,x)=>s+Number(x.amount),0);
function report(rows,scope,month){const own=rows.filter(r=>r.scope===scope),monthly=own.filter(r=>r.item_date?.slice(0,7)===month),income=monthly.filter(r=>r.kind==='income'),expenses=monthly.filter(r=>r.kind==='expense'),budgets=monthly.filter(r=>r.kind==='budget');const byCategory=categories.map(category=>({category,spent:sum(expenses.filter(r=>r.category===category)),budget:budgets.find(r=>r.category===category)}));return {income:sum(income),expenses:sum(expenses),balance:sum(income)-sum(expenses),byCategory,transactions:[...income,...expenses].sort((a,b)=>b.item_date.localeCompare(a.item_date)),budgets,bills:own.filter(r=>r.kind==='bill'&&r.item_date.slice(0,7)<=month),goals:own.filter(r=>r.kind==='goal')};}
function dueDate(start,month){const last=new Date(Date.UTC(+month.slice(0,4),+month.slice(5,7),0)).getUTCDate();return `${month}-${String(Math.min(+start.slice(8),last)).padStart(2,'0')}`;}
function valid(p){return ['private','shared'].includes(p.scope)&&['income','expense','budget','bill','goal'].includes(p.kind)&&typeof p.title==='string'&&p.title.trim().length>0&&p.title.length<=200&&(p.kind==='income'?incomeCategories:categories).includes(p.category)&&Number.isSafeInteger(p.amount)&&p.amount>=1&&p.amount<=1e12&&Number.isSafeInteger(p.saved)&&p.saved>=0&&p.saved<=1e12&&(p.kind==='goal'||p.saved===0)&&(p.item_date===null?p.kind==='goal':validDate(p.item_date))&&(p.kind!=='budget'||p.item_date.endsWith('-01'))&&typeof p.notes==='string'&&p.notes.length<=4000;}
const api={categories,incomeCategories,today,validMonth,validDate,money,report,dueDate,valid};if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.FinanceCore=api;
})();
