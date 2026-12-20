"use strict";
const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const en = document.documentElement.lang === "en";
const t = (ru, english) => (en ? english : ru);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
if (en) {
  document.title = $('meta[name="gp:title-en"]').content;
  all("img[data-en]").forEach((image) => {
    image.src = image.dataset.en;
    image.alt = image.dataset.alt;
  });
}
try {
  localStorage.setItem("gp_lang", en ? "en" : "ru");
} catch {}
$("#lang").onclick = () => {
  const url = new URL(location.href);
  url.searchParams.set("lang", en ? "ru" : "en");
  location.assign(url);
};
function menu(open) {
  $("#menu").setAttribute("aria-expanded", open);
  $("#nav").classList.toggle("open", open);
}
document.addEventListener("click", (e) =>
  menu(!!e.target.closest("#menu") && !$("#nav").classList.contains("open")),
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("#nav").classList.contains("open")) {
    menu(false);
    $("#menu").focus();
  }
});
function reveal(el) {
  if (!motion.matches)
    el.animate(
      [
        { opacity: 0.32, transform: "translateY(9px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 300, easing: "ease-out" },
    );
}
let reps = 5;
function demo(value) {
  reps = Math.max(1, Math.min(value, 12));
  $("#reps").value = reps;
  $("#minus").disabled = reps === 1;
  $("#plus").disabled = reps === 12;
  $("#target").textContent =
    reps === 12
      ? t("Добавь вес · × 8", "Raise weight · × 8")
      : t("29,5 кг × ", "29.5 kg × ") + (reps + 1);
  reveal($("#target"));
}
$("#minus").onclick = () => demo(reps - 1);
$("#plus").onclick = () => demo(reps + 1);
demo(5);
$(".assets").hidden = new URLSearchParams(location.search).get("draft") !== "1";
let layer = 0,
  active = 3;
const sets = [21, 76, 13, 26.5, 67.5, 3];
all("#layers button").forEach(
  (button, i) =>
    (button.onclick = () => {
      layer = i;
      select("#layers", i);
      showMuscles(active);
    }),
);
const levels = [3, 2, 3, 3, 3, 2];
function select(parent, index) {
  all(parent + " button").forEach((button, i) =>
    button.setAttribute("aria-pressed", i === index),
  );
}
function showMuscles(index) {
  active = index;
  select("#muscles", index);
  const mode = layer;
  all("[data-part]").forEach((layer) => {
    const part = Number(layer.dataset.part);
    layer.style.backgroundColor =
      mode === 2
        ? "#42ca91"
        : mode === 1
          ? "#ffffff"
          : levels[part] === 3
            ? "#54d6c7"
            : "#edc75b";
    layer.style.opacity =
      mode === 1 ? 0.15 + (0.85 * sets[part]) / 76 : mode === 2 ? 0.87 : "";
    layer.classList.toggle("on", index === part);
  });
  if (mode === 2) {
    $("#rank").textContent = t(
      "18 из 18 групп готовы · пример",
      "18 of 18 groups ready · example",
    );
    return;
  }
  const group = all("#muscles button")[index].querySelector(
    en ? "[lang=en]" : "[lang=ru]",
  );
  if (mode === 1) {
    $("#rank").textContent =
      group.textContent +
      " · " +
      sets[index].toLocaleString(en ? "en" : "ru") +
      t(" подх. за 30 дней", " sets in 30 days");
    return;
  }
  $("#rank").textContent =
    group.textContent +
    " · " +
    (levels[index] === 3 ? t("Платина", "Platinum") : t("Золото", "Gold")) +
    ([1, 3].includes(index) ? " II" : "");
}
all("[data-group]").forEach(
  (b) => (b.onclick = () => showMuscles(+b.dataset.group)),
);
showMuscles(3);
const days = [
  [
    "program",
    "prog",
    "Выбери программу",
    "Choose a plan",
    "Начни с тренировки на верх тела. Проверь список упражнений и время до старта.",
    "Start with an upper-body workout. Review exercises and duration.",
  ],
  [
    "ready",
    "rec",
    "Проверь восстановление",
    "Check your recovery",
    "Посмотри, какие мышцы уже готовы к следующей нагрузке.",
    "See which muscles are ready for your next session.",
  ],
  [
    "workout",
    "tgt",
    "Добавь повтор",
    "Add a rep",
    "Сравни прошлый подход с сегодняшней целью. Запиши результат между подходами.",
    "Check your last set and today’s target, then log your result.",
  ],
  [
    "recipes",
    "food",
    "Спланируй завтрак",
    "Plan breakfast",
    "Подбери рецепт по калорийности и добавь его в дневник.",
    "Choose a recipe by calories and add it to your diary.",
  ],
  [
    "load",
    "load",
    "Сравни нагрузку",
    "Compare muscle groups",
    "Карта показывает, какие мышцы получают больше нагрузки.",
    "The map shows which muscles get the most work.",
  ],
  [
    "club",
    "lb",
    "Поделись результатом",
    "Share your progress",
    "Опубликуй тренировку в Клубе и посмотри результаты друзей.",
    "Share your session in the Club and check in with friends.",
  ],
  [
    "history",
    "prof",
    "Подведи итоги",
    "Review your week",
    "Вспомни тренировки недели и посмотри свои рекорды.",
    "Review your sessions and personal records.",
  ],
];
function day(index) {
  select("#week", index);
  const [img, english, ru, title, desc, copy] = days[index];
  $("#daytitle").textContent = t(ru, title);
  $("#daytext").textContent = t(desc, copy);
  const image = $(".week img");
  image.src = (en ? "img/en/" + english : "motion/" + img) + ".webp";
  image.alt = t(ru, title);
  reveal(image);
}
all("[data-day]").forEach((b) => (b.onclick = () => day(+b.dataset.day)));
day(0);
const atlas = $(".atlas");
const stories = all(".story");
const shelf = $(".shelf");
const hero = $(".showcase");
const clamp = (n) => Math.min(1, Math.max(0, n));
let queued = false;
function paint() {
  queued = false;
  const h = innerHeight,
    wide = innerWidth > 880;
  const scenes = stories.map((s) => s.getBoundingClientRect());
  const atlasTop = atlas.getBoundingClientRect().top;
  const gallery = shelf.getBoundingClientRect();
  const delta = Math.max(0, shelf.scrollWidth - innerWidth);
  const still = motion.matches;
  atlas.style.setProperty(
    "--scan",
    still ? "100%" : clamp((h - atlasTop) / (0.55 * h)) * 100 + "%",
  );
  hero.style.setProperty(
    "--y",
    still ? "0px" : Math.min(56, scrollY * 0.09) + "px",
  );
  scenes.forEach(({ top, bottom, height }, i) => {
    if (top > h || bottom < 0) return;
    const x = still
      ? 0
      : (clamp((h - top) / (height + h)) - 0.5) * (wide ? 2 : 0.8);
    const style = stories[i].style;
    style.setProperty("--tilt", x * (i === 2 ? -36 : 36) + "deg");
    style.setProperty("--turn", x * 10 + "deg");
    style.setProperty("--offset", -x * 94 + "px");
  });
  if (wide && !still)
    shelf.style.setProperty(
      "--shelf",
      -delta * clamp((h - gallery.top) / (h + gallery.height)) + "px",
    );
}
function update() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(paint);
  }
}
addEventListener("scroll", update, { passive: true });
addEventListener("resize", update);
motion.addEventListener("change", update);
paint();
if (
  [
    "#load",
    "#screens",
    "#recovery",
    "#progression",
    "#exercises",
    "#privacy",
    "#features",
    "#demo",
  ].includes(location.hash)
)
  location.replace("features.html" + location.search + location.hash);
