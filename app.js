(() => {
  "use strict";

  const STORAGE_KEYS = {
    PRODUCTS: "wrapagain_mvp_products_v2",
    GUIDES: "wrapagain_mvp_guides_v2",
    CART: "wrapagain_mvp_cart_v2",
  };

  function createFabricSvg(label, bgHex, accentHex, patternType = "weave") {
    const pattern =
      patternType === "dots"
        ? `<pattern id="p" width="24" height="24" patternUnits="userSpaceOnUse">
             <circle cx="12" cy="12" r="2.2" fill="rgba(255,255,255,0.22)"/>
           </pattern>`
        : `<pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse">
             <path d="M0 8h16M8 0v16" stroke="rgba(255,255,255,0.14)" stroke-width="1.5"/>
           </pattern>`;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${bgHex}"/>
            <stop offset="100%" stop-color="${accentHex}"/>
          </linearGradient>
          ${pattern}
        </defs>
        <rect width="640" height="400" fill="url(#g)"/>
        <rect width="640" height="400" fill="url(#p)"/>
        <rect x="130" y="145" width="380" height="110" rx="16" fill="rgba(15,23,42,0.28)"/>
        <text x="50%" y="51%" dominant-baseline="middle" text-anchor="middle"
              fill="#ffffff" font-family="Segoe UI, Arial, sans-serif"
              font-size="28" font-weight="700">${escapeXml(label)}</text>
      </svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg.trim());
  }

  function escapeXml(str) {
    return String(str).replace(/[<>&'"]/g, (ch) => {
      switch (ch) {
        case "<": return "&lt;";
        case ">": return "&gt;";
        case "&": return "&amp;";
        case "'": return "&apos;";
        case '"': return "&quot;";
        default: return ch;
      }
    });
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  // 3 Stoffe als Vorlage mit Maßen als Größen
  const DEFAULT_PRODUCTS = [
    {
      id: "stoff-1",
      name: "Bio-Baumwoll-Canvas (Natur)",
      price: 14.9,
      sizes: ["50 × 140 cm", "100 × 140 cm", "200 × 140 cm"],
      description: "Robuster, ungebleichter Baumwollstoff (280 g/m²) – ideal für Tote Bags, Beutel und Home-Deko.",
      image: createFabricSvg("Bio-Baumwoll-Canvas", "#785a3c", "#a6825b", "weave"),
    },
    {
      id: "stoff-2",
      name: "Leinenstoff Gewaschen (Salbei)",
      price: 18.9,
      sizes: ["50 × 145 cm", "100 × 145 cm", "200 × 145 cm"],
      description: "Weich vorgewaschenes Reinleinen (190 g/m²) mit edlem Fall für Tücher, Kissen und Taschen.",
      image: createFabricSvg("Leinen Salbei", "#3f624d", "#5f8a70", "weave"),
    },
    {
      id: "stoff-3",
      name: "Furoshiki-Popeline (Indigo)",
      price: 12.5,
      sizes: ["50 × 50 cm", "70 × 70 cm", "100 × 100 cm"],
      description: "Feine, dicht gewebte Baumwoll-Popeline (130 g/m²) für Geschenk-Wraps, Knoten-Taschen & Wachstücher.",
      image: createFabricSvg("Furoshiki-Popeline", "#1e3a8a", "#3b82f6", "dots"),
    },
  ];

  // 3 Videos wie man Stoffe verarbeitet
  const DEFAULT_GUIDES = [
    {
      id: "guide-1",
      title: "Furoshiki: Stoff als Geschenk & Tasche knoten",
      youtubeId: "kR5d134G9mQ",
      productTag: "Furoshiki-Popeline (Indigo)",
      steps:
        "1. Quadratisches Tuch diagonal ausbreiten.\n2. Gegenstand mittig platzieren.\n3. Gegenüberliegende Ecken straff verknoten – ganz ohne Nähen.",
    },
    {
      id: "guide-2",
      title: "Einfache Tote Bag aus Canvas nähen",
      youtubeId: "dO8201r3g1M",
      productTag: "Bio-Baumwoll-Canvas (Natur)",
      steps:
        "1. Zwei Rechtecke (40 × 45 cm) und zwei Träger (60 × 8 cm) zuschneiden.\n2. Seiten und Boden rechts auf rechts zusammennähen.\n3. Oberkante umschlagen und Träger feststeppen.",
    },
    {
      id: "guide-3",
      title: "Wiederverwendbare Bienenwachstücher selber machen",
      youtubeId: "p9G6_4n-c1Q",
      productTag: "Leinenstoff / Popeline",
      steps:
        "1. Dünnen Baumwollstoff mit Zickzackschere zuschneiden.\n2. Gleichmäßig mit Bienenwachspastillen bestreuen.\n3. Zwischen Backpapier bei 80 °C im Ofen schmelzen & abkühlen lassen.",
    },
  ];

  // State
  let products = loadJson(STORAGE_KEYS.PRODUCTS, DEFAULT_PRODUCTS);
  let guides = loadJson(STORAGE_KEYS.GUIDES, DEFAULT_GUIDES);
  let cart = loadJson(STORAGE_KEYS.CART, []);
  const selectedSizes = {};

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    localStorage.setItem(STORAGE_KEYS.GUIDES, JSON.stringify(guides));
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }

  function formatPrice(value) {
    return Number(value).toFixed(2).replace(".", ",") + " €";
  }

  // Robust YouTube ID extractor (supports links without https://, shorts, youtu.be, m.youtube, embed, raw ID)
  function extractYoutubeId(input) {
    const trimmed = String(input || "").trim();
    if (!trimmed) return null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      return trimmed;
    }

    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const url = new URL(withProtocol);
      if (url.hostname.includes("youtu.be")) {
        const id = url.pathname.replace(/^\/+/, "").split("/")[0];
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (url.searchParams.has("v")) {
        const id = url.searchParams.get("v");
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      const match = url.pathname.match(/\/(embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/);
      if (match) return match[2];
    } catch {
      // Fallback regex
      const fallback = trimmed.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/);
      if (fallback) return fallback[1];
    }
    return null;
  }

  // Toast helper
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  // Render Shop Products
  function renderProducts() {
    const container = document.getElementById("productList");
    if (!products.length) {
      container.innerHTML =
        '<div class="empty-state">Noch keine Stoffe vorhanden. Über <strong>Verwalten</strong> kannst du welche anlegen.</div>';
      return;
    }

    container.innerHTML = products
      .map((product) => {
        const sizes = product.sizes && product.sizes.length ? product.sizes : ["Standard"];
        if (!selectedSizes[product.id] || !sizes.includes(selectedSizes[product.id])) {
          selectedSizes[product.id] = sizes[0];
        }
        const activeSize = selectedSizes[product.id];

        const sizeButtons = sizes
          .map(
            (size) => `
              <button
                type="button"
                class="size-pill ${size === activeSize ? "active" : ""}"
                data-action="select-size"
                data-product-id="${escapeHtml(product.id)}"
                data-size="${escapeHtml(size)}"
              >${escapeHtml(size)}</button>
            `
          )
          .join("");

        return `
          <article class="product-card">
            <div class="product-image-wrap">
              <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" />
            </div>
            <div class="product-body">
              <div class="product-top">
                <h3 class="product-title">${escapeHtml(product.name)}</h3>
                <span class="product-price">${formatPrice(product.price)}</span>
              </div>
              ${product.description ? `<p class="product-desc">${escapeHtml(product.description)}</p>` : ""}
              <div>
                <span class="size-label">Maße wählen:</span>
                <div class="size-pills">${sizeButtons}</div>
              </div>
              <button
                type="button"
                class="btn-primary full-width"
                data-action="add-to-cart"
                data-product-id="${escapeHtml(product.id)}"
              >
                In den Warenkorb (${escapeHtml(activeSize)})
              </button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  // Render Manage Product List inside Modal
  function renderManageProducts() {
    const list = document.getElementById("manageProductList");
    if (!products.length) {
      list.innerHTML = '<div class="empty-state">Keine Stoffe angelegt.</div>';
      return;
    }

    list.innerHTML = products
      .map(
        (product) => `
          <div class="manage-item">
            <div class="manage-item-info">
              <img class="manage-thumb" src="${escapeHtml(product.image)}" alt="" />
              <div class="manage-text">
                <strong>${escapeHtml(product.name)}</strong>
                <span>${formatPrice(product.price)} · ${(product.sizes || []).map(escapeHtml).join(", ")}</span>
              </div>
            </div>
            <button
              type="button"
              class="btn-delete"
              data-action="delete-product"
              data-product-id="${escapeHtml(product.id)}"
            >Löschen</button>
          </div>
        `
      )
      .join("");
  }

  // Render YouTube Guides (handles both http(s):// inline iframe and file:// thumbnail+play)
  function renderGuides() {
    const container = document.getElementById("guideList");
    if (!guides.length) {
      container.innerHTML =
        '<div class="empty-state">Noch keine Anleitungen vorhanden. Tippe oben auf <strong>+ Video</strong>, um ein YouTube-Video hinzuzufügen.</div>';
      return;
    }

    const isFileProtocol = window.location.protocol === "file:";

    container.innerHTML = guides
      .map((guide) => {
        const ytId = escapeHtml(guide.youtubeId);
        const watchUrl = `https://www.youtube.com/watch?v=${ytId}`;
        const thumbUrl = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;

        const mediaHtml = isFileProtocol
          ? `
            <a class="video-thumb-link" href="${watchUrl}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(guide.title)} auf YouTube öffnen">
              <img src="${thumbUrl}" alt="${escapeHtml(guide.title)}" loading="lazy" />
              <span class="yt-play-btn" aria-hidden="true"></span>
            </a>
          `
          : `
            <iframe
              src="https://www.youtube.com/embed/${ytId}?rel=0&playsinline=1"
              title="${escapeHtml(guide.title)}"
              referrerpolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowfullscreen
              loading="lazy"
            ></iframe>
          `;

        return `
          <article class="guide-card">
            <div class="video-container">
              ${mediaHtml}
            </div>
            <div class="video-footer-bar">
              <span>${isFileProtocol ? "Lokale Vorschau (file://)" : "YouTube Player"}</span>
              <a class="video-ext-link" href="${watchUrl}" target="_blank" rel="noopener noreferrer">Auf YouTube öffnen ↗</a>
            </div>
            <div class="guide-body">
              <div class="guide-meta">
                ${
                  guide.productTag
                    ? `<span class="guide-tag">${escapeHtml(guide.productTag)}</span>`
                    : "<span></span>"
                }
                <button
                  type="button"
                  class="guide-delete-btn"
                  data-action="delete-guide"
                  data-guide-id="${escapeHtml(guide.id)}"
                >Entfernen</button>
              </div>
              <h3 class="guide-title">${escapeHtml(guide.title)}</h3>
              ${guide.steps ? `<p class="guide-steps">${escapeHtml(guide.steps)}</p>` : ""}
            </div>
          </article>
        `;
      })
      .join("");
  }

  // Render Preset Summary
  function renderPresetSummary() {
    const el = document.getElementById("presetSummary");
    el.innerHTML = `
      <div>
        <strong>${products.length}</strong>
        <span>Stoffe im Shop</span>
      </div>
      <div>
        <strong>${guides.length}</strong>
        <span>Video-Anleitungen</span>
      </div>
    `;
  }

  // Render Cart Badge & Modal
  function renderCart() {
    const badge = document.getElementById("cartBadge");
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
    badge.textContent = totalCount;
    badge.hidden = totalCount === 0;

    const itemsEl = document.getElementById("cartItems");
    const footerEl = document.getElementById("cartFooter");
    const totalPriceEl = document.getElementById("cartTotalPrice");

    if (!cart.length) {
      itemsEl.innerHTML = '<div class="empty-state">Dein Warenkorb ist noch leer.</div>';
      footerEl.hidden = true;
      return;
    }

    let total = 0;
    itemsEl.innerHTML = cart
      .map((item, idx) => {
        total += item.price * item.qty;
        return `
          <div class="cart-item">
            <div class="cart-item-info">
              <strong>${escapeHtml(item.name)}</strong>
              <span>Maße: ${escapeHtml(item.size)} · ${formatPrice(item.price)}</span>
            </div>
            <div class="cart-qty">
              <button type="button" class="qty-btn" data-action="cart-dec" data-idx="${idx}">-</button>
              <span>${item.qty}</span>
              <button type="button" class="qty-btn" data-action="cart-inc" data-idx="${idx}">+</button>
            </div>
          </div>
        `;
      })
      .join("");

    totalPriceEl.textContent = formatPrice(total);
    footerEl.hidden = false;
  }

  // Modal Controls
  function openModal(id) {
    document.getElementById(id).hidden = false;
  }

  function closeModal(id) {
    document.getElementById(id).hidden = true;
  }

  // Tab Navigation (keeps mobile bottom-nav and desktop header-nav in sync)
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      document.querySelectorAll(".nav-item").forEach((b) => {
        b.classList.toggle("active", b.dataset.target === targetId);
      });

      document.querySelectorAll(".view").forEach((view) => {
        const isTarget = view.id === targetId;
        view.hidden = !isTarget;
        view.classList.toggle("active", isTarget);
      });
    });
  });

  // Header & Modal Buttons
  document.getElementById("presetBtn").addEventListener("click", () => {
    renderPresetSummary();
    openModal("presetModal");
  });

  document.getElementById("manageShopBtn").addEventListener("click", () => {
    renderManageProducts();
    openModal("manageShopModal");
  });

  document.getElementById("addGuideBtn").addEventListener("click", () => {
    openModal("addGuideModal");
  });

  document.getElementById("cartBtn").addEventListener("click", () => {
    renderCart();
    openModal("cartModal");
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) {
        backdrop.hidden = true;
      }
    });
  });

  // Save / Load Preset
  document.getElementById("exportPresetBtn").addEventListener("click", () => {
    const payload = {
      app: "Wrapagain",
      version: 1,
      exportedAt: new Date().toISOString(),
      products,
      guides,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `wrapagain-preset-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Preset als JSON gespeichert!");
  });

  document.getElementById("importPresetInput").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!Array.isArray(data.products) || !Array.isArray(data.guides)) {
        showToast("Ungültige Preset-Datei.");
        return;
      }

      products = data.products;
      guides = data.guides;
      saveState();
      renderProducts();
      renderManageProducts();
      renderGuides();
      renderPresetSummary();
      closeModal("presetModal");
      showToast(`Preset geladen (${products.length} Stoffe, ${guides.length} Videos)`);
    } catch {
      showToast("Fehler beim Lesen der Preset-Datei.");
    } finally {
      e.target.value = "";
    }
  });

  // Delegated Click Events for Product Grid
  document.getElementById("productList").addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;

    const { action, productId, size } = target.dataset;
    if (action === "select-size") {
      selectedSizes[productId] = size;
      renderProducts();
    } else if (action === "add-to-cart") {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      const chosenSize = selectedSizes[productId] || (product.sizes && product.sizes[0]) || "Standard";
      const existing = cart.find((c) => c.productId === productId && c.size === chosenSize);
      if (existing) {
        existing.qty += 1;
      } else {
        cart.push({
          productId: product.id,
          name: product.name,
          price: Number(product.price),
          size: chosenSize,
          qty: 1,
        });
      }
      saveState();
      renderCart();
      showToast(`${product.name} (${chosenSize}) hinzugefügt`);
    }
  });

  // Delegated Click Events for Manage Products
  document.getElementById("manageProductList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action='delete-product']");
    if (!btn) return;
    const id = btn.dataset.productId;
    products = products.filter((p) => p.id !== id);
    saveState();
    renderProducts();
    renderManageProducts();
    showToast("Stoff entfernt");
  });

  // Delegated Click Events for Guides
  document.getElementById("guideList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action='delete-guide']");
    if (!btn) return;
    const id = btn.dataset.guideId;
    guides = guides.filter((g) => g.id !== id);
    saveState();
    renderGuides();
    showToast("Anleitung entfernt");
  });

  // Delegated Click Events for Cart
  document.getElementById("cartItems").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    if (!cart[idx]) return;

    if (btn.dataset.action === "cart-inc") {
      cart[idx].qty += 1;
    } else if (btn.dataset.action === "cart-dec") {
      cart[idx].qty -= 1;
      if (cart[idx].qty <= 0) {
        cart.splice(idx, 1);
      }
    }
    saveState();
    renderCart();
  });

  document.getElementById("checkoutBtn").addEventListener("click", () => {
    cart = [];
    saveState();
    renderCart();
    closeModal("cartModal");
    showToast("MVP-Bestellung erfolgreich simuliert!");
  });

  // Add Product Form
  document.getElementById("addProductForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("prodName").value.trim();
    const price = parseFloat(document.getElementById("prodPrice").value);
    const sizesRaw = document.getElementById("prodSizes").value;
    const description = document.getElementById("prodDesc").value.trim();
    const imageUrl = document.getElementById("prodImageUrl").value.trim();
    const fileInput = document.getElementById("prodImageFile");

    const sizes = sizesRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (!name || Number.isNaN(price) || price <= 0 || !sizes.length) {
      showToast("Bitte Name, gültigen Preis und Maße angeben.");
      return;
    }

    let image = imageUrl || createFabricSvg(name.slice(0, 18), "#2563eb", "#0ea5e9", "weave");
    if (fileInput.files && fileInput.files[0]) {
      image = await readFileAsDataUrl(fileInput.files[0]);
    }

    products.unshift({
      id: "stoff-" + Date.now(),
      name,
      price,
      sizes,
      description,
      image,
    });

    saveState();
    renderProducts();
    renderManageProducts();
    e.target.reset();
    document.getElementById("prodSizes").value = "50 × 140 cm, 100 × 140 cm, 200 × 140 cm";
    showToast("Neuer Stoff angelegt!");
  });

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Reset Demo Data
  document.getElementById("resetDemoBtn").addEventListener("click", () => {
    products = structuredClone(DEFAULT_PRODUCTS);
    guides = structuredClone(DEFAULT_GUIDES);
    cart = [];
    saveState();
    renderProducts();
    renderManageProducts();
    renderGuides();
    renderCart();
    showToast("Wrapagain-Vorlage wiederhergestellt");
  });

  // Add YouTube Guide Form
  document.getElementById("addGuideForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("guideTitle").value.trim();
    const urlInput = document.getElementById("guideYoutubeUrl").value.trim();
    const productTag = document.getElementById("guideProductTag").value.trim();
    const steps = document.getElementById("guideSteps").value.trim();

    const youtubeId = extractYoutubeId(urlInput);
    if (!youtubeId) {
      showToast("Ungültiger YouTube-Link oder Video-ID.");
      return;
    }

    guides.unshift({
      id: "guide-" + Date.now(),
      title,
      youtubeId,
      productTag,
      steps,
    });

    saveState();
    renderGuides();
    e.target.reset();
    closeModal("addGuideModal");
    showToast("YouTube-Anleitung hinzugefügt!");
  });

  // Initial Render
  renderProducts();
  renderGuides();
  renderCart();
})();
