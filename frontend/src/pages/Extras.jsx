import { useEffect, useState } from 'react';
import { api } from '../lib/api';
export default function Extras({kind}) {
  const [rows,setRows]=useState([]),[error,setError]=useState('');
  const meal=kind==='meals';
  async function refresh(){try{setRows((await api.get('/'+kind)).data)}catch(e){setError(e.message)}}
  useEffect(()=>{refresh()},[]);
  async function save(e){
    e.preventDefault();
    const form=e.currentTarget;
    const name=form.elements.labelText.value.trim(),value=Number(form.elements.amount.value);
    try{
      await api.post('/'+kind,meal?{name,calories:value,date:new Date().toISOString().slice(0,10),mealType:'Lunch'}:{type:name,target:value});
      setError('');form.reset();await refresh();
    }catch(e){setError(e.message)}
  }
  return <section className="bg-white p-5 rounded-xl border border-slate-200">
    <h3 className="font-semibold">{meal?'Meals':'Goals'}</h3>
    <form className="flex flex-wrap gap-3 my-3" onSubmit={save}>
      <input className="border rounded p-2" name="labelText" aria-label={meal?'Lunch':'Goal'} placeholder={meal?'Lunch name':'Goal, e.g. weekly walks'} required maxLength={80}/>
      <input className="border rounded p-2" type="number" name="amount" aria-label={meal?'Calories':'Target'} placeholder={meal?'Calories':'Target'} required min="1" max="10000"/>
      <button className="bg-blue-700 text-white px-3 py-2 rounded">{meal?'Save lunch':'Save goal'}</button>
    </form>
    <div role="status">{error}{rows.map((r,i)=><p key={i}>{meal?r.name+' · '+r.calories+' calories':r.type+' · '+r.target}</p>)}</div>
  </section>
}
