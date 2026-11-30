// ===== KAY ID ACCOUNTS =====
(function () {
  let mode='signin',busy=false;
  let checking=true;
  const ownedInert=new Set();
  function el(id){return document.getElementById(id);}
  function setError(value){el('accountError').textContent=value||'';}
  function showGate(){const gate=el('accountGate');gate.classList.add('open');gate.setAttribute('aria-hidden','false');document.body.dataset.kayAccount='blocked';for(const child of gate.parentElement.children)if(child!==gate&&child.tagName!=='SCRIPT'&&!child.inert){child.inert=true;ownedInert.add(child);}}
  function hideGate(){window.KaySession?.sync();window.KaySession?.poll();const gate=el('accountGate');gate.classList.remove('open');gate.setAttribute('aria-hidden','true');document.body.dataset.kayAccount='ready';for(const child of ownedInert)child.inert=false;ownedInert.clear();}
  window.requireKayAccount=function(){if(!checking&&Supa.canEnter())return true;showGate();window.KaySession?.sync();if(!checking&&typeof closeAllApps==='function'){closeAllApps();closeAssistant();State.currentApp=null;State.openApps=[];}return false;};
  function renderMode(){
    const complete=mode==='complete',create=mode==='create',handle=mode==='signin';
    el('accountHeading').textContent=complete?'Finish your Kay ID':create?'Create your Kay ID':handle?'Sign in with Kay ID':'Sign in with email';
    el('accountSubheading').textContent=complete?'Choose your unique public identity.':create?'Choose your public .kay identity and a password. No email link is needed when password-only signup is enabled.':handle?'Enter your Kay ID and password.':'Use your registered email and password.';
    el('kayIdentityFields').hidden=!(complete||create||handle);
    el('kayIdInput').required=complete||create||handle;
    el('kayEmailFields').hidden=!(create||mode==='email');
    el('kayCredentialsFields').hidden=complete;
    el('kayEmailInput').required=create||mode==='email';el('kayEmailInput').disabled=!(create||mode==='email');el('kayIdInput').disabled=!(complete||create||handle);el('kayPasswordInput').disabled=complete;
    el('kayPasswordInput').required=!complete;
    el('kayPasswordInput').autocomplete=create?'new-password':'current-password';
    el('accountSubmit').textContent=complete?'Save Kay ID':create?'Create Kay ID':'Sign In';
    el('accountModeToggle').textContent=complete?'Sign out':create?'Already have an account? Sign in':'Create a Kay ID';
    el('accountEmailToggle').hidden=complete||create;el('accountEmailToggle').textContent=handle?'Sign in with email instead':'Sign in with Kay ID instead';
    setError('');
  }
  function initAccountUI(){
    const form=el('accountForm');if(form.dataset.bound)return;form.dataset.bound='true';
    const id=el('kayIdInput');
    id.addEventListener('input',()=>{if(id.value.toLowerCase().endsWith('.kay'))id.value=id.value.slice(0,-4);});
    id.addEventListener('blur',()=>{id.value=id.value.trim().toLowerCase().replace(/\.kay$/,'');});
    el('accountModeToggle').onclick=async()=>{if(busy||checking)return;if(mode==='complete'){await Supa.signOutKay();mode='signin';}else mode=mode==='create'?'signin':'create';renderMode();};
    el('accountEmailToggle').onclick=()=>{if(!busy&&!checking){mode=mode==='email'?'signin':'email';renderMode();}};
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(busy||checking||!Supa.isConfigured)return;busy=true;const submit=el('accountSubmit');submit.disabled=true;submit.textContent='Please wait…';setError('');
      try{
        if(mode==='complete'){await Supa.completeKayProfile(id.value);hideGate();if(typeof renderHome==='function')renderHome();return;}
        const email=el('kayEmailInput').value,password=el('kayPasswordInput').value;
        const result=mode==='create'?await Supa.signUpKay(id.value,password,email):await Supa.signInKay(mode==='signin'?id.value:email,password);
        if(result.error)throw result.error;
        el('kayPasswordInput').value='';
        if(result.needsConfirmation){mode='email';renderMode();setError('Password-only signup is not enabled on the authentication server. Contact the KayPhone administrator.');return;}
        if(result.needsProfile){mode='complete';renderMode();setError(result.profileError||'Choose your Kay ID.');return;}
        hideGate();if(typeof renderHome==='function')renderHome();
      }catch(error){const message=error.message||'Request failed.';setError(/fetch|network|load failed/i.test(message)?'Could not reach Kay ID. Check your connection and retry.':message);}
      finally{busy=false;submit.disabled=false;submit.textContent=mode==='complete'?'Save Kay ID':mode==='create'?'Create Kay ID':'Sign In';}
    });
  }
  function checkSession(){
    checking=false;initAccountUI();el('accountSubmit').disabled=false;
    if(!Supa.requiresAccount){hideGate();return;}
    if(!Supa.isConfigured){showGate();renderMode();el('accountSubmit').disabled=true;el('accountModeToggle').disabled=true;el('accountEmailToggle').disabled=true;setError('Kay ID service is temporarily unavailable. Please reload or contact support.');return;}
    if(Supa.getUser()&&Supa.hasKayProfile()){hideGate();return;}
    mode=Supa.getUser()?'complete':'signin';renderMode();showGate();
  }

  window.openKayAccountSettings = async function () {
    if(!window.requireKayAccount())return;
    if(!Supa.isConfigured){openSubPage('Kay ID','<div class="utility-note">Account services are unavailable in local development mode.</div>','Settings');return;}
    const account = await Supa.getAccount();
    const kayId = account && account.kay_id ? account.kay_id : 'Kay ID not set';
    const recovery = account && account.recovery_email ? account.recovery_email : 'Not added';
    openSubPage('Kay ID', '<div style="padding:16px;"><div style="text-align:center;padding:18px 0 22px;"><div class="account-logo" style="margin:0 auto 12px;">K</div><div style="font-size:20px;font-weight:700;color:#fff;">' + escapeHtml(kayId) + '</div><div style="font-size:12px;color:var(--ios-text-secondary);margin-top:5px;">Your Kay identity</div></div><div style="background:rgba(255,255,255,.06);border-radius:14px;overflow:hidden;"><div style="display:flex;justify-content:space-between;padding:14px;border-bottom:1px solid rgba(255,255,255,.06);"><span style="color:#fff;">Private sign-in email</span><span style="color:var(--ios-text-secondary);font-size:13px;">' + escapeHtml(recovery) + '</span></div><div style="display:flex;justify-content:space-between;padding:14px;"><span style="color:#fff;">Session</span><span style="color:var(--ios-green);font-size:13px;">This device</span></div></div><div style="margin-top:14px;padding:14px;background:rgba(255,255,255,.06);border-radius:14px;color:var(--ios-text-secondary);font-size:12px;line-height:1.5;">Your password is managed by Supabase Auth. An email address is a private login identifier, not proof of email ownership.</div><div style="margin-top:14px;padding:14px;border-radius:14px;background:rgba(255,69,58,.12);color:var(--ios-red);text-align:center;font-weight:600;cursor:pointer;" data-kaylogout="true">Sign Out on This Device</div><div style="margin-top:10px;padding:14px;border-radius:14px;background:rgba(255,69,58,.08);color:var(--ios-red);text-align:center;font-weight:600;cursor:pointer;" data-kayreset="true">Erase Local Device Data</div></div>', 'Settings');
  };

  document.addEventListener('click', async function (event) {
    if (event.target.closest('[data-kaylogout]')) {
      if (!confirm('Sign out of this KayPhone device? Your cloud account stays safe.')) return;
      try{await Supa.signOutKay();}catch(e){showToast('!','Could not reach the server; clearing local session.');}
      for(const key of Object.keys(localStorage))if(/^(kay|sb-)/i.test(key))localStorage.removeItem(key);
      location.reload();
    }
    if (event.target.closest('[data-kayreset]')) {
      if (!confirm('Erase local KayPhone data and sign out? Cloud data will remain in your Kay account.')) return;
      try{await Supa.signOutKay();}catch(e){showToast('!','Could not reach the server; clearing local session.');}
      for(const key of Object.keys(localStorage))if(/^(kay|sb-)/i.test(key))localStorage.removeItem(key);
      try { await KayMusic.erase(); } catch(e){alert('Music storage could not be erased. Close other KayPhone tabs and clear browser site data.');}
      try { indexedDB.deleteDatabase('KayPhoneApps'); } catch (e) {}
      location.reload();
    }
  });

  if(typeof Supa!=='undefined'){if(Supa.requiresAccount)showGate();Supa.onReady(checkSession);}else showGate();
  window.addEventListener('storage',e=>{if(e.key&&e.key.startsWith('sb-')&&!e.newValue&&Supa.requiresAccount)location.reload();});
})();
