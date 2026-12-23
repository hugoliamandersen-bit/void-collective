/* ========================================
   VOID Storefront — JavaScript
   ======================================== */

// ========================================
// Configuration
// ========================================

const config = (() => {
  // Build dynamic config from window.VOID_CONFIG or fallback to defaults
  const windowConfig = window.VOID_CONFIG || {};
  const script = document.getElementById('config');

  let parsed = {};
  if (script) {
    try {
      parsed = JSON.parse(script.textContent);
    } catch (e) {
      console.error('Config parse error', e);
    }
  }

  return {
    discordWebhookUrl: windowConfig.discordWebhookUrl || parsed.discordWebhookUrl || '',
    orderEndpoint: windowConfig.orderEndpoint || '',
    brandName: windowConfig.brandName || parsed.brandName || 'VOID',
    currency: windowConfig.currency || parsed.currency || 'USD',
    discordInvite: windowConfig.discordInvite || 'https://discord.gg/zHfTr8BDc',
    tiktokUrl: windowConfig.tiktokUrl || 'https://www.tiktok.com/@void_collectivestore'
  };
})();

// ========================================
// Modal Management
// ========================================

const cart = {
  drawer: null,
  toggle: null,
  close: null,
  body: null,
  countEl: null,
  subtotalEl: null,
  items: [],

  init() {
    this.drawer = document.getElementById('cart-drawer');
    this.toggle = document.querySelector('.cart-toggle');
    this.close = document.querySelector('.cart-close');
    this.body = document.getElementById('cart-body');
    this.countEl = document.getElementById('cart-item-count');
    this.subtotalEl = document.getElementById('cart-subtotal');
    this.checkoutBtn = document.getElementById('checkout-btn');
    this.formBtn = document.getElementById('submit-order');

    this.toggle.addEventListener('click', () => this.open());
    this.close.addEventListener('click', () => this.close());
    this.drawer.querySelector('.cart-backdrop').addEventListener('click', () => this.close());

    this.checkoutBtn.addEventListener('click', () => this.openOrderModal());
    this.formBtn.addEventListener('click', (e) => this.submitOrder(e));
    

    this.update();
  },

  open() {
    this.drawer.classList.add('open');
    this.drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  },

  close() {
    this.drawer.classList.remove('open');
    this.drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  },

  addItem(sku, name, price, variant, qty = 1) {
    const existing = this.items.find(i => i.sku === sku && i.variant === variant);
    if (existing) {
      existing.qty += qty;
    } else {
      this.items.push({ sku, name, price, variant, qty });
    }
    this.update();
  },

  removeItem(sku, variant) {
    this.items = this.items.filter(i => !(i.sku === sku && i.variant === variant));
    this.update();
  },

  update() {
    const totalQty = this.items.reduce((sum, i) => sum + i.qty, 0);
    const totalPrice = this.items.reduce((sum, i) => sum + (i.price * i.qty), 0);

    this.countEl.textContent = totalQty;
    this.subtotalEl.textContent = formatCurrency(totalPrice);
    this.checkoutBtn.disabled = totalQty === 0;

    if (this.items.length) {
      this.renderItems();
    } else {
      this.body.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
    }
  },

  renderItems() {
    this.body.innerHTML = this.items.map(item => `
      <div class="cart-item" data-sku="${item.sku}" data-variant="${item.variant}">
        <img src="${item.image || 'assets/0c8a0316-defd-4399-87b2-c488a745ade4_2.jpg'}" alt="${item.name}" class="cart-item-image" loading="lazy" onerror="this.src='assets/0c8a0316-defd-4399-87b2-c488a745ade4_2.jpg'">

        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-variant">${item.variant}</div>
          <div class="cart-item-price">${formatCurrency(item.price)} × ${item.qty}</div>
        </div>
        <button class="cart-item-remove" data-sku="${item.sku}" data-variant="${item.variant}">Remove</button>
      </div>
    `).join('');

    document.querySelectorAll('.cart-item-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const parent = e.target.closest('.cart-item');
        this.removeItem(parent.dataset.sku, parent.dataset.variant);
      });
    });
  }
};

// ========================================
// Order Modal
// ========================================

const orderModal = {
  modal: null,
  form: null,
  summaryEl: null,
  statusEl: null,

  init() {
    this.modal = document.getElementById('order-modal');
    this.form = document.getElementById('order-form');
    this.summaryEl = document.getElementById('order-summary');
    this.statusEl = document.getElementById('form-status');

    this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    this.form.querySelector('button[value="cancel"]').addEventListener('click', () => this.close());

    this.closeModalEvents();
  },

  open(items = []) {
    this.renderSummary(items);
    this.statusEl.textContent = '';
    this.form.reset();
    this.modal.showModal();
  },

  close() {
    this.modal.close();
  },

  renderSummary(items) {
    if (!items.length) {
      this.summaryEl.innerHTML = '<p>No items in cart</p>';
      return;
    }

    const total = items.reduce((sum, i) => sum + (i.price * i.qty), 0);
    const itemsHtml = items.map(i => `
      <div class="order-summary-item">
        <span>${i.name} (${i.variant}) × ${i.qty}</span>
        <span>${formatCurrency(i.price * i.qty)}</span>
      </div>
    `).join('');

    this.summaryEl.innerHTML = `
      ${itemsHtml}
      <div class="order-summary order-summary-total">
        <span>Total</span>
        <span>${formatCurrency(total)}</span>
      </div>
    `;
  },

  closeModalEvents() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modal.open) this.close();
    });
  },

  async handleSubmit(e) {
    e.preventDefault();
    const username = document.getElementById('discord-username').value.trim();
    const notes = document.getElementById('order-notes').value.trim();
    const items = cart.items;

    if (!username) return this.showError('Discord username required');

    try {
      this.showStatus('Sending...', 'info');

      // If no webhook or endpoint, use clipboard fallback
      if (!config.orderEndpoint && !config.discordWebhookUrl) {
        const copied = await this.copyToClipboardAndShowToast(username, notes, items);
        if (!copied) return;
      } else {
        await this.sendToDiscord(username, notes, items);
        this.showSuccess('Order sent! Check your DMs.');
        cart.items = [];
        cart.update();
        setTimeout(() => this.close(), 2000);
      }
    } catch (error) {
      this.showError('Failed to send order. Please try again.');
      console.error(error);
    }
  },

  async sendToDiscord(username, notes, items) {
    const total = items.reduce((sum, i) => sum + (i.price * i.qty), 0);
    const itemsList = items.map(i =>
      `• **${i.name}** (${i.variant}) × ${i.qty} — ${formatCurrency(i.price * i.qty)}`
    ).join('\n');

    const embed = {
      title: `New Order from ${config.brandName}`,
      description: `**Discord User:** ${username}\n**Items:**\n${itemsList}\n**Total:** ${formatCurrency(total)}`,
      color: 5683258,
      timestamp: new Date().toISOString(),
      fields: notes ? [{ name: 'Notes', value: notes, inline: false }] : []
    };

    if (notes && notes.length > 4000) {
      embed.description += `\n\n**Notes (long):** ${notes.substring(0, 1000)}...`;
    }

    // If orderEndpoint is configured, use it as a proxy
    if (config.orderEndpoint) {
      const response = await fetch(config.orderEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ embeds: [embed] })
      });
      if (!response.ok) throw new Error('Order endpoint failed');
      return response;
    }

    // Otherwise, try direct webhook URL
    if (!config.discordWebhookUrl) {
      throw new Error('No webhook or endpoint configured');
    }

    const response = await fetch(config.discordWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ embeds: [embed] })
    });

    if (!response.ok) throw new Error('Webhook failed');
    return response;
  },

  async copyToClipboardAndShowToast(username, notes, items) {
    const total = items.reduce((sum, i) => sum + (i.price * i.qty), 0);
    const itemsList = items.map(i =>
      `• **${i.name}** (${i.variant}) × ${i.qty} — ${formatCurrency(i.price * i.qty)}`
    ).join('\n');

    const orderText = `
**VOID Storefront Order**
**Discord User:** ${username}
**Items:**
${itemsList}
**Total:** ${formatCurrency(total)}${notes ? `\n\n**Notes:** ${notes}` : ''}
    `.trim();

    try {
      await navigator.clipboard.writeText(orderText);
      this.showStatus('Order details copied! Paste in Discord to send.', 'success');
      this.showStatus('Go to our Discord server and paste in #orders', 'info');
      setTimeout(() => this.close(), 3000);
      return true;
    } catch (err) {
      console.error('Clipboard write failed:', err);
      this.showError('Failed to copy order. Please paste this manually:\n\n' + orderText);
      return false;
    }
  },

  showStatus(message, type = 'info') {
    this.statusEl.textContent = message;
    this.statusEl.className = `form-status ${type}`;
  },

  showError(message) {
    this.showStatus(message, 'error');
  },

  showSuccess(message) {
    this.showStatus(message, 'success');
  }
};

// ========================================
// Products
// ========================================

const products = [
  {
    id: '0c8a0316-defd-4399-87b2-c488a745ade4_2',
    name: 'VOID Orbit Hoodie (White, S-XL)',
    description: 'Premium white hoodie with Orbit embroidery. Soft fleece, relaxed fit.',
    image: 'assets/0c8a0316-defd-4399-87b2-c488a745ade4_2.jpg',
    basePrice: 58,
    variants: {
      size: ['S', 'M', 'L', 'XL'],
      color: ['White']
    }
  },
  {
    id: 'ad65f059-be8f-4bcd-b54f-9f032271068a_2',
    name: 'VOID Embroidered Cap (Black, One Size)',
    description: 'Black cotton cap with VOID embroidered logo. Adjustable strap.',
    image: 'assets/ad65f059-be8f-4bcd-b54f-9f032271068a_2.jpg',
    basePrice: 32,
    variants: {
      size: ['One Size'],
      color: ['Black']
    }
  },
  {
    id: '64601901-aa00-45fd-810f-9f33fae891f9_2',
    name: 'VOID Chrome Buckle Belt (Black/Silver, S-L)',
    description: 'Heavyweight strap with brushed chrome hardware.',
    image: 'assets/64601901-aa00-45fd-810f-9f33fae891f9_2.jpg',
    basePrice: 42,
    variants: {
      size: ['S', 'M', 'L'],
      color: ['Black/Silver']
    }
  }
];

    name: 'VOID Orbit Hoodie (White, S-XL)',
    description: 'Premium white hoodie with Orbit embroidery. Soft fleece, relaxed fit.',
    basePrice: 58,
    variants: {
      size: ['S', 'M', 'L', 'XL'],
      color: ['White']
    }
  },
  {
    id: 'ad65f059-be8f-4bcd-b54f-9f032271068a_2',
    name: 'VOID Embroidered Cap (Black, One Size)',
    description: 'Black cotton cap with VOID embroidered logo. Adjustable strap.',
    basePrice: 32,
    variants: {
      size: ['One Size'],
      color: ['Black']
    }
  },
  {
    id: '64601901-aa00-45fd-810f-9f33fae891f9_2',
    name: 'VOID Chrome Buckle Belt (Black/Silver, S-L)',
    description: 'Black leather belt with silver chrome buckle. Adjustable fit.',
    basePrice: 42,
    variants: {
      size: ['S', 'M', 'L'],
      color: ['Black/Silver']
    }
  }
];

const ProductGallery = {
  init() {
    const container = document.getElementById('product-grid');
    container.innerHTML = products.map(p => this.render(p)).join('');
    this.bindEvents();
  },

  render(product) {
    const colorOptions = product.variants.color.map(c =>
      `<option value="${c}">${c}</option>`
    ).join('');

    const sizeOptions = product.variants.size.map(s =>
      `<option value="${s}">${s}</option>`
    ).join('');

    return `
      <div class="product-card" data-sku="${product.id}">
        <div class="product-image">
          <img src="assets/${product.id}.jpg" alt="${product.name}" loading="lazy">
        </div>
        <div class="product-info">
          <h3 class="product-name">${product.name}</h3>
          <p class="product-price">${formatCurrency(product.basePrice)}</p>
          <div class="product-options">
            <select class="size-select" id="size-${product.id}" aria-label="Select size">
              <option value="">Size</option>
              ${sizeOptions}
            </select>
            ${product.variants.color.length > 0 ? `<select class="color-select" id="color-${product.id}" aria-label="Select color">
              <option value="">Color</option>
              ${colorOptions}
            </select>` : ''}
          </div>
          <button class="btn btn-primary add-to-cart" data-sku="${product.id}">
            Add to Cart
          </button>
        </div>
      </div>
    `;
  },

  bindEvents() {
    document.querySelectorAll('.add-to-cart').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const sku = btn.dataset.sku;
        const sizeSelect = document.getElementById(`size-${sku}`);
        const colorSelect = document.getElementById(`color-${sku}`);
        const size = sizeSelect.value;
        const color = colorSelect ? colorSelect.value : '';

        if (!size || !color) {
          this.showError('Select size and color', sku);
          return;
        }

        const product = products.find(p => p.id === sku);
        const variant = `${color} / ${size}`;
        cart.addItem(sku, product.name, product.basePrice, variant);
        btn.textContent = 'Added ✓';
        btn.disabled = true;

        setTimeout(() => {
          btn.textContent = 'Add to Cart';
          btn.disabled = false;
        }, 2000);
      });
    });
  },

  showError(msg, sku) {
    alert(`${msg}: ${products.find(p => p.id === sku)?.name}`);
  }
};

// ========================================
// Helper Functions
// ========================================

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: config.currency
  }).format(amount);
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container') || (() => {
    const div = document.createElement('div');
    div.id = 'toast-container';
    div.className = 'toast-container';
    document.body.appendChild(div);
    return div;
  })();

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="toast-icon">${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</div>
    <div class="toast-message">${message}</div>
    <button class="toast-close">×</button>
  `;

  container.appendChild(toast);

  toast.querySelector('.toast-close').addEventListener('click', () => {
    toast.remove();
  });

  setTimeout(() => toast.remove(), 4000);
}

// ========================================
// Init
// ========================================

document.addEventListener('DOMContentLoaded', () => {
  cart.init();
  orderModal.init();
  ProductGallery.init();
});
