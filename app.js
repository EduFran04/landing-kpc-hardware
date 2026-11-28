const WHATSAPP_NUMBER = "50378298458";
const EMAIL_TO = "kpchardwaresvhardwaresv@gmail.com";
const STORAGE_KEY = "kpc-ya-estas-listo-leads";
const UTM_KEY = "kpc-utm";

const INTERESTS = [
  "PC gamer completa",
  "Actualización o componentes",
  "Accesorios",
  "Necesito asesoría"
];

const BUDGETS = [
  "Menos de $800",
  "$800 a $1,200",
  "$1,200 a $1,800",
  "$1,800 a $2,500",
  "Más de $2,500",
  "Aún no lo sé"
];

const PRODUCT_COMMENTS = {
  "Nivel inicial": "Quiero cotizar el nivel inicial, con Ryzen 5 5600, RTX 3050, 16 GB DDR4 y SSD de 512 GB.",
  "Nivel intermedio": "Quiero cotizar el nivel intermedio, con Ryzen 7 7700, RTX 4060, 32 GB DDR5 y SSD de 1 TB.",
  "Nivel avanzado": "Quiero cotizar el nivel avanzado, con Ryzen 7 7800X3D, RTX 4070 Ti, 32 GB DDR5 y SSD de 2 TB.",
  "Memoria RAM DDR5 32 GB": "Quiero cotizar la memoria RAM DDR5 de 32 GB, en dos módulos de 16 GB a 5,600 MHz.",
  "SSD NVMe 1 TB": "Quiero cotizar el SSD NVMe de 1 TB.",
  "RTX 4060 8 GB": "Quiero cotizar la GeForce RTX 4060 de 8 GB.",
  "Ryzen 7 5800X y placa B550": "Quiero cotizar el Ryzen 7 5800X y la placa B550 por separado. Esta plataforma usa memoria DDR4.",
  "Ryzen 7 7700": "Quiero cotizar el procesador Ryzen 7 7700.",
  "Kingston FURY Beast DDR5": "Quiero cotizar la memoria Kingston FURY Beast DDR5.",
  "Samsung 990 PRO 1 TB": "Quiero cotizar el SSD Samsung 990 PRO de 1 TB.",
  "Monitor AOC 24 pulgadas": "Quiero cotizar el monitor AOC de 24 pulgadas, Full HD y 180 Hz.",
  "Monitor Gigabyte 27 pulgadas": "Quiero cotizar el monitor Gigabyte de 27 pulgadas, QHD y 180 Hz.",
  "Mantenimiento y soporte poscompra": "Quiero conocer el mantenimiento y soporte que incluye mi configuración. ¿Aplica mantenimiento de agencia gratuito por un año? Quisiera confirmar cobertura, frecuencia y condiciones."
};

const LEVELS = [
  "Nivel inicial",
  "Nivel intermedio",
  "Nivel avanzado",
  "Memoria RAM DDR5 32 GB",
  "SSD NVMe 1 TB",
  "RTX 4060 8 GB",
  "Ryzen 7 5800X y placa B550",
  "Ryzen 7 7700",
  "Kingston FURY Beast DDR5",
  "Samsung 990 PRO 1 TB",
  "Monitor AOC 24 pulgadas",
  "Monitor Gigabyte 27 pulgadas",
  "Mantenimiento y soporte poscompra"
];

const form = document.querySelector("#lead-form");
const statusBox = document.querySelector("#form-status");
const sendActions = document.querySelector("#send-actions");
const levelNote = document.querySelector("#level-note");
const interestSelect = document.querySelector("#interest");
const commentField = document.querySelector("#comment");
const menu = document.querySelector("#menu");
const menuToggle = document.querySelector(".menu-toggle");

let selectedLevel = "";
let autoComment = "";
let lastLead = null;
let formStarted = false;
let campaignSource = readCampaignSource();

track("landing_view");

menuToggle.addEventListener("click", () => {
  const open = menu.classList.toggle("is-open");
  menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
});

menu.addEventListener("click", (event) => {
  if (event.target.closest("a, button")) {
    menu.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  }
});

document.querySelectorAll("[data-cta]").forEach((link) => {
  link.addEventListener("click", () => {
    const kind = link.getAttribute("data-cta");
    if (kind === "quote") track("quote_cta_click");
    if (kind === "advice") {
      track("advice_cta_click");
      selectedLevel = "";
      showLevelNote();
      clearProductComment();
      setInterest("Necesito asesoría");
    }
    if (kind === "upgrade") {
      track("quote_cta_click");
      selectedLevel = "";
      showLevelNote();
      clearProductComment();
      setInterest("Actualización o componentes");
    }
  });
});

document.querySelectorAll("[data-level]").forEach((button) => {
  button.addEventListener("click", () => {
    selectedLevel = button.getAttribute("data-level");
    const interest = button.getAttribute("data-interest") || "PC gamer completa";
    setInterest(interest);
    showLevelNote();
    setCommentFromProduct(selectedLevel);
    track("product_interest_select", { interest: interest, level: selectedLevel });
    document.querySelector("#cotizar").scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

form.addEventListener("focusin", () => {
  if (formStarted) return;
  formStarted = true;
  track("lead_form_start");
});

bindMask(document.querySelector("#name"), maskName);
bindMask(document.querySelector("#phone"), maskPhone);
bindMask(document.querySelector("#account-name"), maskName);
bindMask(document.querySelector("#account-email"), maskEmail);

interestSelect.addEventListener("change", () => {
  if (interestSelect.value) {
    track("product_interest_select", { interest: interestSelect.value });
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const lead = validate();
  const user = currentUser();
  if (!user || user.role !== "cliente") {
    resumeQuote = Boolean(lead);
    const message = user && user.role === "administrador"
      ? "Esta sesión es de administración. Entra con una cuenta de cliente para enviar la cotización."
      : "";
    openAccount("login", message);
    return;
  }
  if (!lead) return;
  sendQuote(lead, user);
});

setupSendBox();

function readCampaignSource() {
  const allowed = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
  const params = new URLSearchParams(window.location.search);
  const fromUrl = {};
  allowed.forEach((key) => {
    const value = params.get(key);
    if (value) fromUrl[key] = value.slice(0, 120);
  });
  try {
    if (Object.keys(fromUrl).length) {
      sessionStorage.setItem(UTM_KEY, JSON.stringify(fromUrl));
      return fromUrl;
    }
    const stored = sessionStorage.getItem(UTM_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    return fromUrl;
  }
}

function bindMask(input, mask) {
  if (!input) return;
  input.addEventListener("input", () => {
    const caret = input.selectionStart || 0;
    const next = mask(input.value);
    if (next === input.value) return;
    const caretAt = mask(input.value.slice(0, caret)).length;
    input.value = next;
    input.setSelectionRange(caretAt, caretAt);
  });
}

function maskName(value) {
  return String(value)
    .replace(/[^\p{L}\s'.-]/gu, "")
    .replace(/^\s+/, "")
    .replace(/\s{2,}/g, " ")
    .slice(0, 80);
}

function maskPhone(value) {
  let digits = String(value).replace(/\D/g, "");
  if (digits.startsWith("503") && digits.length > 8) digits = digits.slice(3);
  digits = digits.slice(0, 8);
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)} ${digits.slice(4)}`;
}

function maskEmail(value) {
  return String(value).replace(/\s/g, "").toLowerCase().slice(0, 120);
}

function setInterest(value) {
  if (INTERESTS.includes(value)) interestSelect.value = value;
}

function showLevelNote() {
  if (!selectedLevel) {
    levelNote.hidden = true;
    levelNote.textContent = "";
    return;
  }
  levelNote.hidden = false;
  levelNote.textContent = `Elegiste ${selectedLevel}. Lo dejamos escrito en comentarios para que lo revises antes de enviar.`;
}

function setCommentFromProduct(level) {
  const next = PRODUCT_COMMENTS[level] || "";
  const current = commentField.value.trim();
  if (!current || current === autoComment) commentField.value = next;
  autoComment = next;
}

function clearProductComment() {
  if (!commentField.value.trim() || commentField.value.trim() === autoComment) {
    commentField.value = "";
  }
  autoComment = "";
}

function validate() {
  const name = document.querySelector("#name").value.trim();
  const phoneRaw = document.querySelector("#phone").value;
  const interest = interestSelect.value;
  const budget = document.querySelector("#budget").value;
  let valid = true;

  valid = setFieldError("name", nameError(name)) && valid;
  const phone = normalizePhone(phoneRaw);
  valid = setFieldError("phone", phone ? "" : "Escribe un teléfono de El Salvador de 8 dígitos.") && valid;
  valid = setFieldError("interest", INTERESTS.includes(interest) ? "" : "Elige el producto de interés.") && valid;
  valid = setFieldError("budget", BUDGETS.includes(budget) ? "" : "Elige un rango de presupuesto.") && valid;

  if (!valid) {
    track("lead_form_error", { field: "form" });
    const firstInvalid = form.querySelector(".field.is-invalid input, .field.is-invalid select");
    if (firstInvalid) firstInvalid.focus();
    return null;
  }

  return {
    name,
    phone,
    interest,
    budget,
    level: LEVELS.includes(selectedLevel) ? selectedLevel : "",
    comment: commentField.value.trim().slice(0, 400),
    promoConsent: document.querySelector("#promo").checked === true
  };
}

function nameError(name) {
  if (name.length < 2) return "Escribe tu nombre.";
  if (!/^[\p{L}\s'.-]{2,80}$/u.test(name)) return "Usa letras en el nombre.";
  return "";
}

function normalizePhone(value) {
  let digits = String(value).replace(/\D/g, "");
  if (digits.startsWith("503") && digits.length === 11) digits = digits.slice(3);
  if (digits.length !== 8) return "";
  return `+503 ${digits.slice(0, 4)}-${digits.slice(4)}`;
}

function setFieldError(fieldName, message) {
  const field = document.querySelector(`#${fieldName}`).closest(".field");
  const error = document.querySelector(`#${fieldName}-error`);
  const control = document.querySelector(`#${fieldName}`);
  if (message) {
    field.classList.add("is-invalid");
    error.hidden = false;
    error.textContent = message;
    control.setAttribute("aria-invalid", "true");
    return false;
  }
  field.classList.remove("is-invalid");
  error.hidden = true;
  error.textContent = "";
  control.removeAttribute("aria-invalid");
  return true;
}

function storeLead(input) {
  return postStore({
    action: "lead",
    lead: {
      name: input.name,
      phone: input.phone,
      interest: input.interest,
      budget: input.budget,
      level: input.level,
      comment: input.comment,
      promoConsent: input.promoConsent,
      userId: input.userId || "",
      userEmail: input.userEmail || "",
      accountName: input.accountName || "",
      source: campaignSource
    }
  });
}

function makeId(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `KPC-${y}${m}${d}-${suffix}`;
}

function loadLeads() {
  return sharedLeads;
}

function stamp(id, field) {
  postStore({ action: "stamp", id, field }).then((data) => {
    if (data.lead) lastLead = data.lead;
  }).catch(() => {});
}

function showSuccess(lead, reused) {
  statusBox.className = "form-status is-ok";
  statusBox.textContent = reused
    ? `Ya tenemos esta solicitud. Referencia ${lead.id}. Elige cómo enviarla.`
    : `Solicitud lista. Referencia ${lead.id}. Elige cómo enviarla.`;
  sendActions.hidden = false;
}

function showFailure(input) {
  statusBox.className = "form-status is-bad";
  statusBox.textContent = "No pudimos registrar la solicitud. Puedes enviarla por WhatsApp o por Gmail.";
  sendActions.hidden = false;
  openSendBox(Object.assign({ id: "sin-registro", promoConsent: false }, input));
}

function quoteMessage(lead) {
  if (!lead || !lead.name) {
    return [
      "Hola, KPC Hardware.",
      "",
      "Quiero cotizar un equipo. Les dejo los datos del formulario.",
      "",
      "Nombre:",
      "Teléfono:",
      "Correo:",
      "Producto de interés:",
      "Producto:",
      "Presupuesto:",
      "Promociones:",
      "",
      "Comentarios:",
      "",
      "Gracias."
    ].join("\n");
  }

  const comment = (lead.comment || "").trim();
  const productLine = lead.level ? (PRODUCT_COMMENTS[lead.level] || "") : "";
  const lines = [
    "Hola, KPC Hardware.",
    "",
    `Soy ${lead.name}. Quiero cotizar con ustedes y les dejo todos los datos del formulario.`,
    "",
    `Nombre: ${lead.name}`,
    `Teléfono: ${lead.phone || "—"}`
  ];
  if (lead.userEmail) lines.push(`Correo: ${lead.userEmail}`);
  lines.push(
    `Producto de interés: ${lead.interest || "—"}`,
    `Producto: ${lead.level || "No indiqué un producto"}`
  );
  if (productLine && productLine !== comment) lines.push(`Configuración: ${productLine}`);
  lines.push(
    `Presupuesto: ${lead.budget || "—"}`,
    `Promociones: ${lead.promoConsent ? "Sí, quiero recibir promociones" : "No"}`
  );
  if (lead.id && lead.id !== "sin-registro") lines.push(`Referencia: ${lead.id}`);
  lines.push("", "Comentarios:", comment || "Sin comentarios adicionales.", "", "Gracias.");
  return lines.join("\n");
}

function messageText(lead) {
  return quoteMessage(lead);
}

function emailBody(lead) {
  return quoteMessage(lead);
}

function whatsappUrl(lead) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(messageText(lead))}`;
}

function emailSubject(lead) {
  return lead && lead.name
    ? `Cotización KPC Hardware — ${lead.name}`
    : "Cotización KPC Hardware";
}

function emailUrl(lead) {
  const params = new URLSearchParams();
  params.set("to", EMAIL_TO);
  params.set("su", emailSubject(lead));
  params.set("body", emailBody(lead));
  params.set("tf", "cm");
  return `https://mail.google.com/mail/u/0/?${params.toString()}`;
}

function openSendBox(lead) {
  lastLead = lead;
  const saved = Boolean(lead && lead.id && lead.id !== "sin-registro");
  document.querySelector("#send-lead").textContent = saved
    ? `Referencia ${lead.id}. Elige WhatsApp o Gmail.`
    : "Elige WhatsApp o Gmail.";
  document.querySelector("#send-to").textContent = EMAIL_TO;
  document.querySelector("#send-subject").textContent = emailSubject(lead);
  document.querySelector("#send-preview").textContent = quoteMessage(lead);
  document.querySelector("#choose-whatsapp").href = whatsappUrl(lead);
  document.querySelector("#choose-gmail").href = emailUrl(lead);
  document.querySelector("#send-note").textContent = saved
    ? "WhatsApp abre el chat. Gmail abre su ventana de redacción, con el mensaje listo. Si tu cuenta de Google es de una universidad, Gmail puede avisar que el correo de KPC es externo: el texto ya está escrito, pulsa Enviar. La solicitud ya quedó registrada."
    : "No pudimos registrar la solicitud. Aun así puedes enviar este mensaje.";
  const box = document.querySelector("#send-box");
  if (!box.open) box.showModal();
}

function deliverQuote(channel) {
  if (!lastLead) return;
  if (channel === "whatsapp") {
    stamp(lastLead.id, "whatsappOpenedAt");
    track("whatsapp_click");
  }
  if (channel === "gmail") {
    stamp(lastLead.id, "emailOpenedAt");
    track("email_click");
  }
}

function setupSendBox() {
  const sendBox = document.querySelector("#send-box");
  document.querySelector("#send-close").addEventListener("click", () => sendBox.close());
  sendBox.addEventListener("click", (event) => {
    if (event.target === sendBox) sendBox.close();
  });
  document.querySelector("#reopen-send").addEventListener("click", () => {
    if (lastLead) openSendBox(lastLead);
  });
  document.querySelector("#choose-whatsapp").addEventListener("click", (event) => {
    if (!lastLead) event.preventDefault();
    deliverQuote("whatsapp");
  });
  document.querySelector("#choose-gmail").addEventListener("click", (event) => {
    if (!lastLead) event.preventDefault();
    deliverQuote("gmail");
  });
}

document.querySelector("#footer-email").href = emailUrl(null);

setupShowcase();
setupImageZoom();
setupSectionNav();

function setupShowcase() {
  const showcase = document.querySelector("#showcase");
  if (!showcase) return;

  const slides = Array.from(showcase.querySelectorAll(".showcase-slide"));
  const thumbs = showcase.querySelector(".showcase-thumbs");
  let index = Math.max(0, slides.findIndex((slide) => slide.classList.contains("is-active")));

  slides.forEach((slide, slideIndex) => {
    const source = slide.querySelector("img");
    const title = slide.querySelector("h3");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "showcase-thumb";
    button.setAttribute("role", "tab");
    button.setAttribute("aria-label", title ? title.textContent : "Producto");
    const thumb = document.createElement("img");
    thumb.src = source ? source.src : "";
    thumb.alt = "";
    button.appendChild(thumb);
    button.addEventListener("click", () => {
      showSlide(slideIndex);
      restartAuto();
    });
    thumbs.appendChild(button);
  });

  const coverflow = showcase.querySelector(".coverflow");
  armSide(showcase.querySelector(".side-prev"), -1, "is-hover-prev");
  armSide(showcase.querySelector(".side-next"), 1, "is-hover-next");

  showcase.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showSlide(index - 1);
      restartAuto();
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      showSlide(index + 1);
      restartAuto();
    }
  });

  let swipe = null;
  const stage = showcase.querySelector(".showcase-slides");
  stage.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" || event.target.closest("button, a")) return;
    swipe = { x: event.clientX, y: event.clientY };
  });
  stage.addEventListener("pointerup", (event) => {
    if (!swipe) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
    showSlide(index + (dx < 0 ? 1 : -1));
    restartAuto();
  });

  let paused = false;
  coverflow.addEventListener("pointerenter", () => { paused = true; });
  coverflow.addEventListener("pointerleave", () => { paused = false; });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) paused = true;
    else if (!coverflow.matches(":hover")) paused = false;
  });

  showSlide(index);
  restartAuto();

  let sideAt = 0;

  function armSide(zone, delta, hoverClass) {
    if (!zone) return;
    let fromHover = false;
    zone.addEventListener("mousedown", (event) => event.preventDefault());
    zone.addEventListener("pointerenter", (event) => {
      coverflow.classList.add(hoverClass);
      if (event.pointerType !== "mouse") return;
      const now = Date.now();
      if (now - sideAt < 700) return;
      sideAt = now;
      fromHover = true;
      showSlide(index + delta);
      restartAuto();
    });
    zone.addEventListener("pointerleave", () => {
      coverflow.classList.remove(hoverClass);
      fromHover = false;
    });
    zone.addEventListener("click", () => {
      if (fromHover) {
        fromHover = false;
        return;
      }
      showSlide(index + delta);
      restartAuto();
    });
  }

  function restartAuto() {
    clearInterval(restartAuto.timer);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    restartAuto.timer = setInterval(() => {
      if (paused || document.hidden) return;
      showSlide(index + 1);
    }, 4200);
  }

  function showSlide(next) {
    index = (next + slides.length) % slides.length;
    const previous = (index - 1 + slides.length) % slides.length;
    const following = (index + 1) % slides.length;
    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle("is-active", slideIndex === index);
      slide.classList.toggle("is-prev", slideIndex === previous);
      slide.classList.toggle("is-next", slideIndex === following);
      const frame = slide.querySelector(".zoom-frame");
      const copy = slide.querySelector(".showcase-copy");
      const hidden = slideIndex === index ? "false" : "true";
      if (frame) frame.setAttribute("aria-hidden", hidden);
      if (copy) copy.setAttribute("aria-hidden", hidden);
    });
    const buttons = thumbs.querySelectorAll(".showcase-thumb");
    buttons.forEach((button, slideIndex) => {
      const active = slideIndex === index;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
      if (active) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
    const currentThumb = buttons[index];
    if (currentThumb) {
      const left = currentThumb.offsetLeft - (thumbs.clientWidth - currentThumb.offsetWidth) / 2;
      thumbs.scrollTo({ left: Math.max(0, left), behavior: "auto" });
    }
  }
}

function setupSectionNav() {
  const links = Array.from(document.querySelectorAll(".nav a[href^='#']"));
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (!links.length || !sections.length) return;

  const mark = () => {
    const header = document.querySelector(".site-header");
    const line = (header ? header.offsetHeight : 0) + 32;
    let current = null;
    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= line) current = section;
    });
    links.forEach((link) => {
      const on = current && link.getAttribute("href") === "#" + current.id;
      if (on) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  mark();
  document.addEventListener("scroll", mark, { passive: true });
  window.addEventListener("resize", mark);
}

function setupImageZoom() {
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!finePointer || reduceMotion) return;

  document.querySelectorAll(".zoom-frame").forEach((frame) => {
    const img = frame.querySelector("img");
    if (!img) return;
    const scale = frame.getAttribute("data-zoom") || "1.6";

    frame.addEventListener("mousemove", (event) => {
      if (event.target.closest(".side-zone")) return;
      if (frame.closest("#showcase") && !frame.closest(".showcase-slide.is-active")) return;
      const rect = frame.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      img.style.transformOrigin = x + "% " + y + "%";
      img.style.transform = "scale(" + scale + ")";
    });

    frame.addEventListener("mouseleave", () => {
      img.style.transformOrigin = "";
      img.style.transform = "";
    });
  });
}

const USERS_KEY = "kpc-ya-estas-listo-users";
const SESSION_KEY = "kpc-ya-estas-listo-session";
const ADMIN_EMAIL = "administrador@kpchardware.com";
const ADMIN_PASSWORD = "KPCHardware2026";
const CHART_COLORS = ["#FA2F1E", "#36C5F0", "#7928CA", "#EC4899", "#FF914D", "#c8c2d4"];
const BUDGET_RANK = {
  "Aún no lo sé": 0,
  "Menos de $800": 1,
  "$800 a $1,200": 2,
  "$1,200 a $1,800": 3,
  "$1,800 a $2,500": 4,
  "Más de $2,500": 5
};

let resumeQuote = false;
let accountMode = "login";

const accountDialog = document.querySelector("#account");
const accountForm = document.querySelector("#account-form");

function setupAccounts() {
  document.querySelector("#open-login").addEventListener("click", () => {
    resumeQuote = false;
    openAccount("login");
  });
  document.querySelector("#open-register").addEventListener("click", () => {
    resumeQuote = false;
    openAccount("register");
  });
  document.querySelector("#header-logout").addEventListener("click", logout);

  document.querySelector("#panel-link").addEventListener("click", () => {
    if (currentUser() && currentUser().role === "administrador") {
      document.querySelector("#panel").hidden = false;
      renderPanel();
    }
  });

  document.querySelector("#account-switch").addEventListener("click", () => {
    setAccountMode(accountMode === "register" ? "login" : "register");
    showAccountError("");
    document.querySelector("#account-password").value = "";
    document.querySelector("#account-confirm").value = "";
  });
  document.querySelectorAll(".eye").forEach((button) => {
    button.addEventListener("click", () => togglePassword(button));
  });
  document.querySelector("#account-close").addEventListener("click", () => {
    resumeQuote = false;
    accountDialog.close();
  });
  document.querySelector("#account-logout").addEventListener("click", () => {
    logout();
    accountDialog.close();
  });
  document.querySelector("#panel-logout").addEventListener("click", logout);
  setupPreferenceForm();
  accountForm.addEventListener("submit", (event) => {
    event.preventDefault();
    submitAccount();
  });
  accountDialog.addEventListener("click", (event) => {
    if (event.target === accountDialog) {
      resumeQuote = false;
      accountDialog.close();
    }
  });

  document.querySelector("#detail-close").addEventListener("click", () => {
    document.querySelector("#quote-detail").close();
  });
  document.querySelector("#quote-detail").addEventListener("click", (event) => {
    if (event.target.id === "quote-detail") event.currentTarget.close();
  });

  ensureSharedStore()
    .catch(() => {})
    .then(() => {
      renderSession();
      if (location.hash === "#panel" && currentUser() && currentUser().role === "administrador") {
        document.querySelector("#panel").scrollIntoView();
      }
    });
}

function openAccount(mode, message) {
  setAccountMode(mode);
  showAccountError(message || "");
  document.querySelector("#account-password").value = "";
  document.querySelector("#account-confirm").value = "";
  if (!accountDialog.open) accountDialog.showModal();
  const focusTarget = mode === "register"
    ? document.querySelector("#account-name")
    : document.querySelector("#account-email");
  if (mode !== "session") focusTarget.focus();
}

function setAccountMode(mode) {
  accountMode = mode;
  const register = mode === "register";
  const session = mode === "session";
  const user = currentUser();
  document.querySelector("#account-title").textContent = session
    ? (user ? user.name : "Sesión iniciada")
    : (register ? "Crear cuenta" : "Iniciar sesión");
  document.querySelector("#account-lead").textContent = session
    ? "Sesión iniciada. Puedes enviar la cotización con este nombre."
    : (register
      ? "Registra tu nombre y correo. Después se envía la cotización."
      : "Usa tu correo para enviar la cotización.");
  document.querySelector("#account-name-field").hidden = !register;
  document.querySelector("#account-email-field").hidden = session;
  document.querySelector("#account-password-field").hidden = session;
  document.querySelector("#account-confirm-field").hidden = !register;
  document.querySelector("#account-submit").hidden = session;
  document.querySelector("#account-submit").textContent = register ? "Crear cuenta" : "Iniciar sesión";
  document.querySelector("#account-switch").hidden = session;
  document.querySelector("#account-switch").textContent = register ? "Iniciar sesión" : "Crear cuenta";
  document.querySelector("#account-logout").hidden = !session;
  document.querySelector("#account-name").disabled = !register;
  document.querySelector("#account-confirm").disabled = !register;
  document.querySelector("#account-email").disabled = session;
  document.querySelector("#account-password").disabled = session;
  document.querySelector("#account-password").autocomplete = register ? "new-password" : "current-password";
  hidePasswords();
}

function togglePassword(button) {
  const input = document.getElementById(button.getAttribute("data-eye"));
  const shown = input.type === "password";
  input.type = shown ? "text" : "password";
  button.classList.toggle("is-shown", shown);
  button.setAttribute("aria-pressed", shown ? "true" : "false");
  button.setAttribute("aria-label", shown ? "Ocultar contraseña" : "Mostrar contraseña");
}

function hidePasswords() {
  document.querySelectorAll(".eye").forEach((button) => {
    const input = document.getElementById(button.getAttribute("data-eye"));
    if (!input) return;
    input.type = "password";
    button.classList.remove("is-shown");
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", "Mostrar contraseña");
  });
}

function showAccountError(message) {
  const error = document.querySelector("#account-error");
  error.hidden = !message;
  error.textContent = message || "";
}

async function submitAccount() {
  showAccountError("");
  const email = document.querySelector("#account-email").value.trim().toLowerCase();
  const password = document.querySelector("#account-password").value;
  const name = document.querySelector("#account-name").value.trim();
  const confirm = document.querySelector("#account-confirm").value;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showAccountError("Escribe un correo válido.");
    return;
  }
  if (password.length < 8) {
    showAccountError("La contraseña debe tener al menos 8 caracteres.");
    return;
  }
  if (!sharedReady) {
    showAccountError("No se pudieron cargar las cuentas. Recarga la página.");
    return;
  }

  if (accountMode === "register") {
    if (name.length < 2 || !/^[\p{L}\s'.-]{2,80}$/u.test(name)) {
      showAccountError("Escribe tu nombre con letras.");
      return;
    }
    if (password !== confirm) {
      showAccountError("Las contraseñas no coinciden.");
      return;
    }
    const created = new Date();
    const account = {
      id: `CLI-${makeId(created).slice(4)}`,
      name,
      email,
      passwordHash: await hashPassword(password, email),
      role: "cliente",
      createdAt: created.toISOString()
    };
    try {
      const saved = await postStore({ action: "register", account });
      startSession(saved.user);
    } catch (error) {
      if (error.code === "exists") {
        askForPassword(email);
        return;
      }
      showAccountError("No se pudo guardar la cuenta. Inténtalo de nuevo.");
      return;
    }
    return;
  }

  try {
    const saved = await postStore({
      action: "login",
      email,
      passwordHash: await hashPassword(password, email)
    });
    startSession(saved.user);
  } catch (error) {
    if (error.code === "missing") {
      setAccountMode("register");
      document.querySelector("#account-email").value = email;
      document.querySelector("#account-password").value = password;
      document.querySelector("#account-confirm").value = "";
      showAccountError("No hay una cuenta con ese correo. Completa tu nombre para crearla.");
      document.querySelector("#account-name").focus();
      return;
    }
    if (error.code === "password") {
      showAccountError("La contraseña no coincide con ese correo.");
      return;
    }
    showAccountError("No se pudo iniciar sesión. Inténtalo de nuevo.");
  }
}

function askForPassword(email) {
  setAccountMode("login");
  document.querySelector("#account-email").value = email;
  document.querySelector("#account-password").value = "";
  document.querySelector("#account-confirm").value = "";
  showAccountError("Ese correo ya tiene cuenta. Escribe la contraseña para entrar.");
  document.querySelector("#account-password").focus();
}

function startSession(account) {
  localStorage.setItem(SESSION_KEY, account.id);
  accountDialog.close();
  renderSession();
  if (account.role === "administrador") {
    document.querySelector("#panel").hidden = false;
    renderPanel();
    document.querySelector("#panel").scrollIntoView({ behavior: "smooth", block: "start" });
    resumeQuote = false;
    return;
  }
  const nameInput = document.querySelector("#name");
  if (!nameInput.value.trim()) nameInput.value = account.name;
  if (!resumeQuote) return;
  const lead = validate();
  resumeQuote = false;
  if (lead) sendQuote(lead, account);
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  resumeQuote = false;
  document.querySelector("#panel").hidden = true;
  renderSession();
}

function renderSession() {
  const user = currentUser();
  const guest = [document.querySelector("#open-login"), document.querySelector("#open-register")];
  const bar = document.querySelector("#session-bar");
  const panelLink = document.querySelector("#panel-link");
  const panel = document.querySelector("#panel");
  const note = document.querySelector("#session-note");
  const admin = Boolean(user && user.role === "administrador");
  document.body.classList.toggle("is-admin", admin);
  panelLink.hidden = !admin;
  if (!admin) panel.hidden = true;
  if (!user) {
    guest.forEach((item) => { item.hidden = false; });
    bar.hidden = true;
    note.textContent = sharedReady
      ? "Para enviar la cotización, inicia sesión o crea tu cuenta."
      : "No se pudieron cargar las cuentas. Recarga la página.";
    return;
  }
  guest.forEach((item) => { item.hidden = true; });
  bar.hidden = false;
  document.querySelector("#session-name").textContent = admin ? "Administración" : user.name.split(" ")[0];
  if (admin) {
    panel.hidden = false;
    note.textContent = "Sesión de administración. Para cotizar, inicia sesión como cliente.";
    renderPanel();
    return;
  }
  note.textContent = `Sesión de ${user.name}. Al cotizar eliges WhatsApp o Gmail.`;
}

async function sendQuote(lead, user) {
  lead.userId = user.id;
  lead.userEmail = user.email;
  lead.accountName = user.name;
  const submitButton = document.querySelector("#submit-lead");
  submitButton.disabled = true;
  try {
    const saved = await storeLead(lead);
    lastLead = saved.lead;
    showSuccess(saved.lead, saved.reused);
    openSendBox(saved.lead);
    track("lead_submit_success");
    if (currentUser() && currentUser().role === "administrador") renderPanel();
  } catch (error) {
    showFailure(lead);
    track("lead_form_error", { field: "storage" });
  } finally {
    submitButton.disabled = false;
  }
}

function currentUser() {
  try {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    return loadUsers().find((user) => user.id === id) || null;
  } catch (error) {
    return null;
  }
}

const MIGRATED_KEY = "kpc-ya-estas-listo-shared";
let sharedUsers = [];
let sharedLeads = [];
let sharedPreference = null;
let sharedReady = false;

function applyStore(data) {
  if (!data) return;
  if (Array.isArray(data.users)) sharedUsers = data.users;
  if (Array.isArray(data.leads)) sharedLeads = data.leads;
  if (data.preference) sharedPreference = data.preference;
}

function loadUsers() {
  return sharedUsers;
}

async function postStore(body) {
  const response = await fetch("/api/store", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  let data = {};
  try {
    data = await response.json();
  } catch (error) {
    data = {};
  }
  if (!response.ok) {
    const failure = new Error(data.message || "No se pudo guardar.");
    failure.code = data.code || "";
    throw failure;
  }
  applyStore(data);
  return data;
}

function readLocalArray(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

async function ensureSharedStore() {
  const response = await fetch("/api/store", { cache: "no-store" });
  if (!response.ok) throw new Error("store");
  applyStore(await response.json());
  sharedReady = true;
  if (localStorage.getItem(MIGRATED_KEY) === "1") return;
  const users = readLocalArray(USERS_KEY).filter((user) => user && user.email && user.passwordHash && user.id);
  const leads = readLocalArray(STORAGE_KEY).filter((lead) => lead && lead.id && lead.phone);
  try {
    if (users.length || leads.length) applyStore(await postStore({ action: "import", users, leads }));
    localStorage.setItem(MIGRATED_KEY, "1");
  } catch (error) {
    sharedReady = true;
  }
}

async function hashPassword(password, email) {
  const data = new TextEncoder().encode(`${email.toLowerCase()}|${password}|kpc-hardware`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function defaultPreference() {
  return {
    useQuotes: true,
    minQuotes: 2,
    useBudget: true,
    budgets: ["$1,800 a $2,500", "Más de $2,500"]
  };
}

function loadPreference() {
  return sharedPreference || defaultPreference();
}

function savePreference(rule) {
  sharedPreference = rule;
  return postStore({ action: "preference", preference: rule });
}

function preferenceSummary(rule) {
  const quotes = rule.useQuotes ? `envía ${rule.minQuotes} o más cotizaciones` : "";
  const budget = rule.useBudget && rule.budgets.length
    ? `alguna cotización tiene presupuesto ${rule.budgets.join(" o ")}`
    : "";
  const parts = [quotes, budget].filter(Boolean);
  if (!parts.length) {
    return "No hay un criterio activo. Nadie queda como preferencial hasta que actives una regla. El estado orienta el seguimiento y no aplica un descuento por sí solo.";
  }
  const joined = parts.length === 2 ? `${parts[0]}, o cuando ${parts[1]}` : parts[0];
  return `Un cliente es preferencial cuando ${joined}. El estado orienta el seguimiento. No aplica un descuento por sí solo.`;
}

function setupPreferenceForm() {
  const box = document.querySelector("#pref-budgets");
  BUDGETS.forEach((label) => {
    const wrap = document.createElement("label");
    wrap.className = "check";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = label;
    input.dataset.prefBudget = "1";
    const text = document.createElement("span");
    text.textContent = label;
    wrap.append(input, text);
    box.appendChild(wrap);
  });
  document.querySelector("#pref-use-quotes").addEventListener("change", syncPreferenceFields);
  document.querySelector("#pref-use-budget").addEventListener("change", syncPreferenceFields);
  document.querySelector("#pref-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const minQuotes = Math.min(20, Math.max(1, Number(document.querySelector("#pref-min-quotes").value) || 1));
    const budgets = Array.from(document.querySelectorAll("[data-pref-budget]:checked"), (input) => input.value);
    const saved = document.querySelector("#pref-saved");
    try {
      await savePreference({
        useQuotes: document.querySelector("#pref-use-quotes").checked,
        minQuotes,
        useBudget: document.querySelector("#pref-use-budget").checked,
        budgets
      });
      renderPanel();
      saved.textContent = "Criterio guardado. La lista y las gráficas ya usan esta regla.";
      saved.hidden = false;
    } catch (error) {
      saved.textContent = "No se pudo guardar el criterio. Inténtalo de nuevo.";
      saved.hidden = false;
    }
  });
}

function fillPreferenceForm() {
  const rule = loadPreference();
  document.querySelector("#pref-use-quotes").checked = rule.useQuotes;
  document.querySelector("#pref-min-quotes").value = String(rule.minQuotes);
  document.querySelector("#pref-use-budget").checked = rule.useBudget;
  document.querySelectorAll("[data-pref-budget]").forEach((input) => {
    input.checked = rule.budgets.includes(input.value);
  });
  document.querySelector("#pref-summary").textContent = preferenceSummary(rule);
  document.querySelector("#pref-saved").hidden = true;
  syncPreferenceFields();
}

function syncPreferenceFields() {
  const useQuotes = document.querySelector("#pref-use-quotes").checked;
  const useBudget = document.querySelector("#pref-use-budget").checked;
  document.querySelector("#pref-min-quotes").disabled = !useQuotes;
  document.querySelectorAll("[data-pref-budget]").forEach((input) => {
    input.disabled = !useBudget;
  });
}

function renderPanel() {
  const leads = loadLeads() || [];
  const users = (loadUsers() || []).filter((user) => user.role === "cliente");
  const quotesOf = (user) => leads.filter((lead) => lead.userId === user.id);
  const clients = users
    .map((user) => ({ user, quotes: quotesOf(user), status: preferenceOf(quotesOf(user)) }))
    .sort((a, b) => a.user.name.localeCompare(b.user.name, "es", { sensitivity: "base" })
      || a.user.email.localeCompare(b.user.email, "es"));

  fillPreferenceForm();
  document.querySelector("#stat-quotes").textContent = String(leads.length);
  document.querySelector("#stat-clients").textContent = String(clients.length);
  document.querySelector("#stat-preferred").textContent = String(clients.filter((item) => item.status.ok).length);

  renderPies(document.querySelector("#chart-interest"), INTERESTS.map((label) => ({
    label,
    value: leads.filter((lead) => lead.interest === label).length
  })).filter((row) => row.value > 0));
  renderPies(document.querySelector("#chart-budget"), BUDGETS.map((label) => ({
    label,
    value: leads.filter((lead) => lead.budget === label).length
  })).filter((row) => row.value > 0));
  renderPies(document.querySelector("#chart-preference"), [
    { label: "Preferenciales", value: clients.filter((item) => item.status.ok).length },
    { label: "En seguimiento", value: clients.filter((item) => !item.status.ok && item.quotes.length).length },
    { label: "Sin cotizar", value: clients.filter((item) => !item.quotes.length).length }
  ]);

  const clientRows = document.querySelector("#client-rows");
  clientRows.replaceChildren();
  clients.forEach((item) => {
    const row = document.createElement("tr");
    row.className = "is-openable";
    const status = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = item.status.ok ? "badge" : "badge is-plain";
    badge.textContent = item.status.label;
    if (item.status.detail) badge.title = item.status.detail;
    status.appendChild(badge);
    [item.user.name, item.user.email, String(item.quotes.length), topBudget(item.quotes) || "Sin cotizar"]
      .forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });
    row.appendChild(status);
    row.appendChild(detailCell(() => openClientDetail(item), `Ver solicitudes de ${item.user.name}`));
    row.addEventListener("click", () => openClientDetail(item));
    clientRows.appendChild(row);
  });
  document.querySelector("#clients-empty").hidden = clients.length > 0;
  clientRows.closest(".table-wrap").hidden = clients.length === 0;

  const quoteRows = document.querySelector("#quote-rows");
  quoteRows.replaceChildren();
  leads.slice().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).forEach((lead) => {
    const row = document.createElement("tr");
    row.className = "is-openable";
    [lead.id, formatWhen(lead.createdAt), lead.accountName || lead.name, lead.phone, lead.interest, lead.level || "—", lead.budget]
      .forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value || "";
        row.appendChild(cell);
      });
    row.appendChild(detailCell(() => openQuoteDetail(lead), `Ver solicitud ${lead.id}`));
    row.addEventListener("click", () => openQuoteDetail(lead));
    quoteRows.appendChild(row);
  });
  document.querySelector("#quotes-empty").hidden = leads.length > 0;
  quoteRows.closest(".table-wrap").hidden = leads.length === 0;

  const promoRows = document.querySelector("#promo-rows");
  promoRows.replaceChildren();
  leads.slice().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).forEach((lead) => {
    const row = document.createElement("tr");
    row.className = "is-openable";
    [lead.accountName || lead.name, lead.userEmail || "—", lead.id, formatWhen(lead.createdAt), lead.level || lead.interest || "—"]
      .forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value || "";
        row.appendChild(cell);
      });
    const status = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = lead.promoConsent ? "badge" : "badge is-plain";
    badge.textContent = lead.promoConsent ? "Pidió promociones" : "No pidió";
    status.appendChild(badge);
    row.appendChild(status);
    row.appendChild(detailCell(() => openQuoteDetail(lead), `Ver solicitud ${lead.id}`));
    row.addEventListener("click", () => openQuoteDetail(lead));
    promoRows.appendChild(row);
  });
  document.querySelector("#promos-empty").hidden = leads.length > 0;
  promoRows.closest(".table-wrap").hidden = leads.length === 0;
}

function detailCell(open, label) {
  const cell = document.createElement("td");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "row-open";
  button.textContent = "Ver";
  button.setAttribute("aria-label", label);
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    open();
  });
  cell.appendChild(button);
  return cell;
}

function openQuoteDetail(lead) {
  const user = (loadUsers() || []).find((item) => item.id === lead.userId) || null;
  showDetail(lead.accountName || lead.name, lead.id, [quoteCard(lead, user)]);
}

function openClientDetail(item) {
  const quotes = item.quotes.slice().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const cards = quotes.length
    ? quotes.map((lead) => quoteCard(lead, item.user))
    : [emptyClientCard(item)];
  showDetail(item.user.name, item.user.email, cards);
}

function showDetail(title, lead, cards) {
  const dialog = document.querySelector("#quote-detail");
  document.querySelector("#detail-title").textContent = title;
  document.querySelector("#detail-lead").textContent = lead;
  const body = document.querySelector("#detail-body");
  body.replaceChildren(...cards);
  if (!dialog.open) dialog.showModal();
}

function quoteCard(lead, user) {
  const card = document.createElement("article");
  card.className = "detail-card";
  const list = document.createElement("dl");
  list.className = "detail-list";
  const fields = [
    ["Referencia", lead.id],
    ["Fecha", formatWhen(lead.createdAt)],
    ["Cliente", lead.accountName || lead.name],
    ["Correo", lead.userEmail || (user && user.email) || ""],
    ["Teléfono", lead.phone],
    ["Interés", lead.interest],
    ["Producto", lead.level || "No indicó un producto"],
    ["Presupuesto", lead.budget],
    ["Promociones", lead.promoConsent ? "Sí, quiere recibir promociones" : "No"]
  ];
  fields.forEach(([label, value]) => {
    const term = document.createElement("dt");
    term.textContent = label;
    const desc = document.createElement("dd");
    desc.textContent = value || "—";
    list.append(term, desc);
  });
  const commentTerm = document.createElement("dt");
  commentTerm.textContent = "Comentarios";
  const comment = document.createElement("dd");
  comment.className = "detail-comment";
  comment.textContent = (lead.comment || "").trim() || "No dejó comentarios.";
  list.append(commentTerm, comment);
  card.appendChild(list);
  return card;
}

function emptyClientCard(item) {
  const card = document.createElement("article");
  card.className = "detail-card";
  const list = document.createElement("dl");
  list.className = "detail-list";
  [["Correo", item.user.email], ["Estado", "Sin cotizar"]].forEach(([label, value]) => {
    const term = document.createElement("dt");
    term.textContent = label;
    const desc = document.createElement("dd");
    desc.textContent = value;
    list.append(term, desc);
  });
  const note = document.createElement("dd");
  note.className = "detail-comment";
  note.textContent = "Esta cuenta todavía no envía una cotización.";
  list.appendChild(note);
  card.appendChild(list);
  return card;
}

function preferenceOf(quotes) {
  const rule = loadPreference();
  const byCount = rule.useQuotes && quotes.length >= rule.minQuotes;
  const byBudget = rule.useBudget && quotes.some((quote) => rule.budgets.includes(quote.budget));
  if (byCount && byBudget) return { ok: true, label: "Preferencial", detail: "Cantidad de cotizaciones y presupuesto" };
  if (byCount) return { ok: true, label: "Preferencial", detail: `${rule.minQuotes} o más cotizaciones` };
  if (byBudget) return { ok: true, label: "Preferencial", detail: "Presupuesto dentro del rango configurado" };
  if (!quotes.length) return { ok: false, label: "Sin cotizar", detail: "" };
  return { ok: false, label: "En seguimiento", detail: "Todavía no aplica" };
}

function topBudget(quotes) {
  return quotes.reduce((best, quote) => {
    return (BUDGET_RANK[quote.budget] || 0) >= (BUDGET_RANK[best] || 0) ? quote.budget : best;
  }, "");
}

function renderPies(container, rows) {
  container.replaceChildren();
  const drawn = rows.filter((row) => row.value > 0);
  if (!drawn.length) {
    const empty = document.createElement("p");
    empty.className = "fine";
    empty.textContent = "Sin registros todavía.";
    container.appendChild(empty);
    return;
  }

  const total = drawn.reduce((sum, row) => sum + row.value, 0);
  let cursor = -Math.PI / 2;
  const slices = drawn.map((row, index) => {
    const sweep = (row.value / total) * Math.PI * 2;
    const slice = {
      label: row.label,
      value: row.value,
      color: CHART_COLORS[index % CHART_COLORS.length],
      start: cursor,
      end: cursor + sweep
    };
    cursor += sweep;
    return slice;
  });

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 220 168");
  svg.setAttribute("class", "pie3d");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", slices.map((slice) => `${slice.label} ${slice.value}`).join(", "));

  const cx = 110;
  const cy = 64;
  const rx = 78;
  const ry = 46;
  const depth = 16;
  const hole = 0.56;

  const shadow = svgEl("ellipse");
  shadow.setAttribute("cx", cx);
  shadow.setAttribute("cy", cy + depth + 14);
  shadow.setAttribute("rx", rx * 0.9);
  shadow.setAttribute("ry", ry * 0.48);
  shadow.setAttribute("fill", "rgba(0,0,0,.32)");
  svg.appendChild(shadow);

  slices.forEach((slice) => svg.appendChild(pieWall(slice, cx, cy, rx, ry, depth, hole)));
  slices.forEach((slice) => svg.appendChild(pieTop(slice, cx, cy, rx, ry, hole)));

  const legend = document.createElement("ul");
  legend.className = "pie-legend";
  const colorOf = new Map(slices.map((slice) => [slice.label, slice.color]));
  rows.forEach((row) => {
    const item = document.createElement("li");
    const swatch = document.createElement("span");
    swatch.className = "pie-swatch";
    swatch.style.background = colorOf.get(row.label) || "rgba(246,244,251,.28)";
    const name = document.createElement("span");
    name.textContent = row.label;
    const count = document.createElement("span");
    count.className = "pie-count";
    const percent = total ? Math.round((row.value / total) * 100) : 0;
    count.textContent = row.value ? `${row.value} · ${percent}%` : "0";
    item.append(swatch, name, count);
    legend.appendChild(item);
  });

  container.append(svg, legend);
}

function piePoint(cx, cy, rx, ry, angle) {
  return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)];
}

function pieWall(slice, cx, cy, rx, ry, depth, hole) {
  const sweep = slice.end - slice.start;
  const side = shade(slice.color, 0.62);
  const path = svgEl("path");
  path.setAttribute("fill", side);
  if (sweep >= Math.PI * 2 - 0.01) {
    path.setAttribute("fill-rule", "evenodd");
    path.setAttribute("d", pieRing(cx, cy + depth, rx, ry, rx * hole, ry * hole));
    return path;
  }
  const [x0, y0] = piePoint(cx, cy, rx, ry, slice.start);
  const [x1, y1] = piePoint(cx, cy, rx, ry, slice.end);
  const large = sweep > Math.PI ? 1 : 0;
  path.setAttribute("d", `M ${x0} ${y0} A ${rx} ${ry} 0 ${large} 1 ${x1} ${y1} L ${x1} ${y1 + depth} A ${rx} ${ry} 0 ${large} 0 ${x0} ${y0 + depth} Z`);
  return path;
}

function pieTop(slice, cx, cy, rx, ry, hole) {
  const sweep = slice.end - slice.start;
  const path = svgEl("path");
  path.setAttribute("fill", slice.color);
  path.setAttribute("stroke", "rgba(255,255,255,.18)");
  path.setAttribute("stroke-width", "0.6");
  if (sweep >= Math.PI * 2 - 0.01) {
    path.setAttribute("fill-rule", "evenodd");
    path.setAttribute("d", pieRing(cx, cy, rx, ry, rx * hole, ry * hole));
    return path;
  }
  const irx = rx * hole;
  const iry = ry * hole;
  const [ox0, oy0] = piePoint(cx, cy, rx, ry, slice.start);
  const [ox1, oy1] = piePoint(cx, cy, rx, ry, slice.end);
  const [ix0, iy0] = piePoint(cx, cy, irx, iry, slice.start);
  const [ix1, iy1] = piePoint(cx, cy, irx, iry, slice.end);
  const large = sweep > Math.PI ? 1 : 0;
  path.setAttribute("d", `M ${ox0} ${oy0} A ${rx} ${ry} 0 ${large} 1 ${ox1} ${oy1} L ${ix1} ${iy1} A ${irx} ${iry} 0 ${large} 0 ${ix0} ${iy0} Z`);
  return path;
}

function pieRing(cx, cy, rx, ry, irx, iry) {
  return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy} M ${cx - irx} ${cy} A ${irx} ${iry} 0 1 0 ${cx + irx} ${cy} A ${irx} ${iry} 0 1 0 ${cx - irx} ${cy}`;
}

function svgEl(name) {
  return document.createElementNS("http://www.w3.org/2000/svg", name);
}

function shade(hex, amount) {
  const value = parseInt(hex.slice(1), 16);
  const channel = (shift) => Math.round(((value >> shift) & 255) * amount);
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

function formatWhen(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es-SV", { dateStyle: "short", timeStyle: "short" });
}

function track(name, extra) {
  window.dataLayer = window.dataLayer || [];
  const payload = { event: name };
  if (extra && extra.interest) payload.interest = extra.interest;
  if (extra && extra.level) payload.level = extra.level;
  if (extra && extra.field) payload.field = extra.field;
  window.dataLayer.push(payload);
}

setupAccounts();
