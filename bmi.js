(() => {
  const dialog = document.getElementById("bmiDialog");
  const openButton = document.getElementById("openBmi");
  const closeButton = document.getElementById("closeBmi");
  const form = document.getElementById("bmiForm");
  const result = document.getElementById("bmiResult");
  const rangeCards = [...document.querySelectorAll("[data-bmi-range]")];
  if (!dialog || !openButton || !closeButton || !form || !result) return;

  const showMessage = (message) => {
    result.textContent = message;
    rangeCards.forEach(card => card.classList.remove("is-current"));
  };

  openButton.addEventListener("click", () => {
    if (typeof dialog.showModal === "function") dialog.showModal();
  });
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => openButton.focus());

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const age = Number(form.elements.age.value);
    const heightCm = Number(form.elements.height.value);
    const weightKg = Number(form.elements.weight.value);

    if (!Number.isInteger(age) || age < 1 || age > 120) {
      showMessage("সঠিক বয়স লিখুন (১ থেকে ১২০ বছর)।");
      window.JKNotify?.("error", "বয়স ১ থেকে ১২০ বছরের মধ্যে লিখুন।");
      form.elements.age.focus();
      return;
    }
    if (!Number.isFinite(heightCm) || heightCm < 80 || heightCm > 250) {
      showMessage("উচ্চতা ৮০ থেকে ২৫০ সেন্টিমিটারের মধ্যে লিখুন।");
      window.JKNotify?.("error", "উচ্চতা ৮০ থেকে ২৫০ সেন্টিমিটারের মধ্যে লিখুন।");
      form.elements.height.focus();
      return;
    }
    if (!Number.isFinite(weightKg) || weightKg < 10 || weightKg > 300) {
      showMessage("ওজন ১০ থেকে ৩০০ কেজির মধ্যে লিখুন।");
      window.JKNotify?.("error", "ওজন ১০ থেকে ৩০০ কেজির মধ্যে লিখুন।");
      form.elements.weight.focus();
      return;
    }

    if (age < 18) {
      showMessage("১৮ বছরের কম বয়সীদের জন্য আলাদা মূল্যায়ন প্রয়োজন। শিশু-কিশোরদের BMI বয়স ও লিঙ্গ অনুযায়ী গ্রোথ চার্টে বুঝতে হয়। তাই বড়দের BMI সীমা এখানে দেখানো হচ্ছে না। অভিভাবকের সহায়তায় স্বাস্থ্যকর্মী বা চিকিৎসকের পরামর্শ নিন।");
      window.JKNotify?.("info", "১৮ বছরের কম বয়সীদের BMI আলাদা গ্রোথ চার্টে মূল্যায়ন করা হয়।");
      return;
    }

    const heightM = heightCm / 100;
    const bmi = weightKg / (heightM * heightM);
    let category = "";
    let range = "";
    let key = "";
    if (bmi < 18.5) {
      category = "কম BMI"; range = "১৮.৫-এর কম"; key = "low";
    } else if (bmi < 25) {
      category = "সাধারণ পরিসর"; range = "১৮.৫ – ২৪.৯"; key = "normal";
    } else if (bmi < 30) {
      category = "বেশি BMI"; range = "২৫.০ – ২৯.৯"; key = "high";
    } else {
      category = "উচ্চ BMI পরিসর"; range = "৩০.০ বা বেশি"; key = "very-high";
    }
    rangeCards.forEach(card => card.classList.toggle("is-current", card.dataset.bmiRange === key));
    result.innerHTML = '<span>আপনার BMI</span><strong class="bmi-number">' + bmi.toFixed(1) + '</strong><span class="bmi-category">' + category + '</span><span class="bmi-note">আপনার ফলাফলের সাধারণ পরিসর: <b>' + range + '</b></span><span class="bmi-note">এটি ১৮+ বয়সীদের জন্য সাধারণ স্ক্রিনিং তথ্য; কোনো রোগ নির্ণয় নয়। BMI একা দিয়ে সামগ্রিক স্বাস্থ্য বা শরীরের গঠন বোঝা যায় না।</span>';
    window.JKNotify?.("success", "BMI হিসাব সম্পন্ন হয়েছে। ফলাফল দেখুন।");
  });

  form.addEventListener("reset", () => {
    window.setTimeout(() => showMessage("বয়স, উচ্চতা ও ওজন লিখে হিসাব করুন।"), 0);
    window.JKNotify?.("info", "BMI ফর্মটি নতুন করে শুরু হয়েছে।");
  });
})();