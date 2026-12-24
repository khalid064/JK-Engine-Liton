(() => {
  const $ = (s) => document.querySelector(s);
  window.JKNotify = (type, message, duration = 3600) => {
    const allowed = ["success", "error", "info", "warning"];
    const kind = allowed.includes(type) ? type : "info";
    let host = document.querySelector(".jk-notifications");
    if (!host) {
      host = document.createElement("div"); host.className = "jk-notifications";
      host.setAttribute("aria-live", "polite"); document.body.appendChild(host);
    }
    const toast = document.createElement("div"); toast.className = "jk-toast " + kind;
    toast.setAttribute("role", kind === "error" ? "alert" : "status");
    const copy = document.createElement("span"); copy.className = "jk-toast-copy";
    const title = document.createElement("strong"); title.className = "jk-toast-title";
    title.textContent = ({success:"সফল হয়েছে",error:"সমস্যা হয়েছে",info:"তথ্য",warning:"সতর্কতা"})[kind];
    const body = document.createElement("span"); body.className = "jk-toast-message"; body.textContent = String(message ?? "");
    copy.append(title, body);
    const close = document.createElement("button"); close.className = "jk-toast-close"; close.type = "button"; close.textContent = "×"; close.setAttribute("aria-label","বন্ধ করুন");
    const dismiss=()=>toast.remove(); close.addEventListener("click",dismiss); toast.append(copy,close); host.appendChild(toast);
    window.setTimeout(dismiss, Math.max(1800, Math.min(Number(duration)||3600,9000)));
  };
  const loader=$("#siteLoader");
  if(loader){const hide=()=>{loader.classList.add("is-hidden");loader.setAttribute("aria-hidden","true");setTimeout(()=>loader.remove(),500);};if(document.readyState==="complete")setTimeout(hide,200);else window.addEventListener("load",hide,{once:true});setTimeout(hide,4500);}
  const themeToggle=$("#themeToggle"),themeMeta=document.querySelector('meta[name="theme-color"]');
  const saved=(()=>{try{return localStorage.getItem("jk-engine-theme")}catch{return null}})();
  const systemDark=window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const applyTheme=theme=>{document.documentElement.dataset.theme=theme;const dark=theme==="dark";if(themeToggle){themeToggle.setAttribute("aria-pressed",String(dark));themeToggle.setAttribute("aria-label",dark?"লাইট মোড চালু করুন":"ডার্ক মোড চালু করুন");themeToggle.querySelector(".theme-icon").textContent=dark?"☀":"☾";themeToggle.querySelector(".theme-label").textContent=dark?"Light":"Dark";}themeMeta?.setAttribute("content",dark?"#0b1423":"#1358c8");};
  applyTheme(saved==="light"||saved==="dark"?saved:(systemDark?"dark":"light"));
  themeToggle?.addEventListener("click",()=>{const next=document.documentElement.dataset.theme==="dark"?"light":"dark";applyTheme(next);try{localStorage.setItem("jk-engine-theme",next)}catch{}window.JKNotify("success",next==="dark"?"ডার্ক মোড চালু হয়েছে।":"লাইট মোড চালু হয়েছে।");});
  $("#year") && ($("#year").textContent=new Date().getFullYear());
  const menuBtn=$("#menuBtn"),nav=$("#nav"),navLinks=nav?[...nav.querySelectorAll("a")]:[];
  const closeMenu=()=>{nav?.classList.remove("open");menuBtn?.setAttribute("aria-expanded","false");menuBtn?.setAttribute("aria-label","মেনু খুলুন");};
  menuBtn?.addEventListener("click",()=>{const open=nav.classList.toggle("open");menuBtn.setAttribute("aria-expanded",String(open));menuBtn.setAttribute("aria-label",open?"মেনু বন্ধ করুন":"মেনু খুলুন");});
  navLinks.forEach(a=>a.addEventListener("click",()=>{closeMenu();navLinks.forEach(x=>x.classList.toggle("active",x===a));}));
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenu();});
  document.addEventListener("click",e=>{if(innerWidth<=800&&nav?.classList.contains("open")&&!nav.contains(e.target)&&!menuBtn.contains(e.target))closeMenu();});
  if("IntersectionObserver" in window&&navLinks.length){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)navLinks.forEach(link=>link.classList.toggle("active",link.getAttribute("href")==="#"+entry.target.id));}),{rootMargin:"-30% 0px -60% 0px"});navLinks.forEach(link=>{const section=document.querySelector(link.getAttribute("href"));if(section)observer.observe(section);});}
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  async function loadSiteData(){try{const r=await fetch("site-data.json",{cache:"no-store"});if(!r.ok)return;const d=await r.json();if(d.whatsapp){$("#whatsappLink").href="https://wa.me/"+String(d.whatsapp).replace(/\D/g,"");$("#whatsappLink").hidden=false;}else $("#whatsappLink").hidden=true;if(d.facebook)$("#facebookLink").href=d.facebook;if(d.contact_text)$("#contactText").textContent=d.contact_text;window.JK_SITE_DATA=d;}catch(e){console.warn("Site settings unavailable",e);}}
  async function loadPosts(){const host=$("#posts");if(!host)return;try{const r=await fetch("posts.json",{cache:"no-store"});if(!r.ok)throw Error("posts.json unavailable");const all=await r.json();const posts=(Array.isArray(all)?all:[]).filter(p=>p.published).sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0)).slice(0,8);if(!posts.length){host.innerHTML='<p class="empty">নতুন আর্টিকেল শিগগিরই প্রকাশিত হবে।</p>';return;}host.innerHTML=posts.map(p=>'<article class="post-card">'+(p.image_url?'<img loading="lazy" src="'+esc(p.image_url)+'" alt="'+esc(p.title)+'">':'')+'<div class="post-body"><small>'+new Date(p.created_at||Date.now()).toLocaleDateString("bn-BD")+'</small><h3>'+esc(p.title)+'</h3><p>'+esc(p.excerpt||p.content?.slice(0,150)||"")+'</p></div></article>').join("");}catch(e){host.innerHTML='<p class="empty">আর্টিকেল লোড করা যায়নি। পরে আবার চেষ্টা করুন।</p>';}}
  const dialog=$("#feedbackDialog"),open=$("#openFeedback"),close=$("#closeFeedback"),form=$("#feedbackForm");
  open?.addEventListener("click",()=>dialog?.showModal());close?.addEventListener("click",()=>dialog?.close());dialog?.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
  const launch=document.querySelector(".feedback-launch-section");
  const hideFeedback=()=>{if(launch)launch.hidden=true;try{localStorage.setItem("jk-feedback-submitted","true")}catch{}};
  try{if(localStorage.getItem("jk-feedback-submitted")==="true")hideFeedback()}catch{}
  form?.addEventListener("submit",e=>{e.preventDefault();const status=$("#feedbackStatus"),rating=Number(new FormData(form).get("rating")),message=$("#feedbackMessage").value.trim();if(!rating||message.length<3){status.textContent="একটি রেটিং নির্বাচন করে অন্তত ৩ অক্ষরের মতামত লিখুন।";return;}const email=window.JK_SITE_DATA?.contact_email;if(!email){status.textContent="Feedback পাঠানোর ইমেইল এখনো সেট করা হয়নি। অনুগ্রহ করে WhatsApp বা Facebook-এ যোগাযোগ করুন।";return;}const subject=encodeURIComponent("JK Engine Liton Website Feedback");const body=encodeURIComponent("Rating: "+rating+"/5\n\n"+message);window.location.href="mailto:"+email+"?subject="+subject+"&body="+body;status.textContent="আপনার ইমেইল অ্যাপে Feedback তৈরি করা হয়েছে। পাঠানো সম্পন্ন হলে ধন্যবাদ!";hideFeedback();});
  loadSiteData();loadPosts();
})();