(function initHeroVideo() {
  const video = document.querySelector('.hero__bg-video');
  if (!video) return;

  const isMobile = window.matchMedia('(max-width: 600px)').matches;
  const targetSrc = isMobile ? video.dataset.srcMob : video.dataset.srcDesktop;
  const targetPoster = isMobile ? video.dataset.posterMob : video.dataset.posterDesktop;

  if (targetPoster) {
    video.setAttribute('poster', targetPoster);
  }

  if (!targetSrc) return;

  const loadAndPlayVideo = () => {
    video.src = targetSrc;
    video.load();

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
      });
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              video.play().catch(() => { });
            } else {
              video.pause();
            }
          });
        },
        { threshold: 0.05 }
      );

      observer.observe(video);
    }
  };

  if (document.readyState === 'complete') {
    setTimeout(loadAndPlayVideo, 150);
  } else {
    window.addEventListener('load', () => setTimeout(loadAndPlayVideo, 150), { once: true });
  }
})();