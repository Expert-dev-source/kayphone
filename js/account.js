// ===== KAY ID ACCOUNTS =====
(function () {
  let mode='signin',busy=false;
  let checking=true;
  const ownedInert=new Set();
  function el(id){return document.getElementById(id);}
  function setError(value,info){const box=el('accountError');box.textContent=value||'';box.classList.toggle('info',!!info);}
  const kayIdHintDefault='3–24 characters. .kay is added automatically.';
  function kayIdProblem(value){const id=String(value||'').trim().toLowerCase().replace(/\.kay$/,'');if(!id)return 'Enter your Kay ID.';if(id.length<3)return 'Kay ID needs at least 3 characters.';if(id.length>24)return 'Kay ID can be at most 24 characters.';if(!/^[a-z0-9][a-z0-9_-]*$/.test(id))return 'Start with a letter or number, then use letters, numbers, underscore or hyphen.';return '';}
  function showKayIdProblem(){const input=el('kayIdInput'),hint=el('kayIdHint'),problem=input.value.trim()?kayIdProblem(input.value):'';hint.textContent=problem||kayIdHintDefault;hint.classList.toggle('invalid',!!problem);input.setAttribute('aria-invalid',problem?'true':'false');return problem;}
  function showGate(){const gate=el('accountGate');gate.classList.add('open');gate.setAttribute('aria-hidden','false');document.body.dataset.kayAccount='blocked';for(const child of gate.parentElement.children)if(child!==gate&&child.tagName!=='SCRIPT'&&!child.inert){child.inert=true;ownedInert.add(child);}}
  function hideGate(){window.KaySession?.sync();window.KaySession?.poll();const gate=el('accountGate');gate.classList.remove('open');gate.setAttribute('aria-hidden','true');document.body.dataset.kayAccount='ready';for(const child of ownedInert)child.inert=false;ownedInert.clear();}
  window.requireKayAccount=function(){if(!checking&&Supa.canEnter())return true;showGate();window.KaySession?.sync();if(!checking&&typeof closeAllApps==='function'){closeAllApps();closeAssistant();State.currentApp=null;State.openApps=[];}return false;};
  function renderMode(){
    const complete=mode==='complete',create=mode==='create',handle=mode==='signin',recover=mode==='recover',code=mode==='code';
    el('accountHeading').textContent=complete?'Finish your Kay ID':create?'Create your Kay ID':handle?'Sign in with Kay ID':recover?'Reset your password':code?'Save your recovery code':'Sign in with email';
    el('accountSubheading').textContent=complete?'Choose your unique public identity.':create?'Choose your public .kay identity and a password. You will get a recovery code to save.':handle?'Enter your Kay ID and password.':recover?'Enter your Kay ID, your recovery code and a new password. No email needed.':code?'This code is the only way back in if you forget your password.':'Use your registered email and password.';
    el('kayIdentityFields').hidden=!(complete||create||handle||recover);
    el('kayRecoveryFields').hidden=!recover;
    el('kayCodeBlock').hidden=!code||!el('kayCodeValue').textContent;
    el('kayIdInput').required=complete||create||handle||recover;
    el('kayEmailFields').hidden=!(create||mode==='email');
    el('kayCredentialsFields').hidden=complete||code;
    el('kayEmailInput').required=create||mode==='email';el('kayEmailInput').disabled=!(create||mode==='email');el('kayIdInput').disabled=!(complete||create||handle||recover);el('kayPasswordInput').disabled=complete||code;
    el('kayRecoveryInput').required=recover;el('kayRecoveryInput').disabled=!recover;
    el('kayPasswordInput').required=!(complete||code);
    el('kayPasswordLabel').textContent=recover?'New password':'Password';
    el('kayPasswordInput').autocomplete=create||recover?'new-password':'current-password';
    el('kayPasswordInput').placeholder=create||recover?'At least 8 characters':'Your password';
    el('accountSubmit').textContent=complete?'Save Kay ID':create?'Create Kay ID':recover?'Reset password':code?(el('kayCodeValue').textContent?'I saved my recovery code':'Continue'):'Sign In';
    el('accountModeToggle').hidden=code;
    el('accountModeToggle').textContent=complete?'Sign out':create||recover?'Already have an account? Sign in':'Create a Kay ID';
    el('accountEmailToggle').hidden=complete||create||recover||code;el('accountEmailToggle').textContent=handle?'Sign in with email instead':'Sign in with Kay ID instead';
    el('accountForgot').hidden=!(handle||mode==='email');
    setError('');
  }
  async function showIssuedCode(){
    const issued=await Supa.issueRecoveryCode();
    el('kayCodeValue').textContent=issued.code||'';
    mode='code';renderMode();
    if(!issued.code)setError('Your account is ready, but a recovery code could not be created yet. You can create one later in Settings.',true);
  }
  function initAccountUI(){
    const form=el('accountForm');if(form.dataset.bound)return;form.dataset.bound='true';
    const id=el('kayIdInput');
    id.addEventListener('input',()=>{if(id.value.toLowerCase().endsWith('.kay'))id.value=id.value.slice(0,-4);showKayIdProblem();});
    el('kayPasswordToggle').onclick=()=>{const field=el('kayPasswordInput'),show=field.type==='password';field.type=show?'text':'password';el('kayPasswordToggle').textContent=show?'Hide':'Show';el('kayPasswordToggle').setAttribute('aria-label',show?'Hide password':'Show password');el('kayPasswordToggle').setAttribute('aria-pressed',show?'true':'false');field.focus();};
    el('accountForgot').onclick=()=>{if(!busy&&!checking){mode='recover';renderMode();(id.value.trim()?el('kayRecoveryInput'):id).focus();}};
    el('kayCodeCopy').onclick=async()=>{try{await navigator.clipboard.writeText(el('kayCodeValue').textContent);el('kayCodeCopy').textContent='Copied';}catch{setError('Copy failed. Write the code down instead.');}};
    id.addEventListener('blur',()=>{id.value=id.value.trim().toLowerCase().replace(/\.kay$/,'');});
    el('accountModeToggle').onclick=async()=>{if(busy||checking)return;if(mode==='complete'){await Supa.signOutKay();mode='signin';}else mode=mode==='create'||mode==='recover'?'signin':'create';renderMode();};
    el('accountEmailToggle').onclick=()=>{if(!busy&&!checking){mode=mode==='email'?'signin':'email';renderMode();}};
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(busy||checking||!Supa.isConfigured)return;
      if(['signin','create','complete','recover'].includes(mode)){const problem=kayIdProblem(id.value);showKayIdProblem();if(problem){setError(problem);id.focus();return;}}
      busy=true;const submit=el('accountSubmit');submit.disabled=true;submit.textContent='Please wait…';setError('');
      try{
        if(mode==='complete'){await Supa.completeKayProfile(id.value);await showIssuedCode();return;}
        if(mode==='code'){el('kayCodeValue').textContent='';hideGate();if(typeof renderHome==='function')renderHome();return;}
        if(mode==='recover'){const reset=await Supa.resetWithRecoveryCode(id.value,el('kayRecoveryInput').value,el('kayPasswordInput').value);if(reset.error)throw reset.error;el('kayRecoveryInput').value='';el('kayPasswordInput').value='';mode='signin';renderMode();setError('Password updated. Sign in, then create a new recovery code in Settings. Your old code no longer works.',true);return;}
        const email=el('kayEmailInput').value,password=el('kayPasswordInput').value;
        const result=mode==='create'?await Supa.signUpKay(id.value,password,email):await Supa.signInKay(mode==='signin'?id.value:email,password);
        if(result.error)throw result.error;
        el('kayPasswordInput').value='';
        if(result.needsConfirmation){mode='email';renderMode();setError('Password-only signup is not enabled on the authentication server. Contact the KayPhone administrator.');return;}
        if(result.needsProfile){mode='complete';renderMode();setError(result.profileError||'Choose your Kay ID.');return;}
        if(mode==='create'){await showIssuedCode();return;}
        hideGate();if(typeof renderHome==='function')renderHome();
      }catch(error){const message=error.message||'Request failed.';setError(/fetch|network|load failed/i.test(message)?'Could not reach Kay ID. Check your connection and retry.':message);}
      finally{busy=false;submit.disabled=false;submit.textContent=mode==='complete'?'Save Kay ID':mode==='create'?'Create Kay ID':mode==='recover'?'Reset password':mode==='code'?(el('kayCodeValue').textContent?'I saved my recovery code':'Continue'):'Sign In';}
    });
  }
  function checkSession(){
    checking=false;initAccountUI();el('accountSubmit').disabled=false;
    if(!Supa.requiresAccount){hideGate();return;}
    if(!Supa.isConfigured){showGate();renderMode();el('accountSubmit').disabled=true;el('accountModeToggle').disabled=true;el('accountEmailToggle').disabled=true;el('accountForgot').disabled=true;setError('Kay ID service is temporarily unavailable. Please reload or contact support.');return;}
    if(Supa.getUser()&&Supa.hasKayProfile()){hideGate();return;}
    mode=Supa.getUser()?'complete':'signin';renderMode();showGate();
  }

  window.openKayAccountSettings = async function () {
    if(!window.requireKayAccount())return;
    if(!Supa.isConfigured){openSubPage('Kay ID','<div class="utility-note">Account services are unavailable in local development mode.</div>','Settings');return;}
    const account = await Supa.getAccount();
    const kayId = account && account.kay_id ? account.kay_id : 'Kay ID not set';
    const recovery = account && account.recovery_email ? account.recovery_email : 'Not added';
    const codeStatus = await Supa.recoveryCodeStatus().catch(()=>({error:new Error('unavailable')}));
    const codeText = codeStatus.error ? 'Recovery codes are not set up yet.' : codeStatus.hasCode ? 'Set' + (codeStatus.createdAt ? ' on ' + new Date(codeStatus.createdAt).toLocaleDateString() : '') + '. Only its hash is stored.' : 'Not set. Without one, a forgotten password cannot be reset.';
    const avatarUrl = account && account.avatar_path ? await Supa.social.mediaUrl(account.avatar_path) : null;
    const avatarBlock = '<div style="margin-top:14px;padding:14px;background:rgba(255,255,255,.06);border-radius:14px;"><div style="color:#fff;font-weight:600;">Your photo</div>' + (avatarUrl ? '<img src="' + escapeHtml(avatarUrl) + '" alt="Your Kay photo" style="width:72px;height:72px;border-radius:50%;object-fit:cover;margin:10px 0;">' : '<div style="color:var(--ios-text-secondary);font-size:12px;margin:5px 0;">No photo yet. Add one and it shows on your posts on every device.</div>') + '<label style="display:block;margin-top:8px;padding:12px;border-radius:12px;background:rgba(255,255,255,.08);color:#fff;text-align:center;font-weight:600;cursor:pointer;">Add your image<input type="file" accept="image/*" data-kayavatar hidden></label><div data-kayavatar-status style="color:var(--ios-text-secondary);font-size:12px;margin-top:8px;"></div></div>';
    const codeButton = codeStatus.error ? '' : '<div style="margin-top:10px;padding:12px;border-radius:12px;background:rgba(255,255,255,.08);color:#fff;text-align:center;font-weight:600;cursor:pointer;" data-kayrecovery="' + (codeStatus.hasCode ? 'regenerate' : 'generate') + '">' + (codeStatus.hasCode ? 'Regenerate recovery code' : 'Generate recovery code') + '</div>';
    openSubPage('Kay ID', '<div style="padding:16px;"><div style="text-align:center;padding:18px 0 22px;"><div class="account-logo" style="margin:0 auto 12px;">K</div><div style="font-size:20px;font-weight:700;color:#fff;">' + escapeHtml(kayId) + '</div><div style="font-size:12px;color:var(--ios-text-secondary);margin-top:5px;">Your Kay identity</div></div><div style="background:rgba(255,255,255,.06);border-radius:14px;overflow:hidden;"><div style="display:flex;justify-content:space-between;padding:14px;border-bottom:1px solid rgba(255,255,255,.06);"><span style="color:#fff;">Private sign-in email</span><span style="color:var(--ios-text-secondary);font-size:13px;">' + escapeHtml(recovery) + '</span></div><div style="display:flex;justify-content:space-between;padding:14px;"><span style="color:#fff;">Session</span><span style="color:var(--ios-green);font-size:13px;">This device</span></div></div><div style="margin-top:14px;padding:14px;background:rgba(255,255,255,.06);border-radius:14px;color:var(--ios-text-secondary);font-size:12px;line-height:1.5;">Your password is stored only as a hash. An email address is a private login identifier, not proof of email ownership.</div>'+avatarBlock+'<div id="kayRecoveryBox" style="margin-top:14px;padding:14px;background:rgba(255,255,255,.06);border-radius:14px;"><div style="color:#fff;font-weight:600;">Recovery code</div><div style="color:var(--ios-text-secondary);font-size:12px;line-height:1.5;margin-top:5px;">' + escapeHtml(codeText) + '</div>' + codeButton + '</div><div style="margin-top:14px;padding:14px;border-radius:14px;background:rgba(255,69,58,.12);color:var(--ios-red);text-align:center;font-weight:600;cursor:pointer;" data-kaylogout="true">Sign Out on This Device</div><div style="margin-top:10px;padding:14px;border-radius:14px;background:rgba(255,69,58,.08);color:var(--ios-red);text-align:center;font-weight:600;cursor:pointer;" data-kayreset="true">Erase Local Device Data</div></div>', 'Settings');
  };

  document.addEventListener('change', async function (event) {
    const picker=event.target.closest('[data-kayavatar]');
    if(!picker||!picker.files[0])return;
    const status=document.querySelector('[data-kayavatar-status]');
    if(status)status.textContent='Adding your photo…';
    const result=await Supa.social.setAvatar(picker.files[0]);
    if(result.error){if(status)status.textContent=result.error.message;return;}
    if(status)status.textContent='Photo saved. It now shows on your posts.';
    setTimeout(()=>window.openKayAccountSettings(),600);
  });
  document.addEventListener('click', async function (event) {
    const recoveryButton=event.target.closest('[data-kayrecovery]');
    if (recoveryButton) {
      if (recoveryButton.dataset.kayrecovery==='regenerate'&&!confirm('Generate a new recovery code? Your old code will stop working.')) return;
      recoveryButton.textContent='Please wait…';
      const issued=await Supa.issueRecoveryCode();
      const box=el('kayRecoveryBox');
      if(!box)return;
      if(issued.error){box.innerHTML='<div style="color:#fff;font-weight:600;">Recovery code</div><div style="color:var(--ios-text-secondary);font-size:12px;line-height:1.5;margin-top:5px;">'+escapeHtml(issued.error.message)+'</div>';return;}
      box.innerHTML='<div style="color:#fff;font-weight:600;">Save your recovery code</div><div style="margin:12px 0;padding:14px;border:1px dashed var(--kay-acid);border-radius:12px;color:#fff;font-size:18px;font-weight:800;letter-spacing:2px;text-align:center;user-select:all;">'+escapeHtml(issued.code)+'</div><div style="color:var(--ios-text-secondary);font-size:12px;line-height:1.5;">It will not be shown again. Anyone with it can reset your password.</div><div style="margin-top:10px;padding:12px;border-radius:12px;background:rgba(255,255,255,.08);color:#fff;text-align:center;font-weight:600;cursor:pointer;" data-kaycopy="'+escapeHtml(issued.code)+'">Copy recovery code</div>';
      return;
    }
    const copyButton=event.target.closest('[data-kaycopy]');
    if (copyButton) {
      try{await navigator.clipboard.writeText(copyButton.dataset.kaycopy);copyButton.textContent='Copied';}catch{copyButton.textContent='Copy failed. Write it down.';}
      return;
    }
    if (event.target.closest('[data-kaylogout]')) {
      if (!confirm('Sign out of this KayPhone device? Your cloud account stays safe.')) return;
      try{await Supa.signOutKay();}catch(e){showToast('!','Could not reach the server; clearing local session.');}
      for(const key of Object.keys(localStorage))if(/^(kay|sb-)/i.test(key)&&!/^kay_sync_/i.test(key))localStorage.removeItem(key);
      location.reload();
    }
    if (event.target.closest('[data-kayreset]')) {
      if (!confirm('Erase local KayPhone data and sign out? Cloud data will remain in your Kay account.')) return;
      try{await Supa.signOutKay();}catch(e){showToast('!','Could not reach the server; clearing local session.');}
      for(const key of Object.keys(localStorage))if(/^(kay|sb-)/i.test(key)&&!/^kay_sync_/i.test(key))localStorage.removeItem(key);
      try { await KayMusic.erase(); } catch(e){alert('Music storage could not be erased. Close other KayPhone tabs and clear browser site data.');}
      try { indexedDB.deleteDatabase('KayPhoneApps'); } catch (e) {}
      location.reload();
    }
  });

  if(typeof Supa!=='undefined'){if(Supa.requiresAccount)showGate();Supa.onReady(checkSession);}else showGate();
  window.addEventListener('storage',e=>{if(e.key&&e.key.startsWith('sb-')&&!e.newValue&&Supa.requiresAccount)location.reload();});
})();
