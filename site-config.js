/*
 * VibePage website: edit the values in SITE once, every page reads them.
 * Price IDs must match premium.js (extension) and license-worker/worker.js.
 */
window.SITE = {
  // Fill in after the extension is published (empty = "Coming soon" buttons).
  chromeStoreUrl: "",
  cursorStudioUrl: "https://chromewebstore.google.com/detail/cursor-studio-%E2%80%93-animated/hpnjccjokfkjcgcbhklcbibkmbkkdpkj",
  kofiUrl: "https://ko-fi.com/pluong06",
  supportEmail: "luongshinichi@gmail.com",

  paddle: {
    environment: "production", // "sandbox" while testing with test cards
    clientToken: "live_3528247d6b3daf1a7c411fdedfa" // same Paddle account as E-Com Assistant
  },

  // Paddle price IDs. Empty = checkout shows "coming soon".
  prices: {
    monthly: "",
    yearly: "",
    lifetime: ""
  }
};

/* ---------------------------------------------------------------------------
 * Paddle checkout (overlay). After payment → activate.html?key=txn_...
 * ------------------------------------------------------------------------- */
let paddleReady = null;

function paddleConfigured() {
  return /^(live|test)_/.test(window.SITE.paddle.clientToken || "");
}

function loadPaddle() {
  if (paddleReady) return paddleReady;
  paddleReady = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    s.onload = () => {
      const cfg = window.SITE.paddle;
      if (cfg.environment === "sandbox") Paddle.Environment.set("sandbox");
      Paddle.Initialize({
        token: cfg.clientToken,
        eventCallback: (e) => {
          if (e.name === "checkout.completed" && e.data && e.data.transaction_id) {
            const url = new URL("activate.html", location.href);
            url.search = `?key=${encodeURIComponent(e.data.transaction_id)}`;
            setTimeout(() => (location.href = url.href), 1500);
          }
        }
      });
      resolve();
    };
    s.onerror = () => reject(new Error("Could not load Paddle checkout. Please try again."));
    document.head.appendChild(s);
  });
  return paddleReady;
}

async function openCheckout(plan) {
  const priceId = window.SITE.prices[plan];
  if (!priceId || !paddleConfigured()) {
    alert(`Pro checkout is opening very soon! Email ${window.SITE.supportEmail} if you'd like to buy now.`);
    return;
  }
  try {
    await loadPaddle();
    Paddle.Checkout.open({
      items: [{ priceId, quantity: 1 }],
      settings: { displayMode: "overlay", theme: "dark", allowLogout: true }
    });
  } catch (err) {
    alert(err.message);
  }
}

/* ---------------------------------------------------------------------------
 * Page wiring
 * ------------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  const S = window.SITE;
  const params = new URLSearchParams(location.search);

  // Opened by the extension right after install → welcome mode.
  if (params.has("installed")) {
    document.body.classList.add("installed");
    document.title = "Welcome to VibePage! 🎉";
  }

  document.querySelectorAll("[data-checkout]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      openCheckout(a.dataset.checkout);
    });
  });

  // ?buy=yearly (from the extension's popup) → open checkout right away.
  // ?_ptxn=... (Paddle payment links, renewals) → Paddle.js opens that checkout itself.
  const buy = params.get("buy");
  if (buy && buy in S.prices) openCheckout(buy);
  else if (params.has("_ptxn") && paddleConfigured()) loadPaddle();

  document.querySelectorAll("[data-store]").forEach((a) => {
    if (S.chromeStoreUrl) {
      a.href = S.chromeStoreUrl;
    } else {
      a.removeAttribute("href");
      a.classList.add("disabled");
      a.textContent = "Coming soon to Chrome Web Store";
    }
  });
  document.querySelectorAll("[data-cursor-studio]").forEach((a) => (a.href = S.cursorStudioUrl));
  document.querySelectorAll("[data-kofi]").forEach((a) => (a.href = S.kofiUrl));
  document.querySelectorAll("[data-email]").forEach((a) => {
    a.href = `mailto:${S.supportEmail}?subject=VibePage`;
    if (!a.textContent.trim()) a.textContent = S.supportEmail;
  });

  // Activate page: show the license key passed from checkout.
  const key = (params.get("key") || "").trim();
  const keyBox = document.getElementById("keyBox");
  if (keyBox) {
    if (/^txn_[a-z0-9]{26}$/i.test(key)) {
      document.getElementById("keyValue").textContent = key;
      keyBox.classList.remove("hidden");
      document.getElementById("copyKey").addEventListener("click", async (e) => {
        try {
          await navigator.clipboard.writeText(key);
          e.target.textContent = "✓ Copied";
        } catch (_) {
          getSelection().selectAllChildren(document.getElementById("keyValue"));
        }
      });
    } else {
      const noKey = document.getElementById("noKey");
      if (noKey) noKey.classList.remove("hidden");
    }
  }

  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  startHeroSnow();
  startSiteBuddy();
});

/* ---------------------------------------------------------------------------
 * Live demo: snow in the hero + a penguin riding this page's scrollbar
 * ------------------------------------------------------------------------- */
function startHeroSnow() {
  const canvas = document.getElementById("heroCanvas");
  if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  const flakes = [];

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.offsetWidth;
    h = canvas.offsetHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  addEventListener("resize", resize, { passive: true });

  for (let i = 0; i < 70; i++) {
    flakes.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.5 + Math.random() * 3,
      vy: 0.5 + Math.random() * 1.2,
      wob: Math.random() * Math.PI * 2,
      a: 0.4 + Math.random() * 0.5
    });
  }

  (function tick() {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.wob += 0.02;
      f.x += Math.sin(f.wob) * 0.4;
      f.y += f.vy;
      if (f.y > h + 5) {
        f.y = -5;
        f.x = Math.random() * w;
      }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${f.a})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  })();
}

function startSiteBuddy() {
  const el = document.getElementById("siteBuddy");
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const inner = el.querySelector("span");
  let last = scrollY;
  let idle = null;

  function place() {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    el.style.transform = `translateY(${8 + p * (innerHeight - el.offsetHeight - 16)}px)`;
  }

  addEventListener(
    "scroll",
    () => {
      const dy = scrollY - last;
      last = scrollY;
      inner.style.transform = `rotate(${dy > 0 ? 12 : -12}deg)`;
      clearTimeout(idle);
      idle = setTimeout(() => (inner.style.transform = "rotate(0deg)"), 220);
      requestAnimationFrame(place);
    },
    { passive: true }
  );
  addEventListener("resize", place, { passive: true });
  el.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
  place();
}
