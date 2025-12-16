document.addEventListener('DOMContentLoaded', function() {
    loadPurchaseOrders();
    loadIngredients();
    loadProfile();
    setupNavigation();
    setupIngredientForm();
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
                    'orders': 'Purchase Orders',
                    'ingredients': 'Bahan Baku Saya',
                    'profile': 'Profil Supplier'
                };
                document.getElementById('pageTitle').textContent = titles[page];
                
                if (page === 'orders') loadPurchaseOrders();
                if (page === 'ingredients') loadIngredients();
                if (page === 'profile') loadProfile();
            }
        });
    });
}

async function loadPurchaseOrders() {
    try {
        const response = await fetch('/api/supplier/purchase_orders');
        const data = await response.json();
        
        if (data.success) {
            displayPurchaseOrders(data.data);
        }
    } catch (error) {
        console.error('Error loading purchase orders:', error);
        displayPurchaseOrders([]);
    }
}

function displayPurchaseOrders(orders) {
    const tbody = document.getElementById('purchaseOrdersList');
    
    if (!tbody) return;
    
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
            <td>${formatDate(order.order_date)}</td>
            <td><strong>Rp ${order.total_price.toLocaleString('id-ID')}</strong></td>
            <td><span class="badge ${paymentBadge.class}">${paymentBadge.text}</span></td>
            <td><span class="badge ${statusBadge.class}">${statusBadge.text}</span></td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="viewPODetail(${order.id})">
                    Lihat Detail
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function getPaymentBadge(status) {
    const badges = {
        'paid': { class: 'badge-paid', text: 'Lunas' },
        'unpaid': { class: 'badge-unpaid', text: 'Belum Bayar' },
        'partial': { class: 'badge-pending', text: 'Sebagian' }
    };
    
    return badges[status] || { class: 'badge-pending', text: status };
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

function viewPODetail(poId) {
    alert(`Detail Purchase Order #${poId}\n\nFitur ini akan menampilkan:\n- Daftar bahan yang dipesan\n- Jumlah per item\n- Total harga\n- Alamat pengiriman\n- Kontak person admin\n\nSegera hadir!`);
}

async function loadIngredients() {
    try {
        const response = await fetch('/api/supplier/ingredients');
        const data = await response.json();
        
        if (data.success) {
            displayIngredients(data.data);
        }
    } catch (error) {
        console.error('Error loading ingredients:', error);
        displayIngredients([]);
    }
}

function displayIngredients(ingredients) {
    const tbody = document.getElementById('ingredientsList');
    
    if (!tbody) return;
    
    if (ingredients.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center">Belum ada bahan baku. Klik "Tambah Bahan Baku".</td></tr>';
        return;
    }
    
    tbody.innerHTML = '';
    
    ingredients.forEach(ing => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${ing.name}</strong></td>
            <td>${ing.unit}</td>
            <td><strong>Rp ${ing.price_per_unit.toLocaleString('id-ID')}</strong></td>
        `;
        tbody.appendChild(row);
    });
}

function setupIngredientForm() {
    const addBtn = document.getElementById('addIngredientBtn');
    const modal = document.getElementById('ingredientModal');
    const closeModal = modal ? modal.querySelector('.close') : null;
    const cancelBtn = document.getElementById('cancelIngredient');
    const ingredientForm = document.getElementById('ingredientForm');
    
    if (addBtn && modal) {
        addBtn.addEventListener('click', function() {
            ingredientForm.reset();
            modal.classList.add('show');
        });
    }
    
    if (closeModal && modal) {
        closeModal.addEventListener('click', () => modal.classList.remove('show'));
    }
    
    if (cancelBtn && modal) {
        cancelBtn.addEventListener('click', () => modal.classList.remove('show'));
    }
    
    if (ingredientForm) {
        ingredientForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            await saveIngredient();
        });
    }
    
    if (modal) {
        window.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.classList.remove('show');
            }
        });
    }
}

async function saveIngredient() {
    const ingredientData = {
        name: document.getElementById('ingredientName').value.trim(),
        unit: document.getElementById('ingredientUnit').value.trim(),
        price_per_unit: parseFloat(document.getElementById('ingredientPrice').value),
        reorder_point: parseFloat(document.getElementById('ingredientReorder').value) || 10
    };
    
    if (!ingredientData.name || !ingredientData.unit || !ingredientData.price_per_unit) {
        alert('Mohon lengkapi semua field yang diperlukan');
        return;
    }
    
    if (ingredientData.price_per_unit <= 0) {
        alert('Harga harus lebih dari 0');
        return;
    }
    
    try {
        const response = await fetch('/api/supplier/ingredients', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(ingredientData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Bahan baku berhasil ditambahkan!');
            document.getElementById('ingredientModal').classList.remove('show');
            loadIngredients();
        } else {
            alert('Error: ' + (data.message || 'Gagal menambahkan bahan baku'));
        }
    } catch (error) {
        console.error('Error saving ingredient:', error);
        alert('Terjadi kesalahan saat menyimpan data');
    }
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
    
    if (editProfileBtn) {
        editProfileBtn.addEventListener('click', function() {
            profileDisplay.style.display = 'none';
            profileEditForm.style.display = 'block';
        });
    }
    
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', function() {
            profileDisplay.style.display = 'block';
            profileEditForm.style.display = 'none';
        });
    }
    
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
            
            await loadProfile();
            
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

function formatDate(dateString) {
    if (!dateString) return '-';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
}