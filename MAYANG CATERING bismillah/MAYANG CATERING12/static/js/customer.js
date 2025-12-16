let cart = [];
let menus = [];
let currentCategory = 'all';

document.addEventListener('DOMContentLoaded', function() {
    loadMenu();
    loadOrders();
    loadProfile();
    setupNavigation();
    setupFilters();
    setupCheckout();
    setupProfileEdit();
});

function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page-content');
    
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            const page = this.getAttribute('data-page');
            
            if (page) {
                e.preventDefault();
                
                navItems.forEach(nav => nav.classList.remove('active'));
                this.classList.add('active');
                
                pages.forEach(p => p.classList.remove('active'));
                document.getElementById(page + 'Page').classList.add('active');
                
                const titles = {
                    'order': 'Pesan Menu',
                    'history': 'Riwayat Pesanan',
                    'profile': 'Profil Saya'
                };
                document.getElementById('pageTitle').textContent = titles[page];
                
                if (page === 'profile') {
                    loadProfile();
                }
            }
        });
    });
}

async function loadMenu() {
    try {
        const response = await fetch('/api/menu');
        const data = await response.json();
        
        if (data.success) {
            menus = data.data;
            displayMenu();
        }
    } catch (error) {
        console.error('Error loading menu:', error);
    }
}

function displayMenu() {
    const menuList = document.getElementById('menuList');
    const filteredMenus = currentCategory === 'all' 
        ? menus 
        : menus.filter(m => m.category === currentCategory);
    
    menuList.innerHTML = '';
    
    filteredMenus.forEach(menu => {
        const card = document.createElement('div');
        card.className = 'menu-card';
        card.innerHTML = `
            <div class="menu-card-body">
                <h3 class="menu-card-title">${menu.name}</h3>
                <p class="menu-card-category">${menu.category}</p>
                <p class="menu-card-price">Rp ${menu.price.toLocaleString('id-ID')}</p>
                <p>${menu.description}</p>
                <div class="menu-card-actions">
                    <button class="btn btn-primary btn-sm" onclick="addToCart(${menu.id})">
                        + Tambah ke Keranjang
                    </button>
                </div>
            </div>
        `;
        menuList.appendChild(card);
    });
}

function setupFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            currentCategory = this.getAttribute('data-category');
            displayMenu();
        });
    });
}

function addToCart(menuId) {
    const menu = menus.find(m => m.id === menuId);
    const existingItem = cart.find(item => item.menu_id === menuId);
    
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            menu_id: menuId,
            name: menu.name,
            price: menu.price,
            quantity: 1
        });
    }
    
    updateCart();
}

function updateCart() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="empty-cart">Keranjang masih kosong</p>';
        cartTotal.textContent = 'Rp 0';
        checkoutBtn.disabled = true;
        return;
    }
    
    checkoutBtn.disabled = false;
    
    cartItems.innerHTML = '';
    let total = 0;
    
    cart.forEach((item, index) => {
        const subtotal = item.price * item.quantity;
        total += subtotal;
        
        const itemDiv = document.createElement('div');
        itemDiv.className = 'cart-item';
        itemDiv.innerHTML = `
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">Rp ${item.price.toLocaleString('id-ID')}</div>
            </div>
            <div class="cart-item-quantity">
                <button class="qty-btn" onclick="updateQuantity(${index}, -1)">-</button>
                <span>${item.quantity}</span>
                <button class="qty-btn" onclick="updateQuantity(${index}, 1)">+</button>
            </div>
        `;
        cartItems.appendChild(itemDiv);
    });
    
    cartTotal.textContent = `Rp ${total.toLocaleString('id-ID')}`;
}

function updateQuantity(index, change) {
    cart[index].quantity += change;
    
    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }
    
    updateCart();
}

function setupCheckout() {
    const checkoutBtn = document.getElementById('checkoutBtn');
    const checkoutModal = document.getElementById('checkoutModal');
    const closeModal = checkoutModal.querySelector('.close');
    const cancelBtn = document.getElementById('cancelCheckout');
    const checkoutForm = document.getElementById('checkoutForm');
    
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('deliveryDate').setAttribute('min', today);
    
    checkoutBtn.addEventListener('click', function() {
        checkoutModal.classList.add('show');
    });
    
    closeModal.addEventListener('click', function() {
        checkoutModal.classList.remove('show');
    });
    
    cancelBtn.addEventListener('click', function() {
        checkoutModal.classList.remove('show');
    });
    
    checkoutForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        await placeOrder();
    });
}

async function placeOrder() {
    const orderData = {
        delivery_date: document.getElementById('deliveryDate').value,
        delivery_time: document.getElementById('deliveryTime').value,
        delivery_address: document.getElementById('deliveryAddress').value,
        payment_method: document.getElementById('paymentMethod').value,
        notes: document.getElementById('orderNotes').value,
        items: cart
    };
    
    try {
        const response = await fetch('/api/order', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Pesanan berhasil dibuat! ID Pesanan: #' + data.order_id);
            cart = [];
            updateCart();
            document.getElementById('checkoutModal').classList.remove('show');
            document.getElementById('checkoutForm').reset();
            loadOrders();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error placing order:', error);
        alert('Terjadi kesalahan saat membuat pesanan');
    }
}

async function loadOrders() {
    try {
        const response = await fetch('/api/customer/orders');
        const data = await response.json();
        
        if (data.success) {
            displayOrders(data.data);
        }
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

function displayOrders(orders) {
    const tbody = document.getElementById('orderHistory');
    
    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Belum ada pesanan</td></tr>';
        return;
    }
    
    tbody.innerHTML = '';
    
    orders.forEach(order => {
        const statusBadge = getStatusBadge(order.status);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>#${order.id}</td>
            <td>${formatDate(order.created_at)}</td>
            <td>${formatDate(order.delivery_date)} ${order.delivery_time}</td>
            <td>Rp ${order.total_price.toLocaleString('id-ID')}</td>
            <td><span class="badge ${statusBadge.class}">${statusBadge.text}</span></td>
        `;
        tbody.appendChild(row);
    });
}

// ============= PROFILE FUNCTIONS =============
async function loadProfile() {
    try {
        const response = await fetch('/api/profile');
        const data = await response.json();
        
        if (data.success) {
            const profile = data.data;
            
            // Display mode
            document.getElementById('profileName').textContent = profile.name || '-';
            document.getElementById('profileEmail').textContent = profile.email || '-';
            document.getElementById('profilePhone').textContent = profile.phone || '-';
            document.getElementById('profileAddress').textContent = profile.address || '-';
            
            // Edit mode
            document.getElementById('editName').value = profile.name || '';
            document.getElementById('editPhone').value = profile.phone || '';
            document.getElementById('editAddress').value = profile.address || '';
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

function setupProfileEdit() {
    const editProfileBtn = document.getElementById('editProfileBtn');
    const profileDisplay = document.getElementById('profileDisplay');
    const profileEditForm = document.getElementById('profileEditForm');
    const cancelEditBtn = document.getElementById('cancelEditProfile');
    const saveProfileForm = document.getElementById('saveProfileForm');
    
    // Tombol Edit Profil
    if (editProfileBtn) {
        editProfileBtn.addEventListener('click', function() {
            profileDisplay.style.display = 'none';
            profileEditForm.style.display = 'block';
        });
    }
    
    // Tombol Batal
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', function() {
            profileDisplay.style.display = 'block';
            profileEditForm.style.display = 'none';
        });
    }
    
    // Submit Form Edit Profil
    if (saveProfileForm) {
        saveProfileForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            await updateProfile();
        });
    }
}

async function updateProfile() {
    const profileData = {
        name: document.getElementById('editName').value.trim(),
        phone: document.getElementById('editPhone').value.trim(),
        address: document.getElementById('editAddress').value.trim()
    };
    
    if (!profileData.name || !profileData.phone) {
        alert('Nama dan telepon harus diisi!');
        return;
    }
    
    try {
        const response = await fetch('/api/profile', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(profileData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Profil berhasil diperbarui!');
            
            // Reload profile
            await loadProfile();
            
            // Kembali ke mode display
            document.getElementById('profileDisplay').style.display = 'block';
            document.getElementById('profileEditForm').style.display = 'none';
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        alert('Terjadi kesalahan saat memperbarui profil');
    }
}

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

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
}