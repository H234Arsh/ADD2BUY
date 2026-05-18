import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, doc, onSnapshot, writeBatch, getDoc, setDoc, updateDoc, query, where, getDocs, addDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signOut, deleteUser } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const app = initializeApp({ apiKey: "AIzaSyCiuq5jB6tv7dstYL4KR1c4Te6URSOGduI", authDomain: "onlineshopapp-d505c.firebaseapp.com", projectId: "onlineshopapp-d505c", storageBucket: "onlineshopapp-d505c.firebasestorage.app" });
const db = getFirestore(app); const auth = getAuth(app);

let allProducts = [], userCart = [], currentUserEmail = "", availableCredit = 1000, uniqueBrands = new Set(), currentOrderId = "";
let currentUserName = "Customer", currentUserPhone = "N/A";

// PAGINATION VARIABLES
let currentPage = 1;
const itemsPerPage = 30;

const categoryThumbnails = { "ELECTRONICS": "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=300&q=80", "CLOTHES": "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=300&q=80", "BOOKS": "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=300&q=80", "HOME_APPLIANCES": "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=300&q=80", "GROCERIES": "https://images.unsplash.com/photo-1542838132-92c53300491e?w=300&q=80" };

const themeToggleBtn = document.getElementById('theme-toggle');
if(localStorage.getItem('theme') === 'dark') { document.body.classList.add('dark-mode'); themeToggleBtn.innerText = '☀️'; }
themeToggleBtn.addEventListener('click', () => { document.body.classList.toggle('dark-mode'); const isDark = document.body.classList.contains('dark-mode'); themeToggleBtn.innerText = isDark ? '☀️' : '🌙'; localStorage.setItem('theme', isDark ? 'dark' : 'light'); });

onAuthStateChanged(auth, async (user) => {
    if (user) { 
        if (user.email === "admin@add2bag.com") { window.location.href = "admin.html"; return; }
        currentUserEmail = user.email; document.getElementById('user-email').innerText = currentUserEmail; await loadUserCredit(user.uid); loadRealTimeProducts(); 
    } else window.location.href = "index.html"; 
});

async function loadUserCredit(uid) {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) { 
        const d = snap.data();
        availableCredit = d.creditLimit || 1000; 
        currentUserName = d.name || "Customer"; 
        currentUserPhone = d.phone || "N/A"; 
        
        // Populate Account Form
        document.getElementById('acc-name').value = d.name || "";
        document.getElementById('acc-age').value = d.age || "";
        document.getElementById('acc-phone').value = d.phone || "";
        document.getElementById('acc-address').value = d.address || "";
    } 
    else { await setDoc(doc(db, "users", uid), { email: currentUserEmail, creditLimit: 1000 }); availableCredit = 1000; }
    document.getElementById('user-credit').innerText = `Credit: ₹${availableCredit}`; document.getElementById('avail-cred-display').innerText = availableCredit;
}

function loadRealTimeProducts() {
    onSnapshot(collection(db, "products"), (snapshot) => {
        allProducts = []; uniqueBrands.clear();
        snapshot.forEach((d) => {
            const data = d.data();
            if (data.isActive !== false) {
                uniqueBrands.add(data.brand || "Generic");
                let finalImage = data.imageUrl || ""; if (!finalImage || finalImage.includes('placehold.co') || finalImage.includes('placeholder')) finalImage = categoryThumbnails[data.category] || "https://placehold.co/300x200?text=Product";
                allProducts.push({ id: d.id, ...data, quantity: data.quantity !== undefined ? data.quantity : data.stock || 0, imageUrl: finalImage });
            }
        });
        document.getElementById('brand-select').innerHTML = '<option value="ALL">All Brands</option>';
        Array.from(uniqueBrands).sort().forEach(b => document.getElementById('brand-select').innerHTML += `<option value="${b}">${b}</option>`);
        syncAllUI();
    });
}

function syncAllUI() { document.getElementById('cart-count').innerText = userCart.reduce((sum, item) => sum + item.cartQty, 0); renderCartModal(); renderProductGrid(); }

// WITH PAGINATION
function renderProductGrid() {
    const grid = document.getElementById('product-grid'); grid.innerHTML = "";
    const sTerm = document.getElementById('search-bar').value.toLowerCase(), cat = document.getElementById('category-filter').value;
    const minP = parseFloat(document.getElementById('min-price').value) || 0, maxP = parseFloat(document.getElementById('max-price').value) || Infinity;
    const selBrand = document.getElementById('brand-select').value;

    let filtered = allProducts.filter(p => {
        const safeTitle = (p.title || p.name || "Unnamed Item").toLowerCase(), safeBrand = (p.brand || "Generic").toLowerCase(), safePrice = Number(p.price) || 0;
        return (safeTitle.includes(sTerm) || safeBrand.includes(sTerm)) && (cat === "ALL" || p.category === cat) && (safePrice >= minP && safePrice <= maxP) && (selBrand === "ALL" || p.brand === selBrand);
    });

    if(filtered.length === 0) { grid.innerHTML = `<h3 style="width: 100%; text-align: center; margin-top: 50px;">No products match your search.</h3>`; document.getElementById('pagination-controls').innerHTML = ""; return; }

    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    if(currentPage > totalPages) currentPage = 1;
    
    const paginatedItems = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    paginatedItems.forEach(p => {
        const outOfStock = p.quantity <= 0; const cartItem = userCart.find(item => item.id === p.id);
        const actionBtns = cartItem ? `<div class="inline-qty-controls"><button class="grid-decrease" data-id="${p.id}">-</button><span>${cartItem.cartQty}</span><button class="grid-increase" data-id="${p.id}" ${cartItem.cartQty >= p.quantity ? 'disabled' : ''}>+</button></div>` : `<button class="btn-add-cart" data-id="${p.id}" ${outOfStock ? 'disabled' : ''}>${outOfStock ? 'Unavailable' : 'Add to Cart'}</button>`;
        const stockColor = p.quantity < 15 ? '#ff416c' : '#11998e'; 
        
        grid.innerHTML += `<div class="product-card">${p.discountPercent > 0 ? `<div class="discount-badge">-${p.discountPercent}%</div>` : ""}<img src="${p.imageUrl}" onerror="this.src='https://placehold.co/300x200?text=Product'" class="product-image qv-trigger" data-id="${p.id}" loading="lazy"><div class="brand-name">${p.brand || 'Generic'}</div><h3 style="margin:5px 0;">${p.title || p.name || "Unnamed"}</h3><div class="price">₹${p.price}</div><div style="font-size:0.95em; color:${stockColor}; font-weight:800; margin-bottom:10px;">${p.quantity} in stock</div>${actionBtns}</div>`;    
    });

    renderPagination(totalPages);
}

function renderPagination(total) {
    const controls = document.getElementById('pagination-controls'); controls.innerHTML = "";
    if(total <= 1) return;
    controls.innerHTML += `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="window.changePage(${currentPage - 1})">Prev</button>`;
    for(let i=1; i<=total; i++) { controls.innerHTML += `<button class="page-btn ${currentPage === i ? 'active' : ''}" onclick="window.changePage(${i})">${i}</button>`; }
    controls.innerHTML += `<button class="page-btn" ${currentPage === total ? 'disabled' : ''} onclick="window.changePage(${currentPage + 1})">Next</button>`;
}
window.changePage = (p) => { currentPage = p; renderProductGrid(); window.scrollTo(0,0); };

// LISTENERS
['search-bar', 'category-filter'].forEach(id => document.getElementById(id).addEventListener('input', () => { currentPage = 1; renderProductGrid(); }));
document.getElementById('open-filter-btn').addEventListener('click', () => document.getElementById('filter-modal').style.display='block');
document.getElementById('close-filter-btn').addEventListener('click', () => document.getElementById('filter-modal').style.display='none');
document.getElementById('apply-filters-btn').addEventListener('click', () => { currentPage = 1; document.getElementById('filter-modal').style.display='none'; renderProductGrid(); });
document.getElementById('clear-filters-btn').addEventListener('click', () => {
    document.getElementById('min-price').value = '';
    document.getElementById('max-price').value = '';
    document.getElementById('brand-select').value = 'ALL';
    document.getElementById('search-bar').value = '';
    document.getElementById('category-filter').value = 'ALL';
    currentPage = 1;
    document.getElementById('filter-modal').style.display = 'none';
    renderProductGrid();
});
document.getElementById('product-grid').addEventListener('click', (e) => {
    const pId = e.target.getAttribute('data-id'); if (!pId) return;
    if (e.target.classList.contains('qv-trigger')) { openQuickView(pId); return; }
    const p = allProducts.find(item => item.id === pId), cIdx = userCart.findIndex(item => item.id === pId);
    if (e.target.classList.contains('btn-add-cart')) userCart.push({ ...p, cartQty: 1 });
    else if (e.target.classList.contains('grid-increase') && userCart[cIdx].cartQty < p.quantity) userCart[cIdx].cartQty++;
    else if (e.target.classList.contains('grid-decrease')) { if (userCart[cIdx].cartQty > 1) userCart[cIdx].cartQty--; else userCart.splice(cIdx, 1); }
    syncAllUI(); 
});

function openQuickView(id) {
    const p = allProducts.find(item => item.id === id); if(!p) return;
    const safeTitle = p.title || p.name || "Unnamed Item"; const safeBrand = p.brand || "Generic";
    document.getElementById('qv-image').src = p.imageUrl;
    document.getElementById('qv-title').innerText = safeTitle; document.getElementById('qv-brand').innerText = safeBrand;
    document.getElementById('qv-rating').innerHTML = `⭐ ${p.rating || '4.0'} <span style="color:var(--text-muted); font-size:0.8em">(${p.reviews || Math.floor(Math.random() * 500 + 50)} reviews)</span>`;
    document.getElementById('qv-old-price').innerText = p.discountPercent > 0 ? `₹${p.originalPrice || Math.floor(p.price * 1.2)}` : "";
    document.getElementById('qv-price').innerText = p.price; document.getElementById('qv-discount').innerText = p.discountPercent > 0 ? `(${p.discountPercent}% OFF)` : "";
    document.getElementById('qv-stock').innerHTML = p.quantity > 0 ? `<span style="color:#38ef7d">In Stock (${p.quantity})</span>` : `<span style="color:#ff416c">Out of Stock</span>`;
    
    if (p.description && p.description.length > 20) document.getElementById('qv-desc').innerText = p.description; 
    else {
        const features = { "ELECTRONICS": ["1-Year Warranty", "High efficiency", "Premium build", "Advanced heat dissipation"], "CLOTHES": ["100% Breathable", "Machine washable", "Modern fit", "Everyday wear"], "BOOKS": ["High-quality print", "Award-winning author", "Perfect addition", "Exclusive content"], "HOME_APPLIANCES": ["Energy Star Certified", "Quiet mode", "Easy to clean", "Space-saving"], "GROCERIES": ["100% Organic", "No artificial preservatives", "Farm-fresh", "Rich in nutrients"] };
        const f = features[p.category] || ["Premium quality", "Customer favorite", "Satisfaction guaranteed", "Highly durable"];
        document.getElementById('qv-desc').innerHTML = `Upgrade your lifestyle with the <strong>${safeTitle}</strong> by ${safeBrand}.<br><br><strong>Features:</strong><br>✔️ ${f[0]}<br>✔️ ${f[1]}<br>✔️ ${f[2]}<br>✔️ ${f[3]}`;
    }
    document.getElementById('quick-view-modal').style.display = 'block';
}
document.getElementById('close-qv-btn').addEventListener('click', () => document.getElementById('quick-view-modal').style.display = 'none');

document.getElementById('view-cart-btn').addEventListener('click', () => document.getElementById('cart-modal').style.display='block');
document.getElementById('close-cart-btn').addEventListener('click', () => document.getElementById('cart-modal').style.display='none');
document.getElementById('close-checkout-btn').addEventListener('click', () => document.getElementById('checkout-modal').style.display='none');

function renderCartModal() {
    const container = document.getElementById('cart-items-container'); container.innerHTML = ""; let total = 0;
    if(userCart.length === 0) { container.innerHTML = "<p>Cart is empty.</p>"; document.getElementById('checkout-btn').style.display='none'; document.getElementById('cart-total-price').innerText = '0'; return; }
    document.getElementById('checkout-btn').style.display='block';
    userCart.forEach((item, idx) => {
        total += item.price * item.cartQty;
        container.innerHTML += `<div class="cart-item"><div><h4>${item.title || item.name}</h4><small>₹${item.price}</small></div><div class="inline-qty-controls" style="width:100px;"><button class="modal-decrease" data-index="${idx}">-</button><span>${item.cartQty}</span><button class="modal-increase" data-index="${idx}">+</button></div><div><strong>₹${item.price * item.cartQty}</strong></div></div>`;
    });
    document.getElementById('cart-total-price').innerText = total;
}

document.getElementById('cart-items-container').addEventListener('click', (e) => {
    const idx = e.target.getAttribute('data-index'); if (!idx) return;
    const cItem = userCart[idx], lProd = allProducts.find(p => p.id === cItem.id);
    if (e.target.classList.contains('modal-increase') && cItem.cartQty < lProd.quantity) cItem.cartQty++;
    else if (e.target.classList.contains('modal-decrease')) { if (cItem.cartQty > 1) cItem.cartQty--; else userCart.splice(idx, 1); }
    syncAllUI();
});

document.getElementById('checkout-btn').addEventListener('click', () => {
    document.getElementById('cart-modal').style.display = 'none'; document.getElementById('payment-screen').style.display = 'block'; document.getElementById('success-screen').style.display = 'none'; document.getElementById('checkout-modal').style.display = 'block'; document.getElementById('final-checkout-total').innerText = document.getElementById('cart-total-price').innerText;
});

document.getElementById('confirm-order-btn').addEventListener('click', async () => {
    const flat = document.getElementById('del-flat').value.trim();
    const address = document.getElementById('del-address').value.trim();
    const landmark = document.getElementById('del-landmark').value.trim();
    const pincode = document.getElementById('del-pincode').value.trim();
    const delPhone = document.getElementById('del-phone').value.trim();

    if(!flat || !address || !landmark || !pincode || !delPhone) {
        return alert("Please fill in all Delivery Address details before confirming the order!");
    }
    const fullDeliveryAddress = `Flat/Door No: ${flat}\n${address}\nNear ${landmark}\nPincode: ${pincode}\nContact Ph: ${delPhone}`;

    const totalCost = Number(document.getElementById('final-checkout-total').innerText);
    const paymentMethod = document.querySelector('input[name="payment"]:checked').value;
    if (paymentMethod === "CREDIT" && totalCost > availableCredit) return document.getElementById('credit-warning').style.display = 'block';
    
    document.getElementById('confirm-order-btn').innerText = "Processing..."; document.getElementById('confirm-order-btn').disabled = true;

    try {
        const batch = writeBatch(db); currentOrderId = `INV-${Date.now()}`; 
        userCart.forEach(item => batch.update(doc(db, "products", item.id), { quantity: item.quantity - item.cartQty }));
        if (paymentMethod === "CREDIT") batch.update(doc(db, "users", auth.currentUser.uid), { creditLimit: availableCredit - totalCost });
        
        batch.set(doc(collection(db, "orders"), currentOrderId), { 
            customerEmail: currentUserEmail, 
            deliveryAddress: fullDeliveryAddress, 
            items: userCart, 
            totalAmount: totalCost, 
            paymentMode: paymentMethod, 
            date: new Date().toISOString() 
        });
        await batch.commit();

        const d = new Date(); d.setDate(d.getDate() + Math.floor(Math.random() * 6) + 2); const deliveryDateStr = d.toDateString();

        document.getElementById('inv-name').innerText = currentUserName; document.getElementById('inv-phone').innerText = currentUserPhone;
        document.getElementById('inv-email').innerText = currentUserEmail; document.getElementById('inv-id').innerText = currentOrderId;
        document.getElementById('inv-date').innerText = new Date().toLocaleDateString(); document.getElementById('inv-mode').innerText = paymentMethod;
        document.getElementById('inv-delivery-date').innerText = deliveryDateStr;
        document.getElementById('inv-address').innerText = fullDeliveryAddress; 
        
        document.getElementById('inv-body').innerHTML = userCart.map(i => `<tr><td>${i.title || i.name}</td><td>${i.cartQty}</td><td>₹${i.price}</td><td>₹${i.price * i.cartQty}</td></tr>`).join('');
        document.getElementById('inv-total').innerText = totalCost;

        document.getElementById('delivery-notice').innerHTML = `🚚 Estimated Delivery to Chennai region by: ${deliveryDateStr}<br><br><span style="color:green; font-weight:bold;">📧 Order confirmation & PDF Bill sent to ${currentUserEmail}</span>`;

        document.getElementById('payment-screen').style.display = 'none'; document.getElementById('success-screen').style.display = 'block'; document.getElementById('success-order-id').innerText = currentOrderId;
        
        userCart = []; syncAllUI(); await loadUserCredit(auth.currentUser.uid);
        ['del-flat', 'del-address', 'del-landmark', 'del-pincode', 'del-phone'].forEach(id => document.getElementById(id).value = '');
    } catch (e) { alert("Error processing payment."); }
    document.getElementById('confirm-order-btn').innerText = "Pay Now & Confirm Order"; document.getElementById('confirm-order-btn').disabled = false;
});

document.getElementById('download-pdf-btn').addEventListener('click', () => {
    const invoiceElement = document.getElementById('invoice-container');
    invoiceElement.style.display = 'block'; 
    setTimeout(() => {
        html2pdf()
            .set({ 
                margin: 0.5, 
                filename: `${currentOrderId}.pdf`, 
                html2canvas: { scale: 2, useCORS: true }, 
                jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' } 
            })
            .from(invoiceElement)
            .save()
            .then(() => { invoiceElement.style.display = 'none'; });
    }, 150); 
});

// --- NEW ACCOUNT LOGIC ---
document.getElementById('my-account-btn').addEventListener('click', () => document.getElementById('account-modal').style.display = 'block');
document.getElementById('close-account-btn').addEventListener('click', () => document.getElementById('account-modal').style.display = 'none');

document.getElementById('save-profile-btn').addEventListener('click', async () => {
    const btn = document.getElementById('save-profile-btn'); btn.innerText = "Saving...";
    const newName = document.getElementById('acc-name').value.trim();
    const newAge = document.getElementById('acc-age').value.trim();
    const newPhone = document.getElementById('acc-phone').value.trim();
    const newAddress = document.getElementById('acc-address').value.trim();

    try {
        await updateDoc(doc(db, "users", auth.currentUser.uid), { name: newName, age: newAge, phone: newPhone, address: newAddress });
        currentUserName = newName || "Customer"; currentUserPhone = newPhone || "N/A";
        btn.innerText = "Profile Saved Successfully! ✅";
    } catch (err) { btn.innerText = "Error Saving"; alert("Failed to save profile."); }
    setTimeout(() => btn.innerText = "Save Profile Details", 2500);
});

document.getElementById('acc-orders-btn').addEventListener('click', () => {
    document.getElementById('account-modal').style.display = 'none';
    document.getElementById('view-orders-btn').click(); // Triggers existing order history logic
});

document.getElementById('delete-account-btn').addEventListener('click', async () => {
    if(confirm("⚠️ WARNING: Are you sure you want to permanently delete your account? This action cannot be undone.")) {
        try {
            await deleteUser(auth.currentUser);
            alert("Your account has been securely deleted.");
            window.location.href = "index.html";
        } catch (error) {
            if(error.code === 'auth/requires-recent-login') {
                alert("Security Protocol: Please sign out and log back in before deleting your account.");
            } else {
                alert("Error deleting account: " + error.message);
            }
        }
    }
});

// Existing Orders/Returns Logic
document.getElementById('view-orders-btn').addEventListener('click', async () => {
    document.getElementById('history-modal').style.display = 'block';
    const container = document.getElementById('order-history-container'); container.innerHTML = "Loading...";
    const q = query(collection(db, "orders"), where("customerEmail", "==", currentUserEmail)); const snap = await getDocs(q);
    if(snap.empty) { container.innerHTML = "<p>No orders found.</p>"; return; }
    container.innerHTML = "";
    snap.forEach(d => {
        const data = d.data();
        container.innerHTML += `<div class="order-item"><div><strong>Order: ${d.id}</strong><br><small>Date: ${new Date(data.date).toLocaleDateString()} | Total: ₹${data.totalAmount}</small></div><button class="btn-logout init-return-btn" data-id="${d.id}">Initiate Return</button></div>`;
    });
    document.querySelectorAll('.init-return-btn').forEach(btn => btn.addEventListener('click', (e) => { document.getElementById('return-order-id').innerText = e.target.getAttribute('data-id'); document.getElementById('history-modal').style.display = 'none'; document.getElementById('return-modal').style.display = 'block'; document.getElementById('return-success-msg').style.display = 'none'; }));
});
document.getElementById('close-history-btn').addEventListener('click', () => document.getElementById('history-modal').style.display='none'); document.getElementById('close-return-btn').addEventListener('click', () => document.getElementById('return-modal').style.display='none');
document.getElementById('submit-return-btn').addEventListener('click', async () => {
    const orderId = document.getElementById('return-order-id').innerText, desc = document.getElementById('return-desc').value;
    if(!desc) return alert("Please provide a description.");
    document.getElementById('submit-return-btn').innerText = "Submitting...";
    await addDoc(collection(db, "returns"), { orderId, customerEmail: currentUserEmail, reason: document.getElementById('return-reason').value, description: desc, date: new Date().toISOString(), status: "Pending Pickup" });
    document.getElementById('submit-return-btn').innerText = "Submit Return Request"; document.getElementById('return-success-msg').style.display = 'block'; setTimeout(() => { document.getElementById('return-modal').style.display = 'none'; document.getElementById('return-desc').value = ''; }, 3000);
});
document.getElementById('logout-btn').addEventListener('click', () => signOut(auth).then(() => window.location.href = "index.html"));