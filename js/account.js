// ===== KAY ID ACCOUNTS =====
(function () {
  let mode='signin',busy=false;
  function el(id){return document.getElementById(id);}
  function setError(value){el('accountError').textContent=value||'';}
  function showGate(){el('accountGate').classList.add('open');}
  function hideGate(){el('accountGate').classList.remove('open');}
  function renderMode(){
    const complete=mode==='complete',create=mode==='create';
    el('accountHeading').textContent=complete?'Finish your Kay ID':create?'Create your Kay ID':'Sign in to KayPhone';
    el('accountSubheading').textContent=complete?'Choose your unique public identity.':create?'Choose a public .kay identity and verify your private email.':'Use your registered email and password.';
    el('kayIdentityFields').hidden=!(complete||create);
    el('kayIdInput').required=complete||create;
    el('kayCredentialsFields').hidden=complete;
    el('kayEmailInput').required=!complete;
    el('kayPasswordInput').required=!complete;
    el('kayPasswordInput').autocomplete=create?'new-password':'current-password';
    el('accountSubmit').textContent=complete?'Save Kay ID':create?'Create Kay ID':'Sign In';
    el('accountModeToggle').textContent=complete?'Sign out':create?'Already have an account? Sign in':'Create a Kay ID';
    setError('');
  }
  function initAccountUI(){
    const form=el('accountForm');if(form.dataset.bound)return;form.dataset.bound='true';
    const id=el('kayIdInput');
    id.addEventListener('input',()=>{if(id.value.toLowerCase().endsWith('.kay'))id.value=id.value.slice(0,-4);});
    id.addEventListener('blur',()=>{id.value=id.value.trim().toLowerCase().replace(/\.kay$/,'');});
    el('accountModeToggle').onclick=async()=>{if(busy)return;if(mode==='complete'){await Supa.signOutKay();mode='signin';}else mode=mode==='create'?'signin':'create';renderMode();};
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(busy)return;busy=true;const submit=el('accountSubmit');submit.disabled=true;submit.textContent='Please wait…';setError('');
      try{
        if(mode==='complete'){await Supa.completeKayProfile(id.value);hideGate();if(typeof renderHome==='function')renderHome();return;}
        const email=el('kayEmailInput').value,password=el('kayPasswordInput').value;
        const result=mode==='create'?await Supa.signUpKay(id.value,password,email):await Supa.signInKay(email,password);
        if(result.error)throw result.error;
        el('kayPasswordInput').value='';
        if(result.needsConfirmation){mode='signin';renderMode();setError('Check your email for a verification link, then sign in.');return;}
        if(result.needsProfile){mode='complete';renderMode();setError(result.profileError||'Choose your Kay ID.');return;}
        hideGate();if(typeof renderHome==='function')renderHome();
      }catch(error){const message=error.message||'Request failed.';setError(/fetch|network|load failed/i.test(message)?'Could not reach Kay ID. Check your connection and retry.':message);}
      finally{busy=false;submit.disabled=false;submit.textContent=mode==='complete'?'Save Kay ID':mode==='create'?'Create Kay ID':'Sign In';}
    });
  }
  function checkSession(){
    if(!Supa.isConfigured){hideGate();return;}
    initAccountUI();
    if(Supa.getUser()&&Supa.hasKayProfile()){hideGate();return;}
    mode=Supa.getUser()?'complete':'signin';renderMode();showGate();
  }

  window.openKayAccountSettings = async function () {
    if (!Supa.isConfigured) {
      openSubPage('Kay ID', '<div style="padding:22px;color:var(--ios-text-secondary);text-align:center;">Connect Supabase in <b>js/config.js</b> to enable real Kay ID accounts.</div>', 'Settings');
      return;
    }
    const account = await Supa.getAccount();
    const kayId = account && account.kay_id ? account.kay_id : 'Kay ID not set';
    const recovery = account && account.recovery_email ? account.recovery_email : 'Not added';
    openSubPage('Kay ID', '<div style="padding:16px;"><div style="text-align:center;padding:18px 0 22px;"><div class="account-logo" style="margin:0 auto 12px;">K</div><div style="font-size:20px;font-weight:700;color:#fff;">' + escapeHtml(kayId) + '</div><div style="font-size:12px;color:var(--ios-text-secondary);margin-top:5px;">Your Kay identity</div></div><div style="background:rgba(255,255,255,.06);border-radius:14px;overflow:hidden;"><div style="display:flex;justify-content:space-between;padding:14px;border-bottom:1px solid rgba(255,255,255,.06);"><span style="color:#fff;">Private sign-in email</span><span style="color:var(--ios-text-secondary);font-size:13px;">' + escapeHtml(recovery) + '</span></div><div style="display:flex;justify-content:space-between;padding:14px;"><span style="color:#fff;">Session</span><span style="color:var(--ios-green);font-size:13px;">This device</span></div></div><div style="margin-top:14px;padding:14px;background:rgba(255,255,255,.06);border-radius:14px;color:var(--ios-text-secondary);font-size:12px;line-height:1.5;">Your password is managed by Supabase Auth and is never stored in KayPhone.</div><div style="margin-top:14px;padding:14px;border-radius:14px;background:rgba(255,69,58,.12);color:var(--ios-red);text-align:center;font-weight:600;cursor:pointer;" data-kaylogout="true">Sign Out on This Device</div><div style="margin-top:10px;padding:14px;border-radius:14px;background:rgba(255,69,58,.08);color:var(--ios-red);text-align:center;font-weight:600;cursor:pointer;" data-kayreset="true">Erase Local Device Data</div></div>', 'Settings');
  };

  document.addEventListener('click', async function (event) {
    if (event.target.closest('[data-kaylogout]')) {
      if (!confirm('Sign out of this KayPhone device? Your cloud account stays safe.')) return;
      await Supa.signOutKay();
      localStorage.clear();
      location.reload();
    }
    if (event.target.closest('[data-kayreset]')) {
      if (!confirm('Erase local KayPhone data and sign out? Cloud data will remain in your Kay account.')) return;
      await Supa.signOutKay();
      localStorage.clear();
      try { indexedDB.deleteDatabase('KayPhoneApps'); } catch (e) {}
      location.reload();
    }
  });

  if (typeof Supa !== 'undefined') Supa.onReady(checkSession);
})();
