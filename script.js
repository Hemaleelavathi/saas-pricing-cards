/* ==========================================================================
   Modern SaaS Pricing Cards - Interactive Behavior
   ========================================================================== */

(function () {
  "use strict";

  const billingToggle = document.querySelector(".billing-toggle");
  const billingButtons = Array.from(document.querySelectorAll("[data-billing-btn]"));
  const saveBadge = document.querySelector(".save-badge");
  const billingStatus = document.getElementById("billing-status");
  const priceElements = Array.from(document.querySelectorAll("[data-price]"));
  const ctaButtons = Array.from(document.querySelectorAll("[data-plan-cta]"));

  const dialog = document.getElementById("plan-dialog");
  const dialogSurface = document.getElementById("dialog-surface");
  const dialogCloseBtn = document.getElementById("dialog-close-btn");
  const dialogBadge = document.getElementById("dialog-badge");
  const dialogTitle = document.getElementById("dialog-title");
  const dialogSubtitle = document.getElementById("dialog-subtitle");
  const dialogPriceValue = document.getElementById("dialog-price-value");
  const dialogPricePeriod = document.getElementById("dialog-price-period");
  const dialogBillingMeta = document.getElementById("dialog-billing-meta");
  const dialogFeaturesList = document.getElementById("dialog-features-list");
  const dialogSwitchBilling = document.getElementById("dialog-switch-billing");
  const dialogConfirmBtn = document.getElementById("dialog-confirm-btn");

  const toast = document.getElementById("toast");
  const toastDot = document.getElementById("toast-dot");
  const toastMessage = document.getElementById("toast-message");

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const themeColors = {
    starter: "#60a5fa",
    pro: "#a78bfa",
    team: "#34d399",
  };

  let currentBilling = "monthly";
  let selectedPlanButton = null;
  let toastTimer = null;

  function formatPrice(currency, amount) {
    return `${currency}${amount}`;
  }

  function showToast(message, theme) {
    if (!toast || !toastMessage || !toastDot) return;

    toastMessage.textContent = message;
    toastDot.style.backgroundColor = themeColors[theme] || themeColors.pro;
    toast.hidden = false;

    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }

    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 3600);
  }

  function updateCardPrices(billing, animate) {
    priceElements.forEach(function (priceEl) {
      const card = priceEl.closest(".pricing-card");
      const periodEl = card ? card.querySelector("[data-period]") : null;
      const noteEl = card ? card.querySelector("[data-price-note]") : null;

      const currency = priceEl.dataset.currency || "$";
      const targetAmount = billing === "yearly" ? priceEl.dataset.yearly : priceEl.dataset.monthly;
      const targetPeriod =
        billing === "yearly"
          ? priceEl.dataset.yearlyPeriod || "/year"
          : priceEl.dataset.monthlyPeriod || "/month";
      const targetNote =
        billing === "yearly"
          ? `${priceEl.dataset.yearlyNote} (${priceEl.dataset.monthlyEquivalent})`
          : priceEl.dataset.monthlyNote;

      const applyValues = function () {
        priceEl.textContent = formatPrice(currency, targetAmount);
        if (periodEl) {
          periodEl.textContent = targetPeriod;
        }
        if (noteEl) {
          noteEl.textContent = targetNote;
          noteEl.classList.toggle("is-yearly", billing === "yearly");
        }
      };

      if (animate && !motionQuery.matches) {
        priceEl.classList.add("is-updating");
        window.setTimeout(function () {
          applyValues();
          priceEl.classList.remove("is-updating");
        }, 120);
      } else {
        applyValues();
      }
    });
  }

  function updateCtaLabels(billing) {
    ctaButtons.forEach(function (btn) {
      const planName = btn.dataset.planName || "Plan";
      const price = billing === "yearly" ? btn.dataset.yearly : btn.dataset.monthly;
      const period = billing === "yearly" ? "per year" : "per month";
      btn.setAttribute("aria-label", `Choose ${planName} plan at $${price} ${period}`);
    });
  }

  function populateDialog(button, billing) {
    if (!button || !dialogSurface) return;

    const theme = button.dataset.planCta || "pro";
    const planName = button.dataset.planName || "Plan";
    const monthly = button.dataset.monthly;
    const yearly = button.dataset.yearly;
    const savings = button.dataset.savings;
    const features = (button.dataset.features || "").split("|").filter(Boolean);

    const isYearly = billing === "yearly";
    const price = isYearly ? yearly : monthly;
    const period = isYearly ? "/year" : "/month";

    dialogSurface.dataset.theme = theme;
    dialogBadge.textContent =
      theme === "pro" ? "Popular Choice" : theme === "team" ? "Best Value" : "Starter Tier";
    dialogTitle.textContent = `${planName} Plan`;
    dialogSubtitle.textContent = isYearly
      ? `Annual billing enabled — you save $${savings} per year.`
      : "Flexible monthly billing. Switch to yearly anytime to save 20%.";

    dialogPriceValue.textContent = formatPrice("$", price);
    dialogPricePeriod.textContent = period;
    dialogBillingMeta.textContent = isYearly
      ? `Billed yearly · Save $${savings}/yr`
      : "Billed monthly · Cancel anytime";

    dialogFeaturesList.innerHTML = "";
    features.forEach(function (feature) {
      const li = document.createElement("li");
      li.textContent = feature;
      dialogFeaturesList.appendChild(li);
    });

    dialogSwitchBilling.textContent = isYearly
      ? `Switch to Monthly ($${monthly}/month)`
      : `Switch to Yearly ($${yearly}/year · Save $${savings})`;
  }

  function setBilling(nextBilling, options) {
    const opts = options || { animate: true, announce: true };
    if (nextBilling !== "monthly" && nextBilling !== "yearly") return;

    const changed = nextBilling !== currentBilling;
    currentBilling = nextBilling;

    if (billingToggle) {
      billingToggle.dataset.activeBilling = currentBilling;
    }

    billingButtons.forEach(function (btn) {
      const isSelected = btn.dataset.billingBtn === currentBilling;
      btn.classList.toggle("is-active", isSelected);
      btn.setAttribute("aria-pressed", String(isSelected));
    });

    if (saveBadge) {
      saveBadge.classList.toggle("is-highlighted", currentBilling === "yearly");
    }

    updateCardPrices(currentBilling, changed && opts.animate);
    updateCtaLabels(currentBilling);

    if (billingStatus && opts.announce) {
      billingStatus.textContent =
        currentBilling === "yearly"
          ? "Showing yearly billing prices with 20% savings applied."
          : "Showing monthly billing prices.";
    }

    if (dialog && dialog.open && selectedPlanButton) {
      populateDialog(selectedPlanButton, currentBilling);
    }
  }

  // Billing toggle click & keyboard support
  billingButtons.forEach(function (btn, index) {
    btn.addEventListener("click", function () {
      setBilling(btn.dataset.billingBtn, { animate: true, announce: true });
    });

    btn.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const targetIndex = (index + 1) % billingButtons.length;
      const targetButton = billingButtons[targetIndex];
      targetButton.focus();
      setBilling(targetButton.dataset.billingBtn, { animate: true, announce: true });
    });
  });

  // Plan CTA button handlers
  ctaButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      selectedPlanButton = btn;
      populateDialog(btn, currentBilling);

      if (dialog && typeof dialog.showModal === "function") {
        dialog.showModal();
        if (dialogConfirmBtn) {
          dialogConfirmBtn.focus();
        }
      } else {
        const price = currentBilling === "yearly" ? btn.dataset.yearly : btn.dataset.monthly;
        const period = currentBilling === "yearly" ? "/year" : "/month";
        showToast(
          `Selected ${btn.dataset.planName} Plan ($${price}${period}).`,
          btn.dataset.planCta
        );
      }
    });
  });

  // Dialog interactions
  if (dialogCloseBtn && dialog) {
    dialogCloseBtn.addEventListener("click", function () {
      dialog.close();
    });
  }

  if (dialogSwitchBilling) {
    dialogSwitchBilling.addEventListener("click", function () {
      const toggled = currentBilling === "monthly" ? "yearly" : "monthly";
      setBilling(toggled, { animate: true, announce: true });
    });
  }

  if (dialogConfirmBtn && dialog) {
    dialogConfirmBtn.addEventListener("click", function () {
      if (!selectedPlanButton) {
        dialog.close();
        return;
      }

      const planName = selectedPlanButton.dataset.planName;
      const theme = selectedPlanButton.dataset.planCta;
      const price =
        currentBilling === "yearly"
          ? selectedPlanButton.dataset.yearly
          : selectedPlanButton.dataset.monthly;
      const period = currentBilling === "yearly" ? "/year" : "/month";

      dialog.close();
      showToast(`${planName} Plan selected — $${price}${period} (${currentBilling}).`, theme);
    });
  }

  if (dialog) {
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) {
        dialog.close();
      }
    });

    dialog.addEventListener("close", function () {
      if (selectedPlanButton) {
        selectedPlanButton.focus();
      }
    });
  }

  // Initialize default state from HTML data attributes
  setBilling("monthly", { animate: false, announce: false });
})();
