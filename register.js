
'use strict'
const $=s=>document.querySelector(s), main=$('main'),modal=$('dialog')
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const peso=n=>'₱'+(n/100).toLocaleString('en-PH',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2})
const day=t=>new Date(t+28800000).toISOString().slice(0,10)
const stamp=t=>new Date(t).toLocaleString('en-PH',{timeZone:'Asia/Manila',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})
const clock=()=>$('#clock').textContent=stamp(Date.now());clock();setInterval(clock,15000)
const paths=['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M3 5h18v14H3zM3 10h18M7 15h4','M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM9 9h6M9 14h4','M4 4h16v16H4zM8 4v16M11 9h5M11 13h5','M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M10 16v4','M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0','M3 8h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 9h2a3 3 0 0 1 0 6h-2M7 3v2M11 3v2']
const icon=i=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>'
const button=(text,act,id='',cls='')=>'<button type="button" class="'+cls+'" data-a="'+act+'" data-id="'+safe(id)+'">'+text+'</button>'
const input=(label,name,value='',attrs='required')=>'<label>'+label+'<input name="'+name+'" value="'+safe(value)+'" '+attrs+'></label>'
const select=(label,name,values,v)=>'<label>'+label+'<select name="'+name+'">'+values.map(x=>'<option '+(x===v?'selected':'')+'>'+safe(x)+'</option>').join('')+'</select></label>'
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
let data,db,tab=0,cart={},member='',redeem=0,category='All',query='',service='Dine in',date=day(Date.now()),busy=false,toastTimer
const find=id=>data.products.find(p=>p.id===id),customer=()=>data.members.find(m=>m.id===member)
function notice(s){clearTimeout(toastTimer);$('.toast').textContent=s;toastTimer=setTimeout(()=>$('.toast').textContent='',3400)}
function units(n,mode){return mode==='Points'?(n===1?'point':'points'):(n===1?'stamp':'stamps')}
function bill(){
 const m=customer(),r=data.rules,lines=Object.entries(cart).map(([id,qty])=>({...itemFor(id),qty})),eligible=lines.filter(p=>p.eligible),gross=lines.reduce((n,p)=>n+p.price*p.qty,0),items=eligible.reduce((n,p)=>n+p.qty,0)
 const stamps=r.mode==='Stamps',unit=stamps?Math.min(...eligible.map(p=>p.base||p.price),Infinity):r.value
 const max=!m?0:stamps?(m.stamps>=r.target&&items?1:0):Math.min(m.points,Math.floor(gross/unit))
 const used=Math.min(max,redeem),discount=used?used*unit:0,net=gross-discount
 const earned=!m?0:stamps?items-used:Math.floor(net/r.spend)*r.earn
 return {lines,gross,used,discount,net,earned,max,stamps,spent:stamps?used*r.target:used}
}
function render(){
 if(!session)return
 document.body.dataset.tab=tab
 $('nav').innerHTML=['Register','Loyalty','Sales','Menu','Settings'].map((t,i)=>button(icon(i)+t,'nav',i,tab===i?'on':'')).join('')
 if(tab===0){
 main.innerHTML='<div class="desk"><div class="left"><div class="row wrap"><h1>Order station</h1><div class="search">'+icon(5)+'<input id="search" aria-label="Find item" placeholder="Search flavors, food or card ID" value="'+safe(query)+'"></div></div><div class="chips"></div><div class="products"></div></div><aside></aside></div><button id="jump" class="primary"></button>'
 $('#search').oninput=e=>{query=e.target.value;products()}
 $('#search').onkeydown=e=>{if(e.key==='Enter'||(e.key==='Tab'&&query.trim())){e.preventDefault();let m=data.members.find(m=>m.id===query.trim().toUpperCase());if(m){link(m.id);return}const matches=main.querySelectorAll('.product');if(matches.length===1)matches[0].click();else notice('Choose a menu item or register this card under Loyalty.')}}
 products();order()
 }else{
 main.innerHTML='<div class="page"></div>'
 ;[null,members,sales,menu,settings][tab]()
 }
}
function products(){
 const cats=['All',...kinds]
 if(!cats.includes(category))category='All'
 $('.chips').innerHTML=cats.map(c=>button(safe(c),'cat',c,category===c?'on':'')).join('')
 $('.products').innerHTML=data.products.filter(p=>p.available&&(category==='All'||category===p.category)&&(p.name+' '+p.category).toLowerCase().includes(query.trim().toLowerCase())).map(p=>{const count=Object.keys(cart).reduce((n,k)=>n+((itemFor(k).product||k)===p.id?cart[k]:0),0);return button(art(p)+(count?'<span class="count">'+count+' ×</span>':'')+'<small class="type">'+safe(p.category)+'</small><strong>'+safe(p.name)+'</strong><span class="row"><span class="price">'+p.prices.map(peso).join(' / ')+'</span><span class="plus">+</span></span>','choose',p.id,'product')}).join('')||'<p>No items found.</p>'
}
function order(){
 const b=bill(),m=customer(),r=data.rules,unit=b.stamps?'stamps':'pts',scroll=$('.order')?.scrollTop||0
 $('aside').innerHTML='<div class="row"><h2>Order ticket</h2>'+button('Clear','clear','','plain sm')+'</div><div class="segment">'+['Dine in','Takeaway','Delivery'].map(v=>button(v,'service',v,service===v?'selected':'')).join('')+'</div>'+button(icon(1)+'<span>'+(m?safe(m.name)+'<small>'+m[r.mode.toLowerCase()]+' '+units(m[r.mode.toLowerCase()],r.mode)+' · '+m.id+'</small>':'Café club<small>Scan card or find customer</small>')+'</span><b>'+(m?'Edit':'+')+'</b>','link','','loyal')+'<div class="order">'+(b.lines.map(p=>'<div class="line"><div class="row"><div class="flex"><div class="mini">'+art(p)+'</div><strong>'+safe(p.name)+'</strong></div><b>'+peso(p.price*p.qty)+'</b></div><div class="row"><small>'+peso(p.price)+' each</small><div class="qty">'+button('−','sub',p.id)+p.qty+button('+','add',p.id)+'</div></div></div>').join('')||'<div class="empty">'+icon(6)+'<h3>Ready for an order</h3><p>Tap a menu item to add it here.</p></div>')+'</div><div class="total">'+(m?'<div class="row"><small>Earn '+b.earned+' '+units(b.earned,r.mode)+'</small>'+(b.max?button(b.used?'Remove reward':b.stamps?'Use free item':'Redeem points','reward','','sm'):'<small>No reward available</small>')+'</div>':'')+'<div class="row"><span>Subtotal</span><b>'+peso(b.gross)+'</b></div>'+(b.discount?'<div class="row success">Loyalty discount<b>−'+peso(b.discount)+'</b></div>':'')+'<div class="row"><h2>Total</h2><h2>'+peso(b.net)+'</h2></div><button class="primary pay" data-a="checkout" '+(!b.lines.length?'disabled':'')+'>Charge '+peso(b.net)+' &nbsp; →</button></div>'
 $('.order').scrollTop=scroll
 $('#jump').textContent='View order · '+peso(b.net);$('#jump').onclick=()=>$('aside').scrollIntoView({behavior:'smooth'})
}
function popup(title,body,submit,handler){
 modal.innerHTML='<form><div class="row"><h2>'+safe(title)+'</h2>'+button('×','close','','close')+'</div>'+body+'<p role="alert" class="danger"></p>'+(submit?'<button class="primary pay">'+submit+'</button>':'')+'</form>'
 if(!modal.open)modal.showModal()
 const form=modal.querySelector('form')
 form.onsubmit=async e=>{e.preventDefault();if(!handler||busy||form.dataset.saving)return
 form.dataset.saving='1';if(e.submitter)e.submitter.disabled=true
 try{await handler(Object.fromEntries(new FormData(form)))}catch(err){form.querySelector('[role=alert]').textContent=err.message}
 finally{delete form.dataset.saving;if(e.submitter)e.submitter.disabled=false}}
}
function reset(){variants={};cart={};member='';redeem=0;query='';category='All';service='Dine in'}
function link(id){member=id;redeem=0;tab=0;query='';modal.close();render()}
function picker(){
 popup('Loyalty card','<input name="card" placeholder="Scan card or type a name" autofocus autocomplete="off"><div id="matches"></div><div class="actions">'+(member?button('Remove card','unlink'):'')+button('New member','enroll','','primary')+'</div>','',d=>{const id=d.card.trim().toUpperCase();check(data.members.some(m=>m.id===id),'Card not found. Register it as a new member.');link(id)})
 const f=$('[name=card]');f.onkeydown=e=>{if(e.key==='Tab'&&f.value.trim()){e.preventDefault();f.form.requestSubmit()}};f.oninput=()=>{$('#matches').innerHTML=data.members.filter(m=>(m.id+' '+m.name).toLowerCase().includes(f.value.trim().toLowerCase())).slice(0,20).map(m=>button(safe(m.name)+' <small>'+m.id+'</small>','use',m.id,'memberHit')).join('')||'<p>Register a new loyalty card to start earning.</p>'};f.oninput();f.focus()
}
function checkout(){
 const b=bill(),m=customer(),r=data.rules
 if(!b.lines.length)return
 popup('Take payment','<div class="row"><p>'+service+' · '+b.lines.reduce((n,p)=>n+p.qty,0)+(b.lines.length===1&&b.lines[0].qty===1?' item':' items')+'</p><h1>'+peso(b.net)+'</h1></div>'+(m?'<p>'+safe(m.name)+' · Earn '+b.earned+' '+units(b.earned,r.mode)+'</p>':'')+select('Payment method','method',b.net?['Cash','GCash','Card']:['Loyalty reward'],'Cash')+'<div id="payForm" class="stack"></div>','Complete sale',async d=>{
 const cash=d.method==='Cash',paid=cash?Math.round(Number(d.cash)*100):b.net
 check(Number.isSafeInteger(paid)&&paid>=b.net,'Insufficient payment.')
 if(!cash&&b.net)check(d.verified&&d.ref.trim(),'Confirm payment and enter the transaction reference.')
 const sale={...b,id:data.sales.length+1,at:Date.now(),service,method:d.method,paid,ref:d.ref?.trim()||'',member:m?.id||'',name:m?.name||'',mode:r.mode}
 await save(next=>{
 if(sale.ref)check(!next.sales.some(s=>s.ref.toLowerCase()===sale.ref.toLowerCase()&&s.method===sale.method),'Payment reference already recorded.')
 if(m){const person=next.members.find(v=>v.id===m.id),key=r.mode.toLowerCase();check(person[key]>=b.spent,'Insufficient rewards.');person[key]+=b.earned-b.spent;sale.balance=person[key]}
 next.sales.push(sale)
 })
 reset();render();receipt(sale)
 })
 const method=$('[name=method]')
 method.onchange=()=>{
 $('#payForm').innerHTML=method.value==='Cash'?input('Cash received (₱)','cash',b.net/100,'type="number" min="'+b.net/100+'" max="9999999" step=".01" required')+'<div class="flex wrap">'+[100,200,500,1000].filter(v=>v*100>=b.net).map(v=>button(peso(v*100),'cash',v,'sm')).join('')+'</div><div class="row"><b>Change</b><h2 id="change"></h2></div>':b.net?input('Payment reference','ref','','required maxlength="60"')+'<label class="flex"><input name="verified" type="checkbox" required> I verified payment on the merchant account.</label><small>This records an external payment. Never enter card numbers or PINs.</small>':'<p>Covered by the loyalty reward.</p>'
 const c=$('[name=cash]');if(c){c.oninput=()=>$('#change').textContent=peso(Math.max(0,Math.round(+c.value*100)-b.net));c.oninput();c.select()}
 };method.onchange()
}
function receipt(s){
 popup('Sale #'+String(s.id).padStart(4,'0'),'<div class="receipt print"><div class="logo">Athina’s</div>'+(session||location.protocol==='file:'?'':'<b>Practice order</b>')+'<center>Order #'+s.id+' · '+s.service+'<small>'+stamp(s.at)+'</small></center><div class="rule">'+s.lines.map(p=>'<div class="row">'+p.qty+' × '+safe(p.name)+'<b>'+peso(p.price*p.qty)+'</b></div>').join('')+'</div>'+(s.discount?'<div class="row">Reward<b>−'+peso(s.discount)+'</b></div>':'')+'<div class="row rule"><b>Total</b><b>'+peso(s.net)+'</b></div><div class="row">'+s.method+'<span>'+peso(s.paid)+'</span></div>'+(s.method==='Cash'?'<div class="row">Change<b>'+peso(s.paid-s.net)+'</b></div>':'')+(s.member?'<div class="rule">'+safe(s.name)+' · '+s.member+'<br>'+s.mode+' &nbsp; +'+s.earned+' / −'+s.spent+' · Balance '+s.balance+'</div>':'')+'<center>Thank you for visiting!<small>Order summary · Not a tax invoice</small></center></div><div class="actions">'+button('Print G80','print')+button('Done','close','','primary')+'</div>')
}
const heading=(name,sub,extra='')=>'<div class="row wrap heads"><div><h1>'+name+'</h1><p>'+sub+'</p></div>'+extra+'</div>'
const table=(titles,rows)=>rows.length?'<div class="scroll"><table><thead><tr>'+titles.split('|').map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<div class="empty">No records yet.</div>'
function barcode(id){
 const patterns=[0x034,0x121,0x061,0x160,0x031,0x130,0x070,0x025,0x124,0x064,0x109,0x049,0x148,0x019,0x118,0x058,0x00d,0x10c,0x04c,0x01c,0x103,0x043,0x142,0x013,0x112,0x052,0x007,0x106,0x046,0x016,0x181,0x0c1,0x1c0,0x091,0x190,0x0d0,0x085,0x094]
 let x=12,path=''
 for(const char of '*'+id+'*'){
 const mask=patterns['0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-*'.indexOf(char)]
 for(let i=8;i>=0;i--){const w=mask&(1<<i)?3:1;if(i%2===0)path+='M'+x+' 0h'+w+'v50h-'+w+'z';x+=w}x++
 }
 return '<svg viewBox="0 0 '+(x+12)+' 50" preserveAspectRatio="none"><path d="'+path+'"/></svg>'
}
function showCard(id){
 const m=data.members.find(v=>v.id===id)
 popup('Member card','<div class="card print"><div class="row"><div class="logo">Athina’s</div><small>CAFÉ CLUB</small></div><h3>'+safe(m.name)+'</h3><div class="code">'+barcode(id)+id+'</div></div><div class="row"><b>'+m.points+' points</b><b>'+m.stamps+' stamps</b></div><div class="actions">'+button('Print G80','print')+button('Save PNG','downloadCard',id)+button('Use for order','use',id,'primary')+'</div><h3>Recent activity</h3>'+table('Sale|Earned|Used',data.sales.filter(s=>s.member===id).slice(-8).reverse().map(s=>[button('#'+s.id,'receipt',s.id,'sm'),'+'+s.earned+' '+s.mode.toLowerCase(),s.spent])))
}
function members(){
 $('.page').innerHTML=heading('Café club',data.members.length+' members · '+data.rules.mode+' active',button('+ Create loyalty card','enroll','','primary'))+'<input id="lookup" placeholder="Scan or search name / card" style="width:min(360px,100%)"><div class="box" id="list"></div>'
 const lookup=$('#lookup')
 lookup.oninput=()=>$('#list').innerHTML=table('Customer|Card ID|Points|Stamps|',data.members.filter(m=>(m.name+' '+m.id).toLowerCase().includes(lookup.value.trim().toLowerCase())).map(m=>[safe(m.name),m.id,m.points,m.stamps,button('View card','card',m.id,'sm')+' '+button('Use','use',m.id,'sm')]))
 lookup.oninput()
}
function enroll(){
 const id=$('[name=card]')?.value.trim().toUpperCase()||'A'+crypto.randomUUID().slice(0,8).toUpperCase()
 popup('Join the café club',input('Customer name','name','','maxlength="60" autofocus required')+input('Card ID','id',id,'maxlength="24" required autocomplete="off"')+'<small>Use the generated ID or scan an existing card. Letters, numbers and hyphens only. Registration starts at zero.</small><label class="flex"><input type="checkbox" required> Customer agrees to join the loyalty program.</label>','Create card',async d=>{
 const code=d.id.trim().toUpperCase()
 check(d.name.trim()&&/^[A-Z0-9-]{3,24}$/.test(code),'Enter a name and a valid card ID (3–24 characters).')
 check(!data.members.some(m=>m.id===code),'This card is already registered.')
 await save(next=>next.members.push({id:code,name:d.name.trim(),points:0,stamps:0}))
 if(tab===0){link(code);notice('New loyalty card added to order.')}else{render();showCard(code)}
 })
 $('[name=id]').onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
}
function sales(){
 const rows=data.sales.filter(s=>day(s.at)===date).reverse(),sum=a=>a.reduce((n,s)=>n+s.net,0)
 $('.page').innerHTML=heading('Sales','Philippine time · Click a sale to reprint.',input('Business date','date',date,'type="date"'))+'<div class="stats">'+[['Sales received',peso(sum(rows))],['Transactions',rows.length],['Rewards applied',peso(rows.reduce((n,s)=>n+s.discount,0))]].map(([a,b])=>'<div class="box"><small>'+a+'</small><b>'+b+'</b></div>').join('')+'</div><div class="box row wrap">'+['Cash','GCash','Card'].map(k=>'<span>'+k+' &nbsp; <b>'+peso(sum(rows.filter(s=>s.method===k)))+'</b></span>').join('')+'</div><div class="box">'+table('Order|Time|Customer|Method|Total',rows.map(s=>[button('#'+s.id,'receipt',s.id,'sm'),stamp(s.at),safe(s.name)||'Walk-in',s.method,peso(s.net)]))+'</div>'
 $('[name=date]').onchange=e=>{if(e.target.value){date=e.target.value;sales()}}
}
function menu(){
 $('.page').innerHTML=heading('Menu items','Manage prices, stamp eligibility and availability.',button('+ Add item','edit','','primary'))+'<div class="box">'+table('Item|Category|Price|Stamps|Status|',data.products.map(p=>[safe(p.name),safe(p.category),p.price?p.prices.map(peso).join(' / '):'Set price',p.eligible?'Eligible':'Excluded',p.available?'Available':'Hidden',button('Edit','edit',p.id,'sm')]))+'</div>'
}
function settings(){
 const r=data.rules
 $('.page').innerHTML=heading('Register settings','Athina’s · Café club')+'<div class="box stack"><div class="row wrap"><h2>Loyalty rules</h2>'+button('Edit rules','rules')+'</div><p>'+safe(r.mode)+' is active. Switching programs keeps both balances.</p><div class="line"><h3>Points</h3>Earn '+r.earn+' point(s) per full '+peso(r.spend)+' paid per sale. Each point is worth '+peso(r.value)+'.</div><div><h3>Stamps</h3>One stamp per paid eligible item. Exchange '+r.target+' stamps for the cheapest eligible item on the next order. One free item per sale.</div></div><div class="box stack"><h2>VOZY G80</h2><p>Choose 80 mm roll paper, 100% scale and no margins. Turn off headers and footers. Select your printer in the print dialog.</p>'+button('Test print','testPrint')+'</div><div class="box stack"><h2>Register data</h2><p>'+(session?'Sales, members and settings sync to Firebase in Singapore.':location.protocol==='file:'?'This offline copy stores records in this browser only.':'Practice mode is temporary. Sign in before recording real sales.')+' Protect exports because they contain customer names.</p>'+button('Export register JSON','backup')+'</div>'
}
function rules(){
 const r=data.rules,num='type="number" min="1" max="10000" required',money='type="number" min=".01" max="100000" step=".01" required'
 popup('Loyalty rules',select('Active program','mode',['Points','Stamps'],r.mode)+'<div class="fields">'+input('Spend (₱)','spend',r.spend/100,money)+input('Points earned','earn',r.earn,num)+input('₱ per point','value',r.value/100,money)+input('Free item after stamps','target',r.target,num)+'</div><p>New values apply to all future transactions, including redemption of existing balances.</p>','Save rules',async d=>{
 await save(next=>next.rules={mode:d.mode,spend:Math.round(+d.spend*100),earn:+d.earn,value:Math.round(+d.value*100),target:+d.target})
 redeem=0;modal.close();render()
 })
}
function backup(){
 const link=document.createElement('a');link.download='Athinas-'+day(Date.now())+'-'+data.revision+'.json'
 link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-a]');if(!b||busy)return
 const {a,id}=b.dataset
 if(!session)return
 try{
 if(a==='nav'){tab=+id;render();window.scrollTo(0,0);return}
 if(a==='cat'){category=id;products();return}
 if(a==='add'||a==='sub'){cart[id]=(cart[id]||0)+(a==='add'?1:-1);if(!cart[id])delete cart[id];redeem=0;products();order();return}
 if(a==='service'){service=id;order();return}
 if(a==='clear'){if(!Object.keys(cart).length||confirm('Clear this order?')){reset();render()}return}
 if(a==='close'){modal.close();return}
 if(a==='link')return picker()
 if(a==='unlink'||a==='use')return link(id)
 if(a==='enroll')return enroll()
 if(a==='card')return showCard(id)
 if(a==='edit')return edit(id)
 if(a==='rules')return rules()
 if(a==='backup')return backup()
 if(a==='testPrint')return testPrint()
 if(a==='downloadCard')return await downloadCard(id)
 if(a==='account'){
  if(session){if(!confirm('Sign out and clear the current order?'))return;stopSync?.();session=null;document.body.classList.add('locked');main.innerHTML='';data=null;try{await cloud.a.signOut(cloud.auth)}finally{location.reload()}}
  else login()
  return
 }
 if(a==='sync'){if(confirm('Refresh data and discard the current cart?'))await connect(session);return}
 if(a==='choose')return configure(find(id))
 if(a==='print')return window.print()
 if(a==='checkout')return checkout()
 if(a==='cash'){const c=$('[name=cash]');c.value=id;c.oninput();return}
 if(a==='receipt')return receipt(data.sales[+id-1])
 if(a==='reward'){
 const b=bill()
 if(redeem||b.stamps){redeem=redeem?0:b.max;order();return}
 popup('Redeem points',input('Points to use (max '+b.max+')','qty',b.max,'type="number" min="1" max="'+b.max+'" required')+'<p>Each point deducts '+peso(data.rules.value)+'.</p>','Apply discount',d=>{redeem=+d.qty;modal.close();order()})
 }
 }catch(err){notice(err.message)}
})
let buffer='',last=0
document.addEventListener('keydown',e=>{
 if(!session||!data||tab!==0||modal.open||e.target.tagName==='INPUT'||e.ctrlKey||e.altKey)return
 if(Date.now()-last>180)buffer=''
 last=Date.now()
 if(e.key.length===1)buffer=(buffer+e.key.toUpperCase()).slice(-24)
 if((e.key==='Enter'||e.key==='Tab')&&buffer.length>=3){
 e.preventDefault();const code=buffer;buffer=''
 if(data.members.some(m=>m.id===code)){link(code);notice('Loyalty card linked.')}
 else notice('Unknown card. Use Loyalty to register it.')
 }
})

boot()

function testPrint(){
 popup('VOZY G80 test','<p>Select 80 mm paper, 100% scale and no margins. Disable headers and footers.</p><div class="print receipt"><div class="logo">Athina’s</div><center>VOZY G80 · PRINT TEST</center><div class="rule"><div class="row">Left edge<b>Right edge</b></div><div class="row">Milk Tea · L / Pearl<b>₱48.00</b></div></div><div class="code">'+barcode('A12345678')+'A12345678</div><center>Test only · No sale recorded</center></div><div class="actions">'+button('Print G80','print','','primary')+'</div>')
}
async function downloadCard(id){
 const m=data.members.find(v=>v.id===id)
 const canvas=document.createElement('canvas');canvas.width=1350;canvas.height=850
 const ctx=canvas.getContext('2d'),logo=new Image()
 logo.src='athinas.svg';await logo.decode()
 ctx.fillStyle='#043820';ctx.fillRect(0,0,1350,850)
 ctx.lineWidth=4;ctx.strokeStyle='#f4cd50';ctx.strokeRect(30,30,1290,790)
 ctx.drawImage(logo,85,74,220,220)
 ctx.fillStyle='#ffdb64';ctx.font='bold 44px Arial';ctx.fillText('ATHINA’S   /   CAFÉ CLUB',355,149)
 ctx.fillStyle='#fff9ed';ctx.font='bold 70px Arial';ctx.fillText(m.name,355,242,885)
 ctx.fillRect(90,345,1170,396)
 const svg=new Image()
 svg.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(barcode(id).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="230" '))
 await svg.decode();ctx.drawImage(svg,125,386,1100,230)
 ctx.textAlign='center';ctx.fillStyle='#002818';ctx.font='bold 48px monospace';ctx.fillText(id,675,696,1050)
 const a=document.createElement('a');a.download='Athinas-'+id+'.png';a.href=canvas.toDataURL('image/png');a.click()
}

