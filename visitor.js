(() => {
  // Anonymous, privacy-conscious aggregate analytics; no IP or personal profile data.
  const client=window.supabase?.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
  if(!client)return;
  const makeId=()=>window.crypto?.randomUUID?window.crypto.randomUUID():Array.from(window.crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
  let visitorId;
  try{visitorId=localStorage.getItem("jk_engine_visitor_id");if(!visitorId){visitorId=makeId();localStorage.setItem("jk_engine_visitor_id",visitorId);}}
  catch{try{visitorId=sessionStorage.getItem("jk_engine_visitor_id")||makeId();sessionStorage.setItem("jk_engine_visitor_id",visitorId);}catch{return;}}
  const path=(location.pathname||"/").slice(0,180);
  const referrer=(()=>{try{const host=document.referrer?new URL(document.referrer).hostname:"";return host&&host!==location.hostname?host.slice(0,120):"";}catch{return "";}})();
  const ua=navigator.userAgent||"";
  const device=/ipad|tablet/i.test(ua)?"Tablet":/mobile|android|iphone|ipod/i.test(ua)?"Mobile":"Desktop";
  const payload={visitor_id:visitorId,page_path:path,referrer_host:referrer||null,device_type:device};
  client.from("visitor_events").insert(payload).then(({error})=>{if(error)console.warn("Visitor event was not recorded.");});
  const heartbeat=()=>client.from("visitor_sessions").upsert({visitor_id:visitorId,page_path:path,referrer_host:referrer||null,device_type:device,last_seen:new Date().toISOString()},{onConflict:"visitor_id"}).then(({error})=>{if(error)console.warn("Visitor session was not updated.");});
  heartbeat();const timer=setInterval(heartbeat,60000);
  window.addEventListener("pagehide",()=>clearInterval(timer),{once:true});
})();