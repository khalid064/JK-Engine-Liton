(() => {
  const form = document.getElementById("bmiForm");
  const result = document.getElementById("bmiResult");
  if (!form || !result) return;

  const showMessage = (message) => {
    result.textContent = message;
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const age = Number(form.elements.age.value);
    const heightCm = Number(form.elements.height.value);
    const weightKg = Number(form.elements.weight.value);

    if (!Number.isInteger(age) || age < 1 || age > 120) {
      showMessage("সঠিক বয়স লিখুন (১ থেকে ১২০ বছর)।");
      form.elements.age.focus();
      return;
    }
    if (!Number.isFinite(heightCm) || heightCm < 80 || heightCm > 250) {
      showMessage("উচ্চতা ৮০ থেকে ২৫০ সেন্টিমিটারের মধ্যে লিখুন।");
      form.elements.height.focus();
      return;
    }
    if (!Number.isFinite(weightKg) || weightKg < 10 || weightKg > 300) {
      showMessage("ওজন ১০ থেকে ৩০০ কেজির মধ্যে লিখুন।");
      form.elements.weight.focus();
      return;
    }

    if (age < 18) {
      result.innerHTML = '<strong>১৮ বছরের কম বয়সীদের জন্য আলাদা মূল্যায়ন প্রয়োজন।</strong><span class="bmi-note">শিশু-কিশোরদের BMI বয়স ও লিঙ্গ অনুযায়ী গ্রোথ চার্টে বুঝতে হয়। তাই এখানে বড়দের BMI ক্যাটাগরি দেখানো হচ্ছে না। অভিভাবকের সহায়তায় স্বাস্থ্যকর্মী বা চিকিৎসকের পরামর্শ নিন।</span>';
      return;
    }

    const heightM = heightCm / 100;
    const bmi = weightKg / (heightM * heightM);
    let category = "";

    if (bmi < 18.5) category = "সাধারণ প্রাপ্তবয়স্ক সীমার নিচে";
    else if (bmi < 25) category = "সাধারণ প্রাপ্তবয়স্ক সীমার মধ্যে";
    else if (bmi < 30) category = "সাধারণ প্রাপ্তবয়স্ক সীমার ওপরে";
    else category = "উচ্চ BMI পরিসর";

    result.innerHTML = '<span>আপনার BMI</span><strong class="bmi-number">' + bmi.toFixed(1) + '</strong><span class="bmi-category">' + category + '</span><span class="bmi-note">এটি কেবল প্রাপ্তবয়স্কদের জন্য সাধারণ স্ক্রিনিং তথ্য; কোনো রোগ নির্ণয় নয়। BMI একা দিয়ে সামগ্রিক স্বাস্থ্য বা শরীরের গঠন বোঝা যায় না।</span>';
  });

  form.addEventListener("reset", () => {
    window.setTimeout(() => {
      result.textContent = "বয়স, উচ্চতা ও ওজন লিখে হিসাব করুন।";
    }, 0);
  });
})();