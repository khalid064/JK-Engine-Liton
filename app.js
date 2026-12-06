(() => {
  const $ = (s) => document.querySelector(s);
  // Reusable accessible toast notifications for the public website.
  window.JKNotify = (type, message, duration = 3600) => {
    const allowed = ["success", "error", "info", "warning"];
    const kind = allowed.includes(type) ? type : "info";
    let host = document.querySelector(".jk-notifications");
    if (!host) {
      host = document.createElement("div");
      host.className = "jk-notifications";
      host.setAttribute("aria-live", "polite");
      host.setAttribute("aria-relevant", "additions");
      host.setAttribute("aria-label", "ওয়েবসাইটের নোটিফিকেশন");
      document.body.appendChild(host);
    }
    const icons = { success: "✓", error: "!", info: "i", warning: "⚠" };
    const titles = { success: "সফল হয়েছে", error: "সমস্যা হয়েছে", info: "তথ্য", warning: "সতর্কতা" };
    const toast = document.createElement("div");
    toast.className = "jk-toast " + kind;
    toast.setAttribute("role", kind === "error" ? "alert" : "status");
    const icon = document.createElement("span");
    icon.className = "jk-toast-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = icons[kind];
    const copy = document.createElement("span");
    copy.className = "jk-toast-copy";
    const title = document.createElement("strong");
    title.className = "jk-toast-title";
    title.textContent = titles[kind];
    const body = document.createElement("span");
    body.className = "jk-toast-message";
    body.textContent = String(message ?? "");
    copy.append(title, body);
    const close = document.createElement("button");
    close.className = "jk-toast-close";
    close.type = "button";
    close.setAttribute("aria-label", "নোটিফিকেশন বন্ধ করুন");
    close.textContent = "×";
    let timer;
    const dismiss = () => {
      if (!toast.isConnected || toast.classList.contains("is-leaving")) return;
      clearTimeout(timer);
      toast.classList.add("is-leaving");
      toast.addEventListener("animationend", () => toast.remove(), { once: true });
      window.setTimeout(() => toast.remove(), 300);
    };
    close.addEventListener("click", dismiss);
    toast.append(icon, copy, close);
    host.appendChild(toast);
    while (host.children.length > 4) host.firstElementChild.remove();
    timer = window.setTimeout(dismiss, Math.max(1800, Math.min(Number(duration) || 3600, 9000)));
    return { dismiss };
  };
  // Initial page loader: shown once on each full page visit, never on in-page navigation.
  const siteLoader = $("#siteLoader");
  if (siteLoader) {
    let loaderDismissed = false;
    const dismissLoader = () => {
      if (loaderDismissed) return;
      loaderDismissed = true;
      siteLoader.classList.add("is-hidden");
      siteLoader.setAttribute("aria-hidden", "true");
      window.setTimeout(() => siteLoader.remove(), 500);
    };
    if (document.readyState === "complete") window.setTimeout(dismissLoader, 250);
    else window.addEventListener("load", dismissLoader, { once: true });
    // Safety fallback: do not leave the screen covering the page indefinitely.
    window.setTimeout(dismissLoader, 4500);
  }
  // Theme preference: saved choice wins; otherwise follow the device setting.
  const themeToggle = $("#themeToggle");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const savedTheme = (() => { try { return localStorage.getItem("jk-engine-theme"); } catch { return null; } })();
  const systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const applyTheme = (theme) => {
    document.documentElement.dataset.theme = theme;
    const dark = theme === "dark";
    themeToggle.setAttribute("aria-pressed", String(dark));
    themeToggle.setAttribute("aria-label", dark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন");
    themeToggle.querySelector(".theme-icon").textContent = dark ? "☀" : "☾";
    themeToggle.querySelector(".theme-label").textContent = dark ? "Light" : "Dark";
    if (themeMeta) themeMeta.setAttribute("content", dark ? "#0b1423" : "#1358c8");
  };
  applyTheme(savedTheme === "light" || savedTheme === "dark" ? savedTheme : (systemDark ? "dark" : "light"));
  themeToggle.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("jk-engine-theme", next); } catch {}
    window.JKNotify?.("success", next === "dark" ? "ডার্ক মোড চালু হয়েছে।" : "লাইট মোড চালু হয়েছে।");
  });

  $("#year").textContent = new Date().getFullYear();
  const menuBtn = $("#menuBtn");
  const nav = $("#nav");
  const navLinks = [...nav.querySelectorAll("a")];
  const closeMenu = () => {
    nav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "মেনু খুলুন");
  };
  menuBtn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(isOpen));
    menuBtn.setAttribute("aria-label", isOpen ? "মেনু বন্ধ করুন" : "মেনু খুলুন");
  });
  navLinks.forEach(a => a.addEventListener("click", () => {
    closeMenu();
    navLinks.forEach(link => link.classList.toggle("active", link === a));
  }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
  document.addEventListener("click", e => {
    if (window.innerWidth <= 800 && nav.classList.contains("open") && !nav.contains(e.target) && !menuBtn.contains(e.target)) closeMenu();
  });
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          navLinks.forEach(link => link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id));
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    navLinks.forEach(link => {
      const section = document.querySelector(link.getAttribute("href"));
      if (section) sectionObserver.observe(section);
    });
  }
  const client = window.supabase?.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
  if (!client) { $("#posts").innerHTML = '<p class="empty">কনটেন্ট লোড করা যায়নি। পরে আবার চেষ্টা করুন।</p>'; return; }
  const safe = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  async function loadPosts() {
    const {data,error} = await client.from("posts").select("id,title,excerpt,content,image_url,created_at").eq("published",true).order("created_at",{ascending:false}).limit(8);
    if (error || !data?.length) { $("#posts").innerHTML = '<p class="empty">এখনো কোনো আর্টিকেল প্রকাশিত হয়নি।</p>'; return; }
    $("#posts").innerHTML = data.map(p => '<article class="post-card">'+(p.image_url?'<img loading="lazy" src="'+safe(p.image_url)+'" alt="">':'')+'<div class="post-body"><small>'+new Date(p.created_at).toLocaleDateString("bn-BD")+'</small><h3>'+safe(p.title)+'</h3><p>'+safe(p.excerpt || p.content?.slice(0,130) || "")+'</p></div></article>').join("");
  }
  function galleryVideo(url, title, aspectRatio) {
    let parsed;
    try { parsed = new URL(url); } catch { return '<p class="gallery-media-error">ভিডিও লিংকটি সঠিক নয়।</p>'; }
    if (!["https:", "http:"].includes(parsed.protocol)) return '<p class="gallery-media-error">এই ভিডিও লিংকটি ব্যবহার করা যাবে না।</p>';
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const ratio = ({ "9:16": "9 / 16", "1:1": "1 / 1", "16:9": "16 / 9" })[aspectRatio] || "16 / 9";
    const ratioClass = aspectRatio === "9:16" ? " ratio-portrait" : "";
    if (host === "facebook.com" || host.endsWith(".facebook.com") || host === "fb.watch") {
      const embed = "https://www.facebook.com/plugins/video.php?href=" + encodeURIComponent(parsed.href) + "&show_text=0";
      return '<div class="gallery-video-frame" style="aspect-ratio:16 / 9"><iframe src="' + safe(embed) + '" title="' + safe(title) + '" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe></div>';
    }
    if (host === "canva.com" || host.endsWith(".canva.com")) {
      if (!/^\/design\/[^/]+\/[^/]+\/watch\/?$/.test(parsed.pathname)) {
        return '<p class="gallery-media-error">Canva ভিডিওর Watch Embed Link ব্যবহার করুন।</p>';
      }
      parsed.searchParams.set("embed", "");
      return '<div class="gallery-video-frame' + ratioClass + '" style="aspect-ratio:' + ratio + '"><iframe src="' + safe(parsed.href) + '" title="' + safe(title) + '" loading="lazy" allow="fullscreen" allowfullscreen></iframe></div>';
    }
    return '<video class="gallery-direct-video' + (aspectRatio === "9:16" ? " ratio-portrait" : "") + '" style="aspect-ratio:' + ratio + '" controls playsinline preload="metadata" src="' + safe(parsed.href) + '"></video>';
  }
  async function loadGallery() {
    const {data,error} = await client.from("gallery").select("id,title,media_url,media_type,aspect_ratio").eq("published",true).order("created_at",{ascending:false}).limit(12);
    if(error || !data?.length){$("#galleryGrid").innerHTML='<p class="empty">গ্যালারিতে নতুন ছবি বা ভিডিও শিগগিরই যুক্ত হবে।</p>';return;}
    $("#galleryGrid").innerHTML=data.map(g=>'<div class="gallery-item">'+(g.media_type==="video"?galleryVideo(g.media_url,g.title,g.aspect_ratio):'<img loading="lazy" src="'+safe(g.media_url)+'" alt="'+safe(g.title)+'">')+'<p>'+safe(g.title)+'</p></div>').join("");
  }
  async function loadSettings(){
    const {data}=await client.from("site_settings").select("key,value");
    (data||[]).forEach(x=>{if(x.key==="whatsapp" && x.value){$("#whatsappLink").href="https://wa.me/"+String(x.value).replace(/\D/g,"");$("#whatsappLink").hidden=false;} if(x.key==="facebook"&&x.value){$("#facebookLink").href=x.value;} if(x.key==="contact_text"&&x.value){$("#contactText").textContent=x.value;}});
    if($("#whatsappLink").href.endsWith("#")) $("#whatsappLink").hidden=true;
  }


  // Open feedback form in a focused modal window.
  const feedbackDialog=$("#feedbackDialog"),openFeedback=$("#openFeedback"),closeFeedback=$("#closeFeedback");
  openFeedback?.addEventListener("click",()=>{if(feedbackDialog?.showModal)feedbackDialog.showModal();});
  closeFeedback?.addEventListener("click",()=>feedbackDialog?.close());
  feedbackDialog?.addEventListener("click",e=>{if(e.target===feedbackDialog)feedbackDialog.close();});

  // Hide the feedback option after a successful submission in this browser.
  const feedbackLaunchSection=document.querySelector(".feedback-launch-section");
  const hideFeedbackOption=()=>{
    if(feedbackLaunchSection)feedbackLaunchSection.hidden=true;
    try{localStorage.setItem("jk-feedback-submitted","true");}catch{}
  };
  try{if(localStorage.getItem("jk-feedback-submitted")==="true"&&feedbackLaunchSection)feedbackLaunchSection.hidden=true;}catch{}

  // Visitor feedback: one submission per browser-generated anonymous token.
  async function setupFeedback(){
    const form=$("#feedbackForm");if(!form)return;
    const status=$("#feedbackStatus"),submit=$("#feedbackSubmit");
    const {data:{user}}=await client.auth.getUser().catch(()=>({data:{user:null}}));
    if(user){status.textContent="অ্যাডমিন অ্যাকাউন্ট থেকে Feedback জমা দেওয়া যাবে না।";submit.disabled=true;return;}
    let token="";
    try{
      token=localStorage.getItem("jk-feedback-token")||"";
      if(!/^[0-9a-f-]{36}$/i.test(token)){token=crypto.randomUUID();localStorage.setItem("jk-feedback-token",token);}
    }catch{status.textContent="এই ব্রাউজারে Feedback জমার জন্য Local Storage চালু থাকতে হবে।";submit.disabled=true;return;}
    const {data:existing,error:checkError}=await client.from("visitor_feedback").select("id").eq("visitor_token",token).maybeSingle();
    if(existing){hideFeedbackOption();status.textContent="আপনি ইতিমধ্যে মতামত দিয়েছেন। ধন্যবাদ!";form.querySelectorAll("input,textarea,button").forEach(el=>el.disabled=true);return;}
    if(checkError){status.textContent="Feedback সুবিধাটি প্রস্তুত হয়নি। পরে আবার চেষ্টা করুন।";return;}
    form.addEventListener("submit",async e=>{
      e.preventDefault();
      const rating=Number(new FormData(form).get("rating"));
      const message=$("#feedbackMessage").value.trim();
      if(!Number.isInteger(rating)||rating<1||rating>5||message.length<3){status.textContent="একটি রেটিং নির্বাচন করে অন্তত ৩ অক্ষরের মতামত লিখুন।";return;}
      submit.disabled=true;status.textContent="মতামত জমা হচ্ছে...";
      const {error}=await client.from("visitor_feedback").insert({visitor_token:token,rating,message});
      if(error){
        if(error.code==="23505"){hideFeedbackOption();status.textContent="আপনি ইতিমধ্যে মতামত দিয়েছেন। ধন্যবাদ!";form.querySelectorAll("input,textarea,button").forEach(el=>el.disabled=true);}
        else{status.textContent="জমা দেওয়া যায়নি। একটু পরে আবার চেষ্টা করুন।";submit.disabled=false;}
        return;
      }
      hideFeedbackOption();form.reset();status.textContent="আপনার মতামত সফলভাবে জমা হয়েছে। ধন্যবাদ!";form.querySelectorAll("input,textarea,button").forEach(el=>el.disabled=true);
    });
  }

  loadPosts(); loadGallery(); loadSettings(); setupFeedback();
})();