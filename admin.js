(() => {
 const $=s=>document.querySelector(s), client=window.supabase?.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
 const msg=t=>{$("#message").textContent=t;$("#message").classList.remove("hidden");};
 if(!client){msg("Supabase config লোড হয়নি।");return;}
 let admin=false;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 async function check(){const {data:{user}}=await client.auth.getUser();if(!user){show(false);return;}const {data,error}=await client.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();if(error||!data){await client.auth.signOut();show(false);msg("এই অ্যাকাউন্টটি Admin হিসেবে অনুমোদিত নয়।");return;}admin=true;show(true);await Promise.all([posts(),gallery(),settings(),analytics(),feedback()]);}
 function show(on){$("#loginPanel").classList.toggle("hidden",on);$("#dashboard").classList.toggle("hidden",!on);$("#logout").classList.toggle("hidden",!on);}
 $("#loginForm").addEventListener("submit",async e=>{e.preventDefault();const {error}=await client.auth.signInWithPassword({email:$("#email").value,password:$("#password").value});if(error){msg("Login হয়নি: "+error.message);return;}await check();});
 $("#logout").addEventListener("click",async()=>{await client.auth.signOut();admin=false;show(false);});
 const number=v=>Number(v||0).toLocaleString("en-US");
 const pageLabel=p=>({"/":"হোম পেজ","/index.html":"হোম পেজ","/health.html":"স্বাস্থ্য জ্ঞান"}[p]||p||"অজানা পেজ");
 function renderTrend(daily){
  const host=$("#visitorChart");if(!daily.length){host.innerHTML='<div class="analytics-empty">এখনো কোনো ভিজিট ডেটা নেই।</div>';return;}
  const w=680,h=210,left=38,right=12,top=14,bottom=28,plotW=w-left-right,plotH=h-top-bottom;
  const vals=daily.map(x=>Number(x.visitors||0)),max=Math.max(1,...vals),step=vals.length>1?plotW/(vals.length-1):0;
  const pts=vals.map((v,i)=>({x:left+i*step,y:top+plotH-(v/max)*plotH,v}));
  const path=pts.map((p,i)=>(i?"L":"M")+p.x.toFixed(1)+" "+p.y.toFixed(1)).join(" ");
  const area=path+" L "+pts[pts.length-1].x+" "+(top+plotH)+" L "+pts[0].x+" "+(top+plotH)+" Z";
  const grid=[0,.5,1].map(t=>{const y=top+plotH*(1-t);return '<line class="grid-line" x1="'+left+'" y1="'+y+'" x2="'+(w-right)+'" y2="'+y+'"/><text class="axis-label" x="3" y="'+(y+3)+'">'+Math.round(max*t)+'</text>';}).join("");
  const dots=pts.map(p=>'<circle class="trend-dot" cx="'+p.x+'" cy="'+p.y+'" r="4"><title>'+number(p.v)+' visitors</title></circle>').join("");
  const labels=daily.map((x,i)=>{if(daily.length>14&&i%Math.ceil(daily.length/7)!==0&&i!==daily.length-1)return "";const d=new Date(x.day+"T00:00:00");return '<text class="axis-label" text-anchor="middle" x="'+(left+i*step)+'" y="'+(h-5)+'">'+d.toLocaleDateString("bn-BD",{day:"numeric",month:"short"})+'</text>';}).join("");
  host.innerHTML='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="দৈনিক ভিজিটর চার্ট"><defs><linearGradient id="visitorArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#2874df" stop-opacity=".25"/><stop offset="100%" stop-color="#2874df" stop-opacity="0"/></linearGradient></defs>'+grid+'<path class="trend-area" d="'+area+'"/><path class="trend-line" d="'+path+'"/>'+dots+labels+'</svg>';
 }
 function renderSources(items){
  const host=$("#trafficSources");if(!items.length){host.innerHTML='<div class="analytics-empty">এখনো কোনো source data নেই।</div>';return;}
  const max=Math.max(1,...items.map(x=>Number(x.visitors||0)));
  host.innerHTML=items.map(x=>'<div class="source-row"><span class="source-name" title="'+esc(x.source)+'">'+esc(x.source)+'</span><div class="source-track"><div class="source-fill" style="width:'+Math.max(2,Number(x.visitors||0)/max*100)+'%"></div></div><b class="source-count">'+number(x.visitors)+'</b></div>').join("");
 }
 function renderDevices(items){
  const host=$("#deviceLegend"),total=items.reduce((s,x)=>s+Number(x.visitors||0),0),palette=["#2874df","#19b88a","#f2b84b","#8b72dc"];
  $("#deviceTotal").textContent=number(total);
  let cursor=0;const stops=items.map((x,i)=>{const pct=total?Number(x.visitors||0)/total*100:0,a=cursor;cursor+=pct;return palette[i%palette.length]+" "+a.toFixed(1)+"% "+cursor.toFixed(1)+"%";});
  $("#deviceDonut").style.background=total?"conic-gradient("+stops.join(",")+")":"#e8eef7";
  host.innerHTML=items.length?items.map((x,i)=>'<div class="device-legend-row"><i class="device-dot" style="background:'+palette[i%palette.length]+'"></i><span>'+esc(x.device)+'</span><b>'+number(x.visitors)+'</b></div>').join(""):'<span class="muted">কোনো ডেটা নেই</span>';
 }
 async function analytics(){
  const errorBox=$("#analyticsError");errorBox.classList.add("hidden");
  const days=Number($("#analyticsPeriod").value||7);
  const {data,error}=await client.rpc("admin_visitor_analytics",{p_days:days});
  if(error){errorBox.textContent="নতুন Professional Analytics SQL চালানো হয়নি বা RPC-তে সমস্যা হয়েছে। visitor-analytics-pro.sql চালিয়ে আবার Refresh করুন।";errorBox.classList.remove("hidden");return;}
  $("#totalVisitors").textContent=number(data.total_visitors);$("#totalPageViews").textContent=number(data.total_page_views);$("#todayVisitors").textContent=number(data.today_visitors);$("#todayPageViews").textContent=number(data.today_page_views);$("#onlineVisitors").textContent=number(data.online_visitors);
  $("#trendPeriod").textContent="LAST "+days+" DAYS";renderTrend(Array.isArray(data.daily)?data.daily:[]);
  renderSources(Array.isArray(data.sources)?data.sources:[]);
  renderDevices(Array.isArray(data.devices)?data.devices:[]);
  const pages=Array.isArray(data.pages)?data.pages:[];
  $("#popularPages").innerHTML=pages.length?pages.map(p=>'<div class="analytics-page-row"><strong>'+esc(pageLabel(p.page))+'</strong><span>'+number(p.views)+' views</span></div>').join(""):'<div class="analytics-empty">এখনো কোনো পেজ ভিউ নেই।</div>';
  const activity=Array.isArray(data.recent_activity)?data.recent_activity:[];
  $("#recentActivity").innerHTML=activity.length?activity.map(a=>'<tr><td>'+esc(pageLabel(a.page))+'</td><td>'+esc(a.source||"Direct")+'</td><td>'+esc(a.device||"Unknown")+'</td><td>'+new Date(a.visited_at).toLocaleString("bn-BD",{dateStyle:"short",timeStyle:"short"})+'</td></tr>').join(""):'<tr><td colspan="4" class="analytics-empty">এখনো কোনো activity নেই।</td></tr>';
  $("#analyticsUpdated").textContent="সর্বশেষ আপডেট: "+new Date().toLocaleTimeString("bn-BD");
 }
 $("#refreshAnalytics").addEventListener("click",analytics);$("#analyticsPeriod").addEventListener("change",analytics);

 async function feedback(){
  const host=$("#feedbackList");if(!host)return;
  const {data,error}=await client.from("visitor_feedback").select("id,rating,message,created_at").order("created_at",{ascending:false}).limit(100);
  if(error){host.innerHTML='<div class="analytics-empty">Feedback লোড হয়নি। Supabase SQL চালানো হয়েছে কি না দেখুন।</div>';return;}
  const rows=data||[];
  $("#feedbackCount").textContent=number(rows.length);
  $("#feedbackAverage").textContent=rows.length?(rows.reduce((s,x)=>s+Number(x.rating),0)/rows.length).toFixed(1)+" ★":"—";
  host.innerHTML=rows.length?rows.map(x=>'<article class="post-row" style="align-items:flex-start"><div style="min-width:0;flex:1"><div style="color:#e9a52b;font-size:19px;letter-spacing:2px">'+("★".repeat(x.rating))+("☆".repeat(5-x.rating))+'</div><p style="margin:7px 0;white-space:pre-wrap;overflow-wrap:anywhere">'+esc(x.message)+'</p><small>'+new Date(x.created_at).toLocaleString("bn-BD",{dateStyle:"medium",timeStyle:"short"})+'</small></div><button class="btn danger" type="button" data-feedback-delete="'+x.id+'">Delete</button></article>').join(""):'<div class="analytics-empty">এখনো কোনো Feedback জমা পড়েনি।</div>';
 }
 $("#refreshFeedback")?.addEventListener("click",feedback);
 $("#feedbackList")?.addEventListener("click",async e=>{
  const id=e.target.dataset.feedbackDelete;if(!id)return;
  if(!confirm("এই Feedback মুছে ফেলবেন?"))return;
  const {error}=await client.from("visitor_feedback").delete().eq("id",id);
  if(error)msg("Feedback মুছতে সমস্যা হয়েছে: "+error.message);else{msg("Feedback মুছে ফেলা হয়েছে।");await feedback();}
 });

 async function posts(){const {data,error}=await client.from("posts").select("*").order("created_at",{ascending:false});if(error){$("#postList").textContent="পোস্ট লোড হয়নি: "+error.message;return;}$("#postList").innerHTML=(data||[]).map(p=>'<div class="post-row"><span><b>'+esc(p.title)+'</b><br><small>'+(p.published?"Published":"Draft")+'</small></span><span class="admin-actions"><button class="btn outline" data-edit="'+p.id+'">Edit</button><button class="btn danger" data-delete="'+p.id+'">Delete</button></span></div>').join("")||"এখনো কোনো পোস্ট নেই।";}
 $("#postList").addEventListener("click",async e=>{const id=e.target.dataset.edit||e.target.dataset.delete;if(!id)return;if(e.target.dataset.delete){if(!confirm("এই পোস্টটি মুছে ফেলবেন?"))return;const {error}=await client.from("posts").delete().eq("id",id);if(error)msg(error.message);else{msg("পোস্ট মুছে ফেলা হয়েছে।");posts();}return;}const {data,error}=await client.from("posts").select("*").eq("id",id).single();if(error){msg(error.message);return;}$("#postId").value=data.id;$("#title").value=data.title;$("#imageUrl").value=data.image_url||"";$("#excerpt").value=data.excerpt||"";$("#content").value=data.content||"";$("#published").checked=!!data.published;$("#formTitle").textContent="পোস্ট সম্পাদনা";window.scrollTo({top:0,behavior:"smooth"});});
 $("#postForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("#postId").value,p={title:$("#title").value.trim(),image_url:$("#imageUrl").value.trim()||null,excerpt:$("#excerpt").value.trim(),content:$("#content").value.trim(),published:$("#published").checked,updated_at:new Date().toISOString()};const q=id?client.from("posts").update(p).eq("id",id):client.from("posts").insert(p);const {error}=await q;if(error){msg("Save হয়নি: "+error.message);return;}msg("পোস্ট সেভ হয়েছে।");clear();posts();});
 function clear(){$("#postForm").reset();$("#postId").value="";$("#published").checked=true;$("#formTitle").textContent="নতুন আর্টিকেল";}
 $("#cancelEdit").addEventListener("click",clear);
 async function gallery(){const {data,error}=await client.from("gallery").select("*").order("created_at",{ascending:false});if(error){$("#galleryList").textContent=error.message;return;}$("#galleryList").innerHTML=(data||[]).map(g=>'<div class="post-row"><span>'+esc(g.title)+' <small>('+esc(g.media_type)+')</small></span><button class="btn danger" data-gdelete="'+g.id+'">Delete</button></div>').join("")||"গ্যালারি খালি।";}
 $("#galleryList").addEventListener("click",async e=>{const id=e.target.dataset.gdelete;if(!id||!confirm("মুছবেন?"))return;const {error}=await client.from("gallery").delete().eq("id",id);if(error)msg(error.message);else gallery();});
 $("#ratioPicker").addEventListener("click",e=>{const button=e.target.closest("[data-ratio]");if(!button)return;const value=button.dataset.ratio;$("#gRatio").value=value;$("#ratioPicker").querySelectorAll("[data-ratio]").forEach(card=>{const active=card.dataset.ratio===value;card.setAttribute("aria-pressed",String(active));});});
 $("#galleryForm").addEventListener("submit",async e=>{e.preventDefault();const {error}=await client.from("gallery").insert({title:$("#gTitle").value.trim(),media_type:$("#gType").value,media_url:$("#gUrl").value.trim(),aspect_ratio:$("#gRatio").value,published:true});if(error){msg(error.message);return;}e.target.reset();msg("গ্যালারিতে যোগ হয়েছে।");gallery();});
 async function settings(){const {data}=await client.from("site_settings").select("key,value");(data||[]).forEach(x=>{if(x.key==="whatsapp")$("#whatsapp").value=x.value;if(x.key==="facebook")$("#facebook").value=x.value;if(x.key==="contact_text")$("#contactText").value=x.value;});}
 $("#settingsForm").addEventListener("submit",async e=>{e.preventDefault();const vals={whatsapp:$("#whatsapp").value.trim(),facebook:$("#facebook").value.trim(),contact_text:$("#contactText").value.trim()};for(const [key,value] of Object.entries(vals)){const {error}=await client.from("site_settings").upsert({key,value},{onConflict:"key"});if(error){msg("Settings error: "+error.message);return;}}msg("Settings সেভ হয়েছে।");});
 check();
})();