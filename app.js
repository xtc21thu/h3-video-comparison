"use strict";

const comparison = document.querySelector("#comparison");
const caseNav = document.querySelector("#cases");
const caseCount = document.querySelector("#case-count");
const sceneNumber = document.querySelector("#scene-number");
const sceneTitle = document.querySelector("#scene-title");
const videoGrid = document.querySelector("#videos");
const prompts = document.querySelector("#prompts");
const originalRequirements = document.querySelector("#original-requirements");
const previousBestPrompt = document.querySelector("#best-prompt");
const currentContextIRPrompt = document.querySelector("#current-context-ir-prompt");
const currentContextIRSource = document.querySelector("#current-context-ir-source");
const referenceCase = document.querySelector("#reference-case");
const prev = document.querySelector("#prev");
const next = document.querySelector("#next");

function videoCard(scene, method) {
  const card = document.createElement("figure");
  card.className = "card";
  const viewport = document.createElement("div");
  viewport.className = "viewport";
  const caption = document.createElement("figcaption");
  caption.className = "caption";
  const name = document.createElement("strong");
  name.textContent = method.name;
  caption.append(name);
  card.append(viewport, caption);

  const media = scene.videos[method.id];
  if (!media) {
    const pending = document.createElement("div");
    pending.className = "pending";
    pending.textContent = "视频待补入";
    viewport.append(pending);
    return card;
  }

  const button = document.createElement("button");
  button.className = "poster-button";
  button.type = "button";
  button.setAttribute("aria-label", `播放 ${method.name} · ${scene.title}`);
  const poster = document.createElement("img");
  poster.src = media.poster;
  poster.alt = "";
  const play = document.createElement("span");
  play.className = "play";
  play.setAttribute("aria-hidden", "true");
  play.textContent = "▶";
  button.append(poster, play);
  button.addEventListener("click", () => {
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.poster = media.poster;
    video.setAttribute("aria-label", `${method.name} · ${scene.title}`);
    video.addEventListener("play", () => {
      videoGrid.querySelectorAll("video").forEach((other) => {
        if (other !== video) other.pause();
      });
    });
    video.addEventListener("error", () => {
      const message = document.createElement("div");
      message.className = "play-error";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.textContent = "重试播放";
      retry.addEventListener("click", () => button.click());
      message.append("视频暂时无法加载", retry);
      viewport.replaceChildren(message);
      retry.focus();
    });
    viewport.replaceChildren(video);
    video.src = media.src;
    video.focus();
    video.play().catch(() => {});
  });
  viewport.append(button);
  return card;
}

async function start() {
  const response = await fetch("./cases.json?v=mi355x-current", {cache: "no-cache"});
  if (!response.ok) throw new Error("无法载入案例清单");
  const {cases, methods} = await response.json();
  if (!cases.length) throw new Error("暂无可播放案例");
  let index = 0;
  const links = cases.map((scene) => {
    const link = document.createElement("a");
    link.className = "case-link";
    link.href = `#${scene.id}`;
    const number = document.createElement("span");
    number.textContent = scene.id.slice(-2);
    const title = document.createElement("span");
    title.textContent = scene.title;
    link.append(number, title);
    return link;
  });
  caseNav.replaceChildren(...links);
  caseCount.textContent = `${cases.length} 个`;

  function showScene() {
    const found = cases.findIndex((scene) => `#${scene.id}` === location.hash);
    index = Math.max(0, found);
    const scene = cases[index];
    sceneNumber.textContent = `${scene.id.slice(-2)} / ${String(cases.length).padStart(2, "0")}`;
    sceneTitle.textContent = scene.title;
    links.forEach((link, position) => {
      if (position === index) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (caseNav.scrollWidth > caseNav.clientWidth) {
      const selected = links[index].getBoundingClientRect();
      const strip = caseNav.getBoundingClientRect();
      if (selected.left < strip.left) caseNav.scrollLeft += selected.left - strip.left;
      if (selected.right > strip.right) caseNav.scrollLeft += selected.right - strip.right;
    }
    prev.disabled = index === 0;
    next.disabled = index === cases.length - 1;
    videoGrid.querySelectorAll("video").forEach((video) => {
      video.pause();
      video.removeAttribute("src");
      video.load();
    });
    videoGrid.replaceChildren(...methods.map((method) => videoCard(scene, method)));
    originalRequirements.textContent = scene.original;
    previousBestPrompt.textContent = scene.prompt;
    const currentContextIR = scene.currentContextIR;
    currentContextIRPrompt.textContent = currentContextIR.prompt;
    currentContextIRSource.hidden = currentContextIR.source !== "deterministic_fallback_v6";
    currentContextIRSource.textContent = currentContextIR.guardPassed
      ? "本案例使用 Context-IR 的规则回退提示词。"
      : "本案例使用 Context-IR 的规则回退提示词，校验仍有未通过项。";
    referenceCase.hash = scene.id;
    prompts.hidden = false;
  }

  prev.addEventListener("click", () => { location.hash = cases[index - 1].id; });
  next.addEventListener("click", () => { location.hash = cases[index + 1].id; });
  window.addEventListener("hashchange", showScene);
  showScene();
}

start().catch(() => {
  sceneTitle.textContent = "案例暂时无法载入";
  comparison.querySelector(".scene-navigation").hidden = true;
});
