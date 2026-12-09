(() => {
  "use strict";

  const STORAGE_KEYS = {
    PRODUCTS: "werkstatt_mvp_products_v1",
    GUIDES: "werkstatt_mvp_guides_v1",
    CART: "werkstatt_mvp_cart_v1",
  };

  // Clean inline SVG placeholder generator so demo products always render reliably
  function createPlaceholderSvg(label, bgHex, accentHex) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${bgHex}"/>
            <stop offset="100%" stop-color="${accentHex}"/>
          </linearGradient>
        </defs>
        <rect width="640" height="400" fill="url(#g)"/>
        <circle cx="520" cy="90" r="70" fill="rgba(255,255,255,0.14)"/>
        <circle cx="110" cy="320" r="95" fill="rgba(255,255,255,0.10)"/>
        <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle"
              fill="#ffffff" font-family="Segoe UI, Arial, sans-serif"
              font-size="30" font-weight="700">${escapeXml(label)}</text>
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

  const DEFAULT_PRODUCTS = [
    {
      id: "prod-1",
      name: "Epoxidharz Kristallklar",
      price: 29.9,
      sizes: ["250 ml", "500 ml", "1 Liter", "5 Liter"],
      description: "Hochtransparentes 2K-Gießharz für Holz, Tische und Deko-Objekte.",
      image: createPlaceholderSvg("Epoxidharz 2K", "#1d4ed8", "#3b82f6"),
    },
    {
      id: "prod-2",
      name: "Hartwachsöl Natur Matt",
      price: 19.5,
      sizes: ["250 ml", "750 ml", "2,5 Liter"],
      description: "Atmungsaktiver Holzschutz für Arbeitsplatten, Möbel und Böden.",
      image: createPlaceholderSvg("Hartwachsöl", "#0f766e", "#14b8a6"),
    },
    {
      id: "prod-3",
      name: "Schleifvlies & Polier-Set",
      price: 14.9,
      sizes: ["Standard", "Profi-Pack"],
      description: "Feines Schleif- und Polierzubehör für ein perfektes Finish.",
      image: createPlaceholderSvg("Polier-Set", "#4338ca", "#6366f1"),
    },
  ];

  const DEFAULT_GUIDES = [
    {
      id: "guide-1",
      title: "Epoxidharz richtig mischen & blasenfrei gießen",
      youtubeId: "dQw4w9WgXcQ",
      productTag: "Epoxidharz Kristallklar",
      steps:
        "1. Harz und Härter exakt nach Gewicht abmessen.\n2. Mindestens 3 Minuten langsam umrühren.\n3. Nach dem Gießen Oberfläche kurz mit Heißluft entlüften.",
    },
    {
      id: "guide-2",
      title: "Holzoberfläche vorbereiten & ölen",
      youtubeId: "M7lc1UVf-VE",
      productTag: "Hartwachsöl Natur Matt",
      steps:
        "1. Holz mit Körnung 180–240 in Faserrichtung schleifen.\n2. Staub gründlich entfernen.\n3. Öl dünn auftragen und nach 20 Min. Überschuss abnehmen.",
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

  // Extract YouTube Video ID from watch, youtu.be, shorts, embed, or raw ID
  function extractYoutubeId(input) {
    const trimmed = String(input || "").trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      return trimmed;
    }
    try {
      const url = new URL(trimmed);
      if (url.hostname.includes("youtu.be")) {
        const id = url.pathname.replace("/", "").split("/")[0];
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (url.searchParams.has("v")) {
        const id = url.searchParams.get("v");
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      const match = url.pathname.match(/\/(embed|shorts|v)\/([a-zA-Z0-9_-]{11})/);
      if (match) return match[2];
    } catch {
      // Not a valid URL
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
    }, 2400);
  }

  // Render Shop Products
  function renderProducts() {
    const container = document.getElementById("productList");
    if (!products.length) {
      container.innerHTML =
        '<div class="empty-state">Noch keine Produkte vorhanden. Über <strong>Shop verwalten</strong> kannst du welche anlegen.</div>';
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
                <span class="size-label">Größe wählen:</span>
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
      list.innerHTML = '<div class="empty-state">Keine Produkte angelegt.</div>';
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

  // Render YouTube Guides
  function renderGuides() {
    const container = document.getElementById("guideList");
    if (!guides.length) {
      container.innerHTML =
        '<div class="empty-state">Noch keine Anleitungen vorhanden. Tippe oben auf <strong>+ Video</strong>, um ein YouTube-Video hinzuzufügen.</div>';
      return;
    }

    container.innerHTML = guides
      .map(
        (guide) => `
          <article class="guide-card">
            <div class="video-container">
              <iframe
                src="https://www.youtube-nocookie.com/embed/${escapeHtml(guide.youtubeId)}"
                title="${escapeHtml(guide.title)}"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
                loading="lazy"
              ></iframe>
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
        `
      )
      .join("");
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
              <span>Größe: ${escapeHtml(item.size)} · ${formatPrice(item.price)}</span>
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

  // Tab Navigation
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      document.querySelectorAll(".view").forEach((view) => {
        const isTarget = view.id === targetId;
        view.hidden = !isTarget;
        view.classList.toggle("active", isTarget);
      });
    });
  });

  // Header & Modal Buttons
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
    showToast("Produkt entfernt");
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
      showToast("Bitte Name, gültigen Preis und Größen angeben.");
      return;
    }

    let image = imageUrl || createPlaceholderSvg(name.slice(0, 18), "#2563eb", "#0ea5e9");
    if (fileInput.files && fileInput.files[0]) {
      image = await readFileAsDataUrl(fileInput.files[0]);
    }

    products.unshift({
      id: "prod-" + Date.now(),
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
    document.getElementById("prodSizes").value = "S, M, L";
    showToast("Neues Produkt angelegt!");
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
    showToast("Demo-Daten wiederhergestellt");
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
