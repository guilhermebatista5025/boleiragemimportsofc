/* ==========================================================================
   BOLEIRAGEM IMPORTS - DEDICATED CHECKOUT CONTROLLER
   ========================================================================== */

const assetPrefix = window.location.pathname.includes("pages/") ? "../" : "";
let paymentMethod = "pix";
let currentCheckoutStep = 1;

// Initialize Checkout page on DOM load
document.addEventListener("DOMContentLoaded", () => {
    initCheckoutPage();
});

function initCheckoutPage() {
    const isCheckout = !!document.getElementById("checkout-active-view");
    if (!isCheckout) return;

    // Render cart items count in the header
    updateCartCount();

    // If cart is empty, show empty state, hide checkout grid
    if (cart.length === 0) {
        document.getElementById("checkout-active-view").style.display = "none";
        document.getElementById("checkout-empty-state").style.display = "flex";
        return;
    } else {
        document.getElementById("checkout-active-view").style.display = "grid";
        document.getElementById("checkout-empty-state").style.display = "none";
    }

    // Render summary items
    renderCheckoutSummary();

    // CEP auto-fill API
    const cepInput = document.getElementById("client-cep");
    if (cepInput) {
        cepInput.addEventListener("change", handleCepLookup);
        cepInput.addEventListener("input", (e) => {
            let val = e.target.value.replace(/\D/g, "");
            if (val.length === 8) {
                handleCepLookup();
            }
        });
    }

    // Toggle Payment cards
    document.querySelectorAll(".payment-card").forEach(pcard => {
        pcard.addEventListener("click", (e) => {
            const card = e.currentTarget;
            document.querySelectorAll(".payment-card").forEach(c => c.classList.remove("active"));
            document.querySelectorAll(".payment-card .payment-radio i").forEach(i => {
                i.className = "fa-regular fa-circle";
            });

            card.classList.add("active");
            card.querySelector(".payment-radio i").className = "fa-solid fa-circle-dot";

            paymentMethod = card.getAttribute("data-payment");
            renderCheckoutSummary();
        });
    });

    // Form Navigation
    const nextBtn = document.getElementById("btn-next-step");
    const prevBtn = document.getElementById("btn-prev-step");
    const checkoutForm = document.getElementById("checkout-form");

    if (nextBtn) {
        nextBtn.addEventListener("click", () => {
            const fields = ["client-name", "client-phone", "client-cep", "client-street", "client-number", "client-neighborhood", "client-city"];
            let valid = true;
            fields.forEach(fid => {
                const inp = document.getElementById(fid);
                if (inp && !inp.value.trim()) {
                    inp.style.borderColor = "#ef4444";
                    valid = false;
                } else if (inp) {
                    inp.style.borderColor = "var(--border-glass)";
                }
            });

            if (!valid) {
                alert("Por favor, preencha todos os campos obrigatórios em vermelho!");
                return;
            }

            currentCheckoutStep = 2;
            toggleCheckoutStepPage();
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener("click", () => {
            currentCheckoutStep = 1;
            toggleCheckoutStepPage();
        });
    }

    if (checkoutForm) {
        checkoutForm.addEventListener("submit", finalizeOrderWhatsApp);
    }
}

function toggleCheckoutStepPage() {
    const step1 = document.getElementById("step-1-content");
    const step2 = document.getElementById("step-2-content");
    const stepIndicators = document.querySelectorAll(".checkout-steps .step");

    if (currentCheckoutStep === 1) {
        if (step1) step1.classList.add("active");
        if (step2) step2.classList.remove("active");
        stepIndicators.forEach(ind => {
            if (ind.getAttribute("data-step") === "1") ind.classList.add("active");
            else ind.classList.remove("active");
        });
    } else {
        if (step1) step1.classList.remove("active");
        if (step2) step2.classList.add("active");
        stepIndicators.forEach(ind => {
            if (ind.getAttribute("data-step") === "2") ind.classList.add("active");
            else ind.classList.remove("active");
        });
    }
}

function renderCheckoutSummary() {
    const summaryItemsContainer = document.getElementById("checkout-summary-items");
    if (!summaryItemsContainer) return;

    if (cart.length === 0) {
        initCheckoutPage();
        return;
    }

    summaryItemsContainer.innerHTML = cart.map(item => `
        <div class="checkout-summary-item">
            <img src="${assetPrefix}${item.image}" alt="${item.title}">
            <div class="checkout-summary-item-details">
                <span class="checkout-summary-item-title">${item.title}</span>
                <div class="checkout-summary-item-meta">
                    <span>Tam: <strong>${item.size}</strong> | Qtd: <strong>${item.quantity}</strong></span>
                    ${item.customized ? 
                        `<span class="cart-item-custom-badge" style="color:var(--gold); font-size:0.7rem;"><i class="fa-solid fa-pen-nib"></i> ${item.customName} (#${item.customNumber})</span>` 
                        : '<span style="font-size:0.7rem; color:var(--text-muted);">Sem Personalização (Lisa)</span>'
                    }
                </div>
            </div>
            <span class="checkout-summary-item-price" style="font-size: 0.9rem; color: var(--gold); font-weight: 700;">R$ ${(item.price * item.quantity).toFixed(2).replace(".", ",")}</span>
        </div>
    `).join("");

    const subtotal = cart.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);
    const subtotalEl = document.getElementById("cart-subtotal");
    if (subtotalEl) {
        subtotalEl.innerText = `R$ ${subtotal.toFixed(2).replace(".", ",")}`;
    }

    let couponDiscount = 0;
    const discountRow = document.querySelector(".discount-row");
    const cartDiscount = document.getElementById("cart-discount");
    if (couponApplied) {
        couponDiscount = subtotal * couponApplied.discountPercent;
        if (discountRow) discountRow.style.display = "flex";
        if (cartDiscount) cartDiscount.innerText = `- R$ ${couponDiscount.toFixed(2).replace(".", ",")}`;
    } else {
        if (discountRow) discountRow.style.display = "none";
    }

    let finalTotal = subtotal - couponDiscount;
    let pixDiscount = 0;
    const pixDiscountRow = document.querySelector(".pix-discount-row");
    const checkoutPixDiscount = document.getElementById("checkout-pix-discount");
    if (paymentMethod === "pix" && finalTotal > 0) {
        pixDiscount = finalTotal * 0.05;
        finalTotal -= pixDiscount;
        if (pixDiscountRow) pixDiscountRow.style.display = "flex";
        if (checkoutPixDiscount) checkoutPixDiscount.innerText = `- R$ ${pixDiscount.toFixed(2).replace(".", ",")}`;
    } else {
        if (pixDiscountRow) pixDiscountRow.style.display = "none";
    }

    const totalEl = document.getElementById("cart-total");
    if (totalEl) {
        totalEl.innerText = `R$ ${finalTotal.toFixed(2).replace(".", ",")}`;
    }
}

async function handleCepLookup() {
    const cepInput = document.getElementById("client-cep");
    if (!cepInput) return;

    const cep = cepInput.value.replace(/\D/g, "");
    if (cep.length !== 8) return;

    const loader = document.getElementById("cep-loader");
    const streetInput = document.getElementById("client-street");
    const neighborhoodInput = document.getElementById("client-neighborhood");
    const cityInput = document.getElementById("client-city");

    if (loader) loader.style.display = "block";

    try {
        const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
        const data = await response.json();

        if (data.erro) {
            alert("CEP não encontrado. Por favor, preencha o endereço manualmente.");
        } else {
            if (streetInput) streetInput.value = data.logradouro || "";
            if (neighborhoodInput) neighborhoodInput.value = data.bairro || "";
            if (cityInput) cityInput.value = `${data.localidade}/${data.uf}`;
            
            [streetInput, neighborhoodInput, cityInput].forEach(inp => {
                if (inp) inp.style.borderColor = "var(--border-glass)";
            });
        }
    } catch (error) {
        console.error("Erro na busca de CEP:", error);
    } finally {
        if (loader) loader.style.display = "none";
    }
}

function finalizeOrderWhatsApp(event) {
    event.preventDefault();

    const clientName = document.getElementById("client-name").value.trim();
    const clientPhone = document.getElementById("client-phone").value.trim();
    const clientCep = document.getElementById("client-cep").value.trim();
    const clientStreet = document.getElementById("client-street").value.trim();
    const clientNumber = document.getElementById("client-number").value.trim();
    const clientNeighborhood = document.getElementById("client-neighborhood").value.trim();
    const clientCity = document.getElementById("client-city").value.trim();
    const clientComplement = document.getElementById("client-complement").value.trim();

    if (!clientName || !clientPhone || !clientCep || !clientStreet || !clientNumber || !clientNeighborhood || !clientCity) {
        alert("Preencha todas as informações de envio!");
        return;
    }

    let itemsStr = "";
    cart.forEach((item, index) => {
        itemsStr += `${index + 1}x ${item.title} (Tam: ${item.size})\n`;
        if (item.customized) {
            itemsStr += `   └ Personalização: *${item.customName}* (#${item.customNumber})\n`;
        } else {
            itemsStr += `   └ Sem Personalização (Lisa)\n`;
        }
    });

    const subtotal = cart.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);
    let discount = 0;
    if (couponApplied) discount = subtotal * couponApplied.discountPercent;
    
    let finalTotal = subtotal - discount;
    let extraDiscountStr = "";

    if (couponApplied) {
        extraDiscountStr += `🎟️ *Cupom:* ${couponApplied.code} (-R$ ${discount.toFixed(2).replace(".", ",")})\n`;
    }

    if (paymentMethod === "pix") {
        const pixDisc = finalTotal * 0.05;
        finalTotal -= pixDisc;
        extraDiscountStr += `⚡ *Desconto Pix (5%):* -R$ ${pixDisc.toFixed(2).replace(".", ",")}\n`;
    }

    const complementStr = clientComplement ? `   └ Complemento: ${clientComplement}\n` : "";

    const msg = `🔥 *NOVO PEDIDO - BOLEIRAGEM IMPORTS* 🔥\n\n` +
                `👤 *Cliente:* ${clientName}\n` +
                `📞 *WhatsApp:* ${clientPhone}\n\n` +
                `📦 *Mantos do Pedido:*\n${itemsStr}\n` +
                `🚚 *Endereço de Envio:*\n` +
                `   └ Rua: ${clientStreet}, Nº ${clientNumber}\n` +
                `   └ Bairro: ${clientNeighborhood}\n` +
                `   └ CEP: ${clientCep} | ${clientCity}\n` +
                complementStr + `\n` +
                `💳 *Forma de Pagamento:* ${paymentMethod.toUpperCase() === 'PIX' ? 'Pix (com desconto extra)' : 'Cartão de Crédito'}\n\n` +
                extraDiscountStr + 
                `💰 *Total Geral:* *R$ ${finalTotal.toFixed(2).replace(".", ",")}*\n\n` +
                `*Gostaria de prosseguir com as instruções para o pagamento e envio da minha armadura!* ⚽`;

    const waUrl = `https://wa.me/5511999999999?text=${encodeURIComponent(msg)}`;

    window.open(waUrl, "_blank");

    // Clear state
    cart = [];
    saveCart();
    
    // Clear coupon and inputs
    const couponInput = document.getElementById("coupon-input");
    const applyCouponBtn = document.getElementById("apply-coupon-btn");
    const couponMessage = document.getElementById("coupon-message");
    
    if (couponInput) {
        couponInput.value = "";
        couponInput.disabled = false;
    }
    if (applyCouponBtn) applyCouponBtn.disabled = false;
    if (couponMessage) couponMessage.innerHTML = "";
    
    // Clear global state
    couponApplied = null;
    
    updateCartCount();
    
    // If cart is empty, initCheckoutPage will automatically show empty state
    initCheckoutPage();
    
    alert("Seu pedido foi formatado e enviado! Finalize o atendimento diretamente com nosso consultor no WhatsApp.");
}
