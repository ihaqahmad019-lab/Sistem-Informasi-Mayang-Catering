// ============= GLOBAL VARIABLES =============
let allOrders = [];
let allMenus = [];
let allIngredients = [];
let allSuppliers = [];
let allPurchaseOrders = [];

document.addEventListener('DOMContentLoaded', function() {
    loadDashboardStats();
    loadRecentOrders();
    setupNavigation();
    setupModals();
});

// ============= NAVIGATION =============
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page-content');
    
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            const page = this.getAttribute('data-page');
            
            if (page && !this.href.includes('logout')) {
                e.preventDefault();
                
                navItems.forEach(nav => nav.classList.remove('active'));
                this.classList.add('active');
                
                pages.forEach(p => p.classList.remove('active'));
                const targetPage = document.getElementById(page + 'Page');
                if (targetPage) {
                    targetPage.classList.add('active');
                }
                
                const titles = {
                    'overview': 'Dashboard',
                    'orders': 'Kelola Pesanan',
                    'menu': 'Kelola Menu',
                    'ingredients': 'Stok Bahan Baku',
                    'suppliers': 'Kelola Supplier',
                    'purchase': 'Pembelian Bahan',
                    'reports': 'Laporan'
                };
                
                document.getElementById('pageTitle').textContent = titles[page] || 'Dashboard';
                
                // Load data sesuai page
                switch(page) {
                    case 'overview':
                        loadDashboardStats();
                        loadRecentOrders();
                        break;
                    case 'orders':
                        loadAllOrders();
                        break;
                    case 'menu':
                        loadMenuList();
                        break;
                    case 'ingredients':
                        loadIngredients();
                        break;
                    case 'suppliers':
                        loadSuppliers();
                        break;
                    case 'purchase':
                        loadPurchaseOrders();
                        loadIngredientsForPO();
                        loadSuppliersForPO();
                        break;
                    case 'reports':
                        setupReportFilters();
                        break;
                }
            }
        });
    });
}

// ============= DASHBOARD STATS =============
async function loadDashboardStats() {
    try {
        const response = await fetch('/api/admin/stats');
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('todayOrders').textContent = data.data.today_orders;
            document.getElementById('todayRevenue').textContent = 
                'Rp ' + data.data.today_revenue.toLocaleString('id-ID');
            document.getElementById('pendingOrders').textContent = data.data.pending_orders;
            document.getElementById('lowStock').textContent = data.data.low_stock;
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadRecentOrders() {
    try {
        const response = await fetch('/api/admin/orders');
        const data = await response.json();
        
        if (data.success) {
            displayRecentOrders(data.data.slice(0, 10));
        }
    } catch (error) {
        console.error('Error loading recent orders:', error);
    }
}

function displayRecentOrders(orders) {
    const tbody = document.getElementById('recentOrders');
    
    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Belum ada pesanan</td></tr>';
        return;
    }
    
    tbody.innerHTML = '';
    
    orders.forEach(order => {
        const statusBadge = getStatusBadge(order.status);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>#${order.id}</strong></td>
            <td>${order.customer_name}</td>
            <td>${formatDate(order.delivery_date)}</td>
            <td><strong>Rp ${order.total_price.toLocaleString('id-ID')}</strong></td>
            <td><span class="badge ${statusBadge.class}">${statusBadge.text}</span></td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="viewOrderDetail(${order.id})">
                    Detail
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// ============= KELOLA PESANAN =============
async function loadAllOrders() {
    try {
        const response = await fetch('/api/admin/orders');
        const data = await response.json();
        
        if (data.success) {
            allOrders = data.data;
            displayAllOrders(allOrders);
        }
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

function displayAllOrders(orders) {
    const tbody = document.getElementById('allOrders');
    
    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">Belum ada pesanan</td></tr>';
        return;
    }
    
    tbody.innerHTML = '';
    
    orders.forEach(order => {
        const statusBadge = getStatusBadge(order.status);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>#${order.id}</strong></td>
            <td>${order.customer_name}</td>
            <td>${formatDate(order.delivery_date)}</td>
            <td>${order.delivery_time}</td>
            <td><strong>Rp ${order.total_price.toLocaleString('id-ID')}</strong></td>
            <td><span class="badge ${statusBadge.class}">${statusBadge.text}</span></td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="updateOrderStatus(${order.id}, '${order.status}')">
                    Update Status
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

async function updateOrderStatus(orderId, currentStatus) {
    const statuses = {
        'pending': 'confirmed',
        'confirmed': 'preparing',
        'preparing': 'delivered',
        'delivered': 'delivered'
    };
    
    const nextStatus = statuses[currentStatus];
    
    if (!nextStatus || nextStatus === currentStatus) {
        alert('Pesanan sudah selesai atau tidak bisa diupdate!');
        return;
    }
    
    const statusNames = {
        'confirmed': 'Dikonfirmasi',
        'preparing': 'Diproses',
        'delivered': 'Terkirim'
    };
    
    if (!confirm(`Update status pesanan #${orderId} menjadi "${statusNames[nextStatus]}"?`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/order/${orderId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: nextStatus })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Status pesanan berhasil diupdate!');
            loadAllOrders();
            loadDashboardStats();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error updating order:', error);
        alert('Terjadi kesalahan saat mengupdate pesanan');
    }
}

function viewOrderDetail(orderId) {
    alert(`Detail Pesanan #${orderId}\n\nFitur ini akan menampilkan:\n- Daftar menu yang dipesan\n- Jumlah per item\n- Total harga\n- Alamat pengiriman\n- Catatan customer\n\nSegera hadir!`);
}

// ============= KELOLA MENU =============
async function loadMenuList() {
    try {
        const response = await fetch('/api/admin/menu');
        const data = await response.json();
        
        if (data.success) {
            allMenus = data.data;
            displayMenuList(allMenus);
        }
    } catch (error) {
        console.error('Error loading menu:', error);
    }
}

function displayMenuList(menus) {
    const tbody = document.getElementById('menuList');
    
    if (menus.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Belum ada menu</td></tr>';
        return;
    }
    
    tbody.innerHTML = '';
    
    menus.forEach(menu => {
        const statusBadge = menu.available 
            ? '<span class="badge badge-available">Tersedia</span>'
            : '<span class="badge badge-unavailable">Tidak Tersedia</span>';
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${menu.name}</strong></td>
            <td>${menu.category}</td>
            <td><strong>Rp ${menu.price.toLocaleString('id-ID')}</strong></td>
            <td>${statusBadge}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editMenu(${menu.id})">
                    Edit
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteMenu(${menu.id}, '${menu.name}')">
                    Hapus
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function editMenu(menuId) {
    const menu = allMenus.find(m => m.id === menuId);
    if (!menu) return;
    
    document.getElementById('menuModalTitle').textContent = 'Edit Menu';
    document.getElementById('menuId').value = menu.id;
    document.getElementById('menuName').value = menu.name;
    document.getElementById('menuCategory').value = menu.category;
    document.getElementById('menuPrice').value = menu.price;
    document.getElementById('menuDescription').value = menu.description || '';
    document.getElementById('menuAvailable').checked = menu.available;
    
    document.getElementById('menuModal').classList.add('show');
}

async function deleteMenu(menuId, menuName) {
    if (!confirm(`Hapus menu "${menuName}"?`)) return;
    
    try {
        const response = await fetch(`/api/admin/menu?id=${menuId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Menu berhasil dihapus!');
            loadMenuList();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error deleting menu:', error);
        alert('Terjadi kesalahan');
    }
}

// ============= STOK BAHAN BAKU =============
async function loadIngredients() {
    try {
        const response = await fetch('/api/admin/ingredients');
        const data = await response.json();
        
        if (data.success) {
            allIngredients = data.data;
            displayIngredients(allIngredients);
        }
    } catch (error) {
        console.error('Error loading ingredients:', error);
    }
}

function displayIngredients(ingredients) {
    const tbody = document.getElementById('ingredientsList');
    
    if (ingredients.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">Belum ada bahan baku</td></tr>';
        return;
    }
    
    tbody.innerHTML = '';
    
    ingredients.forEach(ing => {
        const needsReorder = ing.needs_reorder;
        const stockClass = needsReorder ? 'style="color: #FF6B6B; font-weight: bold;"' : '';
        const statusBadge = needsReorder 
            ? '<span class="badge badge-danger">⚠️ Perlu Reorder</span>'
            : '<span class="badge badge-available">✓ Stok Aman</span>';
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${ing.name}</strong></td>
            <td ${stockClass}>${ing.stock} ${ing.unit}</td>
            <td>${ing.unit}</td>
            <td>${ing.reorder_point} ${ing.unit}</td>
            <td>${ing.weekly_forecast} ${ing.unit}</td>
            <td>Rp ${ing.price_per_unit.toLocaleString('id-ID')}</td>
            <td>${statusBadge}</td>
        `;
        tbody.appendChild(row);
    });
}

// ============= KELOLA SUPPLIER =============
async function loadSuppliers() {
    try {
        const response = await fetch('/api/admin/suppliers');
        const data = await response.json();
        
        if (data.success) {
            allSuppliers = data.data;
            displaySuppliers(allSuppliers);
        }
    } catch (error) {
        console.error('Error loading suppliers:', error);
    }
}

function displaySuppliers(suppliers) {
    const tbody = document.getElementById('suppliersList');
    
    if (suppliers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Belum ada supplier</td></tr>';
        return;
    }
    
    tbody.innerHTML = '';
    
    suppliers.forEach(supplier => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${supplier.name}</strong></td>
            <td>${supplier.contact || '-'}</td>
            <td>${supplier.phone || '-'}</td>
            <td>${supplier.email || '-'}</td>
            <td>${supplier.address || '-'}</td>
        `;
        tbody.appendChild(row);
    });
}

// ============= PEMBELIAN BAHAN (REORDER POINT) =============
async function loadPurchaseOrders() {
    try {
        const response = await fetch('/api/admin/purchase_orders');
        const data = await response.json();
        
        if (data.success) {
            allPurchaseOrders = data.data;
            displayPurchaseOrders(allPurchaseOrders);
        }
    } catch (error) {
        console.error('Error loading purchase orders:', error);
    }
}

function displayPurchaseOrders(orders) {
    const tbody = document.getElementById('purchaseOrdersList');
    
    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Belum ada purchase order</td></tr>';
        return;
    }
    
    tbody.innerHTML = '';
    
    orders.forEach(order => {
        const paymentBadge = getPaymentBadge(order.payment_status);
        const statusBadge = getOrderStatusBadge(order.status);
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>#PO${order.id}</strong></td>
            <td>${order.supplier_name}</td>
            <td>${formatDate(order.order_date)}</td>
            <td><strong>Rp ${order.total_price.toLocaleString('id-ID')}</strong></td>
            <td><span class="badge ${paymentBadge.class}">${paymentBadge.text}</span></td>
            <td><span class="badge ${statusBadge.class}">${statusBadge.text}</span></td>
        `;
        tbody.appendChild(row);
    });
}

async function loadIngredientsForPO() {
    if (allIngredients.length === 0) {
        const response = await fetch('/api/admin/ingredients');
        const data = await response.json();
        if (data.success) {
            allIngredients = data.data;
        }
    }
    
    displayIngredientsForPO();
}

function displayIngredientsForPO() {
    const container = document.getElementById('poIngredients');
    if (!container) return;
    
    container.innerHTML = '';
    
    // Filter hanya bahan yang perlu reorder
    const needsReorder = allIngredients.filter(ing => ing.needs_reorder);
    
    if (needsReorder.length === 0) {
        container.innerHTML = '<p class="alert alert-info">✅ Semua stok bahan baku masih aman. Tidak ada yang perlu di-reorder.</p>';
        return;
    }
    
    container.innerHTML = '<p class="alert alert-warning"><strong>⚠️ Bahan berikut perlu di-reorder:</strong></p>';
    
    needsReorder.forEach(ing => {
        const shortfall = ing.reorder_point - ing.stock;
        const recommendedQty = Math.ceil(shortfall * 1.5); // Order 50% lebih banyak
        
        const itemDiv = document.createElement('div');
        itemDiv.className = 'form-group';
        itemDiv.style.padding = '1rem';
        itemDiv.style.marginBottom = '1rem';
        itemDiv.style.border = '2px solid #FFB347';
        itemDiv.style.borderRadius = '10px';
        itemDiv.style.background = 'linear-gradient(135deg, #FFF3E0, white)';
        
        itemDiv.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="flex: 1;">
                    <label>
                        <input type="checkbox" class="po-ingredient-check" data-ing-id="${ing.id}" 
                               data-price="${ing.price_per_unit}" checked>
                        <strong>${ing.name}</strong>
                    </label>
                    <div style="font-size: 0.85rem; color: #666; margin-top: 0.3rem;">
                        Stok sekarang: <strong style="color: #FF6B6B;">${ing.stock} ${ing.unit}</strong> | 
                        Reorder point: <strong>${ing.reorder_point} ${ing.unit}</strong> | 
                        Kekurangan: <strong>${shortfall.toFixed(1)} ${ing.unit}</strong>
                    </div>
                    <div style="font-size: 0.85rem; color: #00CBA9; margin-top: 0.2rem;">
                        💡 Rekomendasi: Order <strong>${recommendedQty} ${ing.unit}</strong>
                    </div>
                </div>
                <div style="width: 200px; margin-left: 1rem;">
                    <input type="number" class="po-quantity" data-ing-id="${ing.id}" 
                           value="${recommendedQty}" min="1" 
                           style="width: 100%; padding: 0.5rem; border: 2px solid #00CBA9; border-radius: 8px;">
                    <div style="font-size: 0.85rem; color: #666; margin-top: 0.3rem;">
                        @ Rp ${ing.price_per_unit.toLocaleString('id-ID')}/${ing.unit}
                    </div>
                </div>
            </div>
        `;
        
        container.appendChild(itemDiv);
    });
    
    // Update total saat checkbox/quantity berubah
    container.querySelectorAll('.po-ingredient-check, .po-quantity').forEach(el => {
        el.addEventListener('change', updatePOTotal);
    });
    
    updatePOTotal();
}

function updatePOTotal() {
    let total = 0;
    
    document.querySelectorAll('.po-ingredient-check:checked').forEach(checkbox => {
        const ingId = checkbox.dataset.ingId;
        const price = parseFloat(checkbox.dataset.price);
        const qtyInput = document.querySelector(`.po-quantity[data-ing-id="${ingId}"]`);
        const qty = parseFloat(qtyInput.value) || 0;
        
        total += price * qty;
    });
    
    const totalEl = document.getElementById('poTotal');
    if (totalEl) {
        totalEl.textContent = 'Rp ' + total.toLocaleString('id-ID');
    }
}

async function loadSuppliersForPO() {
    if (allSuppliers.length === 0) {
        const response = await fetch('/api/admin/suppliers');
        const data = await response.json();
        if (data.success) {
            allSuppliers = data.data;
        }
    }
    
    const select = document.getElementById('poSupplier');
    if (!select) return;
    
    select.innerHTML = '<option value="">-- Pilih Supplier --</option>';
    
    allSuppliers.forEach(supplier => {
        const option = document.createElement('option');
        option.value = supplier.id;
        option.textContent = supplier.name;
        select.appendChild(option);
    });
}

// ============= LAPORAN =============
function setupReportFilters() {
    const today = new Date().toISOString().split('T')[0];
    const firstDay = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    
    document.getElementById('reportStartDate').value = firstDay;
    document.getElementById('reportEndDate').value = today;
    
    const generateBtn = document.getElementById('generateReportBtn');
    if (generateBtn) {
        generateBtn.onclick = generateReport;
    }
}

async function generateReport() {
    const startDate = document.getElementById('reportStartDate').value;
    const endDate = document.getElementById('reportEndDate').value;
    
    if (!startDate || !endDate) {
        alert('Pilih tanggal mulai dan akhir!');
        return;
    }
    
    alert(`Laporan Penjualan\n\nPeriode: ${formatDate(startDate)} - ${formatDate(endDate)}\n\nFitur laporan lengkap dengan:\n- Grafik penjualan\n- Total revenue\n- Menu terlaris\n- Export ke PDF/Excel\n\nSegera hadir!`);
    
    document.getElementById('reportResult').style.display = 'block';
}

// ============= MODAL HANDLERS =============
function setupModals() {
    // Menu Modal
    const addMenuBtn = document.getElementById('addMenuBtn');
    const menuModal = document.getElementById('menuModal');
    const menuForm = document.getElementById('menuForm');
    const closeMenuModal = menuModal ? menuModal.querySelector('.close') : null;
    const cancelMenuBtn = document.getElementById('cancelMenu');
    
    if (addMenuBtn && menuModal) {
        addMenuBtn.onclick = () => {
            document.getElementById('menuModalTitle').textContent = 'Tambah Menu';
            menuForm.reset();
            document.getElementById('menuId').value = '';
            document.getElementById('menuAvailable').checked = true;
            menuModal.classList.add('show');
        };
    }
    
    if (closeMenuModal && menuModal) {
        closeMenuModal.onclick = () => menuModal.classList.remove('show');
    }
    
    if (cancelMenuBtn && menuModal) {
        cancelMenuBtn.onclick = () => menuModal.classList.remove('show');
    }
    
    if (menuForm) {
        menuForm.onsubmit = async (e) => {
            e.preventDefault();
            await saveMenu();
        };
    }
    
    // PO Modal
    const createPOBtn = document.getElementById('createPOBtn');
    const poModal = document.getElementById('poModal');
    const poForm = document.getElementById('poForm');
    const closePOModal = poModal ? poModal.querySelector('.close') : null;
    const cancelPOBtn = document.getElementById('cancelPO');
    
    if (createPOBtn && poModal) {
        createPOBtn.onclick = () => {
            loadIngredientsForPO();
            loadSuppliersForPO();
            poModal.classList.add('show');
        };
    }
    
    if (closePOModal && poModal) {
        closePOModal.onclick = () => poModal.classList.remove('show');
    }
    
    if (cancelPOBtn && poModal) {
        cancelPOBtn.onclick = () => poModal.classList.remove('show');
    }
    
    if (poForm) {
        poForm.onsubmit = async (e) => {
            e.preventDefault();
            await createPurchaseOrder();
        };
    }
    
    // Close modal saat klik di luar
    window.onclick = (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.classList.remove('show');
        }
    };
}

async function saveMenu() {
    const menuId = document.getElementById('menuId').value;
    const menuData = {
        name: document.getElementById('menuName').value,
        category: document.getElementById('menuCategory').value,
        price: parseFloat(document.getElementById('menuPrice').value),
        description: document.getElementById('menuDescription').value,
        available: document.getElementById('menuAvailable').checked ? 1 : 0
    };
    
    const method = menuId ? 'PUT' : 'POST';
    if (menuId) {
        menuData.id = parseInt(menuId);
    }
    
    try {
        const response = await fetch('/api/admin/menu', {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(menuData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(data.message);
            document.getElementById('menuModal').classList.remove('show');
            loadMenuList();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error saving menu:', error);
        alert('Terjadi kesalahan');
    }
}

async function createPurchaseOrder() {
    const supplierId = document.getElementById('poSupplier').value;
    
    if (!supplierId) {
        alert('Pilih supplier terlebih dahulu!');
        return;
    }
    
    const items = [];
    document.querySelectorAll('.po-ingredient-check:checked').forEach(checkbox => {
        const ingId = parseInt(checkbox.dataset.ingId);
        const price = parseFloat(checkbox.dataset.price);
        const qtyInput = document.querySelector(`.po-quantity[data-ing-id="${ingId}"]`);
        const quantity = parseFloat(qtyInput.value) || 0;
        
        if (quantity > 0) {
            items.push({
                ingredient_id: ingId,
                quantity: quantity,
                price: price
            });
        }
    });
    
    if (items.length === 0) {
        alert('Pilih minimal 1 bahan baku!');
        return;
    }
    
    const poData = {
        supplier_id: parseInt(supplierId),
        items: items
    };
    
    try {
        const response = await fetch('/api/admin/purchase_order', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(poData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(`Purchase Order berhasil dibuat!\nID: #PO${data.po_id}`);
            document.getElementById('poModal').classList.remove('show');
            loadPurchaseOrders();
            loadIngredients(); // Refresh untuk lihat stok terbaru
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error creating PO:', error);
        alert('Terjadi kesalahan');
    }
}

// ============= UTILITY FUNCTIONS =============
function getStatusBadge(status) {
    const badges = {
        'pending': { class: 'badge-pending', text: 'Pending' },
        'confirmed': { class: 'badge-confirmed', text: 'Dikonfirmasi' },
        'preparing': { class: 'badge-confirmed', text: 'Diproses' },
        'delivered': { class: 'badge-delivered', text: 'Terkirim' },
        'cancelled': { class: 'badge-cancelled', text: 'Dibatalkan' }
    };
    return badges[status] || { class: '', text: status };
}

function getPaymentBadge(status) {
    const badges = {
        'paid': { class: 'badge-paid', text: 'Lunas' },
        'unpaid': { class: 'badge-unpaid', text: 'Belum Bayar' },
        'partial': { class: 'badge-pending', text: 'Sebagian' }
    };
    return badges[status] || { class: '', text: status };
}

function getOrderStatusBadge(status) {
    const badges = {
        'pending': { class: 'badge-pending', text: 'Pending' },
        'confirmed': { class: 'badge-confirmed', text: 'Dikonfirmasi' },
        'received': { class: 'badge-delivered', text: 'Diterima' },
        'cancelled': { class: 'badge-cancelled', text: 'Dibatalkan' }
    };
    return badges[status] || { class: '', text: status };
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
}