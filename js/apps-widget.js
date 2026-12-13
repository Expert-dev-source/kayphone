Apps.widgetflow={
 open:function(){
  const view=appViewOpen('widgetflow','Widgetflow','<div class="utility-shell kay-cloud-shell kay-widgetflow"><header class="utility-card kay-cloud-hero"><small>LEAD CAPTURE / LIVE</small><h2>Widgetflow, lead capture widgets for websites</h2><span>Turn website visitors into leads. Live demo below, running the real widget from widgetflow.co.</span><a class="kay-web-launch" href="https://widgetflow.co/" target="_blank" rel="noopener noreferrer">Open widgetflow.co ↗</a></header><section class="utility-card"><b>Live demo widget</b><span>Tap it. This is the real loader, not a picture.</span><div data-kay-widget-demo></div></section><section class="utility-card"><b>Try your own widget</b><span>Paste your Widgetflow embed snippet, or just the widget id. It renders here in a sandboxed frame.</span><label class="kay-field"><span>Embed snippet or widget id</span><textarea data-kay-widget-input rows="3" placeholder="Paste your embed snippet"></textarea></label><div class="kay-cloud-actions"><button type="button" data-kay-widget-render>Render widget</button><button type="button" data-kay-widget-copy>Copy demo snippet</button></div><p class="utility-note" role="status" data-kay-widget-status></p><div data-kay-widget-stage></div></section><div class="utility-note">Your Widgetflow account stays separate from Kay ID. Sign in at widgetflow.co to build widgets and view leads.</div></div>');
  const demo=view.querySelector('[data-kay-widget-demo]');
  demo.append(kayWidgetFrame('<p style="font-weight:700">Your website, with Widgetflow on it.</p><p>Visitors tap the widget and become leads.</p>'+kayWidgetEmbed('68e6e0489066'),'Widgetflow live demo'));
  const input=view.querySelector('[data-kay-widget-input]'),stage=view.querySelector('[data-kay-widget-stage]'),status=view.querySelector('[data-kay-widget-status]');
  view.querySelector('[data-kay-widget-render]').onclick=()=>{
   const raw=input.value.trim();
   if(!raw){status.textContent='Paste your embed snippet or widget id first.';return;}
   const idMatch=raw.match(/data-widget-id=["']?([a-zA-Z0-9_-]+)/);
   const bare=/^[a-zA-Z0-9_-]{6,64}$/.test(raw)?raw:'';
   const id=idMatch?idMatch[1]:bare;
   if(!id||(!/widgetflow\.co/.test(raw)&&!bare)){status.textContent='That does not look like a Widgetflow embed. Copy it from widgetflow.co and paste it whole.';return;}
   stage.replaceChildren(kayWidgetFrame('<p style="font-weight:700">Your widget, live.</p>'+kayWidgetEmbed(id),'Your Widgetflow widget'));
   status.textContent='Rendering widget '+id+' from widgetflow.co.';
  };
  view.querySelector('[data-kay-widget-copy]').onclick=async()=>{
   try{await navigator.clipboard.writeText('<script src="https://widgetflow.co/widget.min.js" data-widget-id="68e6e0489066" async><\/script>');status.textContent='Demo snippet copied. Paste it into any page, or into Kay Studio and run the preview.';}
   catch{status.textContent='Copy failed. Open widgetflow.co to get your own snippet.';}
  };
  return view;
 },
 close:function(){safeCloseView('widgetflow');}
};
