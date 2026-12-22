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

function authProblem(err,stage){
 const code=err.code||''
 if(['auth/invalid-credential','auth/wrong-password','auth/user-not-found','auth/invalid-login-credentials'].includes(code))return 'Email or password did not match. Use your Athina’s POS password or select Forgot password.'
 if(code==='auth/too-many-requests')return 'Too many attempts. Wait before trying again. Check your inbox and spam folder for earlier emails.'
 if(code==='auth/email-already-in-use')return 'Login already exists. Return to sign in or use Forgot password.'
 if(code==='auth/user-disabled')return 'This staff account is disabled. Contact the owner.'
 if(code==='auth/weak-password')return 'Choose a stronger password with at least six characters.'
 if(code==='permission-denied')return 'Register access denied. Check the approved email and verification status.'
 if(stage==='verification')return 'Email verification required. Could not send a new link. Check your inbox or retry later.'
 if(stage==='register')return 'Signed in, but the register could not load. Check the connection and retry. '+code
 if(stage==='startup')return 'Firebase could not load. Check your internet connection and reload this page.'
 if(code==='auth/network-request-failed')return 'Cannot reach Firebase. Check your internet connection and retry.'
 return 'Could not complete '+stage+'. Please try again. '+code
}
function login(create=false,message='',recover=false){
 const form=$('#access')
 $('#passwordLabel').hidden=recover
 $('#passwordLabel').style.display=recover?'none':''
 form.elements.secret.disabled=recover
 $('#forgot').style.display=create||recover?'none':''
 $('#forgot').onclick=()=>login(false,'',true)
 $('#gtitle').textContent=recover?'Reset password':create?'Activate staff login':'Staff sign in'
 $('#intro').textContent=recover?'Enter your staff email to receive a password reset link.':create?'Use the approved email and a new password for this register.':'Use your Athina’s POS password to sign in.'
 $('#passwordLabel span').textContent=create?'New password':'Password'
 form.elements.secret.value=''
 form.elements.secret.autocomplete=create?'new-password':'current-password'
 $('#feedback').textContent=message
 $('#switchAuth').textContent=create||recover?'Back to sign in':'First time? Activate login'
 $('#switchAuth').onclick=()=>login(!create&&!recover)
 const submit=$('#enter'),label=recover?'Send reset link':create?'Send verification email':'Open register →'
 submit.textContent=label
 form.onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 busy=true;submit.disabled=true;$('#switchAuth').disabled=true;submit.textContent='Please wait…'
 $('#feedback').textContent=''
 let stage='startup'
 try{
 const {a,auth}=await firebase()
 const email=form.elements.email.value.trim().toLowerCase()
 if(recover){
 stage='password reset'
 await a.sendPasswordResetEmail(auth,email)
 login(false,'If this email is registered, check your inbox or spam folder for a reset link. Then sign in with your new password.')
 return
 }
 stage=create?'activation':'sign-in'
 const credential=await (create?a.createUserWithEmailAndPassword:a.signInWithEmailAndPassword)(auth,email,form.elements.secret.value)
 if(!credential.user.emailVerified){
 stage="verification"
 await a.sendEmailVerification(credential.user);await a.signOut(auth)
 login(false,'Check your inbox and verify your email, then sign in.');return
 }
 stage="register"
 await connect(credential.user)
 form.reset()
 }catch(err){
 stopSync?.();session=null;data=null;main.innerHTML='';document.body.classList.add('locked')
 if(cloud)await cloud.a.signOut(cloud.auth).catch(()=>{})
 $('#feedback').textContent=authProblem(err,stage)
 }finally{busy=false;submit.disabled=false;$('#switchAuth').disabled=false;if(submit.textContent==='Please wait…')submit.textContent=label}
 }
}
async function connect(user){
 const {f,store}=cloud,ref=f.doc(store,'register','main')
 const [meta,people,tickets]=await Promise.all([f.getDocFromServer(ref),...['members','sales'].map(k=>f.getDocsFromServer(f.collection(store,k)))])
 const fresh=seed()
 if(meta.exists())Object.assign(fresh,meta.data())
 fresh.members=people.docs.map(d=>d.data())
 fresh.sales=tickets.docs.map(d=>d.data()).sort((a,b)=>a.id-b.id)
 check(fresh.sales.length===(fresh.saleCount||0),'Register changed. Sign in again.')
 data=fresh;session=user;stale=false;reset();tab=0;modal.close();render();document.body.classList.remove('locked')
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
 check(session,'Sign in first.');await commitCloud(next)
 data=next
 }finally{busy=false}
}
function boot(){login()}