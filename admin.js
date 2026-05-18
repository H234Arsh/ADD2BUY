import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, addDoc, doc, updateDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const app = initializeApp({ apiKey: "AIzaSyCiuq5jB6tv7dstYL4KR1c4Te6URSOGduI", authDomain: "onlineshopapp-d505c.firebaseapp.com", projectId: "onlineshopapp-d505c", storageBucket: "onlineshopapp-d505c.firebasestorage.app" });
const db = getFirestore(app); const auth = getAuth(app);

let allProducts = [], allOrders = [], allReturns = [], allUsers = [], editingDocId = null;

// --- Dark/Light Mode Engine ---
const themeToggleBtn = document.getElementById('theme-toggle');
if(localStorage.getItem('adminTheme') === 'dark') { 
    document.body.classList.add('dark-mode'); 
    themeToggleBtn.innerText = '☀️'; 
}
themeToggleBtn.addEventListener('click', () => { 
    document.body.classList.toggle('dark-mode'); 
    const isDark = document.body.classList.contains('dark-mode'); 
    themeToggleBtn.innerText = isDark ? '☀️' : '🌙'; 
    localStorage.setItem('adminTheme', isDark ? 'dark' : 'light'); 
});

onAuthStateChanged(auth, (user) => {
    if (!user) window.location.href = "index.html"; 
    else if (user.email !== "admin@add2bag.com") window.location.href = "catalog.html"; 
    else loadAdminData();
});

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active'); document.getElementById(btn.getAttribute('data-target')).classList.add('active');
    });
});

function loadAdminData() {
    onSnapshot(collection(db, "products"), (snapshot) => {
        allProducts = []; snapshot.forEach(doc => allProducts.push({ id: doc.id, ...doc.data(), quantity: doc.data().quantity !== undefined ? doc.data().quantity : doc.data().stock || 0 }));
        renderInventoryTable(); generateReports(); 
    });
    onSnapshot(collection(db, "orders"), (snapshot) => {
        allOrders = []; snapshot.forEach(doc => allOrders.push({ id: doc.id, ...doc.data() }));
        renderOrdersTable(); generateReports(); 
    });
    onSnapshot(collection(db, "returns"), (snapshot) => {
        allReturns = []; snapshot.forEach(doc => allReturns.push({ id: doc.id, ...doc.data() }));
        renderReturnsTable();
    });
    onSnapshot(collection(db, "users"), (snapshot) => {
        allUsers = []; snapshot.forEach(doc => allUsers.push({ id: doc.id, ...doc.data() }));
        renderCustomersTable();
    });
}

// INVENTORY
const adminCatFilter = document.getElementById('admin-category-filter');
adminCatFilter.addEventListener('change', renderInventoryTable);

function renderInventoryTable() {
    const tbody = document.getElementById('inventory-table-body'); tbody.innerHTML = "";
    const filterCat = adminCatFilter.value, filtered = allProducts.filter(p => filterCat === "ALL" || p.category === filterCat);
    if(filtered.length === 0) { tbody.innerHTML = "<tr><td colspan='6'>No items found.</td></tr>"; return; }
    filtered.forEach(p => {
        const displayTitle = p.title || p.name || "Unnamed Item", statusText = p.isActive === false ? "<span style='color:red'>Deactivated</span>" : "Active";
        tbody.innerHTML += `<tr><td>${displayTitle}</td><td>${p.category}</td><td>₹${p.price}</td><td style="font-weight:bold; color:${p.quantity < 15 ? '#ff416c' : 'inherit'}">${p.quantity}</td><td><strong>${statusText}</strong></td><td><button class="${p.isActive === false ? 'btn-activate' : 'btn-deactivate'} status-toggle" data-id="${p.id}" data-status="${p.isActive !== false}">${p.isActive === false ? 'Activate' : 'Deactivate'}</button><button class="btn-edit" data-id="${p.id}">Edit</button><button class="btn-delete" data-id="${p.id}">Delete</button></td></tr>`;
    });
    document.querySelectorAll('.status-toggle').forEach(btn => btn.addEventListener('click', async (e) => await updateDoc(doc(db, "products", e.target.getAttribute('data-id')), { isActive: !(e.target.getAttribute('data-status') === 'true') })));
    document.querySelectorAll('.btn-delete').forEach(btn => btn.addEventListener('click', async (e) => { if (confirm("Delete product forever?")) await deleteDoc(doc(db, "products", e.target.getAttribute('data-id'))); }));
    document.querySelectorAll('.btn-edit').forEach(btn => btn.addEventListener('click', (e) => {
        const id = e.target.getAttribute('data-id'); const p = allProducts.find(item => item.id === id); editingDocId = id;
        document.getElementById('prod-category').value = p.category; 
        document.getElementById('prod-title').value = p.title || p.name || "";
        document.getElementById('prod-brand').value = p.brand || ""; // Added brand editing
        document.getElementById('prod-desc').value = p.description || ""; 
        document.getElementById('prod-price').value = p.price;
        document.getElementById('prod-qty').value = p.quantity; 
        document.getElementById('prod-image-url').value = p.imageUrl || "";
        document.getElementById('form-title').innerText = "Edit Product"; document.getElementById('add-product-btn').innerText = "Update Product";
        document.getElementById('cancel-edit-btn').style.display = "inline-block"; window.scrollTo({ top: 0, behavior: 'smooth' });
    }));
}

document.getElementById('add-product-btn').addEventListener('click', async () => {
    const pData = { 
        category: document.getElementById('prod-category').value, 
        title: document.getElementById('prod-title').value, 
        brand: document.getElementById('prod-brand').value || "Generic", // Saves Brand
        description: document.getElementById('prod-desc').value, 
        price: Number(document.getElementById('prod-price').value), 
        quantity: Number(document.getElementById('prod-qty').value), 
        imageUrl: document.getElementById('prod-image-url').value 
    };
    if(!pData.title || pData.price <= 0) return alert("Title and valid price required.");
    try {
        if (editingDocId) { await updateDoc(doc(db, "products", editingDocId), pData); alert("Updated!"); } else { pData.isActive = true; await addDoc(collection(db, "products"), pData); alert("Added!"); }
        document.getElementById('cancel-edit-btn').click();
    } catch (e) { alert("Error saving data."); }
});

document.getElementById('cancel-edit-btn').addEventListener('click', () => { 
    editingDocId = null; 
    document.getElementById('form-title').innerText = "Add New Product"; 
    document.getElementById('add-product-btn').innerText = "Save Product"; 
    document.getElementById('cancel-edit-btn').style.display = "none"; 
    ['prod-title', 'prod-brand', 'prod-desc', 'prod-price', 'prod-qty', 'prod-image-url'].forEach(id => document.getElementById(id).value = ''); 
});

// ORDERS & CUSTOMERS
function renderOrdersTable() {
    const tbody = document.getElementById('orders-table-body'); tbody.innerHTML = "";
    [...allOrders].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 50).forEach(o => tbody.innerHTML += `<tr><td>${new Date(o.date).toLocaleDateString()}</td><td>${o.id}</td><td>${o.customerEmail}</td><td>₹${o.totalAmount}</td><td>${o.paymentMode}</td><td>${o.items.length} unique items</td></tr>`);
}
function renderReturnsTable() {
    const tbody = document.getElementById('returns-table-body'); tbody.innerHTML = "";
    [...allReturns].sort((a,b) => new Date(b.date) - new Date(a.date)).forEach(r => tbody.innerHTML += `<tr><td>${new Date(r.date).toLocaleDateString()}</td><td>${r.orderId}</td><td>${r.customerEmail}</td><td>${r.reason}</td><td>${r.description}</td><td style="color:#ffb347; font-weight:bold;">${r.status}</td></tr>`);
}

// CUSTOMER CREDIT CRUD
function renderCustomersTable() {
    const tbody = document.getElementById('customers-table-body'); tbody.innerHTML = "";
    allUsers.forEach(u => {
        if(u.email === "admin@add2bag.com") return; 
        tbody.innerHTML += `<tr><td>${u.name || 'N/A'}</td><td>${u.email}</td><td>${u.phone || 'N/A'}</td>
        <td><input type="number" id="cred-input-${u.id}" value="${u.creditLimit || 0}" style="width: 120px; padding: 8px; border-radius:6px; border: 1px solid #ccc; background: rgba(255,255,255,0.8);"></td>
        <td><button class="btn-edit update-cred-btn" data-id="${u.id}">Update Limit</button></td></tr>`;
    });
    document.querySelectorAll('.update-cred-btn').forEach(btn => btn.addEventListener('click', async (e) => {
        const uid = e.target.getAttribute('data-id');
        const newLimit = Number(document.getElementById(`cred-input-${uid}`).value);
        e.target.innerText = "Saving...";
        await updateDoc(doc(db, "users", uid), { creditLimit: newLimit });
        e.target.innerText = "Updated ✓";
        setTimeout(() => e.target.innerText = "Update Limit", 2000);
    }));
}

// ANALYTICS & REPORTS
document.getElementById('generate-report-btn').addEventListener('click', generateReports);

function generateReports() {
    const startDateStr = document.getElementById('report-start-date').value, endDateStr = document.getElementById('report-end-date').value;
    let filteredOrders = allOrders;
    if (startDateStr && endDateStr) { const start = new Date(startDateStr); const end = new Date(endDateStr); end.setHours(23, 59, 59); filteredOrders = allOrders.filter(o => new Date(o.date) >= start && new Date(o.date) <= end); }

    let totalRev = 0, cashRev = 0, creditRev = 0; const itemSales = {}, customerStats = {}, catSales = {};
    filteredOrders.forEach(order => {
        totalRev += order.totalAmount;
        if(order.paymentMode === "CREDIT") creditRev += order.totalAmount; else cashRev += order.totalAmount;
        
        if(!customerStats[order.customerEmail]) customerStats[order.customerEmail] = { orders: 0, spent: 0 };
        customerStats[order.customerEmail].orders += 1; customerStats[order.customerEmail].spent += order.totalAmount;

        order.items.forEach(item => {
            const rev = (item.price * item.cartQty);
            // UPDATED: Now capturing category and brand for Top/Bottom tables
            if(!itemSales[item.id]) itemSales[item.id] = { 
                title: item.title || item.name || "Unnamed", 
                category: item.category || "N/A",
                brand: item.brand || "Generic",
                qty: 0, 
                rev: 0 
            };
            itemSales[item.id].qty += item.cartQty; itemSales[item.id].rev += rev;
            
            // Category Calc
            if(!catSales[item.category]) catSales[item.category] = 0;
            catSales[item.category] += rev;
        });
    });

    document.getElementById('stat-revenue').innerText = `₹${totalRev.toLocaleString()}`; document.getElementById('stat-cash').innerText = `₹${cashRev.toLocaleString()}`; document.getElementById('stat-credit').innerText = `₹${creditRev.toLocaleString()}`; document.getElementById('stat-orders-count').innerText = filteredOrders.length;

    // CATEGORY SALES
    const catBody = document.getElementById('category-sales-body'); catBody.innerHTML = "";
    Object.entries(catSales).sort((a,b) => b[1] - a[1]).forEach(([cat, rev]) => catBody.innerHTML += `<tr><td><strong>${cat}</strong></td><td>₹${rev.toLocaleString()}</td></tr>`);

    // TOP & BOTTOM ITEMS (Now injected with Category and Brand data)
    const sortedItems = Object.values(itemSales).sort((a,b) => b.qty - a.qty);
    const topItemsBody = document.getElementById('top-items-body'); topItemsBody.innerHTML = "";
    sortedItems.slice(0, 10).forEach(i => topItemsBody.innerHTML += `<tr><td>${i.title}</td><td>${i.category}</td><td>${i.brand}</td><td>${i.qty}</td><td>₹${i.rev.toLocaleString()}</td></tr>`);
    
    const bottomItemsBody = document.getElementById('bottom-items-body'); bottomItemsBody.innerHTML = "";
    const bottomItems = Object.values(itemSales).sort((a,b) => a.qty - b.qty).slice(0, 10);
    if(bottomItems.length === 0) bottomItemsBody.innerHTML = "<tr><td colspan='5'>No sales data yet.</td></tr>";
    else bottomItems.forEach(i => bottomItemsBody.innerHTML += `<tr><td>${i.title}</td><td>${i.category}</td><td>${i.brand}</td><td>${i.qty}</td><td>₹${i.rev.toLocaleString()}</td></tr>`);

    // TOP CUSTOMERS
    const topCustBody = document.getElementById('top-customers-body'); topCustBody.innerHTML = "";
    Object.entries(customerStats).map(([email, data]) => ({email, ...data})).sort((a,b) => b.spent - a.spent).slice(0, 10).forEach(c => topCustBody.innerHTML += `<tr><td>${c.email}</td><td>${c.orders}</td><td>₹${c.spent.toLocaleString()}</td></tr>`);

    // Ensure inventory alerts render on report generation
    renderInventoryAlerts();
}

// --- DYNAMIC INVENTORY ALERTS ENGINE ---
function renderInventoryAlerts() {
    const lowCat = document.getElementById('filter-low-stock').value;
    const highCat = document.getElementById('filter-high-stock').value;
    
    const lowStockBody = document.getElementById('low-stock-body'); lowStockBody.innerHTML = ""; 
    const highStockBody = document.getElementById('high-stock-body'); highStockBody.innerHTML = "";
    
    allProducts.filter(p => p.isActive).forEach(p => {
        const title = p.title || p.name || "Unnamed";
        const cat = p.category || "N/A";
        const brand = p.brand || "Generic";
        
        // Low Stock Table (Injects Title, Category, Brand, Stock)
        if(p.quantity < 15 && (lowCat === "ALL" || p.category === lowCat)) {
            lowStockBody.innerHTML += `<tr><td>${title}</td><td>${cat}</td><td>${brand}</td><td class="alert-low">${p.quantity}</td></tr>`;
        }
        
        // High Stock Table (Injects Title, Category, Brand, Stock)
        if(p.quantity > 100 && (highCat === "ALL" || p.category === highCat)) {
            highStockBody.innerHTML += `<tr><td>${title}</td><td>${cat}</td><td>${brand}</td><td class="alert-high">${p.quantity}</td></tr>`;
        }
    });
}

// Listeners for the alert category dropdowns
document.getElementById('filter-low-stock').addEventListener('change', renderInventoryAlerts);
document.getElementById('filter-high-stock').addEventListener('change', renderInventoryAlerts);

document.getElementById('logout-btn').addEventListener('click', () => signOut(auth).then(() => window.location.href = "index.html"));