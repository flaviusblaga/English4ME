// Mascot: an animated character built from still poses.
// Each pose is one transparent WebP (assets/mascot/<name>-<state>.webp); the motion
// between and on top of them is done with the Web Animations API, so there is
// no library to load and it works offline in the PWA.
//
//   import { createMascot } from "./mascot.js";
//   const bobo = createMascot(document.querySelector("#mascot"), { name: "bobo" });
//   bobo.play("happy");            // correct answer
//   bobo.play("oops");             // wrong answer, encouraging
//   bobo.play("think");            // stays until the next play()
//   bobo.say("Great job!", 2500);  // speech bubble
//
// States: idle, wave, happy, oops, think, party. A one-shot state returns to idle
// by itself; "think" and "idle" stay until something else is played.

const STATES = ["idle", "wave", "happy", "oops", "think", "party"];
const HOLD = { wave: 1800, happy: 1600, oops: 2200, party: 2600 }; // ms before back to idle
const EASE_OUT = "cubic-bezier(.22,1,.36,1)";
const EASE_SPRING = "cubic-bezier(.34,1.56,.64,1)";

const CSS = `
.mascot{position:relative;display:inline-block;width:var(--mascot-size,160px);aspect-ratio:547/713;
  -webkit-tap-highlight-color:transparent;cursor:pointer;user-select:none}
.mascot__body{position:absolute;inset:0;transform-origin:50% 92%;will-change:transform}
.mascot__img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;
  pointer-events:none;-webkit-user-drag:none}
.mascot__img.is-on{opacity:1}
.mascot__shadow{position:absolute;left:30%;right:22%;bottom:5%;height:4%;border-radius:50%;
  background:radial-gradient(closest-side,rgba(20,33,61,.28),rgba(20,33,61,0));transform-origin:50% 50%}
.mascot__bubble{position:absolute;left:62%;bottom:88%;min-width:7em;max-width:14em;padding:.55em .8em;
  border-radius:1em 1em 1em .25em;background:var(--bubble-bg,#F8F7F4);color:var(--bubble-text,#10151C);font:600 .9rem/1.3 inherit;
  box-shadow:0 2px 10px rgba(20,33,61,.16);opacity:0;transform-origin:0% 100%;pointer-events:none;white-space:normal}
.mascot__dots{position:absolute;left:64%;top:2%;display:flex;gap:.28em;opacity:0;pointer-events:none}
.mascot__dots i{width:.5em;height:.5em;border-radius:50%;background:#8492A8;display:block}
`;

function injectCss() {
  if (document.getElementById("mascot-css")) return;
  const s = document.createElement("style");
  s.id = "mascot-css";
  s.textContent = CSS;
  document.head.appendChild(s);
}

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function createMascot(root, { name = "bobo", base = "assets/mascot", size, label } = {}) {
  injectCss();
  root.classList.add("mascot");
  if (size) root.style.setProperty("--mascot-size", typeof size === "number" ? size + "px" : size);
  root.setAttribute("role", "img");
  root.setAttribute("aria-label", label || name);

  const shadow = document.createElement("div");
  shadow.className = "mascot__shadow";
  const body = document.createElement("div");
  body.className = "mascot__body";
  const imgs = {};
  for (const st of STATES) {
    const img = new Image();
    img.className = "mascot__img";
    img.alt = "";
    img.decoding = "async";
    img.src = `${base}/${name}-${st}.webp`;
    body.appendChild(img);
    imgs[st] = img;
  }
  const dots = document.createElement("div");
  dots.className = "mascot__dots";
  dots.innerHTML = "<i></i><i></i><i></i>";
  const bubble = document.createElement("div");
  bubble.className = "mascot__bubble";
  bubble.setAttribute("aria-live", "polite");
  root.append(shadow, body, dots, bubble);

  let current = null;
  let backTimer = 0;
  let loop = null; // the running ambient animation (breathing / thinking sway)
  let shadowLoop = null;
  let bubbleTimer = 0;
  let destroyed = false;
  let seq = 0;

  const anim = (el, frames, opts) => el.animate(frames, { fill: "forwards", ...opts });

  function stopLoops() {
    loop?.cancel();
    shadowLoop?.cancel();
    dots.getAnimations().forEach((a) => a.cancel());
    dots.style.opacity = 0;
    loop = shadowLoop = null;
  }

  function show(st) {
    for (const k of STATES) imgs[k].classList.toggle("is-on", k === st);
    current = st;
  }

  function breathe() {
    if (reduced()) return;
    loop = body.animate(
      [
        { transform: "translateY(0) scale(1,1)" },
        { transform: "translateY(-1.5%) scale(.99,1.015)" },
        { transform: "translateY(0) scale(1,1)" },
      ],
      { duration: 2600, iterations: Infinity, easing: "ease-in-out" }
    );
    shadowLoop = shadow.animate(
      [{ transform: "scaleX(1)" }, { transform: "scaleX(.94)" }, { transform: "scaleX(1)" }],
      { duration: 2600, iterations: Infinity, easing: "ease-in-out" }
    );
  }

  function ponder() {
    if (reduced()) { dots.style.opacity = 1; return; }
    loop = body.animate(
      [{ transform: "rotate(0deg)" }, { transform: "rotate(-2.2deg)" }, { transform: "rotate(.8deg)" }, { transform: "rotate(0deg)" }],
      { duration: 3200, iterations: Infinity, easing: "ease-in-out" }
    );
    dots.style.opacity = 1;
    [...dots.children].forEach((d, i) =>
      d.animate(
        [{ transform: "translateY(0)", opacity: 0.35 }, { transform: "translateY(-40%)", opacity: 1 }, { transform: "translateY(0)", opacity: 0.35 }],
        { duration: 1100, delay: i * 160, iterations: Infinity, easing: "ease-in-out" }
      )
    );
  }

  // One-shot moves played on the body right after the pose swap.
  const MOVES = {
    wave: [
      [{ transform: "rotate(0)" }, { transform: "rotate(-4deg)" }, { transform: "rotate(3deg)" }, { transform: "rotate(-2deg)" }, { transform: "rotate(0)" }],
      { duration: 1100, easing: "ease-in-out" },
    ],
    happy: [
      [
        { transform: "translateY(0) scale(1.06,.9)", offset: 0 },
        { transform: "translateY(-22%) scale(.95,1.06)", offset: 0.35, easing: "cubic-bezier(.3,0,.6,1)" },
        { transform: "translateY(0) scale(1.08,.9)", offset: 0.72 },
        { transform: "translateY(0) scale(1,1)", offset: 1 },
      ],
      { duration: 900, easing: EASE_OUT },
    ],
    oops: [
      [
        { transform: "translateY(0) rotate(0)" },
        { transform: "translateY(2%) rotate(-3deg)" },
        { transform: "translateY(2%) rotate(3deg)" },
        { transform: "translateY(1%) rotate(-1.5deg)" },
        { transform: "translateY(0) rotate(0)" },
      ],
      { duration: 1000, easing: "ease-in-out" },
    ],
    party: [
      [
        { transform: "translateY(0) rotate(0) scale(1,1)", offset: 0 },
        { transform: "translateY(-14%) rotate(-8deg) scale(.96,1.05)", offset: 0.2 },
        { transform: "translateY(0) rotate(0) scale(1.07,.92)", offset: 0.38 },
        { transform: "translateY(-14%) rotate(8deg) scale(.96,1.05)", offset: 0.58 },
        { transform: "translateY(0) rotate(0) scale(1.07,.92)", offset: 0.78 },
        { transform: "translateY(0) rotate(0) scale(1,1)", offset: 1 },
      ],
      { duration: 1500, easing: "ease-in-out" },
    ],
  };
  const SHADOW_MOVES = {
    happy: [[{ transform: "scaleX(1)" }, { transform: "scaleX(.6)", opacity: 0.5 }, { transform: "scaleX(1)" }], { duration: 900 }],
    party: [[{ transform: "scaleX(1)" }, { transform: "scaleX(.7)" }, { transform: "scaleX(1)" }, { transform: "scaleX(.7)" }, { transform: "scaleX(1)" }], { duration: 1500 }],
  };

  async function swap(st) {
    if (reduced() || current === null) { show(st); return; }
    // Anticipation: a quick squash, then the new pose pops in with overshoot.
    await anim(body, [{ transform: "scale(1,1)" }, { transform: "scale(1.05,.93)" }], { duration: 90, easing: "ease-in" }).finished.catch(() => {});
    show(st);
    await anim(body, [{ transform: "scale(1.05,.93)" }, { transform: "scale(.97,1.04)" }, { transform: "scale(1,1)" }], { duration: 260, easing: EASE_SPRING }).finished.catch(() => {});
  }

  async function play(st = "idle") {
    if (destroyed || !STATES.includes(st)) return;
    clearTimeout(backTimer);
    stopLoops();
    body.getAnimations().forEach((a) => a.cancel());
    const my = ++seq;
    if (st !== current) await swap(st);
    if (destroyed || my !== seq) return; // a newer play() took over during the swap
    if (st === "idle") { breathe(); return; }
    if (st === "think") { ponder(); return; }
    if (!reduced() && MOVES[st]) {
      anim(body, ...MOVES[st]);
      if (SHADOW_MOVES[st]) anim(shadow, ...SHADOW_MOVES[st]);
    }
    backTimer = setTimeout(() => play("idle"), HOLD[st] || 1600);
  }

  function say(text, ms = 2600) {
    clearTimeout(bubbleTimer);
    bubble.textContent = text;
    bubble.getAnimations().forEach((a) => a.cancel());
    anim(bubble, [{ opacity: 0, transform: "scale(.6) translateY(10%)" }, { opacity: 1, transform: "scale(1) translateY(0)" }],
      { duration: reduced() ? 1 : 320, easing: EASE_SPRING });
    if (ms > 0) bubbleTimer = setTimeout(hush, ms);
  }

  function hush() {
    clearTimeout(bubbleTimer);
    anim(bubble, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
  }

  // A tap gets a little reaction, so children can play with him.
  const onTap = () => play(Math.random() < 0.5 ? "wave" : "happy");
  root.addEventListener("click", onTap);

  show("idle");
  breathe();

  return {
    play,
    say,
    hush,
    get state() { return current; },
    states: STATES.slice(),
    destroy() {
      destroyed = true;
      clearTimeout(backTimer);
      clearTimeout(bubbleTimer);
      stopLoops();
      root.removeEventListener("click", onTap);
      root.replaceChildren();
      root.classList.remove("mascot");
    },
  };
}
