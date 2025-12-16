document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const errorMessage = document.getElementById('errorMessage');
    const loginBtn = document.getElementById('loginBtn');
    
    console.log('Login form initialized');
    
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        console.log('Login form submitted');
        
        errorMessage.style.display = 'none';
        
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        
        if (!email || !password) {
            showError('Email dan password harus diisi');
            return;
        }
        
        if (!isValidEmail(email)) {
            showError('Format email tidak valid');
            return;
        }
        
        setLoadingState(true);
        
        try {
            console.log('Sending login request...');
            
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });
            
            const data = await response.json();
            console.log('Login response:', data);
            
            if (data.success) {
                showSuccess('Login berhasil! Mengalihkan...');
                
                setTimeout(() => {
                    window.location.href = data.redirect;
                }, 1000);
            } else {
                showError(data.message || 'Login gagal. Periksa email dan password Anda.');
                setLoadingState(false);
            }
        } catch (error) {
            console.error('Login error:', error);
            showError('Terjadi kesalahan koneksi. Pastikan server berjalan.');
            setLoadingState(false);
        }
    });
    
    document.getElementById('password').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            loginForm.dispatchEvent(new Event('submit'));
        }
    });
});

function showError(message) {
    const errorMessage = document.getElementById('errorMessage');
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
    errorMessage.style.background = 'linear-gradient(135deg, #FFE5E5, #FFB6B9)';
    errorMessage.style.color = '#FF6B6B';
    
    setTimeout(() => {
        errorMessage.style.display = 'none';
    }, 5000);
}

function showSuccess(message) {
    const errorMessage = document.getElementById('errorMessage');
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
    errorMessage.style.background = 'linear-gradient(135deg, #D4EDDA, #A8E6CF)';
    errorMessage.style.color = '#155724';
}

function setLoadingState(isLoading) {
    const loginBtn = document.getElementById('loginBtn');
    const btnText = loginBtn.querySelector('.btn-text');
    const btnLoader = loginBtn.querySelector('.btn-loader');
    
    if (isLoading) {
        loginBtn.disabled = true;
        loginBtn.classList.add('loading');
        btnText.style.display = 'none';
        btnLoader.style.display = 'inline-block';
        btnLoader.textContent = 'Memproses...';
    } else {
        loginBtn.disabled = false;
        loginBtn.classList.remove('loading');
        btnText.style.display = 'inline-block';
        btnLoader.style.display = 'none';
    }
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}