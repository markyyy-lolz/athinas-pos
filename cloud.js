const config={apiKey:"AIzaSyDY0dyOg17yHHxR0-5IU-sJI4056SMydGI",authDomain:"athinas-pos.firebaseapp.com",projectId:"athinas-pos",storageBucket:"athinas-pos.firebasestorage.app",messagingSenderId:"888124438257",appId:"1:888124438257:web:09073fb52ccfe553101b50"}
let session=null,cloud=null,stopSync=null,stale=false
function statusUI(){
 document.body.classList.toggle('live',!!session)
 $('#connection').innerHTML=session?'<span class="dot"></span>Live register':'Practice mode'
 $('#account').textContent=session?'Sign out':'Staff sign in'
 $('#sync').hidden=!stale
}
let starting
function firebase(){return starting??=startCloud().catch(e=>{starting=null;throw e})}
async function startCloud(){
 if(cloud)return cloud
 const [app,a,f]=await Promise.all(['app','auth','firestore'].map(k=>import('https://www.gstatic.com/firebasejs/11.10.0/firebase-'+k+'.js')))
 const project=app.initializeApp(config),auth=a.initializeAuth(project,{persistence:a.inMemoryPersistence}),store=f.getFirestore(project)
 await auth.authStateReady()
 return cloud={a,auth,f,store}
}
function login(create=false){
 popup(create?'Activate staff login':'Staff sign in','<div class="authLogo"><img src="athinas.svg" alt="Athina’s"></div><p>Use your approved email to access the live register.</p>'+input('Email','email','','type="email" autocomplete="username" required')+input(create?'New password for this register':'Password','secret','','type="password" autocomplete="'+(create?'new-password':'current-password')+'" minlength="6" required')+button(create?'Back to sign in':'First time? Activate login',create?'login':'signup','','plain'),create?'Send verification email':'Open register',async d=>{
 const {a,auth}=await firebase()
 try{
 const credential=create?await a.createUserWithEmailAndPassword(auth,d.email.trim(),d.secret):await a.signInWithEmailAndPassword(auth,d.email.trim(),d.secret)
 if(!credential.user.emailVerified){
  await a.sendEmailVerification(credential.user);await a.signOut(auth);login();modal.querySelector('[role=alert]').textContent='Check your inbox. Verify the email before signing in.';return
 }
 await connect(credential.user)
 }catch(err){
 await a.signOut(auth)
 throw Error(err.code==='permission-denied'?'This login is not approved for Athina’s.':err.code==='auth/email-already-in-use'?'Login already exists. Sign in instead.':'Unable to sign in. Check your credentials and internet connection.')
 }
 })
}
async function connect(user){
 const {f,store}=cloud,ref=f.doc(store,'register','main')
 const [meta,people,tickets]=await Promise.all([f.getDocFromServer(ref),...['members','sales'].map(k=>f.getDocsFromServer(f.collection(store,k)))])
 const fresh=seed()
 if(meta.exists())Object.assign(fresh,meta.data())
 fresh.members=people.docs.map(d=>d.data())
 fresh.sales=tickets.docs.map(d=>d.data()).sort((a,b)=>a.id-b.id)
 check(fresh.sales.length===(fresh.saleCount||0),'Register changed. Sign in again.')
 data=fresh;session=user;stale=false;reset();tab=0;modal.close();render()
 stopSync?.()
 stopSync=f.onSnapshot(ref,s=>{
 if(!s.metadata.hasPendingWrites&&(s.data()?.revision||0)>data.revision&&!busy){stale=true;statusUI()}
 },()=>{stale=true;statusUI()})
 statusUI()
}
async function commitCloud(next){
 const {f,store}=cloud,ref=f.doc(store,'register','main')
 await f.runTransaction(store,async tx=>{
  const snap=await tx.get(ref)
  if((snap.data()?.revision||0)!==data.revision){stale=true;statusUI();throw Error('Another register changed. Refresh before continuing.')}
  next.members.forEach((m,i)=>{if(JSON.stringify(m)!==JSON.stringify(data.members[i]))tx.set(f.doc(store,'members',m.id),m)})
  const sale=next.sales[data.sales.length]
  if(sale)tx.set(f.doc(store,'sales',String(sale.id)),sale)
  tx.set(ref,{revision:next.revision,products:next.products,rules:next.rules,saleCount:next.sales.length})
 })
}
async function save(change){
 check(!stale,'Refresh the register first.');check(!busy,'Saving. Please wait.');busy=true
 try{
 const next=structuredClone(data);change(next);next.revision=data.revision+1
 if(session)await commitCloud(next)
 else if(location.protocol==='file:')localStorage.setItem('athinas-pos-v2',JSON.stringify(next))
 data=next
 }finally{busy=false}
}
async function boot(){
 data=seed()
 if(location.protocol==='file:'){
  const old=localStorage.getItem('athinas-pos-v2');if(old)data=JSON.parse(old)
  $('#account').hidden=true;$('#connection').textContent='Local register';render();return
 }
 statusUI();render()
 try{const c=await firebase();if(c.auth.currentUser?.emailVerified)await connect(c.auth.currentUser)}
 catch{notice('Live register unavailable. Practice orders stay separate.')}
}

