// --- Products (dummy catalog) ---
const PRODUCTS = [
  { id: "p1", name: "Minimal Sneakers", price: 59.99, category: "Footwear", image: "https://picsum.photos/seed/sneakers/640/480", desc: "Comfort-first sneakers for daily wear." },
  { id: "p2", name: "Cotton T-Shirt", price: 19.99, category: "Apparel", image: "https://picsum.photos/seed/tshirt/640/480", desc: "Soft cotton tee in everyday colors." },
  { id: "p3", name: "Leather Wallet", price: 29.99, category: "Accessories", image: "https://picsum.photos/seed/wallet/640/480", desc: "Slim wallet with multiple card slots." },
  { id: "p4", name: "Steel Water Bottle", price: 14.99, category: "Lifestyle", image: "https://picsum.photos/seed/bottle/640/480", desc: "Insulated bottle that keeps drinks cold." },
  { id: "p5", name: "Wireless Headphones", price: 89.99, category: "Electronics", image: "https://picsum.photos/seed/headphones/640/480", desc: "Crisp audio with long battery life." },
  { id: "p6", name: "Desk Lamp", price: 24.99, category: "Home", image: "https://picsum.photos/seed/lamps/640/480", desc: "Warm light with adjustable brightness." },
];

// --- Storage helpers ---
function getCart() {
  try { return JSON.parse(localStorage.getItem("cart") || "[]"); }
  catch { return []; }
}
function saveCart(cart) {
  localStorage.setItem("cart", JSON.stringify(cart));
}
function cartCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}
function cartTotal() {
  const cart = getCart();
  let total = 0;
  for (const item of cart) {
    const p = PRODUCTS.find(x => x.id === item.productId);
    if (p) total += p.price * item.qty;
  }
  return total;
}
function formatMoney(n) {
  return `$${n.toFixed(2)}`;
}

// --- Events (for GA4 later) ---
function track(eventName, params = {}) {
  try {
    if (typeof gtag === "function") {
      gtag('event', eventName, params);
    }
    console.log("[GA4 EVENT FIRED]", eventName, params);
  } catch (e) {
    console.warn("GA4 track failed:", e);
  }
}



// --- Header cart badge ---
function renderHeaderCartCount() {
  const el = document.getElementById("cartCount");
  if (el) el.textContent = cartCount();
}

// --- Index (catalog) ---
function renderCatalog() {
  const root = document.getElementById("catalog");
  if (!root) return;

  track("page_view", { page: "home" });

  root.innerHTML = PRODUCTS.map(p => `
    <div class="card">
      <img src="${p.image}" alt="${p.name}" />
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px;">
        <span class="badge">${p.category}</span>
        <strong>${formatMoney(p.price)}</strong>
      </div>
      <h3>${p.name}</h3>
      <p>${p.desc}</p>
      <div style="display:flex; gap:10px;">
        <a class="btn btn-secondary" href="product.html?id=${encodeURIComponent(p.id)}">View</a>
        <button class="btn btn-primary" onclick="addToCart('${p.id}', 1)">Add to Cart</button>
      </div>
    </div>
  `).join("");
}

// --- Product page ---
function renderProductPage() {
  const root = document.getElementById("productRoot");
  if (!root) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  const p = PRODUCTS.find(x => x.id === id);

  track("page_view", { page: "product", product_id: id || "" });

  if (!p) {
    root.innerHTML = `<div class="notice">Product not found. Go back to <a href="index.html">Home</a>.</div>`;
    return;
  }

  track("view_item", { product_id: p.id, product_name: p.name, price: p.price, category: p.category });

  root.innerHTML = `
    <div class="row">
      <div class="col">
        <div class="card">
          <img src="${p.image}" alt="${p.name}" style="height:320px;" />
        </div>
      </div>
      <div class="col">
        <div class="card">
          <span class="badge">${p.category}</span>
          <h2 style="margin:10px 0 6px;">${p.name}</h2>
          <div class="muted">${p.desc}</div>
          <h3 style="margin-top:12px;">${formatMoney(p.price)}</h3>

          <div style="margin-top:12px;">
            <label for="qty">Quantity</label>
            <select id="qty">
              ${[1,2,3,4,5].map(n => `<option value="${n}">${n}</option>`).join("")}
            </select>
          </div>

          <div style="display:flex; gap:10px; margin-top:14px;">
            <button class="btn btn-primary" id="addBtn">Add to Cart</button>
            <a class="btn btn-secondary" href="cart.html">Go to Cart</a>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("addBtn").addEventListener("click", () => {
    const qty = Number(document.getElementById("qty").value || 1);
    addToCart(p.id, qty);
  });
}

// --- Cart actions ---
function addToCart(productId, qty) {
  const p = PRODUCTS.find(x => x.id === productId);
  if (!p) return;

  const cart = getCart();
  const existing = cart.find(x => x.productId === productId);
  if (existing) existing.qty += qty;
  else cart.push({ productId, qty });

  saveCart(cart);
  renderHeaderCartCount();

  track("add_to_cart", { product_id: p.id, product_name: p.name, qty, price: p.price });
  alert(`Added to cart: ${p.name} (x${qty})`);
}

function removeFromCart(productId) {
  const cart = getCart().filter(x => x.productId !== productId);
  saveCart(cart);
  renderHeaderCartCount();
  renderCartPage();
  track("remove_from_cart", { product_id: productId });
}

function updateQty(productId, qty) {
  const cart = getCart();
  const item = cart.find(x => x.productId === productId);
  if (!item) return;

  item.qty = qty;
  if (item.qty <= 0) {
    removeFromCart(productId);
    return;
  }
  saveCart(cart);
  renderHeaderCartCount();
  renderCartPage();
  track("update_cart_qty", { product_id: productId, qty });
}

// --- Cart page ---
function renderCartPage() {
  const root = document.getElementById("cartRoot");
  if (!root) return;

  track("page_view", { page: "cart" });

  const cart = getCart();
  if (cart.length === 0) {
    root.innerHTML = `<div class="notice">Your cart is empty. <a href="index.html">Shop products</a>.</div>`;
    document.getElementById("cartSummary")?.remove();
    return;
  }

  const rows = cart.map(item => {
    const p = PRODUCTS.find(x => x.id === item.productId);
    if (!p) return "";
    const lineTotal = p.price * item.qty;
    return `
      <tr>
        <td>
          <strong>${p.name}</strong><div class="muted">${p.category}</div>
        </td>
        <td>${formatMoney(p.price)}</td>
        <td>
          <select onchange="updateQty('${p.id}', Number(this.value))">
            ${[1,2,3,4,5,6,7,8,9,10].map(n => `<option value="${n}" ${n===item.qty?"selected":""}>${n}</option>`).join("")}
          </select>
        </td>
        <td class="right">${formatMoney(lineTotal)}</td>
        <td class="right">
          <button class="btn btn-danger" onclick="removeFromCart('${p.id}')">Remove</button>
        </td>
      </tr>
    `;
  }).join("");

  root.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>Item</th>
          <th>Price</th>
          <th style="width:140px;">Qty</th>
          <th class="right">Total</th>
          <th class="right">Action</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  const summary = document.getElementById("cartSummary");
  if (summary) {
    const subtotal = cartTotal();
    const shipping = subtotal > 60 ? 0 : 6.99;
    const grand = subtotal + shipping;
    summary.innerHTML = `
      <div class="card">
        <h3 style="margin-top:0;">Order Summary</h3>
        <div style="display:flex; justify-content:space-between;"><span>Subtotal</span><strong>${formatMoney(subtotal)}</strong></div>
        <div style="display:flex; justify-content:space-between; margin-top:8px;"><span>Shipping</span><strong>${formatMoney(shipping)}</strong></div>
        <hr/>
        <div style="display:flex; justify-content:space-between;"><span>Total</span><strong>${formatMoney(grand)}</strong></div>
        <div style="margin-top:12px;">
          <a class="btn btn-primary" style="width:100%; text-align:center;" href="checkout.html">Checkout</a>
        </div>
      </div>
    `;
  }
}

// --- Checkout page ---
function renderCheckoutPage() {
  const root = document.getElementById("checkoutRoot");
  if (!root) return;

  track("page_view", { page: "checkout" });
  track("begin_checkout", { cart_items: cartCount(), cart_total: cartTotal() });

  const cart = getCart();
  if (cart.length === 0) {
    root.innerHTML = `<div class="notice">Your cart is empty. <a href="index.html">Shop products</a>.</div>`;
    return;
  }

  const subtotal = cartTotal();
  const shipping = subtotal > 60 ? 0 : 6.99;
  const grand = subtotal + shipping;

  root.innerHTML = `
    <div class="row">
      <div class="col">
        <div class="card">
          <h3 style="margin-top:0;">Shipping Details</h3>
          <div style="display:grid; gap:10px;">
            <div>
              <label>Full Name</label>
              <input id="name" placeholder="John Doe" />
            </div>
            <div>
              <label>Email</label>
              <input id="email" placeholder="john@example.com" />
            </div>
            <div>
              <label>City</label>
              <input id="city" placeholder="Detroit" />
            </div>
            <div>
              <label>State</label>
              <input id="state" placeholder="MI" />
            </div>
          </div>

          <hr/>

          <h3>Payment (Dummy)</h3>
          <div class="notice muted">No real payment happens. This is just for GA4 funnel events.</div>
          <div style="margin-top:10px;">
            <label>Payment Method</label>
            <select id="payment">
              <option value="card">Credit/Debit Card</option>
              <option value="paypal">PayPal</option>
              <option value="applepay">Apple Pay</option>
            </select>
          </div>

          <div style="margin-top:14px;">
            <button class="btn btn-primary" id="placeOrder" style="width:100%;">Place Order</button>
          </div>
        </div>
      </div>

      <div class="col">
        <div class="card">
          <h3 style="margin-top:0;">Order Total</h3>
          <div style="display:flex; justify-content:space-between;"><span>Subtotal</span><strong>${formatMoney(subtotal)}</strong></div>
          <div style="display:flex; justify-content:space-between; margin-top:8px;"><span>Shipping</span><strong>${formatMoney(shipping)}</strong></div>
          <hr/>
          <div style="display:flex; justify-content:space-between;"><span>Total</span><strong>${formatMoney(grand)}</strong></div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("placeOrder").addEventListener("click", () => {
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const payment = document.getElementById("payment").value;

    track("add_payment_info", { payment_type: payment });

    // Basic validation (so you can test drop-offs)
    if (!name || !email) {
      alert("Please enter Name and Email to complete checkout.");
      track("checkout_validation_error", { missing: !name ? "name" : "email" });
      return;
    }

    // Purchase event
    track("purchase", { value: grand, currency: "USD", items: cartCount() });

    // Clear cart
    saveCart([]);
    renderHeaderCartCount();

    alert("Order placed! (Dummy confirmation)");
    window.location.href = "index.html";
  });
}

// --- Boot ---
document.addEventListener("DOMContentLoaded", () => {
  renderHeaderCartCount();
  renderCatalog();
  renderProductPage();
  renderCartPage();
  renderCheckoutPage();
});
