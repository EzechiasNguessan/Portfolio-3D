(function () {
  "use strict";

  var toast = document.getElementById("toast");
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-link"));
  var sections = Array.prototype.slice.call(document.querySelectorAll(".page-section"));
  var toastTimer;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 3200);
  }

  function downloadCv() {
    if (typeof window.CV_B64 !== "string" || !window.CV_B64.length) {
      showToast("Le CV PDF n’est pas disponible pour le moment.");
      return;
    }

    var binary = window.atob(window.CV_B64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    var url = window.URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    var link = document.createElement("a");
    link.href = url;
    link.download = "CV_Ezechias_Nguessan.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { window.URL.revokeObjectURL(url); }, 1000);
  }

  document.querySelectorAll(".cv-button").forEach(function (button) {
    button.addEventListener("click", downloadCv);
  });

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      navLinks.forEach(function (link) {
        link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
      });
    });
  }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });

  sections.forEach(function (section) { observer.observe(section); });

  var hero = document.querySelector(".hero");
  var portrait = document.querySelector(".portrait-card");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (hero && portrait && !reduceMotion) {
    hero.addEventListener("pointermove", function (event) {
      if (window.innerWidth < 700) return;
      var bounds = hero.getBoundingClientRect();
      var x = (event.clientX - bounds.left) / bounds.width - 0.5;
      var y = (event.clientY - bounds.top) / bounds.height - 0.5;
      portrait.style.transform = "rotateX(" + (-y * 8) + "deg) rotateY(" + (x * 10) + "deg) translateZ(8px)";
    });

    hero.addEventListener("pointerleave", function () {
      portrait.style.transform = "rotateX(0deg) rotateY(0deg) translateZ(0)";
    });
  }
})();
