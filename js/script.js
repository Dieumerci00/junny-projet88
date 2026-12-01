// Photo carousel with accessible controls and visibility-aware autoplay.
const photos = ["images/photo1.jpg", "images/photo2.jpg"];
const delay = 5000;
const photoElement = document.getElementById("profilePhoto");
const counterElement = document.getElementById("photoCounter");
const prevButton = document.getElementById("prevBtn");
const nextButton = document.getElementById("nextBtn");
const autoplayButton = document.getElementById("autoplayBtn");
const photoCarousel = document.getElementById("photoCarousel");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let currentIndex = 0;
let timer = null;
let transitionTimer = null;
let isPlaying = !reduceMotion.matches;

function updateAutoplayButton() {
  const label = isPlaying ? "Pause slideshow" : "Play slideshow";
  autoplayButton.innerHTML = `<i class="bi ${isPlaying ? "bi-pause-fill" : "bi-play-fill"}"></i> ${label}`;
  autoplayButton.setAttribute("aria-label", label);
  autoplayButton.setAttribute("aria-pressed", String(isPlaying));
}

function showPhoto() {
  photoElement.classList.add("fade-out");
  window.clearTimeout(transitionTimer);
  transitionTimer = window.setTimeout(() => {
    photoElement.src = photos[currentIndex];
    counterElement.textContent = `Photo ${currentIndex + 1} / ${photos.length}`;
    photoElement.classList.remove("fade-out");
  }, reduceMotion.matches ? 0 : 400);
}

function go(step) {
  currentIndex = (currentIndex + step + photos.length) % photos.length;
  showPhoto();
}

function stopTimer() {
  window.clearInterval(timer);
  timer = null;
}

function startTimer() {
  stopTimer();
  if (isPlaying && !document.hidden) {
    timer = window.setInterval(() => go(1), delay);
  }
}

nextButton.addEventListener("click", () => {
  go(1);
  startTimer();
});
prevButton.addEventListener("click", () => {
  go(-1);
  startTimer();
});
photoCarousel.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") {
    event.preventDefault();
    go(1);
    startTimer();
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    go(-1);
    startTimer();
  }
});
let swipeStartX = null;
photoCarousel.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "touch") {
    swipeStartX = event.clientX;
  }
});
photoCarousel.addEventListener("pointerup", (event) => {
  if (swipeStartX === null) return;
  const swipeDistance = event.clientX - swipeStartX;
  swipeStartX = null;
  if (Math.abs(swipeDistance) < 45) return;
  go(swipeDistance < 0 ? 1 : -1);
  startTimer();
});
autoplayButton.addEventListener("click", () => {
  isPlaying = !isPlaying;
  updateAutoplayButton();
  startTimer();
});
document.addEventListener("visibilitychange", startTimer);
reduceMotion.addEventListener("change", (event) => {
  if (event.matches) {
    isPlaying = false;
    updateAutoplayButton();
    stopTimer();
  }
});

updateAutoplayButton();
startTimer();

async function copyText(value) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const temporaryInput = document.createElement("textarea");
  temporaryInput.value = value;
  temporaryInput.setAttribute("readonly", "");
  temporaryInput.style.position = "fixed";
  temporaryInput.style.opacity = "0";
  document.body.appendChild(temporaryInput);
  temporaryInput.select();
  const copied = document.execCommand("copy");
  temporaryInput.remove();
  if (!copied) {
    throw new Error("The browser could not copy the number.");
  }
}

document.querySelectorAll(".copy-btn").forEach((button) => {
  const feedback = button.parentElement.nextElementSibling;
  let feedbackTimer = null;

  button.addEventListener("click", async () => {
    button.disabled = true;
    window.clearTimeout(feedbackTimer);
    try {
      await copyText(button.dataset.copyValue);
      feedback.textContent = "Copied!";
      button.innerHTML = '<i class="bi bi-check2"></i>';
    } catch (error) {
      console.error("Could not copy the number to the clipboard.", error);
      feedback.textContent = "Copy failed. Please copy the number manually.";
      button.innerHTML = '<i class="bi bi-exclamation-lg"></i>';
    } finally {
      button.disabled = false;
      feedbackTimer = window.setTimeout(() => {
        feedback.textContent = "";
        button.innerHTML = '<i class="bi bi-clipboard"></i>';
      }, 2500);
    }
  });
});

// Lightweight ambient particles; the CSS gradient remains as a no-canvas fallback.
if (!reduceMotion.matches && document.body.classList.contains("theme-black")) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (context) {
    canvas.className = "ambient-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);

    const pointer = { x: -1000, y: -1000, active: false };
    const particles = [];
    const ripples = [];
    let width = 0;
    let height = 0;

    function resizeCanvas() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const count = Math.min(70, Math.floor((width * height) / 18000));
      particles.length = 0;
      for (let index = 0; index < count; index += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 1.8 + 0.6,
          speed: Math.random() * 0.22 + 0.06,
          drift: (Math.random() - 0.5) * 0.2,
          velocityX: 0,
          velocityY: 0
        });
      }
    }

    function animate() {
      context.clearRect(0, 0, width, height);
      particles.forEach((particle) => {
        if (pointer.active) {
          const dx = particle.x - pointer.x;
          const dy = particle.y - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 0 && distance < 170) {
            const force = (1 - distance / 170) * 0.9;
            particle.velocityX += (dx / distance) * force;
            particle.velocityY += (dy / distance) * force;
          }
        }
        particle.velocityX *= 0.94;
        particle.velocityY *= 0.94;
        particle.y -= particle.speed;
        particle.x += particle.drift + particle.velocityX;
        particle.y += particle.velocityY;
        if (particle.y < -4) {
          particle.y = height + 4;
          particle.x = Math.random() * width;
        }

        const distance = Math.hypot(pointer.x - particle.x, pointer.y - particle.y);
        const opacity = distance < 170 ? 0.95 : 0.42;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(210, 105, 30, ${opacity})`;
        context.fill();
      });
      if (pointer.active) {
        const glow = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 190);
        glow.addColorStop(0, "rgba(210, 105, 30, 0.2)");
        glow.addColorStop(1, "rgba(210, 105, 30, 0)");
        context.fillStyle = glow;
        context.fillRect(pointer.x - 190, pointer.y - 190, 380, 380);
      }
      for (let index = ripples.length - 1; index >= 0; index -= 1) {
        const ripple = ripples[index];
        ripple.radius += 3.5;
        ripple.opacity -= 0.018;
        if (ripple.opacity <= 0) {
          ripples.splice(index, 1);
          continue;
        }
        context.beginPath();
        context.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
        context.strokeStyle = `rgba(210, 105, 30, ${ripple.opacity})`;
        context.lineWidth = 2;
        context.stroke();
      }
      window.requestAnimationFrame(animate);
    }

    window.addEventListener("resize", resizeCanvas, { passive: true });
    window.addEventListener("pointermove", (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    }, { passive: true });
    window.addEventListener("pointerout", (event) => {
      if (!event.relatedTarget) pointer.active = false;
    });
    window.addEventListener("pointerdown", (event) => {
      ripples.push({ x: event.clientX, y: event.clientY, radius: 4, opacity: 0.85 });
    }, { passive: true });
    resizeCanvas();
    animate();
  }
}
