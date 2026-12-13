// ZT: sevimlilar, ko'rilganlar, taqqoslash va umumiy yordamchilar
const ZT = {
  FAV_KEY: 'zenithtech_favorites',
  VIEWED_KEY: 'zenithtech_viewed',
  COMPARE_KEY: 'zenithtech_compare',
  MAX_COMPARE: 3,

  // Rasm topilmasa chiqadigan vaqtincha rasm
  placeholder:
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">' +
      '<rect width="100%" height="100%" fill="#1A1A1F"/>' +
      '<text x="50%" y="50%" fill="#D4AF37" font-family="Arial" font-size="22" ' +
      'text-anchor="middle" dominant-baseline="middle">ZenithTech</text></svg>'
    ),

  // Matnni HTML ichiga xavfsiz qo'yish uchun (", <, & belgilari buzmasligi uchun)
  esc(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));
  },

  formatPrice(n) {
    return n.toLocaleString('ru-RU') + " so'm";
  },

  // ----- Xotira bilan ishlash -----
  read(key) {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  write(key, list) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {
      // xotira yopiq bo'lsa ham sayt ishlayveradi
    }
  },

  // ----- Sevimlilar -----
  getFavorites() {
    return ZT.read(ZT.FAV_KEY);
  },

  isFavorite(id) {
    return ZT.getFavorites().includes(id);
  },

  toggleFavorite(id) {
    const favs = ZT.getFavorites();
    const index = favs.indexOf(id);
    if (index === -1) favs.push(id);
    else favs.splice(index, 1);
    ZT.write(ZT.FAV_KEY, favs);
    ZT.updateBadge();
    return index === -1;
  },

  updateBadge() {
    const el = document.getElementById('fav-count');
    if (!el) return;
    const n = ZT.getFavorites().length;
    el.textContent = n;
    el.hidden = n === 0;
  },

  // ----- Ko'rilganlar -----
  getViewed() {
    return ZT.read(ZT.VIEWED_KEY);
  },

  addViewed(id) {
    const list = ZT.getViewed().filter((x) => x !== id);
    list.unshift(id);
    ZT.write(ZT.VIEWED_KEY, list.slice(0, 12));
  },

  renderViewed(products, { section, row, excludeId }) {
    if (!section || !row) return;
    const items = ZT.getViewed()
      .filter((id) => id !== excludeId)
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean)
      .slice(0, 8);

    if (items.length === 0) {
      section.hidden = true;
      return;
    }
    row.innerHTML = items.map((p) => ZT.miniCardHTML(p)).join('');
    section.hidden = false;
  },

  // ----- Kichik xabar (toast) -----
  toast(message) {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = message;
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(ZT.toastTimer);
    ZT.toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  },

  bindFavButtons(container, onChange) {
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-fav]');
      if (!btn) return;

      const id = Number(btn.dataset.fav);
      const on = ZT.toggleFavorite(id);

      btn.classList.toggle('active', on);
      btn.textContent = on ? '♥' : '♡';
      btn.setAttribute('aria-pressed', String(on));
      ZT.toast(on ? "Sevimlilarga qo'shildi ♥" : "Sevimlilardan olib tashlandi");

      if (onChange) onChange(id, on);
    });
  },

  // ----- Taqqoslash -----
  getCompare() {
    return ZT.read(ZT.COMPARE_KEY);
  },

  isCompared(id) {
    return ZT.getCompare().some((item) => item.id === id);
  },

  // want = true bo'lsa qo'shadi, false bo'lsa olib tashlaydi
  toggleCompare(item, want) {
    const list = ZT.getCompare();
    const index = list.findIndex((x) => x.id === item.id);

    if (want) {
      if (index !== -1) return { ok: true };

      if (list.length && list[0].category !== item.category) {
        return {
          ok: false,
          message: `Faqat bir xil turdagi mahsulotlarni taqqoslash mumkin (${list[0].category})`,
        };
      }
      if (list.length >= ZT.MAX_COMPARE) {
        return {
          ok: false,
          message: `Ko'pi bilan ${ZT.MAX_COMPARE} ta mahsulotni taqqoslash mumkin`,
        };
      }
      list.push(item);
    } else if (index !== -1) {
      list.splice(index, 1);
    }

    ZT.write(ZT.COMPARE_KEY, list);
    ZT.renderCompareBar();
    return { ok: true };
  },

  removeCompare(id) {
    ZT.write(ZT.COMPARE_KEY, ZT.getCompare().filter((x) => x.id !== id));
    ZT.renderCompareBar();
  },

  clearCompare() {
    ZT.write(ZT.COMPARE_KEY, []);
    ZT.renderCompareBar();
  },

  // Sahifadagi "Taqqoslash" belgilarini xotiraga moslaydi
  syncCompareChecks() {
    document.querySelectorAll('[data-compare]').forEach((box) => {
      box.checked = ZT.isCompared(Number(box.dataset.compare));
    });
  },

  // Pastdagi yopishqoq taqqoslash paneli
  renderCompareBar() {
    const allowed =
      document.getElementById('product-grid') ||
      document.getElementById('product-page') ||
      document.getElementById('favorites-page');

    const list = ZT.getCompare();
    let bar = document.getElementById('compare-bar');

    if (!allowed || list.length === 0) {
      if (bar) bar.remove();
      document.body.classList.remove('has-compare-bar');
      ZT.syncCompareChecks();
      return;
    }

    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'compare-bar';
      bar.className = 'compare-bar';

      bar.addEventListener('click', (e) => {
        const removeBtn = e.target.closest('[data-compare-remove]');
        if (removeBtn) {
          ZT.removeCompare(Number(removeBtn.dataset.compareRemove));
          return;
        }
        if (e.target.closest('[data-compare-clear]')) {
          ZT.clearCompare();
          return;
        }
        if (e.target.closest('[data-compare-go]') && ZT.getCompare().length < 2) {
          e.preventDefault();
          ZT.toast('Taqqoslash uchun kamida 2 ta mahsulot tanlang');
        }
      });

      document.body.appendChild(bar);
    }

    bar.innerHTML = `
      <div class="compare-bar-inner">
        <div class="compare-items">
          ${list
            .map(
              (item) => `
            <div class="compare-chip">
              <img src="${ZT.esc(item.image)}" alt=""
                   onerror="this.onerror=null; this.src='${ZT.placeholder}'">
              <span>${ZT.esc(item.name)}</span>
              <button data-compare-remove="${item.id}" aria-label="Olib tashlash">✕</button>
            </div>`
            )
            .join('')}
        </div>
        <div class="compare-actions">
          <span class="compare-hint">${list.length} / ${ZT.MAX_COMPARE}</span>
          <a href="compare.html" class="btn ${list.length < 2 ? 'disabled' : ''}" data-compare-go>Taqqoslash</a>
          <button class="link-btn" data-compare-clear>Tozalash</button>
        </div>
      </div>`;

    document.body.classList.add('has-compare-bar');
    ZT.syncCompareChecks();
  },

  // Bir marta ulanadi, ichidagi hamma "Taqqoslash" belgilari uchun ishlaydi
  bindCompare(container) {
    container.addEventListener('change', (e) => {
      const box = e.target.closest('[data-compare]');
      if (!box) return;

      const item = {
        id: Number(box.dataset.compare),
        category: box.dataset.category,
        name: box.dataset.name,
        image: box.dataset.image,
      };

      const result = ZT.toggleCompare(item, box.checked);
      if (!result.ok) {
        box.checked = !box.checked;
        ZT.toast(result.message);
      }
    });
  },

  // ----- Shablonlar -----
  heartHTML(id) {
    const on = ZT.isFavorite(id);
    return `<button class="fav-btn ${on ? 'active' : ''}" data-fav="${id}"
              aria-label="Sevimlilarga qo'shish" aria-pressed="${on}">${on ? '♥' : '♡'}</button>`;
  },

  // Katalogdagi to'liq kartochka
  cardHTML(p) {
    const hasDiscount = p.oldPrice && p.oldPrice > p.price;
    const discount = hasDiscount
      ? Math.round((1 - p.price / p.oldPrice) * 100)
      : 0;

    return `
      <article class="product-card ${p.inStock ? '' : 'out'}">
        ${hasDiscount ? `<span class="badge">-${discount}%</span>` : ''}
        ${ZT.heartHTML(p.id)}
        <a href="product.html?id=${p.id}" class="card-img-link">
          <img src="${ZT.esc(p.image)}" alt="${ZT.esc(p.name)}" loading="lazy" decoding="async"
               onerror="this.onerror=null; this.src='${ZT.placeholder}'">
        </a>
        <div class="product-info">
          <span class="product-category">${ZT.esc(p.category)}</span>
          <h3><a href="product.html?id=${p.id}">${ZT.esc(p.name)}</a></h3>
          <span class="rating">★ ${p.rating} <small>(${p.reviews})</small></span>
          <label class="compare-check">
            <input type="checkbox" data-compare="${p.id}"
                   data-category="${ZT.esc(p.category)}"
                   data-name="${ZT.esc(p.name)}"
                   data-image="${ZT.esc(p.image)}"
                   ${ZT.isCompared(p.id) ? 'checked' : ''}>
            <span>Taqqoslash</span>
          </label>
          <div class="price-row">
            <span class="price">${ZT.formatPrice(p.price)}</span>
            <span class="old-price ${hasDiscount ? '' : 'ghost'}">${hasDiscount ? ZT.formatPrice(p.oldPrice) : '&nbsp;'}</span>
          </div>
          <button class="btn" data-id="${p.id}" ${p.inStock ? '' : 'disabled'}>
            ${p.inStock ? 'Savatga' : "Sotuvda yo'q"}
          </button>
        </div>
      </article>`;
  },

  // Kichik kartochka (o'xshash va ko'rilgan mahsulotlar uchun)
  miniCardHTML(p) {
    return `
      <a class="related-card" href="product.html?id=${p.id}">
        <img src="${ZT.esc(p.image)}" alt="${ZT.esc(p.name)}" loading="lazy" decoding="async"
             onerror="this.onerror=null; this.src='${ZT.placeholder}'">
        <div>
          <span>${ZT.esc(p.name)}</span>
          <strong>${ZT.formatPrice(p.price)}</strong>
        </div>
      </a>`;
  },
};

document.addEventListener('DOMContentLoaded', () => {
  ZT.updateBadge();
  ZT.renderCompareBar();
});