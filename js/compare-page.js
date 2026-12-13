const root = document.getElementById('compare-root');
let products = [];

async function init() {
  try {
    const res = await fetch('data/products.json');
    if (!res.ok) throw new Error('Xato: ' + res.status);
    products = await res.json();
    render();
  } catch (err) {
    console.error(err);
    root.innerHTML = "<p class='empty'>Sahifani yuklab bo'lmadi.</p>";
  }
}

function emptyState() {
  root.innerHTML = `
    <div class="empty-cart">
      <p>Taqqoslash uchun kamida 2 ta mahsulot tanlang.</p>
      <a href="index.html#catalog" class="btn-link">Katalogga o'tish</a>
    </div>`;
}

function render() {
  const items = ZT.getCompare()
    .map((item) => products.find((p) => p.id === item.id))
    .filter(Boolean);

  if (items.length < 2) return emptyState();

  // Hamma mahsulotlardagi xususiyat nomlari (takrorlanmasdan)
  const keys = [];
  items.forEach((p) =>
    Object.keys(p.specs || {}).forEach((k) => {
      if (!keys.includes(k)) keys.push(k);
    })
  );

  const minPrice = Math.min(...items.map((p) => p.price));
  const maxRating = Math.max(...items.map((p) => p.rating));
  const pricesDiffer = items.some((p) => p.price !== minPrice);
  const ratingsDiffer = items.some((p) => p.rating !== maxRating);

  root.innerHTML = `
    <div class="compare-top">
      <span class="result-count">${items.length} ta mahsulot taqqoslanmoqda</span>
      <button class="link-btn" data-clear>Hammasini tozalash</button>
    </div>

    <div class="table-scroll">
      <table class="compare-table">
        <thead>
          <tr>
            <th></th>
            ${items
              .map(
                (p) => `
              <th>
                <div class="compare-col-head">
                  <button class="remove" data-remove="${p.id}" aria-label="Olib tashlash">✕</button>
                  <a href="product.html?id=${p.id}">
                    <img src="${ZT.esc(p.image)}" alt="${ZT.esc(p.name)}"
                         onerror="this.onerror=null; this.src='${ZT.placeholder}'">
                  </a>
                  <a class="compare-name" href="product.html?id=${p.id}">${ZT.esc(p.name)}</a>
                </div>
              </th>`
              )
              .join('')}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>Narx</th>
            ${items
              .map((p) => {
                const best = pricesDiffer && p.price === minPrice;
                return `
              <td class="${best ? 'best' : ''}">
                <strong>${ZT.formatPrice(p.price)}</strong>
                ${best ? '<span class="tag">Eng arzon</span>' : ''}
                ${p.oldPrice && p.oldPrice > p.price ? `<div class="old">${ZT.formatPrice(p.oldPrice)}</div>` : ''}
              </td>`;
              })
              .join('')}
          </tr>
          <tr>
            <th>Reyting</th>
            ${items
              .map((p) => {
                const best = ratingsDiffer && p.rating === maxRating;
                return `
              <td class="${best ? 'best' : ''}">
                <strong>★ ${p.rating}</strong> <span class="muted">(${p.reviews} ta sharh)</span>
                ${best ? '<span class="tag">Eng yuqori</span>' : ''}
              </td>`;
              })
              .join('')}
          </tr>
          <tr>
            <th>Brend</th>
            ${items.map((p) => `<td>${ZT.esc(p.brand || '—')}</td>`).join('')}
          </tr>
          ${keys
            .map(
              (k) => `
          <tr>
            <th>${ZT.esc(k)}</th>
            ${items
              .map((p) => `<td>${p.specs && p.specs[k] ? ZT.esc(p.specs[k]) : '—'}</td>`)
              .join('')}
          </tr>`
            )
            .join('')}
          <tr>
            <th>Mavjudligi</th>
            ${items
              .map(
                (p) =>
                  `<td class="${p.inStock ? 'stock in' : 'stock out'}">${p.inStock ? 'Sotuvda bor' : "Sotuvda yo'q"}</td>`
              )
              .join('')}
          </tr>
          <tr>
            <th></th>
            ${items
              .map(
                (p) => `
              <td>
                <button class="btn" data-add="${p.id}" ${p.inStock ? '' : 'disabled'}>
                  ${p.inStock ? 'Savatga' : "Sotuvda yo'q"}
                </button>
              </td>`
              )
              .join('')}
          </tr>
        </tbody>
      </table>
    </div>`;
}

root.addEventListener('click', (e) => {
  const removeBtn = e.target.closest('[data-remove]');
  if (removeBtn) {
    ZT.removeCompare(Number(removeBtn.dataset.remove));
    render();
    return;
  }

  if (e.target.closest('[data-clear]')) {
    ZT.clearCompare();
    render();
    return;
  }

  const addBtn = e.target.closest('[data-add]');
  if (addBtn && !addBtn.disabled) {
    addToCart(Number(addBtn.dataset.add));
    const oldText = addBtn.textContent;
    addBtn.textContent = "Qo'shildi ✓";
    setTimeout(() => (addBtn.textContent = oldText), 1000);
  }
});

init();