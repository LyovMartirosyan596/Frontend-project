(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const Lang = window.NexusLang;
  const tr = (key, fallback = "") => Lang ? Lang.t(key, fallback) : fallback;
  const money = (value) => `${Number(value || 0).toLocaleString("en-US")} AMD`;
  // Local placeholder (no internet needed) shown when a product photo is missing
  const FALLBACK_IMAGE = "images/placeholders/product-missing.svg";
  const IMAGE_CATEGORY_DIR = {PC:"computers",CPU:"cpu",GPU:"gpu",MB:"motherboard",RAM:"ram",SSD:"ssd",PSU:"psu",CASE:"case",COOLER:"cooler",MONITOR:"peripherals",KEYBOARD:"peripherals",MOUSE:"peripherals",HEADSET:"peripherals",MIC:"peripherals",CHAIR:"peripherals",STREAMING:"peripherals"};
  const imageFor = (product, index = 0) => {
    const sources = Array.isArray(product?.images) && product.images.length ? product.images : [product?.image];
    const source = sources[index] || sources[0];
    if (!source) {
      // No image set: use the convention images/products/<category folder>/<product id>.jpg
      const dir = IMAGE_CATEGORY_DIR[product?.category];
      return dir && product?.id != null ? `images/products/${dir}/${product.id}.jpg` : FALLBACK_IMAGE;
    }
    if (/^(https?:|data:|blob:)/i.test(String(source))) return String(source);
    const clean = String(source).replace(/^\.\//, "");
    if (clean.startsWith("images/products/") || clean.startsWith("images/placeholders/") || clean.startsWith("images/banners/") || clean.startsWith("images/games/")) return clean;
    const file = clean.split("/").pop();
    return file && IMAGE_CATEGORY_DIR[product?.category] ? `images/products/${IMAGE_CATEGORY_DIR[product.category]}/${file}` : FALLBACK_IMAGE;
  };
  const imageList = product => {
    const sources = Array.isArray(product?.images) && product.images.length ? product.images : [product?.image];
    return sources.filter(Boolean).map((_, index) => imageFor(product, index));
  };
  // If a local product photo fails to load, try the other common extensions before the placeholder.
  const IMAGE_EXTS = ["jpg", "png", "webp", "jpeg", "svg"];
  window.imgFail = (img) => {
    const match = (img.getAttribute("src") || "").match(/^(images\/products\/.+)\.(jpe?g|png|webp)$/i);
    if (match) {
      const tried = (img.dataset.tried || "").split(",").filter(Boolean);
      tried.push(match[2].toLowerCase());
      const next = IMAGE_EXTS.find(ext => !tried.includes(ext));
      if (next) { img.dataset.tried = tried.join(","); img.src = `${match[1]}.${next}`; return; }
    }
    // Game covers: try a real .jpg/.png/.webp first, then the illustrated .svg.
    const game = (img.getAttribute("src") || "").match(/^(images\/games\/[^/.]+)\.(jpe?g|png|webp)$/i);
    if (game) {
      const tried = (img.dataset.tried || "").split(",").filter(Boolean); tried.push(game[2].toLowerCase());
      const next = ["jpg", "png", "webp", "jpeg"].find(ext => !tried.includes(ext));
      img.dataset.tried = tried.join(","); img.src = next ? `${game[1]}.${next}` : `${game[1]}.svg`; return;
    }
    // Next try the category's illustrated default, then the generic placeholder.
    const dir = (img.getAttribute("src") || "").match(/^images\/products\/([^/]+)\//);
    if (dir && !img.dataset.catDefault) { img.dataset.catDefault = "1"; img.src = `images/products/${dir[1]}/default.svg`; return; }
    img.onerror = null; if (img.id === "hero-img") img.classList.add("is-fallback"); img.src = FALLBACK_IMAGE;
  };
  const categoryNames = {PC:"Gaming PC",CPU:"CPU",GPU:"GPU",RAM:"RAM",SSD:"SSD",MB:"Motherboard",MONITOR:"Monitor",KEYBOARD:"Keyboard",MOUSE:"Mouse",HEADSET:"Headset",MIC:"Microphone",COOLER:"Cooling",PSU:"Power Supply",CASE:"Case",CHAIR:"Gaming Chair",STREAMING:"Streaming"};
  const categoryTranslations = {hy:{PC:"Gaming PC",CPU:"CPU",GPU:"GPU",RAM:"RAM",SSD:"SSD",MB:"Մայրական սալիկ",MONITOR:"Մոնիտոր",KEYBOARD:"Ստեղնաշար",MOUSE:"Մկնիկ",HEADSET:"Ականջակալ",MIC:"Միկրոֆոն",COOLER:"Սառեցում",PSU:"Սնուցման բլոկ",CASE:"Պատյան",CHAIR:"Gaming աթոռ",STREAMING:"Streaming"},en:categoryNames,ru:{PC:"Игровой ПК",CPU:"Процессор",GPU:"Видеокарта",RAM:"Оперативная память",SSD:"SSD",MB:"Материнская плата",MONITOR:"Монитор",KEYBOARD:"Клавиатура",MOUSE:"Мышь",HEADSET:"Гарнитура",MIC:"Микрофон",COOLER:"Охлаждение",PSU:"Блок питания",CASE:"Корпус",CHAIR:"Игровое кресло",STREAMING:"Стриминг"}};
  const categoryName = (category) => categoryTranslations[Lang?.getLanguage?.() || "hy"]?.[category] || categoryNames[category] || category || "OTHER";
  const localizedDescription = (product) => { if ((Lang?.getLanguage?.() || "hy") === "hy") return product.description || "Nexus Gaming սարքավորում։"; const label = categoryName(product.category); return (Lang?.getLanguage?.() === "ru" ? `${label} для игрового компьютера Nexus Gaming.` : `${label} for your Nexus Gaming setup.`); };
  const readJSON = (key, fallback) => { try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; } catch { return fallback; } };
  const validProduct = (p) => p && Number.isFinite(Number(p.id)) && String(p.name || "").trim() && String(p.category || "").trim() && Number.isFinite(Number(p.price)) && Number(p.price) > 0;
  const normalizeProducts = (items) => {
    if (!Array.isArray(items)) return [];
    const ids = new Set();
    return items.filter(validProduct).map(p => ({ ...p, id: Number(p.id), price: Number(p.price), name: String(p.name).trim(), category: String(p.category).trim() })).filter(p => !ids.has(p.id) && ids.add(p.id));
  };
  // Older local data may contain the catalog's former double-encoded text.
  // Prefer the canonical catalog value for the same product while retaining
  // user-managed fields such as price, specs, and custom images.
  const isMojibake = (value) => /(?:Р\s|Р[ Â]|Х[А-Яа-я]|вЂ|�)/u.test(String(value || ""));
  const migrateCachedProducts = (items, canonical) => items.map(item => {
    const source = canonical.find(product => Number(product.id) === Number(item.id));
    if (!source) return item;
    return {
      ...item,
      name: isMojibake(item.name) ? source.name : item.name,
      description: isMojibake(item.description) ? source.description : item.description,
      image: isMojibake(item.image) ? source.image : item.image
    };
  });
  const normalizeCart = (items) => {
    if (!Array.isArray(items)) return [];
    return items.filter(item => item && Number.isFinite(Number(item.id)) && String(item.name || "").trim() && Number.isFinite(Number(item.price)) && Number(item.price) >= 0).map(item => ({ ...item, id: Number(item.id), price: Number(item.price), image: imageFor(item), quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)) }));
  };
  // Products saved in the browser are used only if they match the current product version.
  const initialProducts = normalizeProducts(window.initialProducts || []);
  const PRODUCTS_VERSION = String(window.productsVersion || 1);
  const savedProducts = normalizeProducts(readJSON("nexus_custom_products", null));
  const storedProductsVersion = localStorage.getItem("nexus_products_version");
  const REMOVED_PRODUCT_IDS = [22]; // deleted from the catalog; also purge from browsers' saved copy
  let products = (savedProducts.length ? migrateCachedProducts(savedProducts, initialProducts) : initialProducts).filter(product => !REMOVED_PRODUCT_IDS.includes(Number(product.id)));
  let cart = normalizeCart(readJSON("nexus_cart", []));
  cart = cart.map(item => {
    const source = initialProducts.find(product => Number(product.id) === Number(item.id));
    return source && isMojibake(item.name) ? { ...item, name: source.name, description: source.description } : item;
  });
  let toastTimer;
  cart = cart.filter(item => !REMOVED_PRODUCT_IDS.includes(Number(item.id)));
  const saveProducts = () => { localStorage.setItem("nexus_custom_products", JSON.stringify(products)); localStorage.setItem("nexus_products_version", PRODUCTS_VERSION); };
  const saveCart = () => localStorage.setItem("nexus_cart", JSON.stringify(cart));
  if (storedProductsVersion !== PRODUCTS_VERSION || savedProducts.length) saveProducts();
  const safe = (value) => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const productSpecs = (product) => product?.specs && typeof product.specs === "object" && !Array.isArray(product.specs) ? product.specs : (window.productSpecs?.[product?.id] || {});
  const specText = (product) => {
    const specs = productSpecs(product);
    const values = [["socket", specs.socket], ["ramType", specs.ramType], ["perf", specs.perf ? `Score ${specs.perf}` : ""], ["capacityGB", specs.capacityGB ? `${specs.capacityGB}GB` : ""], ["wattageW", specs.wattageW ? `${specs.wattageW}W` : ""]].filter(([, value]) => value);
    return values.slice(0, 3).map(([, value]) => `<span>${safe(value)}</span>`).join("");
  };
  const showToast = (message) => { const toast=$("#toast"); toast.textContent=message; toast.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>toast.classList.remove("show"),2300); };

  function renderCategories() {
    const select=$("#category-filter"), current=select.value;
    const categories=[...new Set(products.map(p=>p.category).filter(Boolean))].sort();
    const languageOption=tr("all_categories");
    select.innerHTML=`<option value="all">${safe(languageOption)}</option>`+categories.map(c=>`<option value="${safe(c)}">${safe(categoryNames[c]||c)}</option>`).join("");
    if(categories.includes(current)) select.value=current;
  }
  function renderCatalog() {
    const query=$("#search-input").value.trim().toLowerCase(), category=$("#category-filter").value, sort=$("#sort-filter").value;
    let list=products.filter(p=>(!window.navGroup||window.navGroup.includes(p.category))&&(category==="all"||p.category===category)&&[p.name,p.category,p.description].join(" ").toLowerCase().includes(query));
    if(!window.navGroup&&category==="all"&&!query&&sort==="featured")list=list.slice(0,12);
    if(sort==="low") list.sort((a,b)=>a.price-b.price);
    if(sort==="high") list.sort((a,b)=>b.price-a.price);
    if(sort==="name") list.sort((a,b)=>a.name.localeCompare(b.name));
    $("#result-count").textContent=list.length;
    $("#product-grid").innerHTML=list.map(p=>`
      <article class="product-card">
        <div class="product-image"><img src="${safe(imageFor(p))}" alt="${safe(p.name)}" loading="lazy" onerror="imgFail(this)">${imageList(p).length > 1 ? `<div class="image-gallery" role="list">${imageList(p).map((src, index) => `<button type="button" data-gallery-image="${safe(src)}" aria-label="Image ${index + 1}"><img src="${safe(src)}" alt="" loading="lazy" onerror="imgFail(this)"></button>`).join("")}</div>` : ""}<span class="category-pill">${safe(categoryNames[p.category]||p.category||"OTHER")}</span></div>
        <div class="product-info"><h3>${safe(p.name)}</h3><p>${safe(p.description||"Gaming սարքավորում՝ Nexus Gaming կատալոգից։")}</p><div class="product-specs">${specText(p)}</div>
          <div class="product-bottom"><div class="price">${money(p.price)}</div><button class="add-btn" data-add="${Number(p.id)}"><i class="fa-solid fa-plus"></i> ${safe(tr("add"))}</button></div>
        </div>
      </article>`).join("");
    $("#empty-state").classList.toggle("hidden",list.length!==0);
    $("#product-grid").classList.toggle("hidden",list.length===0);
  }
  function addToCart(id) {
    const product=products.find(p=>Number(p.id)===Number(id)); if(!product)return;
    const existing=cart.find(item=>Number(item.id)===Number(id));
    if(existing) existing.quantity=(existing.quantity||1)+1; else cart.push({...product,quantity:1});
    saveCart(); renderCart(); showToast(tr("add_success"));
  }
  function updateQuantity(id, delta) {
    const item = cart.find(entry => Number(entry.id) === Number(id));
    if (!item) return;
    item.quantity = Math.max(0, (item.quantity || 1) + delta);
    if (!item.quantity) cart = cart.filter(entry => Number(entry.id) !== Number(id));
    saveCart(); renderCart();
  }
  function removeFromCart(id) { cart=cart.filter(item=>Number(item.id)!==Number(id)); saveCart(); renderCart(); }
  function renderCart() {
    const count=cart.reduce((sum,item)=>sum+(item.quantity||1),0), total=cart.reduce((sum,item)=>sum+Number(item.price)*(item.quantity||1),0);
    $("#cart-count").textContent=count; $("#drawer-count").textContent=`(${count})`; $("#cart-total").textContent=money(total);
    $("#cart-items").innerHTML=cart.length?cart.map(item=>`<div class="cart-item"><img src="${safe(item.image||FALLBACK_IMAGE)}" alt="" onerror="imgFail(this)"><div><h4>${safe(item.name)}</h4><small>${item.quantity||1} × ${money(item.price)}</small><div class="cart-qty"><button type="button" data-quantity="${Number(item.id)}" data-delta="-1" aria-label="Decrease quantity">−</button><span>${item.quantity||1}</span><button type="button" data-quantity="${Number(item.id)}" data-delta="1" aria-label="Increase quantity">+</button></div></div><button class="remove-item" data-remove="${Number(item.id)}" aria-label="${safe(tr("remove"))}"><i class="fa-solid fa-trash"></i></button></div>`).join(""):'<div class="cart-empty"><i class="fa-solid fa-bag-shopping"></i><p>${safe(tr("empty_cart"))}</p></div>';
  }
  function openCart(open=true){$("#cart-drawer").classList.toggle("open",open);$("#scrim").classList.toggle("show",open);}
  function showModal(which){$("#modal-backdrop").classList.add("show");["admin-modal","checkout-modal","success-modal"].forEach(id=>$("#"+id).classList.toggle("hidden",id!==which));}
  function closeModal(){ $("#modal-backdrop").classList.remove("show"); }
  function switchView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===name+"-view"));document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$(".main-nav").classList.remove("open");window.scrollTo({top:0,behavior:"smooth"});}

  const routeGroups={computers:["PC"],components:["CPU","GPU","RAM","SSD","MB","PSU","CASE","COOLER"],peripherals:["MONITOR","KEYBOARD","MOUSE","HEADSET","MIC"],accessories:["CHAIR","STREAMING"]};
  const routeLabels={home:"Գլխավոր",computers:"Համակարգիչներ",components:"Բաղադրիչներ",peripherals:"Պերիֆերիա",accessories:"Աքսեսուարներ"};
  const componentRoutes={cpu:"CPU",gpu:"GPU",motherboard:"MB",ram:"RAM",ssd:"SSD",psu:"PSU",case:"CASE",cooler:"COOLER"};
  const getRoute=()=>{const parts=location.hash.replace(/^#/ ,"").split("/").filter(Boolean);return {name:parts[0]||"home",sub:parts[1]||""};};
  const specsFor=(p)=>productSpecs(p);
  const brandValue=(p)=>p.brand||specsFor(p).brand||((p.name||"").match(/^(AMD|Intel|NVIDIA|MSI|Gigabyte|Kingston|Corsair|ASUS|Razer|Logitech|HyperX|NZXT|Deep[Cc]ool|Samsung|Crucial|WD_BLACK|SteelSeries|Shure|Beyerdynamic)/i)||[])[1]||"";
  function categoryProducts(route){
    const group=routeGroups[route.name]||[]; const chosen=componentRoutes[route.sub];
    return products.filter(p=>(chosen?p.category===chosen:group.includes(p.category)));
  }
  function filterOptions(list,key){return [...new Set(list.map(p=>key==="brand"?brandValue(p):specsFor(p)[key]).filter(v=>v!==undefined&&v!==null&&v!=="").flatMap(v=>Array.isArray(v)?v:[v]))].sort((a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true}));}
  function productMarkup(list){return list.map(p=>`<article class="product-card"><div class="product-image"><img src="${safe(imageFor(p))}" alt="${safe(p.name)}" loading="lazy" onerror="imgFail(this)">${imageList(p).length > 1 ? `<div class="image-gallery" role="list">${imageList(p).map((src, index) => `<button type="button" data-gallery-image="${safe(src)}" aria-label="Image ${index + 1}"><img src="${safe(src)}" alt="" loading="lazy" onerror="imgFail(this)"></button>`).join("")}</div>` : ""}<span class="category-pill">${safe(categoryNames[p.category]||p.category||"OTHER")}</span></div><div class="product-info"><h3>${safe(p.name)}</h3><p>${safe(p.description||"Nexus Gaming hardware")}</p><div class="product-specs">${specText(p)}</div><div class="product-bottom"><div class="price">${money(p.price)}</div><button class="add-btn" data-add="${Number(p.id)}"><i class="fa-solid fa-plus"></i> Add</button></div></div></article>`).join("");}
  function renderCategoryResults(){
    const route=getRoute(), base=categoryProducts(route), query=$("#category-search")?.value.trim().toLowerCase()||"", sort=$("#category-sort")?.value||"featured", min=Number($("#price-min")?.value)||0, max=Number($("#price-max")?.value)||Infinity, brand=$("#brand-filter")?.value||"all";
    const filters=[...document.querySelectorAll("[data-spec-filter]")].reduce((o,e)=>(o[e.dataset.specFilter]=e.value,o),{});
    let list=base.filter(p=>{const s=specsFor(p);return p.price>=min&&p.price<=max&&(brand==="all"||brandValue(p)===brand)&&[p.name,p.category,p.description].join(" ").toLowerCase().includes(query)&&Object.entries(filters).every(([k,v])=>v==="all"||String(s[k])===v||Array.isArray(s[k])&&s[k].includes(v));});
    if(sort==="low")list.sort((a,b)=>a.price-b.price);if(sort==="high")list.sort((a,b)=>b.price-a.price);if(sort==="name")list.sort((a,b)=>a.name.localeCompare(b.name));
    $("#category-count").textContent=list.length;$("#category-grid").innerHTML=productMarkup(list);$("#category-empty").classList.toggle("hidden",list.length>0);$("#category-grid").classList.toggle("hidden",!list.length);
  }
  function renderCategoryPage(){
    const route=getRoute(), group=routeGroups[route.name]||[], chosen=componentRoutes[route.sub], list=categoryProducts(route), label=chosen?categoryName(chosen):(routeLabels[route.name]||"Catalog"), routeLabel=tr(route.name==="computers"?"nav_computers":route.name==="components"?"nav_components":route.name==="peripherals"?"nav_peripherals":route.name==="accessories"?"nav_accessories":"home",routeLabels[route.name]||"Catalog");
    const keys=chosen?({CPU:["socket"],GPU:["memoryGB"],RAM:["ramType","capacityGB"],MB:["socket","ramType","formFactor"],PSU:["wattageW"]}[chosen]||[]):[];
    const brands=filterOptions(list,"brand");
    $("#category-view").innerHTML=`<div class="category-banner"><div class="breadcrumbs"><a href="#home">Home</a><span>›</span><a href="#${route.name}">${routeLabels[route.name]||"Catalog"}</a>${chosen?`<span>›</span><b>${safe(label)}</b>`:""}</div><div class="eyebrow">NEXUS GAMING CATALOG</div><h1>${safe(label)}</h1><p>Browse verified gaming hardware and choose the right upgrade for your setup.</p></div><div class="category-layout"><aside class="category-sidebar"><div class="sidebar-head"><b>Filters</b><button id="clear-category-filters" type="button">Clear</button></div><label>Price minimum<input id="price-min" type="number" min="0" placeholder="0"></label><label>Price maximum<input id="price-max" type="number" min="0" placeholder="No limit"></label>${brands.length?`<label>Brand<select id="brand-filter"><option value="all">All brands</option>${brands.map(v=>`<option value="${safe(v)}">${safe(v)}</option>`).join("")}</select></label>`:""}${keys.map(k=>{const values=filterOptions(list,k);return values.length?`<label>${safe(k.replace(/([A-Z])/g," $1"))}<select data-spec-filter="${safe(k)}"><option value="all">All</option>${values.map(v=>`<option value="${safe(v)}">${safe(v)}</option>`).join("")}</select></label>`:""}).join("")}</aside><section class="category-results"><div class="catalog-tools"><label class="search-box"><i class="fa-solid fa-magnifying-glass"></i><input id="category-search" type="search" placeholder="Search products..." aria-label="Search products"></label><select id="category-sort" aria-label="Sort products"><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name</option></select><div class="category-count"><b id="category-count">${list.length}</b> products</div></div><div id="category-grid" class="product-grid"></div><div id="category-empty" class="empty-state hidden"><i class="fa-solid fa-box-open"></i><h3>No products found</h3><p>Try clearing the filters or choosing another category.</p></div></section></div>`;
    renderCategoryResults();
    $("#category-view").querySelectorAll("input,select").forEach(e=>e.addEventListener("input",renderCategoryResults));$("#category-view").querySelectorAll("select").forEach(e=>e.addEventListener("change",renderCategoryResults));$("#clear-category-filters").addEventListener("click",()=>{$("#category-view").querySelectorAll("input").forEach(e=>e.value="");$("#category-view").querySelectorAll("select").forEach(e=>e.value="all");renderCategoryResults();});
  }
  function applyTranslations(){
    if(!Lang)return;
    document.querySelectorAll("[data-i18n]").forEach(e=>{e.textContent=tr(e.dataset.i18n,e.textContent);});
    document.documentElement.lang=Lang.getLanguage();
    const selector=$("#language-select");if(selector)selector.value=Lang.getLanguage();
    const set=(s,k)=>{const e=$(s);if(e)e.textContent=tr(k);};
    const setAttr=(s,a,k)=>{const e=$(s);if(e)e.setAttribute(a,tr(k));};
    set("#language-label","language");setAttr("#top-search","placeholder","search");setAttr("#top-search","aria-label","search");setAttr("#search-input","placeholder","search");setAttr("#search-input","aria-label","search");
    const navKeys=["nav_shop","nav_computers","nav_components","nav_peripherals","nav_accessories","nav_builder","nav_contact"];document.querySelectorAll(".main-nav .nav-btn span").forEach((e,i)=>{if(navKeys[i])e.textContent=tr(navKeys[i]);});
    set("#cart-open span","cart");setAttr("#cart-open","aria-label","cart");setAttr("#admin-open","aria-label","admin");setAttr("#mobile-menu","aria-label","menu");set(".hero .eyebrow","hero_eyebrow");set(".hero h1","hero_title");set(".hero-copy>p","hero_text");set("#shop-now","hero_cta");set("#build-pc","build_pc");set("#home-categories-title","popular_categories");set("#home-pcs-title","featured_pcs");set("#home-components-title","popular_components");set("#home-smart-title","smart_promo_title");set("#home-smart-text","smart_promo_text");set("#home-smart-link","open_advisor");set("#home-categories-eyebrow","category");set("#home-pcs-eyebrow","featured_label");set("#home-components-eyebrow","upgrade_label");document.querySelectorAll(".home-section-head .text-link").forEach(link=>{const icon=link.querySelector("i");link.textContent=tr("view_all");if(icon)link.append(icon);});set("#catalog .eyebrow","featured");set("#catalog h2","catalog_title");set("#catalog .section-heading p","catalog_text");
    const categorySelect=$("#category-filter");if(categorySelect&&categorySelect.options[0])categorySelect.options[0].textContent=tr("all_categories");const sort=$("#sort-filter");if(sort){[["featured","featured_sort"],["low","low_sort"],["high","high_sort"],["name","name_sort"]].forEach(([v,k])=>{const o=sort.querySelector(`option[value="${v}"]`);if(o)o.textContent=tr(k);});}
    document.querySelectorAll("#product-grid .product-card").forEach(card=>{const id=card.querySelector("[data-add]")?.dataset.add,p=products.find(x=>String(x.id)===String(id));if(!p)return;const pill=card.querySelector(".category-pill"),desc=card.querySelector(".product-info p"),button=card.querySelector("[data-add]");if(pill)pill.textContent=categoryName(p.category);if(desc)desc.textContent=localizedDescription(p);if(button)button.lastChild.textContent=` ${tr("add")}`;});
    const cv=$("#category-view");if(cv&&cv.classList.contains("active")){const e=cv.querySelector(".category-banner .eyebrow");if(e)e.textContent=tr("category_catalog");const p=cv.querySelector(".category-banner p");if(p)p.textContent=tr("browse");const h=cv.querySelector(".sidebar-head b");if(h)h.textContent=tr("filters");const c=cv.querySelector("#clear-category-filters");if(c)c.textContent=tr("clear");const s=cv.querySelector("#category-search");if(s){s.placeholder=tr("search");s.setAttribute("aria-label",tr("search"));}const so=cv.querySelector("#category-sort");if(so){[["featured","featured_sort"],["low","low_sort"],["high","high_sort"],["name","name_sort"]].forEach(([v,k])=>{const o=so.querySelector(`option[value="${v}"]`);if(o)o.textContent=tr(k);});}const bc=cv.querySelectorAll(".breadcrumbs a");if(bc[0])bc[0].textContent=tr("home");if(bc[1]){const r=getRoute();bc[1].textContent=tr(r.name==="computers"?"nav_computers":r.name==="components"?"nav_components":r.name==="peripherals"?"nav_peripherals":"nav_accessories");}const labels=cv.querySelectorAll(".category-sidebar label");if(labels[0])labels[0].childNodes[0].textContent=tr("price_min");if(labels[1])labels[1].childNodes[0].textContent=tr("price_max");if(labels[2]&&labels[2].querySelector("#brand-filter"))labels[2].childNodes[0].textContent=tr("brand");cv.querySelectorAll(".category-sidebar select").forEach(select=>{const first=select.options[0];if(first&&first.value==="all")first.textContent=tr("all");});const count=cv.querySelector(".category-count");if(count)count.lastChild.textContent=` ${tr("products")}`;cv.querySelectorAll(".category-results .product-card").forEach(card=>{const id=card.querySelector("[data-add]")?.dataset.add,p=products.find(x=>String(x.id)===String(id));if(!p)return;card.querySelector(".category-pill").textContent=categoryName(p.category);card.querySelector(".product-info p").textContent=localizedDescription(p);card.querySelector("[data-add]").lastChild.textContent=` ${tr("add")}`;});}
    const drawer=$("#cart-drawer");if(drawer){setAttr("#cart-drawer","aria-label","cart");setAttr("#cart-close","aria-label","close");const h=drawer.querySelector(".drawer-head h2");if(h){const n=$("#drawer-count")?.textContent||"(0)";h.textContent=`${tr("cart")} `;h.append(Object.assign(document.createElement("span"),{id:"drawer-count",textContent:n}));}set(".drawer-head .eyebrow","cart_selection");set(".drawer-foot .total-line span","total");set("#checkout-open","checkout");}
    if(cv&&cv.classList.contains("active")){const labelText=(e,v)=>{const n=[...e.childNodes].find(x=>x.nodeType===3&&x.textContent.trim());if(n)n.textContent=v;};const labels=cv.querySelectorAll(".category-sidebar label");if(labels[0])labelText(labels[0],tr("price_min"));if(labels[1])labelText(labels[1],tr("price_max"));if(labels[2])labelText(labels[2],tr("brand"));}
    const empty=$("#cart-items .cart-empty p");if(empty)empty.textContent=tr("empty_cart");set("#contact-view .page-heading .eyebrow","contact_eyebrow");set("#contact-view .page-heading h1","contact_title");set("#contact-view .page-heading p","contact_text");set("#admin-title","admin_panel");
    const adminFields=["field_name","field_category","field_price","field_image","field_description","field_specs"];document.querySelectorAll("#admin-modal .field-label").forEach((e,i)=>{if(adminFields[i])e.textContent=tr(adminFields[i]);});const checkoutFields=["customer_name","customer_phone","customer_address","payment"];document.querySelectorAll("#checkout-modal .field-label").forEach((e,i)=>{if(checkoutFields[i])e.textContent=tr(checkoutFields[i]);});
  }
  document.addEventListener("nexus:lang",()=>{renderCategories();renderHomeHighlights();if($("#category-view").classList.contains("active"))renderCategoryPage();else renderCatalog();applyTranslations();if(window.NexusBuilder)window.NexusBuilder.refresh();});
  function routeToHash(){document.querySelector("[data-components-menu]")?.classList.remove("is-open");const route=getRoute();const isCategory=routeGroups[route.name]||componentRoutes[route.sub];if(isCategory){switchView("category");renderCategoryPage();}else{switchView(route.name==="builder"?"builder":route.name==="contact"?"contact":"shop");window.navGroup=null;renderCatalog();}document.querySelectorAll(".nav-btn").forEach(b=>{const g=b.dataset.group?.split(",")||[];b.classList.toggle("active",route.name==="home"?b===document.querySelector(".nav-btn"):route.name==="computers"&&g.includes("PC")||route.name==="components"&&g.includes("CPU")||route.name==="peripherals"&&g.includes("MONITOR")||route.name==="builder"&&b.dataset.view==="builder"||route.name==="contact"&&b.dataset.view==="contact")});}
  const componentsNav=document.querySelector('.nav-btn[data-group^="CPU"]');
  let componentsMenu=null;
  if(componentsNav){
    componentsMenu=document.createElement("div");
    componentsMenu.className="components-menu";
    componentsMenu.setAttribute("data-components-menu","");
    componentsNav.replaceWith(componentsMenu);
    componentsMenu.appendChild(componentsNav);
    const menu=document.createElement("div");
    menu.className="nav-dropdown";
    menu.setAttribute("aria-label","Components");
    menu.innerHTML=Object.entries(componentRoutes).map(([slug,cat])=>`<a href="#components/${slug}">${safe(categoryName(cat))}</a>`).join("");
    componentsMenu.appendChild(menu);
    const closeComponentsDropdown=()=>componentsMenu.classList.remove("is-open");
    componentsNav.addEventListener("pointerenter",()=>{if(!window.matchMedia("(max-width: 720px)").matches)componentsMenu.classList.add("is-open");});
    componentsMenu.addEventListener("pointerleave",closeComponentsDropdown);
    componentsNav.addEventListener("click",event=>{event.preventDefault();event.stopImmediatePropagation();if(window.matchMedia("(max-width: 720px)").matches)componentsMenu.classList.toggle("is-open");else componentsMenu.classList.add("is-open");});
    menu.addEventListener("click",event=>{if(event.target.closest("a"))closeComponentsDropdown();});
    document.addEventListener("click",event=>{if(!componentsMenu.contains(event.target))closeComponentsDropdown();});
    document.addEventListener("keydown",event=>{if(event.key==="Escape")closeComponentsDropdown();});
    document.addEventListener("nexus:lang",()=>componentsMenu.querySelectorAll(".nav-dropdown a").forEach(link=>{const slug=link.getAttribute("href").split("/").pop();link.textContent=categoryName(componentRoutes[slug]);}));
  }

  function renderAdminProducts(){
    $("#admin-product-count").textContent=`(${products.length})`;
    $("#admin-product-list").innerHTML=products.map(p=>`<div class="admin-product-row"><span>${safe(p.name)} · ${money(p.price)}</span><div><button data-edit="${Number(p.id)}">Խմբագրել</button><button class="delete" data-delete="${Number(p.id)}">Ջնջել</button></div></div>`).join("");
  }
  function resetProductForm(){ $("#product-form").reset();$("#edit-id").value="";$("#save-product").textContent="Պահպանել ապրանքը";$("#cancel-edit").classList.add("hidden"); }
  function editProduct(id){
    const p=products.find(item=>Number(item.id)===Number(id));if(!p)return;
    $("#edit-id").value=p.id;$("#product-name").value=p.name;$("#product-category").value=p.category;$("#product-price").value=p.price;$("#product-image").value=p.image||"";$("#product-description").value=p.description||"";
    $("#product-specs").value=JSON.stringify(p.specs ?? window.productSpecs?.[p.id] ?? {},null,2);$("#save-product").textContent="Պահպանել փոփոխությունը";$("#cancel-edit").classList.remove("hidden");$("#product-name").focus();
  }
  function submitProduct(e){
    e.preventDefault();
    const id=$("#edit-id").value, name=$("#product-name").value.trim(), price=Number($("#product-price").value), image=$("#product-image").value.trim();
    if(!name||!Number.isFinite(price)||price<=0){showToast("Ստուգիր ապրանքի անունն ու գինը։");return;}
    let specs;
    try { specs=JSON.parse($("#product-specs").value || "{}"); if(!specs || typeof specs!=="object") throw Error(); } catch {showToast("Սխալ JSON տվյալներ։");return;}
    const itemId = id ? Number(id) : Date.now();
    if (!Number.isSafeInteger(itemId) || itemId <= 0 || products.some(p => Number(p.id) === itemId && Number(p.id) !== Number(id))) { showToast("Այս ապրանքի ID-ն արդեն օգտագործվում է։"); return; }
    const item={specs,id:itemId,name,category:$("#product-category").value,price,image:image||FALLBACK_IMAGE,description:$("#product-description").value.trim()};
    if(id){products=products.map(p=>Number(p.id)===Number(id)?item:p);cart=cart.filter(p=>Number(p.id)!==Number(id)&&!p.components?.some(c=>Number(c.id)===Number(id)));saveCart();showToast("Ապրանքը թարմացվեց։");}
    else{products.unshift(item);showToast("Նոր ապրանքը ավելացվեց։");}
    saveProducts();resetProductForm();refreshAll();
  }
  function deleteProduct(id){
    const p=products.find(item=>Number(item.id)===Number(id));if(!p)return;
    if(!confirm(`Ջնջե՞լ «${p.name}» ապրանքը։`))return;
    products=products.filter(item=>Number(item.id)!==Number(id));cart=cart.filter(item=>Number(item.id)!==Number(id)&&!item.components?.some(c=>Number(c.id)===Number(id)));
    saveProducts();saveCart();refreshAll();showToast("Ապրանքը ջնջվեց։");
  }
  function renderHomeHighlights(){
    const categories=[{key:"CPU",route:"#components/cpu",icon:"microchip",match:["CPU"]},{key:"GPU",route:"#components/gpu",icon:"display",match:["GPU"]},{key:"RAM",route:"#components/ram",icon:"memory",match:["RAM"]},{key:"MB",route:"#components/motherboard",icon:"server",match:["MB"]},{key:"SSD",route:"#components/ssd",icon:"hard-drive",match:["SSD"]},{key:"PSU",route:"#components/psu",icon:"bolt",match:["PSU"]},{key:"CASE",route:"#components/case",icon:"box",match:["CASE"]},{key:"PERIPHERALS",route:"#peripherals",icon:"keyboard",match:["MONITOR","KEYBOARD","MOUSE","HEADSET","MIC","STREAMING"]}];
    const categoryGrid=$("#home-category-grid"); if(categoryGrid) categoryGrid.innerHTML=categories.map(c=>{const representative=products.find(p=>c.match.includes(p.category));const label=c.key==="PERIPHERALS"?tr("nav_peripherals"):categoryName(c.key);return `<a class="home-category-card" href="${c.route}"><span class="category-card-image"><img src="${safe(representative?imageFor(representative):FALLBACK_IMAGE)}" alt="${safe(label)}" loading="lazy" onerror="imgFail(this)"></span><span>${safe(label)}</span><i class="fa-solid fa-arrow-up-right-from-square"></i></a>`;}).join("");
    const pcs=products.filter(p=>p.category==="PC").slice(0,4), components=products.filter(p=>["CPU","GPU","RAM","SSD","MB","PSU","CASE","COOLER"].includes(p.category)).slice(0,4);
    [["#home-pc-grid",pcs],["#home-component-grid",components]].forEach(([selector,list])=>{const grid=$(selector);if(!grid)return;grid.innerHTML=productMarkup(list);grid.querySelectorAll(".product-card").forEach((card,index)=>{const p=list[index];const desc=card.querySelector(".product-info p");if(desc)desc.textContent=localizedDescription(p);const pill=card.querySelector(".category-pill");if(pill)pill.textContent=categoryName(p.category);const add=card.querySelector("[data-add]");if(add&&add.lastChild)add.lastChild.textContent=` ${tr("add")}`;});});
  }
  function refreshAll(){renderCategories();renderCatalog();renderHomeHighlights();renderCart();renderAdminProducts();const count=$("#hero-product-count");if(count)count.textContent=products.length;if(window.NexusBuilder)window.NexusBuilder.refresh();showHero(heroIndex);}
  function checkoutSubmit(e){
    e.preventDefault();if(!cart.length){showToast(tr("empty_cart"));return;}
    const order={orderNumber:"NX-"+Date.now().toString().slice(-7),date:new Date().toISOString(),payment:$("#payment-select").value,items:cart,total:cart.reduce((s,p)=>s+Number(p.price)*(p.quantity||1),0)};
    const orders=readJSON("nexus_demo_orders",[]);const safeOrders=Array.isArray(orders)?orders:[];safeOrders.push(order);localStorage.setItem("nexus_demo_orders",JSON.stringify(safeOrders));
    cart=[];saveCart();renderCart();closeModal();$("#success-message").textContent=tr("order_success").replace("{n}",order.orderNumber);showModal("success-modal");$("#checkout-form").reset();
  }

  document.addEventListener("click",e=>{
    if(e.target.closest("#build-pc")){location.hash="#builder";return;}
    const add=e.target.closest("[data-add]");if(add)addToCart(add.dataset.add);
    const quantity=e.target.closest("[data-quantity]");if(quantity)updateQuantity(quantity.dataset.quantity,Number(quantity.dataset.delta));
    const remove=e.target.closest("[data-remove]");if(remove)removeFromCart(remove.dataset.remove);
    const edit=e.target.closest("[data-edit]");if(edit)editProduct(edit.dataset.edit);
    const del=e.target.closest("[data-delete]");if(del)deleteProduct(del.dataset.delete);
    const gallery=e.target.closest("[data-gallery-image]");if(gallery){const image=gallery.closest(".product-image")?.querySelector("img");if(image){delete image.dataset.tried;delete image.dataset.catDefault;image.onerror=()=>imgFail(image);image.src=gallery.dataset.galleryImage;}}
    if(e.target.closest("[data-close-modal]"))closeModal();
  });
  document.querySelectorAll(".nav-btn").forEach(btn=>btn.addEventListener("click",()=>{if(btn===componentsNav)return;const group=btn.dataset.group||"";const hash=btn.dataset.view==="builder"?"#builder":btn.dataset.view==="contact"?"#contact":group==="PC"?"#computers":group.startsWith("CPU")?"#components":group.startsWith("MONITOR")?"#peripherals":"#home";location.hash=hash;}));
  window.addEventListener("hashchange",routeToHash);
  $("#top-search").addEventListener("input",e=>{if(!["shop-view","category-view"].some(id=>$("#"+id).classList.contains("active")))location.hash="#home";if($("#category-view").classList.contains("active")){const input=$("#category-search");if(input){input.value=e.target.value;renderCategoryResults();}}else{window.navGroup=null; $("#category-filter").value="all"; $("#search-input").value=e.target.value; renderCatalog();}});
  document.querySelectorAll(".brand").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();location.hash="#home";}));
  $("#search-input").addEventListener("input",renderCatalog);$("#category-filter").addEventListener("change",renderCatalog);$("#sort-filter").addEventListener("change",renderCatalog);
  $("#shop-now").addEventListener("click",()=>$("#catalog").scrollIntoView({behavior:"smooth"}));
  $("#build-pc")?.addEventListener("click",()=>{location.hash="#builder";});
  $("#cart-open").addEventListener("click",()=>openCart(true));$("#cart-close").addEventListener("click",()=>openCart(false));$("#scrim").addEventListener("click",()=>openCart(false));
  $("#mobile-menu").addEventListener("click",()=>$(".main-nav").classList.toggle("open"));
  $("#admin-open")?.addEventListener("click",()=>{renderAdminProducts();showModal("admin-modal");});
  $("#admin-logout")?.addEventListener("click",closeModal);
  $("#product-form")?.addEventListener("submit",submitProduct);$("#cancel-edit")?.addEventListener("click",resetProductForm);
  $("#checkout-open").addEventListener("click",()=>{if(!cart.length){showToast(tr("empty_cart"));return;}const total=cart.reduce((s,p)=>s+Number(p.price)*(p.quantity||1),0);$("#checkout-summary").innerHTML=`<span>${cart.reduce((s,p)=>s+(p.quantity||1),0)} ${safe(tr("products"))}</span><b>${money(total)}</b>`;openCart(false);showModal("checkout-modal");});
  $("#checkout-form").addEventListener("submit",checkoutSubmit);
  $("#modal-backdrop").addEventListener("click",e=>{if(e.target.id==="modal-backdrop")closeModal();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeModal();openCart(false);}});
  $("#year").textContent=new Date().getFullYear();
  $("#language-select").addEventListener("change",e=>Lang.setLanguage(e.target.value));
  /* ---- Small API used by builder.js ---- */
  window.NexusApp = {
    products: () => products, money, safe, showToast, FALLBACK_IMAGE, imageFor, imageList,
    addBuild(items, title) {
      const fresh=items.map(p=>products.find(x=>Number(x.id)===Number(p.id))).filter(Boolean).map(p=>({...p,specs:p.specs && !Array.isArray(p.specs)?p.specs:window.productSpecs?.[p.id]||{}}));
      if(fresh.length!==items.length || !window.validateBuild(fresh).complete){showToast("Հավաքածուն ամբողջական կամ ստուգված չէ։");return;}
      items=fresh;
      const build = {
        id: Date.now(),
        name: (title || "Custom PC") + " — " + items.map(p => p.name).join(" + "),
        category: "PC",
        price: items.reduce((s, p) => s + Number(p.price), 0),
        image: imageFor(items.find(p => p.category === "GPU") || items[0] || {}),
        quantity: 1,
        components: items.map(p=>({id:p.id,name:p.name,price:p.price})),
        description: "Ընտրված բաղադրիչների նախնական հավաքածու։"
      };
      cart.push(build); saveCart(); renderCart(); openCart(true); showToast("Հավաքածուն ավելացվեց զամբյուղում։");
    }
  };

  /* ---- Admin: download product.js / reset to file ---- */
  $("#export-products")?.addEventListener("click", () => {
    const text = "window.productsVersion = " + Date.now() + ";\nwindow.initialProducts = " + JSON.stringify(products, null, 2) + ";\n";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
    link.download = "product.js";
    document.body.appendChild(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    showToast("products.js ներբեռնվեց։");
  });
  $("#reset-products")?.addEventListener("click", () => {
    if (!confirm("Վերականգնե՞լ ապրանքները products.js ֆայլից։ Այս դիտարկչում պահված փոփոխությունները կջնջվեն։")) return;
    localStorage.removeItem("nexus_custom_products"); localStorage.removeItem("nexus_products_version"); location.reload();
  });

  /* ---- Hero: PC slider + POWER UP panel ---- */
  let heroIndex = 0;
  const heroInfo = $("#hero-info");
  const hero = document.querySelector(".hero");
  if (hero) {
    ["#power-up", "#hero-prev", "#hero-next"].forEach(selector => $(selector)?.remove());
    hero.querySelector(".hero-stats div:nth-child(2)")?.remove();
    const productCount = hero.querySelector(".hero-stats div:first-child b");
    if (productCount) productCount.id = "hero-product-count";
    const shop = $("#shop-now");
    if (shop && !$("#build-pc")) {
      const actions = document.createElement("div");
      actions.className = "hero-actions";
      shop.before(actions);
      actions.append(shop);
      const build = document.createElement("button");
      build.className = "secondary-btn";
      build.id = "build-pc";
      build.type = "button";
      build.innerHTML = `${safe(tr("build_pc"))} <i class="fa-solid fa-screwdriver-wrench"></i>`;
      actions.append(build);
      build.addEventListener("click", () => { location.hash = "#builder"; });
    }
  }
  function showHero(i) {
    const list = products.filter(p => p.category === "PC");
    if (!list.length) { $("#hero-img").src=FALLBACK_IMAGE; $("#hero-info-name").textContent="Ապրանք չկա"; $("#hero-info-desc").textContent=""; $("#hero-info-price").textContent=""; $("#hero-specs").innerHTML=""; delete $("#hero-add").dataset.add; $("#hero-add").disabled=true; return; }
    $("#hero-add").disabled=false; heroIndex = (i + list.length) % list.length;
    const p = list[heroIndex], img = $("#hero-img");
    delete img.dataset.base; delete img.dataset.i; img.onerror = () => imgFail(img);
    img.loading = "eager";
    img.src = imageFor(p);
    $("#hero-info-name").textContent = p.name;
    $("#hero-info-desc").textContent = p.description || "";
    $("#hero-info-price").textContent = money(p.price);
    $("#hero-specs").innerHTML = (Array.isArray(p.specs) ? p.specs : (p.highlights || [])).map(s => `<li><i class="fa-solid fa-check"></i> ${safe(s)}</li>`).join("");
    $("#hero-add").dataset.add = p.id;
  }
  refreshAll();
  routeToHash();
  applyTranslations();
})();
    
