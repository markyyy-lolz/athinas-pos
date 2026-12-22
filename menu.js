const flavors=['Dark Choco','Cookies ’n Cream','Okinawa','Wintermelon','Cheesecake','Matcha','Java Chips','Chocolate','Red Velvet','Salted Caramel','Choco Kisses','Taro','Strawberry','Cappuccino','Avocado']
const fruits=['Mango','Green Mango','Apple','Banana','Pineapple','Melon']
const tea=['Blueberry','Green Apple','Grapes','Lychee','Strawberry','Mango','Kiwi']
const extras=['Pearl','Crushed Oreo','Cream Cheese','Cream Puff','Mini Kisses','Mini Marshmallow']
const fries=['Barbeque','Salt','Sour Cream','Cheese']
const kinds=['Milk Tea','Praf','Fresh Fruit Shake','Fruit Soda','Fruit Tea','Lemonade','Student Meal','Snacks','Noodles','Add-ons']
function seed(){
 const products=[]
 function add(c,n,prices,art=0){
 const sizes=n==='French Fries'?['M','L','G']:prices.length===3?['S','M','L']:prices.length===2?['M','L']:['']
 products.push({id:'P'+products.length,name:n,category:kinds[c],sizes,prices:prices.map(v=>v*100),price:prices[0]*100,art,available:prices[0]>0,eligible:c<6})
 }
 flavors.forEach((n,i)=>add(0,n,[29,39],i))
 flavors.forEach((n,i)=>add(1,n,[49,59,69],i))
 ;[...fruits,'Mix two fruits'].forEach((n,i)=>add(2,n,[89,109,129],15+i))
 tea.forEach((n,i)=>add(3,n,[29,39,49],22+i))
 tea.forEach((n,i)=>add(4,n,[29,39],22+i))
 add(5,'Freshly Squeezed Lemon',[59],19);add(5,'Blue Lemonade',[25],29)
 ;['Hotdog','Shanghai','Spam','Siomai'].forEach((n,i)=>add(6,n+' with rice',[49],30+i))
 ;['Burger','Waffle','Cheesy Hotdog Sandwich','Spam Sandwich','Toasted Bread (Ham ’n Cheese)','Dynamite (3 pcs)','Cheese Stick (4 pcs)','Nachos','Siomai (4 pcs)','French Fries'].forEach((n,i)=>add(7,n,i===9?[30,40,99]:[[65,35,49,49,39,30,20,99,20][i]],34+i))
 add(8,'Buldak',[0],44);add(8,'Pancit Canton',[0],45)
 extras.forEach((n,i)=>add(9,n,[9],46+i))
 return {version:2,revision:0,products,rules:{mode:'Points',spend:10000,earn:1,value:100,target:10},members:[],sales:[]}
}
let variants={}
function itemFor(key){return variants[key]||find(key)}
function variant(p,index,choices=[],detail=''){
 const base=p.prices[index],add=choices.reduce((sum,x)=>sum+x.price,0)
 const suffix=[p.sizes[index],detail,...choices.map(x=>x.name)].filter(Boolean)
 return {...p,id:[p.id,index,detail,...choices.map(x=>x.id)].join(':'),product:p.id,name:p.name+(suffix.length?' · '+suffix.join(' / '):''),price:base+add,base}
}
function put(p){
 if(p.product)variants[p.id]=p
 cart[p.id]=(cart[p.id]||0)+1;redeem=0;products();order()
}
function configure(p){
 if(!p?.available)return
 const drink=kinds.indexOf(p.category)<6,mix=p.name==='Mix two fruits',season=p.name==='French Fries'
 if(!drink&&!season&&p.sizes.length===1)return put(p)
 const options=drink?data.products.filter(x=>x.category==='Add-ons'&&x.available):[]
 const size=p.sizes.length>1?'<div class="choice">'+p.sizes.map((s,i)=>'<label><input type="radio" name="size" value="'+i+'" '+(!i?'checked':'')+'><span>'+s+' · '+peso(p.prices[i])+'</span></label>').join('')+'</div>':''
 popup(p.name,'<small>'+safe(p.category)+'</small>'+size+(mix?'<div class="fields">'+select('First fruit','one',fruits,fruits[0])+select('Second fruit','two',fruits,fruits[1])+'</div>':'')+(season?select('Seasoning','season',fries,fries[0]):'')+(options.length?'<h3>Add-ons</h3><div class="toppings">'+options.map(x=>'<label><input type="checkbox" name="'+x.id+'">'+safe(x.name)+' <b>+'+peso(x.price)+'</b></label>').join('')+'</div>':'')+'<div class="row"><b>Item total</b><h2 id="due"></h2></div>','Add to order',d=>{
 check(!mix||d.one!==d.two,'Choose two different fruits.')
 put(chosen(d));modal.close()
 })
 function chosen(d){return variant(p,Number(d.size||0),options.filter(x=>d[x.id]),mix?d.one+' + '+d.two:d.season||'')}
 const f=modal.querySelector('form');f.onchange=()=>$('#due').textContent=peso(chosen(Object.fromEntries(new FormData(f))).price);f.onchange()
}
function art(p){
 const i=p.art
 if(i>=30){
 const glyph=['🌭','🥢','🍱','🥟','🍔','🧇','🌭','🥪','🥪','🌶️','🧀','🌮','🥟','🍟','🍜','🍜','🧋','🍪','🧀','🍮','🍫','☁️'][i-30]
 return '<div class="art food">'+glyph+'</div>'
 }
 const shade=['593329','b1a39a','bf8551','ad774b','e8bd75','7f9e49','684333','844124','ba3a42','cd844b','713926','9771bd','df647e','975432','8fb451','ffad17','a5c832','d54e40','efd049','ffcf39','ff9a55','f49441','5957bc','86c037','9156a8','ec9c9c','eb3f62','ffb92e','91b942','37bce0'][i]
 const hue='#'+shade,pr=p.category==='Praf',milk=p.category==='Milk Tea'||pr
 const pearls=Array.from({length:10},(_,n)=>'<circle cx="'+(79+n%5*10+(n>4?2:0))+'" cy="'+(n<5?108:99)+'" r="4.6" fill="#33211d"/>').join('')
 return '<svg class="art" viewBox="0 0 200 136" style="background:'+hue+'23"><circle cx="104" cy="73" r="61" fill="#fff" opacity=".35"/><ellipse cx="101" cy="118" rx="49" ry="7" fill="'+hue+'" opacity=".23"/><path d="M107 63L125 8" stroke="#164330" stroke-width="7"/><path d="M63 36L72 113Q100 125 128 113L137 36Z" fill="'+hue+'" stroke="#fff" stroke-width="3"/><path d="M65 45Q110 32 135 55L130 86L70 79Z" fill="#fff" opacity=".21"/>'+(milk?pearls:'<g fill="#fff" opacity=".45"><circle cx="82" cy="62" r="6"/><circle cx="114" cy="92" r="4"/><circle cx="90" cy="106" r="3"/></g>')+'<ellipse cx="100" cy="36" rx="37" ry="10" fill="'+hue+'" stroke="#fff" stroke-width="3"/><path d="M71 46L78 95" stroke="#fff" opacity=".47" stroke-width="4"/>'+(pr?'<path fill="#fffcf4" d="M66 35Q60 24 79 23Q70 16 91 14L100 4Q108 8 107 13Q127 12 123 24Q146 29 133 36Q101 47 66 35"/>':'<path d="M77 35L89 30M99 39L108 33M113 33L125 37" stroke="#fff" opacity=".55" stroke-width="6"/>')+'<image href="athinas.svg" x="80" y="50" width="42" height="42"/></svg>'
}
function edit(id){
 const p=find(id)||{name:'',category:'Milk Tea',sizes:[''],prices:[0],art:0,available:true,eligible:true}
 popup(id?'Edit menu item':'New item',input('Name','name',p.name,'required maxlength="60"')+(id?'<small>'+safe(p.category)+'</small>':select('Category','category',kinds,p.category))+'<div class="fields">'+p.sizes.map((s,i)=>input((s||'Item')+' price (₱)','v'+i,p.prices[i]/100,'required min="0" max="99999" type="number" step=".01"')).join('')+'</div><label class="flex"><input name="available" type="checkbox" '+(p.available?'checked':'')+'>Available</label><label class="flex"><input name="eligible" type="checkbox" '+(p.eligible?'checked':'')+'>Eligible for stamps</label>','Save item',async d=>{
 check(!Object.keys(cart).length,'Finish or clear the current order first.')
 let prices=p.sizes.map((s,i)=>Math.round(+d['v'+i]*100))
 check(d.name.trim()&&(!d.available||prices.every(n=>n>0)),'Set all prices before enabling this item.')
 const item={...p,name:d.name.trim(),category:d.category||p.category,id:id||crypto.randomUUID(),prices,price:prices[0],available:!!d.available,eligible:!!d.eligible}
 await save(next=>{if(id)next.products[next.products.findIndex(x=>x.id===id)]=item;else next.products.push(item)})
 modal.close();render()
 })
}

