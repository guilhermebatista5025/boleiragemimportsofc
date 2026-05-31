/* ==========================================================================
   BOLEIRAGEM IMPORTS - CORE APPLICATION ENGINE
   ========================================================================== */

const assetPrefix = window.location.pathname.includes("pages/") ? "../" : "";

// --- 1. APPLICATION STATES ---
let cart = JSON.parse(localStorage.getItem("boleiragem_cart")) || [];
let activeCategory = "all";
let activeSort = "relevance";
let searchQuery = "";
let couponApplied = null; // Stores coupon object { code, discountPercent }

// --- 2. DOM ELEMENTS ---
const elements = {
    // Navigation / Catalog
    productsContainer: document.getElementById("products-container"),
    searchInput: document.getElementById("search-input"),
    categoryFilters: document.getElementById("category-filters"),
    sortSelect: document.getElementById("sort-select"),
    navLogo: document.getElementById("nav-logo"),

    // Interactive Customizer
    customName: document.getElementById("custom-name"),
    customNumber: document.getElementById("custom-number"),
    customModelSelect: document.getElementById("custom-model-select"),
    nameCounter: document.getElementById("name-counter"),
    svgNameText: document.getElementById("svg-name-text"),
    svgNumberText: document.getElementById("svg-number-text"),
    customSizeSelector: document.getElementById("custom-size-selector"),
    btnAddCustom: document.getElementById("btn-add-custom"),
    jerseySvg: document.getElementById("jersey-svg"),

    // Cart Drawer
    cartToggle: document.getElementById("cart-toggle"),
    cartClose: document.getElementById("cart-close"),
    cartDrawer: document.getElementById("cart-drawer"),
    cartDrawerOverlay: document.getElementById("cart-drawer-overlay"),
    cartItemsContainer: document.getElementById("cart-items-container"),
    cartCount: document.getElementById("cart-count"),
    cartSubtotal: document.getElementById("cart-subtotal"),
    cartDiscount: document.getElementById("cart-discount"),
    cartTotal: document.getElementById("cart-total"),
    discountRow: document.querySelector(".discount-row"),
    couponInput: document.getElementById("coupon-input"),
    applyCouponBtn: document.getElementById("apply-coupon-btn"),
    couponMessage: document.getElementById("coupon-message"),
    btnGoToCheckout: document.getElementById("btn-go-to-checkout"),

    // Quick View Modal
    quickCustomModalOverlay: document.getElementById("quick-custom-modal-overlay"),
    quickModalClose: document.getElementById("quick-modal-close"),
    quickModalTitle: document.getElementById("quick-modal-title"),
    quickModalDesc: document.getElementById("quick-modal-desc"),
    quickModalImage: document.getElementById("quick-modal-image"),
    quickModalPrice: document.getElementById("quick-modal-price"),
    btnOptYes: document.getElementById("btn-opt-yes"),
    btnOptNo: document.getElementById("btn-opt-no"),
    quickCustomInputsWrapper: document.getElementById("quick-custom-inputs-wrapper"),
    quickName: document.getElementById("quick-name"),
    quickNumber: document.getElementById("quick-number"),
    quickSizeSelector: document.getElementById("quick-size-selector"),
    btnQuickAdd: document.getElementById("btn-quick-add")
};

// --- 3. APP INITIALIZATION ---
document.addEventListener("DOMContentLoaded", () => {
    if (elements.productsContainer) {
        renderCatalog();
    }
    initCustomizer();
    updateCartCount();
    initHeroCarousel();
    setupEventListeners();
});

// --- 4. INTERACTIVE SIMULATOR (SVG Jersey Customizer) ---
function initCustomizer() {
    if (!elements.customName) return;
    
    // Dynamic updates on input
    elements.customName.addEventListener("input", (e) => {
        let val = e.target.value.toUpperCase().replace(/[^A-Z\s]/g, ""); // Allow letters and spaces only
        e.target.value = val;
        elements.nameCounter.innerText = `${val.length}/12`;
        elements.svgNameText.textContent = val.trim() === "" ? "SEU NOME" : val;
    });

    elements.customNumber.addEventListener("input", (e) => {
        let val = parseInt(e.target.value);
        if (isNaN(val) || val < 1) {
            elements.svgNumberText.textContent = "10";
        } else if (val > 99) {
            e.target.value = 99;
            elements.svgNumberText.textContent = "99";
        } else {
            elements.svgNumberText.textContent = val;
        }
    });

    // Model Base Selector (updates Jersey Color and Accent Fills dynamically in SVG)
    elements.customModelSelect.addEventListener("change", (e) => {
        const option = e.target.options[e.target.selectedIndex];
        const bodyColor = option.getAttribute("data-color");
        const trimColor = option.getAttribute("data-trim");
        const textColor = option.getAttribute("data-text");
        const modelId = option.value;

        // Fetch SVG components inside the Jersey
        const body = elements.jerseySvg.querySelector(".jersey-body");
        const sleeves = elements.jerseySvg.querySelectorAll(".jersey-sleeves");
        const trims = elements.jerseySvg.querySelectorAll(".jersey-trim");
        const collar = elements.jerseySvg.querySelector(".jersey-collar");
        const stripes = elements.jerseySvg.querySelector(".jersey-stripes");

        // Apply new colors
        body.setAttribute("fill", bodyColor);
        body.setAttribute("stroke", trimColor);
        
        sleeves.forEach(sl => {
            sl.setAttribute("fill", bodyColor === "#ffffff" ? "#f5f5f7" : "#0f0f12");
            sl.setAttribute("stroke", trimColor);
        });

        trims.forEach(tr => {
            tr.setAttribute("stroke", trimColor);
        });

        collar.setAttribute("stroke", trimColor);

        // Adjust stripe textures specifically for Flamengo style (horizontal stripes effect)
        if (modelId === "flamengo") {
            stripes.setAttribute("opacity", "0.2");
            stripes.querySelectorAll("rect").forEach(r => r.setAttribute("fill", "#000000"));
        } else {
            stripes.setAttribute("opacity", "0.08");
            stripes.querySelectorAll("rect").forEach(r => r.setAttribute("fill", "#ffffff"));
        }

        // Adjust font colors in the simulation
        elements.svgNameText.setAttribute("fill", textColor);
        elements.svgNumberText.setAttribute("fill", textColor);
    });

    // Dynamic Color Buttons Picker (Direct Simulation Overrides)
    document.querySelectorAll(".color-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            document.querySelectorAll(".color-btn").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
            
            const color = e.target.getAttribute("data-color");
            let hexColor = "#d4af37";
            if (color === "white") hexColor = "#ffffff";
            if (color === "black") hexColor = "#000000";

            elements.svgNameText.setAttribute("fill", hexColor);
            elements.svgNumberText.setAttribute("fill", hexColor);
        });
    });

    // Font Style selection
    document.querySelectorAll(".font-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            document.querySelectorAll(".font-btn").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");

            const font = e.target.getAttribute("data-font");
            if (font === "classic") {
                elements.svgNumberText.style.fontFamily = "'Courier New', Courier, monospace";
                elements.svgNameText.style.fontFamily = "'Courier New', Courier, monospace";
            } else {
                elements.svgNumberText.style.fontFamily = "'Outfit', sans-serif";
                elements.svgNameText.style.fontFamily = "'Outfit', sans-serif";
            }
        });
    });

    // Size Selection toggles
    document.querySelectorAll("#custom-size-selector .size-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            document.querySelectorAll("#custom-size-selector .size-btn").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
        });
    });

    // Add Customized Jersey to Cart
    elements.btnAddCustom.addEventListener("click", () => {
        const option = elements.customModelSelect.options[elements.customModelSelect.selectedIndex];
        const title = option.text.split(" - ")[0]; // "Boleiragem Black & Gold"
        const modelId = option.value;
        const nameVal = elements.customName.value.trim().toUpperCase();
        const numberVal = elements.customNumber.value.trim();
        const activeSize = elements.customSizeSelector.querySelector(".size-btn.active").getAttribute("data-size");

        let img = "assets/jersey_black_gold.png";
        if (modelId === "brazil") img = "assets/jersey_brazil.png";
        if (modelId === "real_madrid") img = "assets/jersey_real_madrid.png";
        if (modelId === "flamengo") img = "assets/jersey_flamengo.png";

        const newItem = {
            id: `custom-${modelId}-${Date.now()}`,
            baseId: modelId,
            title: title,
            price: 159.90,
            image: img,
            size: activeSize,
            customized: nameVal !== "" || numberVal !== "",
            customName: nameVal === "" ? "LISA" : nameVal,
            customNumber: numberVal === "" ? "" : numberVal,
            quantity: 1
        };

        addToCart(newItem);
        triggerAddNotification("Manto personalizado adicionado ao carrinho!");
    });
}

// --- 5. CATALOG DYNAMIC RENDERING & FILTERS ---
function renderCatalog() {
    if (!elements.productsContainer) return;

    let filtered = PRODUCTS.filter(p => {
        const matchesCategory = activeCategory === "all" || p.category === activeCategory;
        const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                              p.desc.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    // Sorting
    if (activeSort === "price-asc") {
        filtered.sort((a, b) => a.price - b.price);
    } else if (activeSort === "price-desc") {
        filtered.sort((a, b) => b.price - a.price);
    }

    // Render HTML
    if (filtered.length === 0) {
        elements.productsContainer.innerHTML = `
            <div class="no-results-card">
                <i class="fa-solid fa-face-frown"></i>
                <h3>Nenhum manto encontrado</h3>
                <p>Experimente buscar por outros termos ou trocar a categoria selecionada.</p>
            </div>
        `;
        return;
    }

    elements.productsContainer.innerHTML = filtered.map(p => `
        <div class="product-card" data-id="${p.id}">
            ${p.badge ? `<span class="product-badge">${p.badge}</span>` : ""}
            <div class="product-image-container">
                <img src="${assetPrefix}${p.image}" class="image-front" alt="${p.title}">
                <img src="${assetPrefix}${p.imageBack}" class="image-back" alt="${p.title} Costas">
            </div>
            <div class="product-info">
                <span class="product-category">${p.category}</span>
                <h3 class="product-title">${p.title}</h3>
                <div class="product-price-row">
                    <span class="orig-price">R$ ${p.origPrice.toFixed(2).replace(".", ",")}</span>
                    <span class="disc-price">R$ ${p.price.toFixed(2).replace(".", ",")}</span>
                </div>
                <div class="product-actions">
                    <button class="btn btn-secondary btn-sm btn-quick-customize" onclick="openQuickModal('${p.id}')">
                        <i class="fa-solid fa-sliders"></i> Opções
                    </button>
                    <button class="btn btn-primary btn-sm" onclick="quickDirectAdd('${p.id}')">
                        <i class="fa-solid fa-cart-plus"></i> Comprar
                    </button>
                </div>
            </div>
        </div>
    `).join("");
}

// Quick modal controller for catalog customization
let activeQuickProduct = null;
window.openQuickModal = function(productId) {
    const p = PRODUCTS.find(prod => prod.id === productId);
    if (!p) return;
    activeQuickProduct = p;

    // Reset Form
    elements.quickModalTitle.innerText = p.title;
    elements.quickModalDesc.innerText = p.desc;
    elements.quickModalImage.src = assetPrefix + p.image;
    elements.quickModalPrice.innerText = `R$ ${p.price.toFixed(2).replace(".", ",")}`;
    elements.quickName.value = "";
    elements.quickNumber.value = "";
    
    // Default config: Sim (Personalizar)
    elements.btnOptYes.classList.add("active");
    elements.btnOptNo.classList.remove("active");
    elements.quickCustomInputsWrapper.style.display = "grid";

    // Toggle Modal
    elements.quickCustomModalOverlay.classList.add("active");
};

window.quickDirectAdd = function(productId) {
    const p = PRODUCTS.find(prod => prod.id === productId);
    if (!p) return;

    const newItem = {
        id: `${p.id}-${Date.now()}`,
        baseId: p.id,
        title: p.title,
        price: p.price,
        image: p.image,
        size: "M", // Standard default
        customized: false,
        customName: "LISA",
        customNumber: "",
        quantity: 1
    };

    addToCart(newItem);
    triggerAddNotification("Manto adicionado ao carrinho com sucesso!");
}

// --- 6. CART ENGINE & STORAGE ---
function addToCart(item) {
    const duplicate = cart.find(i => 
        i.baseId === item.baseId && 
        i.size === item.size && 
        i.customName === item.customName && 
        i.customNumber === item.customNumber
    );

    if (duplicate) {
        duplicate.quantity += 1;
    } else {
        cart.push(item);
    }

    saveCart();
    renderCart();
    updateCartCount();
    openCartDrawer();
}

function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    saveCart();
    renderCart();
    updateCartCount();
}

function updateQuantity(itemId, change) {
    const item = cart.find(i => i.id === itemId);
    if (!item) return;

    item.quantity += change;
    if (item.quantity <= 0) {
        removeFromCart(itemId);
    } else {
        saveCart();
        renderCart();
        updateCartCount();
    }
}

function renderCart() {
    if (!elements.cartItemsContainer) return;

    if (cart.length === 0) {
        elements.cartItemsContainer.innerHTML = `
            <div class="empty-cart-message">
                <i class="fa-solid fa-shirt"></i>
                <p>Seu carrinho está vazio.</p>
                <button class="btn btn-secondary btn-sm" id="btn-continue-shopping-drawer">Ver Coleção</button>
            </div>
        `;
        
        const continueBtn = document.getElementById("btn-continue-shopping-drawer");
        if (continueBtn) {
            continueBtn.addEventListener("click", () => {
                closeCartDrawer();
            });
        }

        updateTotals(0);
        return;
    }

    elements.cartItemsContainer.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-img">
                <img src="${assetPrefix}${item.image}" alt="${item.title}">
            </div>
            <div class="cart-item-details">
                <span class="cart-item-title">${item.title}</span>
                <div class="cart-item-meta">
                    <span>Tamanho: <strong>${item.size}</strong></span>
                    ${item.customized ? 
                        `<span class="cart-item-custom-badge"><i class="fa-solid fa-pen-nib"></i> ${item.customName} (#${item.customNumber})</span>` 
                        : '<span>Sem Personalização (Lisa)</span>'
                    }
                </div>
                <div class="cart-item-price-actions">
                    <span class="cart-item-price">R$ ${(item.price * item.quantity).toFixed(2).replace(".", ",")}</span>
                    <div class="quantity-controller">
                        <button class="qty-btn" onclick="updateQuantity('${item.id}', -1)"><i class="fa-solid fa-minus"></i></button>
                        <span class="qty-val">${item.quantity}</span>
                        <button class="qty-btn" onclick="updateQuantity('${item.id}', 1)"><i class="fa-solid fa-plus"></i></button>
                    </div>
                </div>
            </div>
            <button class="remove-item-btn" onclick="removeFromCart('${item.id}')" title="Excluir Manto">
                <i class="fa-solid fa-trash-can"></i>
            </button>
        </div>
    `).join("");

    const subtotal = cart.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);
    updateTotals(subtotal);
}

function updateTotals(subtotal) {
    if (elements.cartSubtotal) {
        elements.cartSubtotal.innerText = `R$ ${subtotal.toFixed(2).replace(".", ",")}`;
    }

    let discount = 0;
    if (couponApplied && subtotal > 0) {
        discount = subtotal * couponApplied.discountPercent;
        if (elements.discountRow) elements.discountRow.style.display = "flex";
        if (elements.cartDiscount) elements.cartDiscount.innerText = `- R$ ${discount.toFixed(2).replace(".", ",")}`;
    } else {
        if (elements.discountRow) elements.discountRow.style.display = "none";
    }

    const total = subtotal - discount;
    if (elements.cartTotal) {
        elements.cartTotal.innerText = `R$ ${total.toFixed(2).replace(".", ",")}`;
    }
}

function updateCartCount() {
    const totalQty = cart.reduce((acc, curr) => acc + curr.quantity, 0);
    if (elements.cartCount) {
        elements.cartCount.innerText = totalQty;
    }
}

function saveCart() {
    localStorage.setItem("boleiragem_cart", JSON.stringify(cart));
}

// --- 7. COUPON SYSTEM ---
const VALID_COUPONS = [
    { code: "BOLEIRA10", discountPercent: 0.10 }, // 10% off
    { code: "MANTODEELITE", discountPercent: 0.15 } // 15% off
];

function applyCoupon() {
    if (!elements.couponInput) return;
    const code = elements.couponInput.value.trim().toUpperCase();
    if (code === "") return;

    const coupon = VALID_COUPONS.find(c => c.code === code);

    if (coupon) {
        couponApplied = coupon;
        if (elements.couponMessage) {
            elements.couponMessage.className = "coupon-message success";
            elements.couponMessage.innerHTML = `<i class="fa-solid fa-circle-check"></i> Cupom de ${coupon.discountPercent * 100}% applied com sucesso!`;
        }
        elements.couponInput.disabled = true;
        if (elements.applyCouponBtn) elements.applyCouponBtn.disabled = true;
        
        const subtotal = cart.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);
        updateTotals(subtotal);
        if (typeof renderCheckoutSummary === "function") {
            renderCheckoutSummary();
        }
    } else {
        if (elements.couponMessage) {
            elements.couponMessage.className = "coupon-message error";
            elements.couponMessage.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> Cupom inválido ou expirado.`;
        }
    }
}

// --- 8. MODALS & DRAWER OPENERS ---
function openCartDrawer() {
    if (elements.cartDrawer) elements.cartDrawer.classList.add("active");
    if (elements.cartDrawerOverlay) elements.cartDrawerOverlay.classList.add("active");
    renderCart();
}

function closeCartDrawer() {
    if (elements.cartDrawer) elements.cartDrawer.classList.remove("active");
    if (elements.cartDrawerOverlay) elements.cartDrawerOverlay.classList.remove("active");
}

function closeQuickModal() {
    if (elements.quickCustomModalOverlay) {
        elements.quickCustomModalOverlay.classList.remove("active");
    }
}

// --- 9. BIND EVENT LISTENERS & DECORATORS ---
function setupEventListeners() {
    // Search Box filter
    if (elements.searchInput) {
        elements.searchInput.addEventListener("input", (e) => {
            searchQuery = e.target.value;
            renderCatalog();
        });
    }

    // Sorting options
    if (elements.sortSelect) {
        elements.sortSelect.addEventListener("change", (e) => {
            activeSort = e.target.value;
            renderCatalog();
        });
    }

    // Category Tabs filter
    if (elements.categoryFilters) {
        elements.categoryFilters.querySelectorAll(".tab-btn").forEach(btn => {
            btn.addEventListener("click", (e) => {
                elements.categoryFilters.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
                e.target.classList.add("active");
                activeCategory = e.target.getAttribute("data-category");
                renderCatalog();
            });
        });
    }

    // Cart Drawer togglers
    if (elements.cartToggle) elements.cartToggle.addEventListener("click", openCartDrawer);
    if (elements.cartClose) elements.cartClose.addEventListener("click", closeCartDrawer);
    if (elements.cartDrawerOverlay) elements.cartDrawerOverlay.addEventListener("click", closeCartDrawer);

    // Apply Coupon action
    if (elements.applyCouponBtn) elements.applyCouponBtn.addEventListener("click", applyCoupon);
    if (elements.couponInput) {
        elements.couponInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                applyCoupon();
            }
        });
    }

    // Redirect to Dedicated Checkout Page
    if (elements.btnGoToCheckout) {
        elements.btnGoToCheckout.addEventListener("click", (e) => {
            e.preventDefault();
            if (window.location.pathname.includes("checkout.html")) {
                closeCartDrawer();
            } else {
                // Since checkout.html is inside pages/, we redirect appropriately!
                if (window.location.pathname.includes("pages/")) {
                    window.location.href = "checkout.html";
                } else {
                    window.location.href = "pages/checkout.html";
                }
            }
        });
    }

    // Quick Customization modal flows
    if (elements.quickModalClose) elements.quickModalClose.addEventListener("click", closeQuickModal);
    if (elements.quickCustomModalOverlay) {
        elements.quickCustomModalOverlay.addEventListener("click", (e) => {
            if (e.target === elements.quickCustomModalOverlay) closeQuickModal();
        });
    }

    // Yes/No Quick Customize buttons toggling
    if (elements.btnOptYes) {
        elements.btnOptYes.addEventListener("click", () => {
            elements.btnOptYes.classList.add("active");
            elements.btnOptNo.classList.remove("active");
            elements.quickCustomInputsWrapper.style.display = "grid";
        });
    }

    if (elements.btnOptNo) {
        elements.btnOptNo.addEventListener("click", () => {
            elements.btnOptYes.classList.remove("active");
            elements.btnOptNo.classList.add("active");
            elements.quickCustomInputsWrapper.style.display = "none";
        });
    }

    // Quick Size buttons selectors
    document.querySelectorAll("#quick-size-selector .size-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            document.querySelectorAll("#quick-size-selector .size-btn").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
        });
    });

    // Quick modal add button action
    if (elements.btnQuickAdd) {
        elements.btnQuickAdd.addEventListener("click", () => {
            if (!activeQuickProduct) return;

            const isCustom = elements.btnOptYes.classList.contains("active");
            const nameVal = elements.quickName.value.trim().toUpperCase();
            const numberVal = elements.quickNumber.value.trim();
            const activeSize = elements.quickSizeSelector.querySelector(".size-btn.active").getAttribute("data-size");

            if (isCustom && (nameVal === "" && numberVal === "")) {
                alert("Por favor, digite o nome e/ou o número para personalizar, ou escolha 'Não, camisa lisa'.");
                return;
            }

            const newItem = {
                id: `quick-${activeQuickProduct.id}-${Date.now()}`,
                baseId: activeQuickProduct.id,
                title: activeQuickProduct.title,
                price: activeQuickProduct.price,
                image: activeQuickProduct.image,
                size: activeSize,
                customized: isCustom,
                customName: isCustom ? nameVal : "LISA",
                customNumber: isCustom ? numberVal : "",
                quantity: 1
            };

            addToCart(newItem);
            closeQuickModal();
            triggerAddNotification("Manto adicionado ao carrinho!");
        });
    }

    // Input masks formatting
    const phoneIn = document.getElementById("client-phone");
    if (phoneIn) {
        phoneIn.addEventListener("input", (e) => {
            let val = e.target.value.replace(/\D/g, "");
            if (val.length > 0) {
                val = "(" + val;
            }
            if (val.length > 3) {
                val = val.substring(0, 3) + ") " + val.substring(3);
            }
            if (val.length > 10) {
                val = val.substring(0, 10) + "-" + val.substring(10, 14);
            }
            e.target.value = val.substring(0, 15);
        });
    }

    const cepIn = document.getElementById("client-cep");
    if (cepIn) {
        cepIn.addEventListener("input", (e) => {
            let val = e.target.value.replace(/\D/g, "");
            if (val.length > 5) {
                val = val.substring(0, 5) + "-" + val.substring(5, 8);
            }
            e.target.value = val;
        });
    }

    // Scroll to Customizer helper
    document.querySelectorAll(".customizer-shortcut").forEach(link => {
        link.addEventListener("click", (e) => {
            const sec = document.getElementById("customizer");
            if (sec) {
                e.preventDefault();
                sec.scrollIntoView({ behavior: "smooth" });
            }
        });
    });

    // Scroll logo click back to top
    if (elements.navLogo) {
        elements.navLogo.addEventListener("click", (e) => {
            if (document.getElementById("customizer")) {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
            }
        });
    }
}

// --- 10. FLOATING ADD TO CART TOAST NOTIFICATION ---
function triggerAddNotification(message) {
    const toast = document.createElement("div");
    toast.className = "toast-notification";
    toast.innerHTML = `<i class="fa-solid fa-circle-check text-gold"></i> ${message}`;
    
    Object.assign(toast.style, {
        position: "fixed",
        bottom: "30px",
        left: "30px",
        background: "rgba(22, 22, 28, 0.9)",
        color: "#ffffff",
        border: "1px solid var(--border-gold)",
        padding: "1rem 2.25rem",
        borderRadius: "8px",
        zIndex: "9999",
        boxShadow: "0 10px 30px rgba(0,0,0,0.5), 0 0 15px rgba(212, 175, 55, 0.1)",
        fontFamily: "'Outfit', sans-serif",
        fontWeight: "700",
        fontSize: "0.9rem",
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        transform: "translateY(100px)",
        opacity: "0",
        transition: "transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.4s ease"
    });

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.transform = "translateY(0)";
        toast.style.opacity = "1";
    }, 100);

    setTimeout(() => {
        toast.style.transform = "translateY(-50px)";
        toast.style.opacity = "0";
        setTimeout(() => {
            toast.remove();
        }, 400);
    }, 3000);
}

// --- 11. HERO FULL-WIDTH BANNER CAROUSEL ---
function initHeroCarousel() {
    const slides     = document.querySelectorAll(".hero-slide");
    const dots       = document.querySelectorAll(".hero-dot");
    const prevBtn    = document.getElementById("hero-prev");
    const nextBtn    = document.getElementById("hero-next");
    const progressBar = document.getElementById("hero-progress-bar");

    if (!slides.length) return;

    const AUTO_PLAY_DURATION = 5500; // ms per slide
    let currentIndex = 0;
    let timer = null;
    let progressTimer = null;

    function showSlide(index) {
        if (index < 0) index = slides.length - 1;
        if (index >= slides.length) index = 0;
        currentIndex = index;

        slides.forEach((sl, i) => sl.classList.toggle("active", i === currentIndex));
        dots.forEach((d,  i) => d.classList.toggle("active", i === currentIndex));

        // Restart progress bar
        if (progressBar) {
            progressBar.style.transition = "none";
            progressBar.style.width = "0%";
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    progressBar.style.transition = `width ${AUTO_PLAY_DURATION}ms linear`;
                    progressBar.style.width = "100%";
                });
            });
        }
    }

    function startTimer() {
        stopTimer();
        timer = setInterval(() => showSlide(currentIndex + 1), AUTO_PLAY_DURATION);
    }

    function stopTimer() {
        clearInterval(timer);
        if (progressBar) {
            const computed = getComputedStyle(progressBar).width;
            const containerW = progressBar.parentElement.offsetWidth;
            const pct = parseFloat(computed) / containerW * 100;
            progressBar.style.transition = "none";
            progressBar.style.width = pct + "%";
        }
    }

    // Navigation arrows
    if (prevBtn) prevBtn.addEventListener("click", () => { showSlide(currentIndex - 1); startTimer(); });
    if (nextBtn) nextBtn.addEventListener("click", () => { showSlide(currentIndex + 1); startTimer(); });

    // Dot navigation
    dots.forEach((dot, idx) => {
        dot.addEventListener("click", () => { showSlide(idx); startTimer(); });
    });

    // Pause on hover
    const heroSection = document.getElementById("hero-section");
    if (heroSection) {
        heroSection.addEventListener("mouseenter", stopTimer);
        heroSection.addEventListener("mouseleave", startTimer);
    }

    // Keyboard navigation
    document.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft")  { showSlide(currentIndex - 1); startTimer(); }
        if (e.key === "ArrowRight") { showSlide(currentIndex + 1); startTimer(); }
    });

    // Touch swipe support
    let touchStartX = 0;
    if (heroSection) {
        heroSection.addEventListener("touchstart", (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
        heroSection.addEventListener("touchend", (e) => {
            const diff = touchStartX - e.changedTouches[0].clientX;
            if (Math.abs(diff) > 50) {
                if (diff > 0) showSlide(currentIndex + 1);
                else          showSlide(currentIndex - 1);
                startTimer();
            }
        }, { passive: true });
    }

    // Init first slide
    showSlide(0);
    startTimer();
}
