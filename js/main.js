const grid = document.getElementById('product-grid');
const categoriesEl = document.getElementById('categories');
const searchEl = document.getElementById('search');
const sortEl = document.getElementById('sort');
const countEl = document.getElementById('result-count');

// Filtr paneli
const filterToggle = document.getElementById('filter-toggle');
const filterCountEl = document.getElementById('filter-count');
const filtersEl = document.getElementById('filters');
const minEl = document.getElementById('price-min');
const maxEl = document.getElementById('price-max');
const brandListEl = document.getElementById('brand-list');
const onlyDiscountEl = document.getElementById('only-discount');
const onlyStockEl = document.getElementById('only-stock');
const resetEl = document.getElementById('filter-reset');

let allProducts = [];

const state = {
  category: 'Hammasi',
  query: '',
  sort: 'default',
  minPrice: null,
  maxPrice: null,
  brands: [],
  onlyDiscount: false,
  onlyStock: false,
};

async function loadProducts() {
  try {
    const res = await fetch('data/products.json');
    if (!res.ok) throw new Error('Xato: ' + res.status);
    allProducts = await res.json();
    renderCategories();
    renderBrands();
    update();
    ZT.renderViewed(allProducts, {
      section: document.getElementById('viewed-section'),
      row: document.getElementById('viewed-row'),
    });
  } catch (err) {
    console.error(err);
    grid.innerHTML = "<p class='empty'>Mahsulotlarni yuklab bo'lmadi.</p>";
  }
}

// ----- Kategoriyalar va brendlar -----
function renderCategories() {
  const names = ['Hammasi', ...new Set(allProducts.map((p) => p.category))];
  categoriesEl.innerHTML = names
    .map(
      (n) =>
        `<button class="chip ${n === state.category ? 'active' : ''}" data-category="${ZT.esc(n)}">${ZT.esc(n)}</button>`
    )
    .join('');
}

// Tanlangan kategoriyadagi brendlar
function renderBrands() {
  const inCategory = allProducts.filter(
    (p) => state.category === 'Hammasi' || p.category === state.category
  );
  const brands = [...new Set(inCategory.map((p) => p.brand).filter(Boolean))].sort();

  brandListEl.innerHTML = brands
    .map(
      (b) =>
        `<button type="button" class="chip chip-sm ${state.brands.includes(b) ? 'active' : ''}" data-brand="${ZT.esc(b)}">${ZT.esc(b)}</button>`
    )
    .join('');
}

// ----- Filtrlash -----
function getVisibleProducts() {
  const q = state.query.trim().toLowerCase();

  const list = allProducts.filter((p) => {
    if (state.category !== 'Hammasi' && p.category !== state.category) return false;
    if (state.brands.length && !state.brands.includes(p.brand)) return false;
    if (state.minPrice !== null && p.price < state.minPrice) return false;
    if (state.maxPrice !== null && p.price > state.maxPrice) return false;
    if (state.onlyDiscount && !(p.oldPrice && p.oldPrice > p.price)) return false;
    if (state.onlyStock && !p.inStock) return false;

    const text = `${p.name} ${p.brand || ''} ${p.category}`.toLowerCase();
    return !q || text.includes(q);
  });

  switch (state.sort) {
    case 'price-asc':
      list.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      list.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      list.sort((a, b) => b.rating - a.rating);
      break;
  }
  return list;
}

// Nechta filtr faol
function activeFilterCount() {
  let n = 0;
  if (state.minPrice !== null || state.maxPrice !== null) n += 1;
  if (state.brands.length) n += 1;
  if (state.onlyDiscount) n += 1;
  if (state.onlyStock) n += 1;
  return n;
}

function resetFilters() {
  state.minPrice = null;
  state.maxPrice = null;
  state.brands = [];
  state.onlyDiscount = false;
  state.onlyStock = false;

  minEl.value = '';
  maxEl.value = '';
  onlyDiscountEl.checked = false;
  onlyStockEl.checked = false;

  renderBrands();
  update();
}

function update() {
  const list = getVisibleProducts();
  countEl.textContent = `${list.length} ta mahsulot topildi`;
  renderProducts(list);

  const n = activeFilterCount();
  filterCountEl.textContent = n;
  filterCountEl.hidden = n === 0;
}

function renderProducts(products) {
  if (products.length === 0) {
    grid.innerHTML = `
      <div class="empty">
        <p>Hech narsa topilmadi. Qidiruv yoki filtrlarni o'zgartiring.</p>
        ${activeFilterCount() ? '<button class="link-btn" data-reset>Filtrlarni tozalash</button>' : ''}
      </div>`;
    return;
  }
  grid.innerHTML = products.map((p) => ZT.cardHTML(p)).join('');
}

// ----- Hodisalar -----
categoriesEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  state.category = btn.dataset.category;
  state.brands = []; // kategoriya o'zgarsa, brend tanlovi tozalanadi
  renderCategories();
  renderBrands();
  update();
});

searchEl.addEventListener('input', (e) => {
  state.query = e.target.value;
  update();
});

sortEl.addEventListener('change', (e) => {
  state.sort = e.target.value;
  update();
});

filterToggle.addEventListener('click', () => {
  filtersEl.hidden = !filtersEl.hidden;
  filterToggle.setAttribute('aria-expanded', String(!filtersEl.hidden));
});

minEl.addEventListener('input', () => {
  state.minPrice = minEl.value === '' ? null : Number(minEl.value);
  update();
});

maxEl.addEventListener('input', () => {
  state.maxPrice = maxEl.value === '' ? null : Number(maxEl.value);
  update();
});

brandListEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-brand]');
  if (!btn) return;
  const brand = btn.dataset.brand;

  state.brands = state.brands.includes(brand)
    ? state.brands.filter((b) => b !== brand)
    : [...state.brands, brand];

  renderBrands();
  update();
});

onlyDiscountEl.addEventListener('change', () => {
  state.onlyDiscount = onlyDiscountEl.checked;
  update();
});

onlyStockEl.addEventListener('change', () => {
  state.onlyStock = onlyStockEl.checked;
  update();
});

resetEl.addEventListener('click', resetFilters);

// Katalogdagi tugmalar: "Savatga" va "Filtrlarni tozalash"
grid.addEventListener('click', (e) => {
  if (e.target.closest('[data-reset]')) {
    resetFilters();
    return;
  }

  const btn = e.target.closest('.btn');
  if (!btn || btn.disabled) return;

  addToCart(Number(btn.dataset.id));

  const oldText = btn.textContent;
  btn.textContent = "Qo'shildi ✓";
  setTimeout(() => (btn.textContent = oldText), 1000);
});

ZT.bindFavButtons(grid);
ZT.bindCompare(grid);

loadProducts();