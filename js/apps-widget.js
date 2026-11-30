// WidgetFlow is an independent web app. Open its first-party origin for authentication.
Apps.widgetflow={
 open:function(){
  return appViewOpen('widgetflow','WidgetFlow','<div class="utility-shell kay-cloud-shell widgetflow-launch"><header class="utility-card kay-cloud-hero"><small>WORKSPACE / WEB APP</small><h2>WidgetFlow</h2><span>Build, customize and manage website widgets.</span></header><div class="utility-card"><b>Your widget workspace</b><span>Use the official WidgetFlow website to sign in, manage widgets and view submissions. Your WidgetFlow account stays separate from Kay ID.</span><a class="kay-web-launch" href="https://widgetflow.co/" target="_blank" rel="noopener noreferrer">Open WidgetFlow ↗</a></div><div class="utility-note">Opens the real website in a separate browser context so login, cookies and checkout work without giving KayPhone access to your account.</div></div>');
 },
 close:function(){safeCloseView('widgetflow');}
};
