// ====== Config ======
const STORAGE_KEY = 'bodegaData';

// ====== Referencias DOM ======
const form = document.getElementById('productForm');
const codesInput = document.getElementById('codes');
const descInput = document.getElementById('description');
const qtyInput = document.getElementById('quantity');
const palletInput = document.getElementById('pallet');
const searchInput = document.getElementById('searchInput');
const palletsEl = document.getElementById('pallets');
const productsEl = document.getElementById('products');
const productsTitle = document.getElementById('productsTitle');
const clearAllBtn = document.getElementById('clearAll');
const showAllBtn = document.getElementById('showAll');
const qrContainer = document.getElementById('qrContainer');
const qrCodeDiv = document.getElementById('qrcode');
const downloadQRBtn = document.getElementById('downloadQR');

// ====== Estado ======
let products = [];
let selectedPallet = null;
let qrInstance = null;

// ====== Util ======
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ====== Persistencia ======
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}
function load() {
  products = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

// ====== Render QR ======
function renderQR() {
  if (!selectedPallet) {
    qrContainer.style.display = 'none';
    return;
  }
  qrContainer.style.display = 'block';
  qrCodeDiv.innerHTML = '';

  // Enlace hacia la vista móvil que muestra SOLO ese pallet
  const palletURL = `${location.origin}${location.pathname.replace(/index\.html?$/,'')}view.html?pallet=${encodeURIComponent(selectedPallet)}`;

  qrInstance = new QRCode(qrCodeDiv, {
    text: palletURL,
    width: 160,
    height: 160
  });

  // Habilitar descarga PNG del QR
  setTimeout(() => {
    downloadQRBtn.onclick = () => {
      const img = qrCodeDiv.querySelector('img') || qrCodeDiv.querySelector('canvas');
      if (!img) return;
      const link = document.createElement('a');
      link.href = img.src || img.toDataURL('image/png');
      link.download = `QR_${selectedPallet}.png`;
      link.click();
    };
  }, 250);
}

// ====== Render Pallets ======
function renderPallets() {
  palletsEl.innerHTML = '';
  const palletSet = [...new Set(products.map(p => p.pallet))].sort();

  palletSet.forEach(pallet => {
    const li = document.createElement('li');
    li.textContent = pallet;
    if (selectedPallet === pallet) li.classList.add('active');
    li.addEventListener('click', () => {
      selectedPallet = pallet;
      renderPallets();
      renderProducts();
      renderQR();
    });
    palletsEl.appendChild(li);
  });
}

// ====== Render Productos ======
function renderProducts() {
  productsEl.innerHTML = '';

  let filtered = products;

  if (selectedPallet) {
    filtered = filtered.filter(p => p.pallet === selectedPallet);
    productsTitle.textContent = `Productos en ${selectedPallet}`;
  } else {
    productsTitle.textContent = 'Productos';
  }

  const term = searchInput.value.trim().toLowerCase();
  if (term) {
    filtered = filtered.filter(p =>
      p.code.toLowerCase().includes(term) ||
      p.description.toLowerCase().includes(term)
    );
  }

  // Mostrar en orden de inserción (el nuevo queda abajo)
  for (const p of filtered) {
    const card = document.createElement('div');
    card.className = 'product-card';

    const main = document.createElement('div');
    main.className = 'product-main';

    const info = document.createElement('div');
    info.className = 'product-info';

    const title = document.createElement('p');
    title.innerHTML = `<strong>${p.code}</strong> — ${p.description}`;

    const meta = document.createElement('p');
    meta.textContent = `Cantidad: ${p.quantity} • Pallet: ${p.pallet}`;

    info.appendChild(title);
    info.appendChild(meta);
    main.appendChild(info);

    const actions = document.createElement('div');
    actions.className = 'product-actions';

    const del = document.createElement('button');
    del.textContent = 'Eliminar';
    del.addEventListener('click', () => {
      if (confirm('¿Eliminar este producto?')) {
        products = products.filter(x => x.id !== p.id);
        save();
        renderPallets();
        renderProducts();
        renderQR();
      }
    });

    actions.appendChild(del);
    card.appendChild(main);
    card.appendChild(actions);
    productsEl.appendChild(card);
  }
}

// ====== Eventos ======
form.addEventListener('submit', e => {
  e.preventDefault();
  const codes = codesInput.value.split(',').map(s => s.trim()).filter(Boolean);
  const description = descInput.value.trim();
  const quantity = parseInt(qtyInput.value, 10) || 1;
  const pallet = palletInput.value.trim();

  if (codes.length === 0 || !description || !pallet) {
    alert('Completa todos los campos.');
    return;
  }

  for (const code of codes) {
    const existing = products.find(x => x.code === code && x.pallet === pallet);
    if (existing) {
      existing.quantity += quantity;
    } else {
      products.push({ id: uid(), code, description, quantity, pallet });
    }
  }

  save();
  load();
  renderPallets();
  renderProducts();
  renderQR();
  form.reset();
  codesInput.focus();
});

searchInput.addEventListener('input', renderProducts);

clearAllBtn.addEventListener('click', () => {
  if (confirm('¿Borrar TODOS los datos?')) {
    products = [];
    save();
    renderPallets();
    renderProducts();
    renderQR();
  }
});

showAllBtn.addEventListener('click', () => {
  selectedPallet = null;
  renderPallets();
  renderProducts();
  renderQR();
});

// Sincronización en vivo entre pestañas del mismo dispositivo/navegador
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY) {
    load();
    renderPallets();
    renderProducts();
    renderQR();
  }
});

// ====== Init ======
load();
renderPallets();
renderProducts();

// Si la URL trae ?pallet= seleccionarlo automáticamente
const params = new URLSearchParams(location.search);
if (params.has('pallet')) {
  selectedPallet = params.get('pallet');
  renderPallets();
  renderProducts();
  renderQR();
}
