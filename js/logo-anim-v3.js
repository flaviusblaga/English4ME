// english4me · animated login logo (logo v3, brand kit 22.12.2026).
// Plays once and stays on the final logo. Loads the layered SVG
// (assets/brand/logo-anim.svg), inlines it, and animates its groups with the
// Web Animations API. Theme-aware through CSS variables (--lg-text, --lg-sil).
// If anything fails, the static <img> logos stay visible.
// prefers-reduced-motion → the final logo, no motion.
(function () {
  var host = document.getElementById("login-logo-anim");
  var brand = host && host.closest(".login-brand");
  if (!host || !brand || !window.fetch || !Element.prototype.animate) return;
  brand.classList.add("logo-anim-pending");

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var outBack = "cubic-bezier(.34,1.56,.64,1)";
  var outCubic = "cubic-bezier(.33,1,.68,1)";
  var inOut = "cubic-bezier(.65,0,.35,1)";

  function q(svg, sel) { return svg.querySelector(sel); }
  function play(el, frames, delay, dur, easing, fill) {
    if (!el) return null;
    return el.animate(frames, { delay: delay, duration: dur, easing: easing || outCubic, fill: fill || "both" });
  }

  function run(svg) {
    var anims = [];
    function a() { var x = play.apply(null, arguments); if (x) anims.push(x); }
    var pop = [{ transform: "scale(0)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }];

    // 1. nose pops, head + sticker outline open from the nose outward
    a(q(svg, "#la-nose"), pop, 0, 520, outBack);
    var reveal = [{ clipPath: "circle(0% at 55% 50%)" }, { clipPath: "circle(75% at 55% 50%)" }];
    a(q(svg, "#la-head"), reveal, 250, 900, inOut);
    a(q(svg, "#la-sil"), reveal, 330, 900, inOut);
    // 2. ears, then eyes open, look left and back
    a(q(svg, "#la-earL"), pop, 1000, 450, outBack);
    a(q(svg, "#la-earR"), pop, 1110, 450, outBack);
    ["#la-eyeL", "#la-eyeR"].forEach(function (id) {
      a(q(svg, id), [{ transform: "scaleY(.05)" }, { transform: "scaleY(1)" }], 1300, 260, outCubic);
      a(q(svg, id), [{ translate: "0 0" }, { translate: "-22px 0", offset: .3 }, { translate: "-22px 0", offset: .6 }, { translate: "0 0" }],
        1750, 1000, inOut);
    });
    // 3. letters rise in (english, 4, me), then the smile draws, then ®
    var rise = [{ transform: "translateY(110px)", opacity: 0, filter: "blur(18px)" },
                { transform: "none", opacity: 1, filter: "blur(0)" }];
    var t = 2300;
    svg.querySelectorAll("#la-eng .la-ch").forEach(function (ch, i) { a(ch, rise, t + i * 55, 520); });
    a(q(svg, "#la-four"), [{ transform: "translateY(-160px) scale(.6)", opacity: 0 }, { transform: "none", opacity: 1 }], t + 520, 560, outBack);
    svg.querySelectorAll("#la-me .la-ch").forEach(function (ch, i) { a(ch, rise, t + 700 + i * 70, 520); });
    a(q(svg, "#la-smile"), [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], t + 1050, 650, inOut);
    a(q(svg, "#la-reg"), [{ opacity: 0 }, { opacity: 1 }], t + 1500, 400);
    // 4. a wink with the right eye to finish
    a(q(svg, "#la-eyeR"), [{ transform: "scaleY(1)" }, { transform: "scaleY(.1)", offset: .5 }, { transform: "scaleY(1)" }], t + 2300, 360, inOut, "none");
    if (reduce) anims.forEach(function (x) { x.finish(); });
  }

  fetch("assets/brand/logo-anim.svg?v=3")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(function (txt) {
      host.innerHTML = txt;            // static, same-origin brand asset
      var svg = host.querySelector("svg");
      if (!svg) throw new Error("no svg");
      run(svg);
      brand.classList.add("logo-anim-ready");
      window.replayLogoAnim = function () { host.innerHTML = txt; run(host.querySelector("svg")); };
    })
    .catch(function () { brand.classList.remove("logo-anim-pending"); });
})();
