/* =========================================
   Ecom UI Demo Logic (LocalStorage)
   - products data
   - cart operations
   - auth demo (register/login)
   - orders history
========================================= */

const LS = {
  CART: "ecom_cart",
  USER: "ecom_user",
  ORDERS: "ecom_orders"
};

const PRODUCTS = [
  { id: 101, name: "Aero Sneakers", price: 1899, rating: 4.6, category: "Footwear", tag: "Best Seller",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=60",
    desc: "Lightweight sneakers designed for all-day comfort with breathable mesh and responsive cushioning."
  },
  { id: 102, name: "NoiseCancel Headphones", price: 3499, rating: 4.7, category: "Electronics", tag: "New",
    image: "https://images.unsplash.com/photo-1518441310317-2e0b01df4c5a?auto=format&fit=crop&w=1200&q=60",
    desc: "Immersive sound with active noise cancellation. Built for travel, calls, and deep focus."
  },
  { id: 103, name: "Minimal Watch", price: 2299, rating: 4.4, category: "Accessories", tag: "Trending",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=60",
    desc: "Clean dial, premium strap, and durable build—perfect for a modern daily look."
  },
  { id: 104, name: "Smart Backpack", price: 2799, rating: 4.5, category: "Accessories", tag: "Premium",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=60",
    desc: "Water-resistant backpack with laptop compartment and cable pass-through for easy charging."
  },
  { id: 105, name: "Desk Lamp Pro", price: 1599, rating: 4.3, category: "Home", tag: "Value",
    image: "https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=60",
    desc: "Adjustable brightness and warm/cool modes—your perfect study + work companion."
  },
  { id: 106, name: "Premium Hoodie", price: 1999, rating: 4.2, category: "Fashion", tag: "Comfort",
    image: "https://images.unsplash.com/photo-1520975682031-ae4ec08f4cfc?auto=format&fit=crop&w=1200&q=60",
    desc: "Soft fleece hoodie with relaxed fit and durable stitching—made to wear every day."
  },
  { id: 107, name: "Stainless Bottle", price: 799, rating: 4.6, category: "Home", tag: "Eco",
    image: "https://images.unsplash.com/photo-1526401485004-2aa7d6db1755?auto=format&fit=crop&w=1200&q=60",
    desc: "Insulated bottle keeps beverages hot/cold for hours. Leak-proof and easy to carry."
  },
  { id: 108, name: "Wireless Mouse", price: 999, rating: 4.4, category: "Electronics", tag: "Work",
    image: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=1200&q=60",
    desc: "Smooth tracking, ergonomic shape, and long battery life—built for productivity."
  }
];

function money(n){ return "₹" + Number(n).toLocaleString("en-IN"); }

function getCart(){
  return JSON.parse(localStorage.getItem(LS.CART) || "[]");
}
function saveCart(cart){
  localStorage.setItem(LS.CART, JSON.stringify(cart));
  updateCartBadge();
}
function cartCount(){
  const cart = getCart();
  return cart.reduce((acc, it) => acc + it.qty, 0);
}
function updateCartBadge(){
  const el = document.querySelector("[data-cart-count]");
  if(el) el.textContent = cartCount();
}
function findProduct(id){
  return PRODUCTS.find(p => p.id === Number(id));
}

function addToCart(productId, qty=1){
  const p = findProduct(productId);
  if(!p) return;

  const cart = getCart();
  const existing = cart.find(it => it.id === p.id);
  if(existing) existing.qty += qty;
  else cart.push({ id: p.id, qty });

  saveCart(cart);
  toast(`Added to cart: ${p.name}`, "good");
}

function removeFromCart(productId){
  const cart = getCart().filter(it => it.id !== Number(productId));
  saveCart(cart);
}

function updateQty(productId, qty){
  const cart = getCart();
  const it = cart.find(x => x.id === Number(productId));
  if(!it) return;
  it.qty = Math.max(1, Number(qty) || 1);
  saveCart(cart);
}

/* ---------- Toast ---------- */
function toast(message, type=""){
  const host = document.querySelector("#toastHost");
  if(!host) return;

  const div = document.createElement("div");
  div.className = `alert ${type}`.trim();
  div.style.margin = "10px 0 0";
  div.textContent = message;

  host.appendChild(div);
  setTimeout(() => div.remove(), 2200);
}

/* ---------- Render Product Cards ---------- */
function productCard(p){
  return `
    <div class="card">
      <a href="product.html?id=${p.id}">
        <div class="thumb"><img src="${p.image}" alt="${p.name}"></div>
      </a>
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:10px">
        <span class="chip">${p.category}</span>
        <span class="chip">${p.tag}</span>
      </div>
      <h3>${p.name}</h3>
      <div class="meta">
        <div>
          <div class="price">${money(p.price)}</div>
          <div class="rating">★ ${p.rating}</div>
        </div>
        <button class="btn-ghost" style="padding:10px 12px" onclick="addToCart(${p.id}, 1)">Add</button>
      </div>
    </div>
  `;
}

function renderGrid(targetSelector, list){
  const el = document.querySelector(targetSelector);
  if(!el) return;
  el.innerHTML = list.map(productCard).join("");
}

/* ---------- Products Page filters ---------- */
function initProductsPage(){
  const grid = document.querySelector("#productsGrid");
  if(!grid) return;

  const search = document.querySelector("#productSearch");
  const category = document.querySelector("#categoryFilter");
  const sort = document.querySelector("#sortFilter");

  // Build category options
  const cats = ["All", ...new Set(PRODUCTS.map(p => p.category))];
  category.innerHTML = cats.map(c => `<option value="${c}">${c}</option>`).join("");

  function apply(){
    let list = [...PRODUCTS];

    const q = (search.value || "").trim().toLowerCase();
    if(q){
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tag.toLowerCase().includes(q)
      );
    }

    const c = category.value;
    if(c && c !== "All"){
      list = list.filter(p => p.category === c);
    }

    const s = sort.value;
    if(s === "price_low") list.sort((a,b) => a.price - b.price);
    if(s === "price_high") list.sort((a,b) => b.price - a.price);
    if(s === "rating") list.sort((a,b) => b.rating - a.rating);

    grid.innerHTML = list.map(productCard).join("");
  }

  [search, category, sort].forEach(x => x.addEventListener("input", apply));
  apply();
}

/* ---------- Product Detail Page ---------- */
function initProductDetail(){
  const root = document.querySelector("#productDetail");
  if(!root) return;

  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const p = findProduct(id);

  if(!p){
    root.innerHTML = `<div class="alert bad">Product not found.</div>`;
    return;
  }

  root.innerHTML = `
    <div class="row">
      <div class="col glass" style="padding:14px">
        <div class="thumb" style="height:420px">
          <img src="${p.image}" alt="${p.name}">
        </div>
      </div>
      <div class="col glass" style="padding:18px">
        <div style="display:flex; gap:10px; flex-wrap:wrap">
          <span class="chip">${p.category}</span>
          <span class="chip">${p.tag}</span>
          <span class="chip">★ ${p.rating}</span>
        </div>
        <h1 style="margin:14px 0 8px">${p.name}</h1>
        <div class="price" style="font-size:22px">${money(p.price)}</div>
        <p class="small" style="line-height:1.7; margin-top:10px">${p.desc}</p>

        <hr class="sep">

        <div class="row" style="align-items:end">
          <div class="col">
            <label>Quantity</label>
            <input id="pdQty" class="input" type="number" min="1" value="1">
          </div>
          <div class="col">
            <button class="btn" style="width:100%" id="pdAddBtn">Add to Cart</button>
          </div>
        </div>

        <div style="display:flex; gap:10px; margin-top:12px">
          <a class="btn btn-outline" href="products.html" style="flex:1; text-align:center">Back to Products</a>
          <a class="btn" href="cart.html" style="flex:1; text-align:center">Go to Cart</a>
        </div>

        <div id="toastHost"></div>
      </div>
    </div>

    <div class="glass" style="padding:16px; margin-top:14px">
      <div class="section-title">
        <h2>Reviews</h2>
        <p>Sample UI reviews section</p>
      </div>
      <div class="row">
        <div class="col card">
          <strong>Rahul</strong>
          <div class="small">★ ★ ★ ★ ★</div>
          <p class="small">Looks premium. Delivery was fast. Totally worth it.</p>
        </div>
        <div class="col card">
          <strong>Meena</strong>
          <div class="small">★ ★ ★ ★ ☆</div>
          <p class="small">Good quality. Packaging was nice.</p>
        </div>
      </div>
    </div>
  `;

  document.querySelector("#pdAddBtn").addEventListener("click", () => {
    const qty = Number(document.querySelector("#pdQty").value || 1);
    addToCart(p.id, Math.max(1, qty));
  });
}

/* ---------- Cart Page ---------- */
function cartTotals(cart){
  let subtotal = 0;
  for(const it of cart){
    const p = findProduct(it.id);
    if(p) subtotal += p.price * it.qty;
  }
  const shipping = subtotal >= 2999 || subtotal === 0 ? 0 : 99;
  const gst = Math.round(subtotal * 0.05);
  const total = subtotal + shipping + gst;
  return { subtotal, shipping, gst, total };
}

function initCartPage(){
  const root = document.querySelector("#cartRoot");
  if(!root) return;

  const cart = getCart();
  if(cart.length === 0){
    root.innerHTML = `
      <div class="glass" style="padding:18px">
        <h2 style="margin:0 0 8px">Your cart is empty</h2>
        <p class="small">Add products to your cart and come back here.</p>
        <a class="btn" href="products.html">Browse Products</a>
      </div>
    `;
    return;
  }

  const rows = cart.map(it => {
    const p = findProduct(it.id);
    if(!p) return "";
    return `
      <tr>
        <td style="display:flex; gap:12px; align-items:center">
          <img src="${p.image}" alt="${p.name}" style="width:60px; height:60px; object-fit:cover; border-radius:14px; border:1px solid rgba(255,255,255,0.12)">
          <div>
            <div style="font-weight:800">${p.name}</div>
            <div class="small">${p.category} • ★ ${p.rating}</div>
          </div>
        </td>
        <td><strong>${money(p.price)}</strong></td>
        <td>
          <div class="qty">
            <button onclick="updateQty(${p.id}, ${it.qty-1}); location.reload()">−</button>
            <input value="${it.qty}" readonly>
            <button onclick="updateQty(${p.id}, ${it.qty+1}); location.reload()">+</button>
          </div>
        </td>
        <td><strong>${money(p.price * it.qty)}</strong></td>
        <td>
          <button class="btn-ghost" style="padding:10px 12px" onclick="removeFromCart(${p.id}); location.reload()">Remove</button>
        </td>
      </tr>
    `;
  }).join("");

  const t = cartTotals(cart);

  root.innerHTML = `
    <div class="row">
      <div class="col glass" style="padding:16px">
        <div class="section-title">
          <h2>Cart</h2>
          <p>${cartCount()} item(s)</p>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Qty</th>
              <th>Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>

      <div class="col glass" style="padding:16px; max-width: 420px">
        <div class="section-title">
          <h2>Order Summary</h2>
          <p>Fast checkout</p>
        </div>

        <div class="card">
          <div style="display:flex; justify-content:space-between">
            <span class="small">Subtotal</span>
            <strong>${money(t.subtotal)}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; margin-top:10px">
            <span class="small">Shipping</span>
            <strong>${money(t.shipping)}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; margin-top:10px">
            <span class="small">GST (5%)</span>
            <strong>${money(t.gst)}</strong>
          </div>
          <hr class="sep">
          <div style="display:flex; justify-content:space-between">
            <span class="small">Total</span>
            <strong style="font-size:18px">${money(t.total)}</strong>
          </div>

          <div style="display:flex; gap:10px; margin-top:14px">
            <a class="btn btn-outline" href="products.html" style="flex:1; text-align:center">Add More</a>
            <a class="btn" href="checkout.html" style="flex:1; text-align:center">Buy Now</a>
          </div>

          <p class="note" style="margin-top:12px">
            Free shipping above ₹2,999.
          </p>
        </div>
      </div>
    </div>
  `;
}

/* ---------- Auth (Demo) ---------- */
function getUser(){
  return JSON.parse(localStorage.getItem(LS.USER) || "null");
}
function setUser(user){
  localStorage.setItem(LS.USER, JSON.stringify(user));
}
function logout(){
  localStorage.removeItem(LS.USER);
  toast("Logged out", "good");
  setTimeout(()=> location.href="index.html", 700);
}

function requireLogin(){
  const u = getUser();
  if(!u){
    location.href = "login.html";
  }
}

function initRegister(){
  const form = document.querySelector("#registerForm");
  if(!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fullName = document.querySelector("#regName").value.trim();
    const email = document.querySelector("#regEmail").value.trim().toLowerCase();
    const phone = document.querySelector("#regPhone").value.trim();
    const password = document.querySelector("#regPass").value.trim();

    if(!fullName || !email || !password){
      showAuthMsg("Please fill all required fields.", false);
      return;
    }

    // Demo: store in localStorage
    setUser({ fullName, email, phone, password, createdAt: new Date().toISOString() });
    showAuthMsg("Registration successful. Redirecting to account...", true);
    setTimeout(()=> location.href="account.html", 800);
  });
}

function initLogin(){
  const form = document.querySelector("#loginForm");
  if(!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.querySelector("#loginEmail").value.trim().toLowerCase();
    const password = document.querySelector("#loginPass").value.trim();

    const u = getUser();
    if(!u || u.email !== email || u.password !== password){
      showAuthMsg("Invalid email or password (demo). Try registering first.", false);
      return;
    }
    showAuthMsg("Login successful. Redirecting...", true);
    setTimeout(()=> location.href="account.html", 700);
  });
}

function showAuthMsg(msg, ok){
  const el = document.querySelector("#authMsg");
  if(!el) return;
  el.className = `alert ${ok ? "good" : "bad"}`;
  el.textContent = msg;
  el.classList.remove("hidden");
}

/* ---------- Checkout + Orders ---------- */
function getOrders(){
  return JSON.parse(localStorage.getItem(LS.ORDERS) || "[]");
}
function saveOrders(list){
  localStorage.setItem(LS.ORDERS, JSON.stringify(list));
}

function initCheckout(){
  const form = document.querySelector("#checkoutForm");
  if(!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    requireLogin();

    const cart = getCart();
    if(cart.length === 0){
      alert("Cart is empty.");
      location.href="products.html";
      return;
    }

    const name = document.querySelector("#shipName").value.trim();
    const phone = document.querySelector("#shipPhone").value.trim();
    const address = document.querySelector("#shipAddress").value.trim();
    const city = document.querySelector("#shipCity").value.trim();
    const pay = document.querySelector("input[name='paymethod']:checked")?.value || "COD";

    if(!name || !phone || !address || !city){
      toast("Please fill shipping details.", "bad");
      return;
    }

    const totals = cartTotals(cart);
    const items = cart.map(it => {
      const p = findProduct(it.id);
      return { id: it.id, name: p?.name, price: p?.price, qty: it.qty };
    });

    const order = {
      id: "ORD" + Math.floor(100000 + Math.random()*900000),
      placedAt: new Date().toISOString(),
      payMethod: pay,
      shipping: { name, phone, address, city },
      totals,
      items
    };

    const orders = getOrders();
    orders.unshift(order);
    saveOrders(orders);

    // clear cart
    saveCart([]);
    toast("Order placed successfully!", "good");
    setTimeout(()=> location.href="account.html", 900);
  });

  // Render summary
  const summary = document.querySelector("#checkoutSummary");
  if(summary){
    const cart = getCart();
    const t = cartTotals(cart);
    const lines = cart.map(it => {
      const p = findProduct(it.id);
      if(!p) return "";
      return `<div style="display:flex; justify-content:space-between; gap:10px; margin-top:10px">
        <span class="small">${p.name} × ${it.qty}</span>
        <strong>${money(p.price*it.qty)}</strong>
      </div>`;
    }).join("");

    summary.innerHTML = `
      ${lines}
      <hr class="sep">
      <div style="display:flex; justify-content:space-between"><span class="small">Subtotal</span><strong>${money(t.subtotal)}</strong></div>
      <div style="display:flex; justify-content:space-between; margin-top:10px"><span class="small">Shipping</span><strong>${money(t.shipping)}</strong></div>
      <div style="display:flex; justify-content:space-between; margin-top:10px"><span class="small">GST</span><strong>${money(t.gst)}</strong></div>
      <hr class="sep">
      <div style="display:flex; justify-content:space-between"><span class="small">Payable</span><strong style="font-size:18px">${money(t.total)}</strong></div>
    `;
  }
}

/* ---------- Account Page ---------- */
function initAccount(){
  const root = document.querySelector("#accountRoot");
  if(!root) return;

  requireLogin();
  const u = getUser();
  const orders = getOrders();

  const ordersHtml = orders.length ? orders.map(o => `
    <div class="card">
      <div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap">
        <div>
          <strong>${o.id}</strong>
          <div class="small">Placed: ${new Date(o.placedAt).toLocaleString()}</div>
          <div class="small">Payment: ${o.payMethod}</div>
        </div>
        <div style="text-align:right">
          <div class="small">Total</div>
          <strong style="font-size:18px">${money(o.totals.total)}</strong>
        </div>
      </div>
      <hr class="sep">
      <div class="small"><strong>Items:</strong> ${o.items.map(x => `${x.name} × ${x.qty}`).join(", ")}</div>
      <div class="small" style="margin-top:8px"><strong>Ship to:</strong> ${o.shipping.name}, ${o.shipping.phone}, ${o.shipping.address}, ${o.shipping.city}</div>
    </div>
  `).join("") : `<div class="alert">No orders yet. Buy something from products.</div>`;

  root.innerHTML = `
    <div class="row">
      <div class="col glass" style="padding:16px; max-width: 420px">
        <div class="section-title">
          <h2>My Profile</h2>
          <p>Account details</p>
        </div>
        <div class="card">
          <div class="chip">Logged in</div>
          <h3 style="margin-top:12px">${u.fullName}</h3>
          <div class="small">${u.email}</div>
          <div class="small">${u.phone || "Phone not set"}</div>
          <hr class="sep">
          <button class="btn btn-outline" style="width:100%" onclick="logout()">Logout</button>
        </div>
      </div>
      <div class="col glass" style="padding:16px">
        <div class="section-title">
          <h2>My Orders</h2>
          <p>Latest first</p>
        </div>
        <div style="display:grid; gap:12px">
          ${ordersHtml}
        </div>
      </div>
    </div>
  `;
}

/* ---------- Home Page: Featured ---------- */
function initHome(){
  const featured = document.querySelector("#featuredGrid");
  if(featured){
    renderGrid("#featuredGrid", PRODUCTS.slice(0, 4));
  }
}

/* ---------- Navbar Auth UI ---------- */
function initNavAuth(){
  updateCartBadge();

  const authArea = document.querySelector("[data-auth-area]");
  if(!authArea) return;

  const u = getUser();
  if(u){
    authArea.innerHTML = `
      <a class="chip" href="account.html">Hi, ${u.fullName.split(" ")[0]}</a>
      <a class="chip" href="account.html">Account</a>
    `;
  }else{
    authArea.innerHTML = `
      <a class="chip" href="login.html">Login</a>
      <a class="chip" href="register.html">Register</a>
    `;
  }
}

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  initNavAuth();
  initHome();
  initProductsPage();
  initProductDetail();
  initCartPage();
  initCheckout();
  initAccount();
  initRegister();
  initLogin();
  updateCartBadge();
});