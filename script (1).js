const db = window.supabase.createClient(
  "https://hnuybfcpdotreqadjzwi.supabase.co",
  "sb_publishable_sh-_koelCtRH_M2yJPIIeQ_tQL5el12"
);

const demoProducts = [
  { name: "Samsung Galaxy Phone", price: 8500, category: "Electronics", location: "Brikama", emoji: "📱" },
  { name: "Men's Casual Shirt", price: 650, category: "Fashion", location: "Serrekunda", emoji: "👕" },
  { name: "Fresh Farm Vegetables", price: 250, category: "Food", location: "Brikama", emoji: "🥬" },
  { name: "Living Room Chair", price: 3200, category: "Home", location: "Kanifing", emoji: "🪑" },
  { name: "Car Spare Parts", price: 1200, category: "Vehicles", location: "Lamin", emoji: "🚗" },
  { name: "Beauty Products", price: 500, category: "Beauty", location: "Brikama", emoji: "✨" }
];

let products = [];
let shown = [];
let selectedCategory = "all";

const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const sellForm = document.getElementById("sellForm");
const imageInput = document.getElementById("productImage");

function escapeHTML(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function loadProducts() {
  displayProducts();
  const { data, error } = await db
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    return;
  }
  products = data;
  displayProducts();
}

function displayProducts() {
  if (!productGrid) return;

  const term = searchInput ? searchInput.value.toLowerCase().trim() : "";

  shown = [...products, ...demoProducts].filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(term) ||
      p.location.toLowerCase().includes(term);
    const matchesCategory =
      selectedCategory === "all" ||
      p.category.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  if (shown.length === 0) {
    productGrid.innerHTML = "<p>No products found.</p>";
    return;
  }

  productGrid.innerHTML = shown.map((p, index) => `
    <article class="product-card">
      <div class="product-image">
        ${p.image
          ? `<img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" style="width:100%;height:100%;object-fit:cover;">`
          : p.emoji || "📦"}
      </div>
      <div class="product-info">
        <h3>${escapeHTML(p.name)}</h3>
        <p class="product-price">D${Number(p.price).toLocaleString()}</p>
        <p class="product-location">📍 ${escapeHTML(p.location)}</p>
        <p>${escapeHTML(p.description || "Sample listing")}</p>
        <button class="btn primary" onclick="viewProduct(${index})">View Details</button>
      </div>
    </article>
  `).join("");
}

function viewProduct(index) {
  const p = shown[index];
  if (!p) return;

  const set = (id, text) => document.getElementById(id).textContent = text;
  set("modalProductName", p.name);
  set("modalProductPrice", "D" + Number(p.price).toLocaleString());
  set("modalProductCategory", "Category: " + p.category);
  set("modalProductLocation", "Location: " + p.location);
  set("modalProductDescription", p.description || "Sample listing");

  const imageBox = document.getElementById("modalProductImage");
  if (p.image) {
    const image = document.createElement("img");
    image.src = p.image;
    image.alt = p.name;
    imageBox.replaceChildren(image);
  } else {
    imageBox.textContent = p.emoji || "📦";
  }

  const contact = document.getElementById("modalContactSeller");
  if (p.phone) {
    let phone = p.phone.replace(/\D/g, "").replace(/^00/, "");
    if (phone.length === 7) phone = "220" + phone;
    contact.href = "https://wa.me/" + phone;
    contact.style.display = "inline-block";
  } else {
    contact.style.display = "none";
  }

  document.getElementById("productModal").style.display = "block";
  document.body.style.overflow = "hidden";
}

function closeProductModal() {
  document.getElementById("productModal").style.display = "none";
  document.body.style.overflow = "";
}

if (searchInput) searchInput.addEventListener("input", displayProducts);
if (searchButton) searchButton.addEventListener("click", displayProducts);

document.querySelectorAll("[data-category]").forEach(button => {
  button.addEventListener("click", () => {
    selectedCategory = button.dataset.category;
    displayProducts();
    document.getElementById("products").scrollIntoView({ behavior: "smooth" });
  });
});

if (sellForm) {
  sellForm.addEventListener("submit", async event => {
    event.preventDefault();

    const value = id => document.getElementById(id).value.trim();
    const file = imageInput.files[0];

    if (!file) return alert("Please choose a product photo.");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return alert("Please choose a JPG, PNG or WEBP photo.");
    }
    if (file.size > 500 * 1024) return alert("Your photo must be smaller than 500 KB.");

    const product = {
      name: value("productName"),
      price: Number(value("productPrice")),
      category: value("productCategory"),
      location: value("productLocation"),
      description: value("productDescription"),
      phone: value("sellerPhone")
    };

    if (!product.name || !product.category || !product.location ||
        !product.description || !product.phone || !(product.price > 0)) {
      return alert("Please complete all fields correctly.");
    }

    const button = sellForm.querySelector("[type=submit], button");
    if (button) button.disabled = true;

    try {
      const extension = file.type.split("/")[1];
      const path = Date.now() + "-" + Math.random().toString(36).slice(2) + "." + extension;

      const upload = await db.storage.from("photos").upload(path, file);
      if (upload.error) throw upload.error;

      product.image = db.storage.from("photos").getPublicUrl(path).data.publicUrl;

      const { error } = await db.from("products").insert(product);
      if (error) throw error;

      sellForm.reset();
      alert("Thank you! Your listing will appear after it is approved.");
    } catch (error) {
      console.error(error);
      alert("Could not submit: " + error.message);
    } finally {
      if (button) button.disabled = false;
    }
  });
}

document.getElementById("closeModal").addEventListener("click", closeProductModal);
document.getElementById("productModal").addEventListener("click", event => {
  if (event.target.id === "productModal") closeProductModal();
});

loadProducts();


// Reveal sections while scrolling
if ("IntersectionObserver" in window) {
  const watcher = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("seen");
        watcher.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll(".section-heading, .category-grid, .payment-steps p, .safety-box, .sell-box h2, .selling-tips li")
    .forEach(el => {
      el.classList.add("reveal");
      watcher.observe(el);
    });
}
