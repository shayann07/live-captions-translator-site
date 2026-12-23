import { film } from "./film.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const $ = (selector, from = document) => from.querySelector(selector);
const screening = $(".screening"), words = (text) => text.split(" ");
const clamp = (x) => Math.min(1, Math.max(0, x));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// The film runs only while someone can see it.
const run = film($("canvas", screening));
let seen = true, playing = !calm.matches;
const roll = () => run?.(playing && seen && !document.hidden);
new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; roll(); }).observe(screening);
document.addEventListener("visibilitychange", roll);

// Scrolling takes the film from the whole screen to a window on the PC.
let ticking = false;
function onScroll() {
  ticking = false;
  const room = screening.offsetHeight - innerHeight;
  screening.style.setProperty("--p", clamp(-screening.getBoundingClientRect().top / room).toFixed(4));
  screening.classList.toggle("shrunk", clamp(-screening.getBoundingClientRect().top / room) > .55);
  for (const line of document.querySelectorAll(".lit")) {
    const box = line.getBoundingClientRect();
    const done = clamp((innerHeight * .82 - box.top) / (box.height + innerHeight * .3));
    [...line.children].forEach((word, i, all) => word.classList.toggle("on", calm.matches || i / all.length < done));
  }
}
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener("resize", onScroll);
for (const line of document.querySelectorAll(".lit")) {
  line.innerHTML = words(line.textContent.trim()).map((word) => `<span>${word}</span>`).join(" ");
}
onScroll();

// The headline is a caption: it is heard in one language after another and stays in English.
const HEARD = [["ko", "PC에서 나오는 모든 소리를 영어 자막으로"], ["ja", "PCで流れるものなら、なんでも英語字幕に。"], ["es", "Subtítulos en inglés para todo lo que suena en tu PC"], ["zh-Hans", "电脑上播放的任何内容，都能配上英文字幕"]];
const heard = $(".heard");
async function listen() {
  for (let i = 1; ; i = (i + 1) % HEARD.length) {
    await wait(3400);
    if (!playing || document.hidden) continue;
    heard.classList.add("away");
    await wait(260);
    [heard.lang, heard.textContent] = HEARD[i];
    heard.classList.remove("away");
  }
}
if (!calm.matches) listen();

// The captions inside the window, with the settings the app has.
const LINES = [["ko", "잠깐, 너 지금 어디야?", "Wait, where are you right now?"], ["ko", "나 거의 다 왔어.", "I’m almost there."], ["ja", "雨がすごいね。", "The rain is really something."], ["ja", "もうすぐ着くよ。", "I’ll be there soon."], ["es", "No te muevas de ahí.", "Don’t move from there."], ["es", "Ya veo tu coche.", "I can see your car now."]];
const captions = $(".captions"), [before, now, original] = captions.children, play = $(".play");
async function talk() {
  for (let i = 0; ; i = (i + 1) % LINES.length) {
    while (!playing || document.hidden || !screening.classList.contains("shrunk")) await wait(200);
    const [lang, spoken, english] = LINES[i];
    before.textContent = i % 2 ? LINES[i - 1][2] : "";
    now.textContent = "";
    original.lang = lang;
    // As in the app, both lines grow together and neither is ever empty.
    const said = words(english);
    for (let n = 1; n <= said.length; n++) {
      const word = document.createElement("span");
      word.textContent = said[n - 1];
      now.append(n > 1 ? " " : "", word);
      original.textContent = spoken.slice(0, Math.ceil(spoken.length * n / said.length));
      await wait(120);
    }
    await wait(2600);
  }
}
talk();
$(".controls").hidden = false;
$(".controls").addEventListener("input", ({ target }) => {
  if (target.name === "size") captions.style.setProperty("--size", target.value);
  if (target.name === "place") captions.classList.toggle("top-edge", target.value === "top");
  if (target.name === "backing") captions.style.setProperty("--backing", target.value / 100);
});
const label = () => { play.textContent = playing ? "Pause" : "Play"; };
play.addEventListener("click", () => { playing = !playing; label(); roll(); });
label();

// Spoken lines turn into English as they come up the page.
const turn = new IntersectionObserver((entries) => {
  for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add("read"); turn.unobserve(entry.target); }
}, { rootMargin: "0px 0px -38% 0px" });
for (const line of document.querySelectorAll(".speech li")) turn.observe(line);
