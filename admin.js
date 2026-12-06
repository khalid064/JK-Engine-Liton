(() => {
 const $=s=>document.querySelector(s), client=window.supabase?.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
 const msg=t=>{$("#message").textContent=t;$("#message").classList.remove("hidden");};
 if(!client){msg("Supabase config লোড হয়নি।");return;}
 let admin=false;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 async function check(){const {data:{user}}=await client.auth.getUser();if(!user){show(false);return;}const {data,error}=await client.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();if(error||!data){await client.auth.signOut();show(false);msg("এই অ্যাকাউন্টটি Admin হিসেবে অনুমোদিত নয়।");return;}admin=true;show(true);await Promise.all([posts(),gallery(),settings(),analytics()]);}
 function show(on){$("#loginPanel").classList.toggle("hidden",on);$("#dashboard").classList.toggle("hidden",!on);$("#logout").classList.toggle("hidden",!on);}
 $("#loginForm").addEventListener("submit",async e=>{e.preventDefault();const {error}=await client.auth.signInWithPassword({email:$("#email").value,password:$("#password").value});if(error){msg("Login হয়নি: "+error.message);return;}await check();});
 $("#logout").addEventListener("click",async()=>{await client.auth.signOut();admin=false;show(false);});
 async function analytics(){
  const errorBox=$("#analyticsError");
  errorBox.classList.add("hidden");
  const {data,error}=await client.rpc("admin_visitor_analytics");
  if(error){errorBox.textContent="Analytics লোড হয়নি। Supabase-এ visitor-analytics.sql রান করা হয়েছে কি না দেখুন।";errorBox.classList.remove("hidden");return;}
  const n=value=>Number(value||0).toLocaleString("en-US");
  $("#totalVisitors").textContent=n(data.total_visitors);
  $("#totalPageViews").textContent=n(data.total_page_views);
  $("#todayVisitors").textContent=n(data.today_visitors);
  $("#todayPageViews").textContent=n(data.today_page_views);
  const daily=Array.isArray(data.daily)?data.daily:[];
  const max=Math.max(1,...daily.map(x=>Number(x.visitors||0)));
  $("#visitorChart").innerHTML=daily.length?daily.map(x=>{
    const value=Number(x.visitors||0),height=Math.max(3,Math.round(value/max*100));
    const date=new Date(x.day+"T00:00:00");
    const label=date.toLocaleDateString("bn-BD",{day:"numeric",month:"short"});
    return '<div class="analytics-bar-wrap"><b>'+n(value)+'</b><div class="analytics-bar" style="height:'+height+'%"></div><small>'+label+'</small></div>';
  }).join(""):'<div class="analytics-empty">এখনো কোনো ভিজিট ডেটা নেই।</div>';
  const pages=Array.isArray(data.pages)?data.pages:[];
  const labels={"/":"হোম পেজ","/index.html":"হোম পেজ","/health.html":"স্বাস্থ্য জ্ঞান"};
  $("#popularPages").innerHTML=pages.length?pages.map(p=>'<div class="analytics-page-row"><strong>'+esc(labels[p.page]||p.page)+'</strong><span>'+n(p.views)+' views</span></div>').join(""):'<div class="analytics-empty">এখনো কোনো পেজ ভিউ নেই।</div>';
  $("#analyticsUpdated").textContent="আপডেট: "+new Date().toLocaleTimeString("bn-BD");
 }
 $("#refreshAnalytics").addEventListener("click",analytics);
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