const status = document.querySelector(".playback-status");

for (const pair of document.querySelectorAll("[data-video-pair]")) {
  const button = pair.querySelector("button");
  const videos = [...pair.querySelectorAll("video")];

  function isPairPlaying() {
    return videos.every((video) => !video.paused && !video.ended);
  }

  function updateButton() {
    button.textContent = isPairPlaying() ? "暂停对照" : "同步播放";
  }

  for (const video of videos) {
    video.addEventListener("play", updateButton);
    video.addEventListener("pause", updateButton);
    video.addEventListener("ended", updateButton);
  }

  button.hidden = false;
  button.addEventListener("click", async () => {
    status.textContent = "";
    if (isPairPlaying()) {
      videos.forEach((video) => video.pause());
      return;
    }

    button.disabled = true;
    document.querySelectorAll("video").forEach((video) => video.pause());
    const results = await Promise.allSettled(videos.map(async (video, index) => {
      video.currentTime = 0;
      video.muted = index === 0;
      await video.play();
    }));
    button.disabled = false;
    updateButton();

    if (results.some((result) => result.status === "rejected")) {
      status.textContent = "同步播放未能启动，请使用视频自带的播放控件。";
    }
  });
}
