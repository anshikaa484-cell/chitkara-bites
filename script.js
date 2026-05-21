// State variables
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let favorites = JSON.parse(localStorage.getItem('favorites')) || [];

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Loader
    const loader = document.getElementById('loader');
    if (loader) {
        setTimeout(() => {
            loader.style.opacity = '0';
            setTimeout(() => loader.remove(), 500);
        }, 800); // 800ms artificial loading for premium feel
    }

    // 2. Navbar Scroll Effect
    const navbar = document.getElementById('navbar');
    if (navbar) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        });
    }

    // 3. Mobile Menu Toggle — with overlay for click-outside-to-close
    const mobileBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');

    // Create overlay element for click-outside-to-close
    let navOverlay = document.querySelector('.nav-overlay');
    if (!navOverlay) {
        navOverlay = document.createElement('div');
        navOverlay.className = 'nav-overlay';
        document.body.appendChild(navOverlay);
    }

    function closeMobileMenu() {
        if (navLinks) navLinks.classList.remove('active');
        if (navOverlay) navOverlay.classList.remove('active');
        if (mobileBtn) {
            const icon = mobileBtn.querySelector('i');
            if (icon) {
                icon.classList.remove('fa-times');
                icon.classList.add('fa-bars');
            }
        }
    }

    if (mobileBtn && navLinks) {
        mobileBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = navLinks.classList.toggle('active');
            navOverlay.classList.toggle('active', isOpen);
            const icon = mobileBtn.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-bars', !isOpen);
                icon.classList.toggle('fa-times', isOpen);
            }
        });
    }

    // Close menu when overlay (outside area) is clicked
    if (navOverlay) {
        navOverlay.addEventListener('click', closeMobileMenu);
    }

    // Close menu when a nav link is clicked (on mobile)
    if (navLinks) {
        navLinks.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', closeMobileMenu);
        });
    }

    // Reset mobile UI on window resize to desktop
    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            closeMobileMenu();
        }
    });

    // 4. Dark Mode Toggle
    const themeToggleBtn = document.getElementById('themeToggle');
    const currentTheme = localStorage.getItem('theme') || 'light';
    
    if (currentTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        if (themeToggleBtn) {
            themeToggleBtn.innerHTML = '<i class="fas fa-sun"></i>';
        }
    }

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            if (isDark) {
                document.documentElement.removeAttribute('data-theme');
                localStorage.setItem('theme', 'light');
                themeToggleBtn.innerHTML = '<i class="fas fa-moon"></i>';
            } else {
                document.documentElement.setAttribute('data-theme', 'dark');
                localStorage.setItem('theme', 'dark');
                themeToggleBtn.innerHTML = '<i class="fas fa-sun"></i>';
            }
        });
    }

    // 5. Update UI (Cart Count & Favorites)
    updateCartCount();
    updateFavoriteButtons();

    // 6. Global Add to Cart Delegation
    document.body.addEventListener('click', (e) => {
        const addToCartBtn = e.target.closest('.add-to-cart-btn');
        if (addToCartBtn) {
            const card = addToCartBtn.closest('.food-card, .combo-card');
            if (card) {
                const id = card.dataset.id;
                const name = card.dataset.name;
                const price = parseFloat(card.dataset.price);
                const image = card.dataset.image;
                addToCart(id, name, price, image);
            }
        }

        const favBtn = e.target.closest('.fav-btn, .fav-btn-absolute');
        if (favBtn) {
            const card = favBtn.closest('.food-card, .combo-card, .outlet-card');
            if (card) {
                const id = card.dataset.id;
                toggleFavorite(id, favBtn);
            }
        }
        
        // Setup chatbot interaction
        const chatBtn = e.target.closest('#chatbotBtn');
        if (chatBtn) {
            showToast("Chatbot is starting... How can we help you?", "info");
        }
    });

    // 7. Setup Toast Container
    if (!document.getElementById('toastContainer')) {
        const toastContainer = document.createElement('div');
        toastContainer.id = 'toastContainer';
        toastContainer.className = 'toast-container';
        document.body.appendChild(toastContainer);
    }
});

// --- Core Functions ---

function addToCart(id, name, price, image) {
    const existingItem = cart.find(item => item.id === id);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ id, name, price, image, quantity: 1 });
    }
    
    saveCart();
    updateCartCount();
    showToast(`${name} added to cart!`, 'success');
    
    // Trigger cart sidebar update if it exists on page
    if (typeof updateCartSidebar === 'function') {
        updateCartSidebar();
    }
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    saveCart();
    updateCartCount();
    if (typeof updateCartSidebar === 'function') {
        updateCartSidebar();
    }
}

function updateQuantity(id, change) {
    const item = cart.find(i => i.id === id);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(id);
        } else {
            saveCart();
            updateCartCount();
            if (typeof updateCartSidebar === 'function') {
                updateCartSidebar();
            }
        }
    }
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function updateCartCount() {
    const badge = document.getElementById('cartBadge');
    if (badge) {
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        badge.textContent = totalItems;
        badge.style.display = totalItems > 0 ? 'flex' : 'none';
        
        // Bounce animation: remove, force reflow, re-add, then clean up after animation
        badge.classList.remove('animate-bounce');
        void badge.offsetWidth; // trigger reflow to restart animation
        badge.classList.add('animate-bounce');
        setTimeout(() => badge.classList.remove('animate-bounce'), 400);
    }
}

function toggleFavorite(id, btnElement) {
    const index = favorites.indexOf(id);
    if (index > -1) {
        favorites.splice(index, 1);
        btnElement.classList.remove('active');
        btnElement.innerHTML = '<i class="far fa-heart"></i>';
        showToast('Removed from favorites', 'info');
    } else {
        favorites.push(id);
        btnElement.classList.add('active');
        btnElement.innerHTML = '<i class="fas fa-heart text-primary"></i>';
        showToast('Added to favorites!', 'success');
    }
    localStorage.setItem('favorites', JSON.stringify(favorites));
}

function updateFavoriteButtons() {
    const favBtns = document.querySelectorAll('.fav-btn, .fav-btn-absolute');
    favBtns.forEach(btn => {
        const card = btn.closest('.food-card, .combo-card, .outlet-card');
        if (card && favorites.includes(card.dataset.id)) {
            btn.classList.add('active');
            btn.innerHTML = '<i class="fas fa-heart text-primary"></i>';
        }
    });
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    
    let icon = 'check-circle';
    let color = 'var(--success)';
    if (type === 'error') { icon = 'exclamation-circle'; color = 'var(--primary)'; }
    if (type === 'info') { icon = 'info-circle'; color = 'var(--secondary)'; }
    
    toast.innerHTML = `
        <i class="fas fa-${icon}" style="color: ${color}; font-size: 1.2rem;"></i>
        <div style="font-weight: 500;">${message}</div>
    `;
    
    container.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}