/* ============================================================
   builder.js : Smart Advisor + guided PC Builder
   Needs: product.js, specs.js, compability.js, app.js (loaded before it)
   ============================================================ */
(() => {
  "use strict";
  const App = window.NexusApp;
  const root = document.getElementById("builder-root");
  if (!App || !root || typeof window.checkCompatibility !== "function") return;

  const SPECS = window.productSpecs || {};
  const GAMES = window.gameProfiles || [];
  const safe = App.safe, money = App.money;
  const imageTag = p => `<img class="builder-part-image" src="${safe(App.imageFor ? App.imageFor(p) : p.image)}" alt="${safe(p.name)}" loading="lazy" onerror="imgFail(this)">`;
  const PRESETS = [500000, 800000, 1200000, 2000000];

  /* ---------------- Translations (hy / en / ru) ---------------- */
  const T = {
    hy: {
      adv_title: "Ի՞նչ խաղ ես խաղալու", adv_sub: "Ընտրիր խաղը, լուծաչափը և բյուջեդ՝ խորհրդատուն կառաջարկի համատեղելի հավաքածուներ։",
      adv_game: "Խաղ", adv_res: "Լուծաչափ", adv_fps: "Նպատակային FPS", fps60: "60 FPS (սահուն)", fps120: "120+ FPS (մրցակցային)",
      adv_budget: "Բյուջե (AMD)", adv_run: "Գտնել հավաքածուներ",
      adv_note: "Գնահատականները հիմնված են բաղադրիչների հարաբերական հզորության վրա և ճշգրիտ թեստեր չեն։",
      tag_value: "Լավագույն գին", tag_balanced: "Խորհուրդ ենք տալիս", tag_max: "Առավելագույն հզորություն", tag_only: "Լավագույն տարբերակ",
      rate_overkill: "Շատ ավելի հզոր, քան պետք է", rate_excellent: "Գերազանց՝ մեծ պաշարով", rate_smooth: "Սահուն խաղ՝ բարձր կարգավորումներով",
      rate_playable: "Խաղալի է՝ ցածր կարգավորումներով", rate_weak: "Թույլ է այս խաղի համար",
      res_total: "Ընդհանուր", res_left: "Բյուջեից մնում է՝ {n}", res_load: "Բացել կոնստրուկտորում", res_cart: "Ավելացնել զամբյուղ",
      res_none: "Այս բյուջեով հարմար հավաքածու չկա։ Այս խաղի համար ամենաէժան հարմար տարբերակը՝ {n}։",
      res_effort: "Բյուջեդ չի բավարարում լրիվ սահուն խաղի համար։ Ահա լավագույն հնարավոր տարբերակը՝",
      why_gpu: "Վիդեոքարտ՝ պահանջվող հզորության {a}×", why_cpu: "Պրոցեսոր՝ պահանջվող հզորության {a}×", why_ok: "Բոլոր մասերը համատեղելի են",
      man_title: "Կամ հավաքիր ինքդ", man_sub: "Սկսիր վիդեոքարտից, և մենք կօգնենք ընտրել մնացած մասերը։",
      lbl_gpu: "Վիդեոքարտ", lbl_cpu: "Պրոցեսոր", lbl_mb: "Մայրական սալիկ", lbl_ram: "Օպերատիվ հիշողություն", lbl_ssd: "Կուտակիչ",
      lbl_psu: "Սնուցման բլոկ", lbl_case: "Պատյան", lbl_cooler: "Սառեցում (ընտրովի)",
      choose: "Ընտրիր", opt_bad: "անհամատեղելի",
      hint_psu: "Այս վիդեոքարտի համար՝ առնվազն {w}W, միակցիչ՝ {c}", hint_case: "Վիդեոքարտի երկարությունը՝ {l}մմ, պատյանը պետք է տեղավորի",
      hint_cpu: "Պետք է {s} սոկետ", hint_mb: "Պետք է {s} սոկետ", hint_ram: "Պետք է {t} հիշողություն",
      hint_cool_inc: "Պրոցեսորը գալիս է սառեցուցիչով", hint_cool_need: "Խորհուրդ է տրվում՝ {t} սառեցում", cool_air: "օդային", cool_aio: "հեղուկ",
      compat_title: "Համատեղելիություն", compat_empty: "Ընտրիր առնվազն երկու բաղադրիչ՝ համատեղելիությունը ստուգելու համար։",
      compat_ok: "Բոլոր ընտրված մասերը համատեղելի են։", compat_bad: "Կան անհամատեղելի մասեր՝", compat_unk: "Որոշ ստուգումներ հնարավոր չէ կատարել (բացակայում են տվյալներ)։",
      iss_socket: "Պրոցեսորի սոկետը ({a}) չի համապատասխանում մայրական սալիկի սոկետին ({b})։",
      iss_ramtype: "Մայրական սալիկը աջակցում է {a}, իսկ ընտրված RAM-ը {b} է։",
      iss_ramcap: "RAM-ի ծավալը ({a}GB) գերազանցում է մայրական սալիկի սահմանը ({b}GB)։",
      iss_form: "Պատյանը չի աջակցում {a} մայրական սալիկներ։",
      iss_gpulen: "Վիդեոքարտի երկարությունը ({a}մմ) մեծ է պատյանի թույլատրելիից ({b}մմ)։",
      iss_psuw: "Սնուցման բլոկը {a}W է, իսկ վիդեոքարտին խորհուրդ է տրվում առնվազն {b}W։",
      iss_psuconn: "Սնուցման բլոկը կարող է չունենալ պահանջվող {a} միակցիչը։",
      iss_ssd: "Մայրական սալիկը չի աջակցում {a}։",
      iss_unknown: "Բացակայում են տվյալներ՝ {a} և {b}, համատեղելիությունը չի ստուգվում։",
      btn_auto: "Լրացնել / ուղղել ավտոմատ", btn_clear: "Մաքրել", your_build: "Քո հավաքածուն", sum_empty: "Դեռ բաղադրիչներ չկան։",
      total: "Ընդհանուր", add_cart: "Ավելացնել զամբյուղ",
      confirm_bad: "Որոշ բաղադրիչներ անհամատեղելի են։ Այնուամենայնիվ ավելացնե՞լ զամբյուղ։",
      pick_core: "Նախ ընտրիր վիդեոքարտ կամ պրոցեսոր։", custom_pc: "Custom PC"
    },
    en: {
      adv_title: "What will you play?", adv_sub: "Pick a game, resolution and budget, and the advisor will suggest compatible builds.",
      adv_game: "Game", adv_res: "Resolution", adv_fps: "Target FPS", fps60: "60 FPS (smooth)", fps120: "120+ FPS (competitive)",
      adv_budget: "Budget (AMD)", adv_run: "Find my builds",
      adv_note: "Estimates are based on relative component performance, not exact benchmarks.",
      tag_value: "Best value", tag_balanced: "Recommended", tag_max: "Max performance", tag_only: "Best match",
      rate_overkill: "Far more power than needed", rate_excellent: "Excellent, with plenty of headroom", rate_smooth: "Smooth gameplay on High settings",
      rate_playable: "Playable on lower settings", rate_weak: "Too weak for this game",
      res_total: "Total", res_left: "{n} left in budget", res_load: "Open in builder", res_cart: "Add to cart",
      res_none: "No build fits this budget. The cheapest suitable build for this game costs {n}.",
      res_effort: "Your budget isn't enough for fully smooth play. Here is the best possible option:",
      why_gpu: "Graphics card: {a}× the power needed", why_cpu: "Processor: {a}× the power needed", why_ok: "All parts are compatible",
      man_title: "Or build it yourself", man_sub: "Start with the graphics card and we'll help you pick the rest.",
      lbl_gpu: "Graphics card", lbl_cpu: "Processor", lbl_mb: "Motherboard", lbl_ram: "Memory", lbl_ssd: "Storage",
      lbl_psu: "Power supply", lbl_case: "Case", lbl_cooler: "Cooling (optional)",
      choose: "Choose", opt_bad: "incompatible",
      hint_psu: "For this graphics card: at least {w}W, connector: {c}", hint_case: "Graphics card length: {l}mm, the case must fit it",
      hint_cpu: "Needs a {s} socket", hint_mb: "Needs a {s} socket", hint_ram: "Needs {t} memory",
      hint_cool_inc: "The processor comes with a cooler", hint_cool_need: "Recommended: {t} cooling", cool_air: "air", cool_aio: "liquid",
      compat_title: "Compatibility", compat_empty: "Choose at least two parts to check compatibility.",
      compat_ok: "All selected parts are compatible.", compat_bad: "Some parts are not compatible:", compat_unk: "Some checks can't be done (data is missing).",
      iss_socket: "CPU socket ({a}) does not match the motherboard socket ({b}).",
      iss_ramtype: "The motherboard supports {a}, but the selected RAM is {b}.",
      iss_ramcap: "RAM capacity ({a}GB) exceeds the motherboard limit ({b}GB).",
      iss_form: "The case does not support {a} motherboards.",
      iss_gpulen: "Graphics card length ({a}mm) exceeds the case clearance ({b}mm).",
      iss_psuw: "The power supply is {a}W, but the graphics card recommends at least {b}W.",
      iss_psuconn: "The power supply may not have the required {a} connector.",
      iss_ssd: "The motherboard does not list support for {a}.",
      iss_unknown: "Data is missing for {a} and {b}, so compatibility can't be checked.",
      btn_auto: "Auto-complete / fix", btn_clear: "Clear", your_build: "Your build", sum_empty: "No components yet.",
      total: "Total", add_cart: "Add to cart",
      confirm_bad: "Some parts are not compatible. Add to cart anyway?",
      pick_core: "Choose a graphics card or a processor first.", custom_pc: "Custom PC"
    },
    ru: {
      adv_title: "Во что будете играть?", adv_sub: "Выберите игру, разрешение и бюджет, и советник предложит совместимые сборки.",
      adv_game: "Игра", adv_res: "Разрешение", adv_fps: "Целевой FPS", fps60: "60 FPS (плавно)", fps120: "120+ FPS (соревновательно)",
      adv_budget: "Бюджет (AMD)", adv_run: "Подобрать сборки",
      adv_note: "Оценки основаны на относительной производительности компонентов, а не на точных тестах.",
      tag_value: "Лучшая цена", tag_balanced: "Рекомендуем", tag_max: "Максимум мощности", tag_only: "Лучший вариант",
      rate_overkill: "Намного мощнее, чем нужно", rate_excellent: "Отлично, с большим запасом", rate_smooth: "Плавная игра на высоких настройках",
      rate_playable: "Играбельно на низких настройках", rate_weak: "Слабовато для этой игры",
      res_total: "Итого", res_left: "Остаток бюджета: {n}", res_load: "Открыть в конструкторе", res_cart: "В корзину",
      res_none: "На этот бюджет подходящей сборки нет. Самый дешёвый подходящий вариант для этой игры: {n}.",
      res_effort: "Бюджета не хватает для полностью плавной игры. Лучший возможный вариант:",
      why_gpu: "Видеокарта: {a}× от нужной мощности", why_cpu: "Процессор: {a}× от нужной мощности", why_ok: "Все компоненты совместимы",
      man_title: "Или соберите сами", man_sub: "Начните с видеокарты, а мы поможем подобрать остальное.",
      lbl_gpu: "Видеокарта", lbl_cpu: "Процессор", lbl_mb: "Материнская плата", lbl_ram: "Оперативная память", lbl_ssd: "Накопитель",
      lbl_psu: "Блок питания", lbl_case: "Корпус", lbl_cooler: "Охлаждение (необязательно)",
      choose: "Выберите", opt_bad: "несовместимо",
      hint_psu: "Для этой видеокарты нужен БП от {w}W, разъём: {c}", hint_case: "Длина видеокарты {l}мм, корпус должен её вместить",
      hint_cpu: "Нужен сокет {s}", hint_mb: "Нужен сокет {s}", hint_ram: "Нужна память {t}",
      hint_cool_inc: "Процессор идёт с кулером", hint_cool_need: "Рекомендуется {t} охлаждение", cool_air: "воздушное", cool_aio: "жидкостное",
      compat_title: "Совместимость", compat_empty: "Выберите хотя бы два компонента для проверки совместимости.",
      compat_ok: "Все выбранные компоненты совместимы.", compat_bad: "Есть несовместимые компоненты:", compat_unk: "Часть проверок невозможна (не хватает данных).",
      iss_socket: "Сокет процессора ({a}) не совпадает с сокетом платы ({b}).",
      iss_ramtype: "Плата поддерживает {a}, а выбранная RAM — {b}.",
      iss_ramcap: "Объём RAM ({a}GB) превышает предел платы ({b}GB).",
      iss_form: "Корпус не поддерживает платы {a}.",
      iss_gpulen: "Длина видеокарты ({a}мм) больше допустимой в корпусе ({b}мм).",
      iss_psuw: "Блок питания {a}W, а видеокарте рекомендуется от {b}W.",
      iss_psuconn: "У блока питания может не быть нужного разъёма {a}.",
      iss_ssd: "Плата не поддерживает {a}.",
      iss_unknown: "Нет данных для {a} и {b}, совместимость не проверена.",
      btn_auto: "Дополнить / исправить автоматически", btn_clear: "Сбросить", your_build: "Ваша сборка", sum_empty: "Компонентов пока нет.",
      total: "Итого", add_cart: "В корзину",
      confirm_bad: "Некоторые компоненты несовместимы. Всё равно добавить в корзину?",
      pick_core: "Сначала выберите видеокарту или процессор.", custom_pc: "Custom PC"
    }
  };
  const lang = () => (T[document.documentElement.lang] ? document.documentElement.lang : "hy");
  const tr = (key, p = {}) => String(T[lang()][key] ?? T.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => (p[k] ?? ""));
  const UI_COPY = {
    hy: {chooseGame:"Ընտրիր խաղային փորձը",visualTarget:"Ընտրիր պատկերի թիրախը",smoothness:"Ընտրիր սահունության մակարդակը",ready:"Պատրաստ է",adjust:"Փոխիր կարգավորումները՝ համատեղելի հավաքածու ստանալու համար։",game:"ԽԱՂ",display:"ԷԿՐԱՆ",performance:"ԱՐԴՅՈՒՆԱՎԵՏՈՒԹՅՈՒՆ",budget:"ԲՅՈՒՋԵ",dashboard:"ԿԱՌՈՒՑՄԱՆ ՎԱՀԱՆԱԿ",progress:"ԿԱՌՈՒՑՄԱՆ ԱՌԱՋԸՆԹԱՑ"},
    en: {chooseGame:"Choose your target experience",visualTarget:"Choose the visual target",smoothness:"Match your preferred smoothness",ready:"Ready when you are",adjust:"Adjust the controls to shape a compatible recommendation.",game:"GAME",display:"DISPLAY",performance:"PERFORMANCE",budget:"BUDGET",dashboard:"BUILD DASHBOARD",progress:"BUILD PROGRESS"},
    ru: {chooseGame:"Выберите игровой сценарий",visualTarget:"Выберите целевое качество",smoothness:"Настройте плавность игры",ready:"Готово к настройке",adjust:"Изменяйте параметры для совместимой сборки.",game:"ИГРА",display:"ЭКРАН",performance:"ПРОИЗВОДИТЕЛЬНОСТЬ",budget:"БЮДЖЕТ",dashboard:"ПАНЕЛЬ СБОРКИ",progress:"ПРОГРЕСС СБОРКИ"}
  };
  const ui = key => UI_COPY[lang()][key] || UI_COPY.en[key];

  /* ---------------- Parts helpers ---------------- */
  const SLOTS = [
    { cat: "GPU", label: "lbl_gpu" }, { cat: "CPU", label: "lbl_cpu" }, { cat: "MB", label: "lbl_mb" },
    { cat: "RAM", label: "lbl_ram" }, { cat: "SSD", label: "lbl_ssd" }, { cat: "PSU", label: "lbl_psu" },
    { cat: "CASE", label: "lbl_case" }, { cat: "COOLER", label: "lbl_cooler" }
  ];
  const RANK = { GPU: 100, CPU: 90, MB: 70, RAM: 60, SSD: 50, PSU: 40, CASE: 30, COOLER: 10 };
  const sel = {}; SLOTS.forEach(s => { sel[s.cat] = ""; });
  let lastRun = null;
  let adv = { game: GAMES[0] ? GAMES[0].id : "", res: "1080", fps: "60", quality: "high", budget: 800000 };
  const qualityLabels = { hy: "Գրաֆիկայի որակ", en: "Graphics quality", ru: "Качество графики" };
  const qualityOptions = { hy: [["low", "Ցածր"], ["high", "Բարձր"], ["ultra", "Ուլտրա"]], en: [["low", "Low"], ["high", "High"], ["ultra", "Ultra"]], ru: [["low", "Низкое"], ["high", "Высокое"], ["ultra", "Ультра"]] };

  const specOf = p => (p.specs && !Array.isArray(p.specs) ? p.specs : SPECS[p.id]) || {};
  const enrich = p => ({ ...p, specs: specOf(p) });
  const partsOf = cat => App.products().filter(p => p.category === cat).map(enrich).filter(p => !p.specs.external);
  const byId = (cat, id) => partsOf(cat).find(p => String(p.id) === String(id));
  const selected = () => SLOTS.map(s => sel[s.cat] && byId(s.cat, sel[s.cat])).filter(Boolean);
  const check = parts => window.checkCompatibility(parts);
  const has = (p, ...keys) => keys.every(k => p.specs[k] !== undefined && p.specs[k] !== null);
  const cheapest = list => list.slice().sort((a, b) => a.price - b.price)[0];

  function issueText(i) {
    const P = i.params || {};
    const map = { socket: "iss_socket", ramtype: "iss_ramtype", ramcap: "iss_ramcap", form: "iss_form", gpulen: "iss_gpulen", psuw: "iss_psuw", psuconn: "iss_psuconn", ssd: "iss_ssd", unknown: "iss_unknown" };
    return i.code === "coolersocket" ? i.message : i.code === "cooler" ? ({hy:"Այս պրոցեսորի համար կատալոգում նախատեսված է հեղուկ սառեցում։",en:i.message,ru:"Для этого процессора предусмотрено жидкостное охлаждение."}[lang()]) : tr(map[i.code] || "iss_unknown", P);
  }

  /* ---------------- Page shell ---------------- */
  function buildShell() {
    const prev = readAdvInputs();
    root.innerHTML = `
      <div class="advisor">
        <div class="advisor-head"><span class="advisor-badge"><i class="fa-solid fa-wand-magic-sparkles"></i> SMART ADVISOR</span>
          <h2>${tr("adv_title")}</h2><p>${tr("adv_sub")}</p></div>
        <div class="advisor-dashboard">
          <div class="advisor-controls">
            <div class="advisor-step"><span class="step-kicker">01</span><div><b>${tr("adv_game")}</b><small>${ui("chooseGame")}</small></div></div>
            <div class="game-grid">${GAMES.map(g => `<button class="game-card${g.id === adv.game ? " selected" : ""}" type="button" data-game-choice="${g.id}"><span class="game-cover"><img src="${safe(g.image || g.cover || `images/games/${g.id}.svg`)}" alt="" loading="lazy" onerror="imgFail(this)"><strong>${safe(g.name.slice(0, 2).toUpperCase())}</strong></span><span>${safe(g.name)}</span></button>`).join("")}</div>
            <div class="advisor-step"><span class="step-kicker">02</span><div><b>${tr("adv_res")}</b><small>${ui("visualTarget")}</small></div></div>
            <div class="choice-grid resolution-grid">${[["1080","1080p","Full HD"],["1440","1440p","QHD"],["2160","4K","Ultra HD"]].map(([value,title,sub]) => `<button class="choice-card${adv.res === value ? " selected" : ""}" type="button" data-res-choice="${value}"><strong>${title}</strong><span>${sub}</span></button>`).join("")}</div>
            <div class="advisor-step"><span class="step-kicker">03</span><div><b>${tr("adv_fps")}</b><small>${ui("smoothness")}</small></div></div>
            <div class="choice-grid fps-grid">${[60,120,144,240].map(value => `<button class="choice-card${String(adv.fps) === String(value) ? " selected" : ""}" type="button" data-fps-choice="${value}"><strong>${value}</strong><span>FPS</span></button>`).join("")}</div>
            <div class="advisor-step"><span class="step-kicker">04</span><div><b>${qualityLabels[lang()] || qualityLabels.en}</b><small>${ui("visualTarget")}</small></div></div>
            <div class="choice-grid quality-grid">${(qualityOptions[lang()] || qualityOptions.en).map(([value, label]) => `<button class="choice-card${adv.quality === value ? " selected" : ""}" type="button" data-quality-choice="${value}"><strong>${safe(label)}</strong><span>${value}</span></button>`).join("")}</div>
            <div class="budget-control"><div class="budget-heading"><div><span class="step-kicker">05</span><b>${tr("adv_budget")}</b></div><output id="adv-budget-output">${money(adv.budget)}</output></div><input id="adv-budget-range" type="range" min="100000" max="3000000" step="10000" value="${adv.budget}" aria-label="${tr("adv_budget")}"><div class="budget-scale"><span>100k</span><span>3M AMD</span><label for="adv-budget">${tr("adv_budget")}</label><input id="adv-budget" class="budget-number" type="number" min="100000" max="3000000" step="10000" value="${adv.budget}" inputmode="numeric"></div></div>
            <select id="adv-game" class="advisor-native">${GAMES.map(g => `<option value="${g.id}">${safe(g.name)}</option>`).join("")}</select><select id="adv-res" class="advisor-native"><option value="1080">1080p</option><option value="1440">1440p</option><option value="2160">4K</option></select><select id="adv-fps" class="advisor-native">${[60,120,144,240].map(v => `<option value="${v}">${v}</option>`).join("")}</select><select id="adv-quality" class="advisor-native">${(qualityOptions[lang()] || qualityOptions.en).map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select>
            <div class="advisor-actions"><button class="primary-btn" id="adv-run" type="button">${tr("adv_run")} <i class="fa-solid fa-arrow-right"></i></button><div class="advisor-presets">${PRESETS.map(n => `<button type="button" data-budget="${n}">${money(n)}</button>`).join("")}</div></div>
          </div>
          <aside class="advisor-live-summary"><span class="advisor-badge">SMART ADVISOR</span><h3>${ui("ready")}</h3><p>${ui("adjust")}</p><div class="live-setting"><span>${ui("game")}</span><b id="advisor-summary-game">—</b></div><div class="live-setting"><span>${ui("display")}</span><b id="advisor-summary-display">—</b></div><div class="live-setting"><span>${ui("performance")}</span><b id="advisor-summary-fps">—</b></div><div class="live-setting"><span>${qualityLabels[lang()] || qualityLabels.en}</span><b id="advisor-summary-quality">—</b></div><div class="live-budget"><span>${ui("budget")}</span><strong id="advisor-summary-budget">${money(adv.budget)}</strong></div><div id="advisor-budget-warning" class="advisor-budget-warning" aria-live="polite"></div></aside>
        </div>
        <div id="adv-results" class="adv-results" aria-live="polite"></div>
        <p class="advisor-note">${tr("adv_note")}</p>
      </div>

      <div class="manual" id="manual">
        <div class="manual-head"><h2>${tr("man_title")}</h2><p>${tr("man_sub")}</p></div>
        <div class="builder-layout">
          <div class="builder-panel">
            ${SLOTS.map((s, i) => `
              <div class="bslot component-select-card">
                <div class="step-number">${String(i + 1).padStart(2, "0")}</div>
                <div class="component-card-art" id="b-art-${s.cat.toLowerCase()}"><i class="fa-solid fa-microchip"></i></div>
                <div class="bslot-main"><label for="b-${s.cat.toLowerCase()}">${tr(s.label)}</label><select class="bsel" id="b-${s.cat.toLowerCase()}" data-cat="${s.cat}"></select></div>
                <div class="slot-hint" id="h-${s.cat.toLowerCase()}"></div>
              </div>`).join("")}
            <div class="compat" id="b-compat"></div>
            <div class="builder-actions">
              <button class="secondary-btn" id="b-auto" type="button"><i class="fa-solid fa-wand-magic-sparkles"></i> ${tr("btn_auto")}</button>
              <button class="secondary-btn" id="b-clear" type="button"><i class="fa-solid fa-rotate-left"></i> ${tr("btn_clear")}</button>
            </div>
          </div>
          <aside class="builder-total">
            <div class="summary-top"><div><div class="eyebrow">${ui("dashboard")}</div><h2>${tr("your_build")}</h2></div><span class="build-count" id="builder-progress-label">0/8</span></div>
            <div class="build-progress"><div><span>${ui("progress")}</span><b id="builder-progress-value">0%</b></div><span class="progress-track"><i id="builder-progress-bar"></i></span></div>
            <div id="builder-summary" class="builder-summary"></div>
            <div class="total-line"><span>${tr("total")}</span><b id="builder-total">0 AMD</b></div>
            <button class="primary-btn full" id="builder-add" type="button" disabled>${tr("add_cart")} <i class="fa-solid fa-arrow-right"></i></button>
          </aside>
        </div>
      </div>`;
    $("adv-game").value = prev.game; $("adv-res").value = prev.res; $("adv-fps").value = prev.fps; $("adv-quality").value = prev.quality || "high"; $("adv-budget").value = prev.budget;
    syncAdvisorControls(); renderSelects(); renderSummary();
    if (lastRun) runAdvisor(false);
  }
  const $ = id => document.getElementById(id);
  function readAdvInputs() {
    if ($("adv-game")) {
      const rawBudget = Number($("adv-budget").value);
      adv = { game: $("adv-game").value, res: $("adv-res").value, fps: $("adv-fps").value, quality: $("adv-quality").value, budget: Number.isFinite(rawBudget) ? Math.min(3000000, Math.max(100000, rawBudget)) : 100000 };
    }
    return adv;
  }
  function syncAdvisorControls() {
    const game = GAMES.find(g => g.id === adv.game) || GAMES[0];
    const selectedGame = document.querySelector("[data-game-choice].selected");
    document.querySelectorAll("[data-game-choice]").forEach(button => button.classList.toggle("selected", button.dataset.gameChoice === adv.game));
    document.querySelectorAll("[data-res-choice]").forEach(button => button.classList.toggle("selected", button.dataset.resChoice === String(adv.res)));
    document.querySelectorAll("[data-fps-choice]").forEach(button => button.classList.toggle("selected", button.dataset.fpsChoice === String(adv.fps)));
    document.querySelectorAll("[data-quality-choice]").forEach(button => button.classList.toggle("selected", button.dataset.qualityChoice === String(adv.quality)));
    if ($("adv-budget-range")) $("adv-budget-range").value = Math.min(3000000, Math.max(100000, Number(adv.budget) || 100000));
    if ($("adv-budget")) $("adv-budget").value = adv.budget;
    if ($("adv-budget-output")) $("adv-budget-output").textContent = money(adv.budget);
    if ($("advisor-summary-game")) $("advisor-summary-game").textContent = game?.name || selectedGame?.textContent || "—";
    if ($("advisor-summary-display")) $("advisor-summary-display").textContent = `${adv.res === "2160" ? "4K" : adv.res + "p"}`;
    if ($("advisor-summary-fps")) $("advisor-summary-fps").textContent = `${adv.fps} FPS`;
    if ($("advisor-summary-quality")) $("advisor-summary-quality").textContent = (qualityOptions[lang()] || qualityOptions.en).find(([value]) => value === adv.quality)?.[1] || adv.quality;
    if ($("advisor-summary-budget")) $("advisor-summary-budget").textContent = money(adv.budget);
    const all = game ? enumerateBuilds(game, adv.res, Number(adv.fps), adv.quality, 3000000) : [];
    const suitable = all.filter(build => build.r >= 1);
    const minPrice = suitable.length ? Math.min(...suitable.map(build => build.total)) : null;
    const warning = $("advisor-budget-warning");
    if (warning) {
      warning.innerHTML = minPrice && Number(adv.budget) < minPrice ? `<i class="fa-solid fa-triangle-exclamation"></i> ${tr("res_none", { n: money(minPrice) })}` : "";
      warning.hidden = !warning.innerHTML;
    }
  }

  /* ---------------- Manual builder ---------------- */
  function hintFor(cat) {
    const gpu = sel.GPU && byId("GPU", sel.GPU), cpu = sel.CPU && byId("CPU", sel.CPU), mb = sel.MB && byId("MB", sel.MB);
    if (cat === "PSU" && gpu && has(gpu, "recommendedPSUW")) return tr("hint_psu", { w: gpu.specs.recommendedPSUW, c: (gpu.specs.powerConnectors || []).join("/") });
    if (cat === "CASE" && gpu && has(gpu, "lengthMM")) return tr("hint_case", { l: gpu.specs.lengthMM });
    if (cat === "MB" && cpu && has(cpu, "socket")) return tr("hint_mb", { s: cpu.specs.socket });
    if (cat === "CPU" && mb && has(mb, "socket")) return tr("hint_cpu", { s: mb.specs.socket });
    if (cat === "RAM" && mb && has(mb, "ramType")) return tr("hint_ram", { t: mb.specs.ramType });
    if (cat === "COOLER" && cpu && cpu.specs.cooler) return cpu.specs.cooler === "included" ? tr("hint_cool_inc") : tr("hint_cool_need", { t: tr(cpu.specs.cooler === "aio" ? "cool_aio" : "cool_air") });
    return "";
  }

  function renderSelects() {
    SLOTS.forEach(({ cat }) => {
      const el = $("b-" + cat.toLowerCase()); if (!el) return;
      if (sel[cat] && !byId(cat, sel[cat])) sel[cat] = "";
      const others = selected().filter(p => p.category !== cat);
      const rows = partsOf(cat)
        .map(p => ({ p, bad: others.length ? check([...others, p]).errors.some(e => e.products.includes(p.name)) : false }))
        .sort((a, b) => a.bad - b.bad || a.p.price - b.p.price);
      const sug = !sel[cat] && others.length && cat !== "COOLER" ? rows.find(r => !r.bad) : null;
      el.innerHTML = `<option value="">${tr("choose")}...</option>` + rows.map(r => {
        const selectedValue = String(r.p.id) === String(sel[cat]);
        const disabled = r.bad && !selectedValue ? " disabled" : "";
        return `<option value="${r.p.id}"${selectedValue ? " selected" : ""}${disabled}>${r.bad ? "✗ " : (sug && sug.p === r.p ? "★ " : "")}${safe(r.p.name)} — ${money(r.p.price)}${r.bad ? " (" + tr("opt_bad") + ")" : ""}</option>`;
      }).join("");
      const picked = sel[cat] && byId(cat, sel[cat]);
      const art = $("b-art-" + cat.toLowerCase());
      if (art) art.innerHTML = picked ? imageTag(picked) : `<i class="fa-solid fa-${cat === "GPU" ? "display" : cat === "CPU" ? "microchip" : "memory"}"></i>`;
      $("h-" + cat.toLowerCase()).textContent = hintFor(cat);
    });
  }

  function renderSummary() {
    const parts = selected(), total = parts.reduce((s, p) => s + Number(p.price), 0);
    const progress = Math.round(parts.length / SLOTS.length * 100);
    $("builder-summary").innerHTML = parts.length ? parts.map(p => `<div class="builder-summary-item">${imageTag(p)}<span>${safe(p.name)}</span><b>${money(p.price)}</b></div>`).join("") : tr("sum_empty");
    $("builder-total").textContent = money(total);
    if ($("builder-progress-value")) $("builder-progress-value").textContent = `${progress}%`;
    if ($("builder-progress-bar")) $("builder-progress-bar").style.width = `${progress}%`;
    if ($("builder-progress-label")) $("builder-progress-label").textContent = `${parts.length}/${SLOTS.length}`;
    const validation = window.validateBuild(parts);
    $("builder-add").disabled = !validation.complete;
    const box = $("b-compat");
    if (parts.length < 2) { box.className = "compat"; box.innerHTML = `<b>${tr("compat_title")}</b><br>${tr("compat_empty")}`; return; }
    const r = check(parts);
    if (r.status === "incompatible") {
      box.className = "compat bad";
      box.innerHTML = `<b><i class="fa-solid fa-circle-xmark"></i> ${tr("compat_bad")}</b><ul>${r.errors.map(e => `<li>${safe(issueText(e))}</li>`).join("")}</ul>`;
    } else if (r.status === "unverified") {
      box.className = "compat unk";
      box.innerHTML = `<b><i class="fa-solid fa-triangle-exclamation"></i> ${tr("compat_unk")}</b>`;
    } else {
      box.className = "compat ok";
      box.innerHTML = validation.missing.length ? `<b>${safe(({hy:"Բացակայող մասեր",en:"Missing parts",ru:"Недостающие детали"})[lang()])}: ${validation.missing.join(", ")}</b>` : `<b><i class="fa-solid fa-circle-check"></i> ${tr("compat_ok")}</b>`;
    }
  }

  function refreshManual() { renderSelects(); renderSummary(); }

  /* Pick the best compatible part for one slot (given the other chosen parts) */
  function pickBest(cat) {
    const others = selected().filter(p => p.category !== cat);
    const ok = partsOf(cat).filter(p => !check([...others, p]).errors.some(e => e.products.includes(p.name)));
    if (!ok.length) return null;
    const gpu = others.find(p => p.category === "GPU"), cpu = others.find(p => p.category === "CPU");
    if (cat === "CPU") {
      const want = gpu ? Math.min((gpu.specs.perf || 40) * 0.9, 90) : 0;
      return cheapest(ok.filter(p => (p.specs.perf || 0) >= want)) || cheapest(ok);
    }
    if (cat === "GPU") {
      const want = cpu ? (cpu.specs.perf || 60) * 0.55 : 0;
      return cheapest(ok.filter(p => (p.specs.perf || 0) >= want)) || cheapest(ok);
    }
    if (cat === "SSD") return cheapest(ok.filter(p => (p.specs.capacityGB || 0) >= 1000)) || cheapest(ok);
    if (cat === "COOLER") {
      if (!cpu || !cpu.specs.cooler || cpu.specs.cooler === "included") return null;
      return cheapest(ok.filter(p => p.specs.type === cpu.specs.cooler)) || null;
    }
    return cheapest(ok);
  }

  function autoComplete() {
    if (!sel.GPU && !sel.CPU) { App.showToast(tr("pick_core")); return; }
    // 1) fix conflicts by replacing the lowest-priority part involved
    for (let n = 0; n < 12; n++) {
      const parts = selected(), errs = check(parts).errors;
      if (!errs.length) break;
      const cats = errs[0].products.map(name => (parts.find(p => p.name === name) || {}).category).filter(Boolean).sort((a, b) => RANK[a] - RANK[b]);
      const victim = cats[0]; if (!victim) break;
      sel[victim] = "";
      const best = pickBest(victim); sel[victim] = best ? String(best.id) : "";
    }
    // 2) fill empty slots
    ["CPU", "GPU", "MB", "RAM", "SSD", "PSU", "CASE", "COOLER"].forEach(cat => {
      if (sel[cat]) return;
      const best = pickBest(cat); if (best) sel[cat] = String(best.id);
    });
    refreshManual();
  }

  /* ---------------- Smart Advisor ---------------- */
  const RES_MULT = { 1080: 1, 1440: 1.45, 2160: 2.2 };

  function enumerateBuilds(game, res, fps, quality, budget) {
    const QUALITY_MULT = { low: 0.82, high: 1, ultra: 1.2 };
    const gpuNeed = game.gpu * RES_MULT[res] * (QUALITY_MULT[quality] || 1) * (fps >= 120 ? 1.8 : 1);
    const cpuNeed = game.cpu * (fps >= 120 ? 1.3 : 1);
    const gpus = partsOf("GPU").filter(p => has(p, "perf", "lengthMM", "recommendedPSUW", "powerConnectors"));
    const cpus = partsOf("CPU").filter(p => has(p, "perf", "socket"));
    const mbs = partsOf("MB").filter(p => has(p, "socket", "ramType", "formFactor", "maxRAMGB"));
    const rams = partsOf("RAM").filter(p => has(p, "ramType", "capacityGB"));
    const ssds = partsOf("SSD").filter(p => p.specs.interface === "NVMe" && p.specs.capacityGB);
    const psus = partsOf("PSU").filter(p => has(p, "wattageW", "connectors"));
    const cases = partsOf("CASE").filter(p => has(p, "supportedFormFactors", "maxGPULengthMM"));
    const coolers = partsOf("COOLER").filter(p => p.specs.type);
    const out = [], seen = new Set();

    for (const gpu of gpus) for (const cpu of cpus) for (const mb of mbs) {
      if (mb.specs.socket !== cpu.specs.socket) continue;
      const ramsOk = rams.filter(r => r.specs.ramType === mb.specs.ramType && r.specs.capacityGB <= mb.specs.maxRAMGB);
      const psuOk = psus.filter(p => p.specs.wattageW >= gpu.specs.recommendedPSUW && gpu.specs.powerConnectors.every(c => p.specs.connectors.includes(c)));
      const caseOk = cases.filter(c => c.specs.supportedFormFactors.includes(mb.specs.formFactor) && c.specs.maxGPULengthMM >= gpu.specs.lengthMM);
      if (!ramsOk.length || !psuOk.length || !caseOk.length || !ssds.length) continue;
      let cooler = null;
      if (cpu.specs.cooler && cpu.specs.cooler !== "included") { cooler = cheapest(coolers.filter(c => c.specs.type === cpu.specs.cooler)); if (!cooler) continue; }
      for (const variant of ["lean", "big"]) {
        const ram = variant === "lean"
          ? cheapest(ramsOk.filter(r => r.specs.capacityGB >= game.ramGB))
          : ramsOk.slice().sort((a, b) => b.specs.capacityGB - a.specs.capacityGB || a.price - b.price)[0];
        const ssd = variant === "lean"
          ? cheapest(ssds.filter(s => s.specs.capacityGB >= 500))
          : ssds.slice().sort((a, b) => b.specs.capacityGB - a.specs.capacityGB || a.price - b.price)[0];
        if (!ram || !ssd || ram.specs.capacityGB < game.ramGB) continue;
        const parts = [gpu, cpu, mb, ram, ssd, cheapest(psuOk), cheapest(caseOk)].concat(cooler ? [cooler] : []);
        const key = parts.map(p => p.id).join("-");
        if (seen.has(key) || !window.validateBuild(parts).complete) continue;
        seen.add(key);
        const gpuR = gpu.specs.perf / gpuNeed, cpuR = cpu.specs.perf / cpuNeed;
        out.push({ parts, key, total: parts.reduce((s, p) => s + p.price, 0), gpuR, cpuR, r: Math.min(gpuR, cpuR), perf: gpu.specs.perf * 0.65 + cpu.specs.perf * 0.35 });
      }
    }
    return out;
  }

  function chooseBuilds(all, budget) {
    const within = all.filter(b => b.total <= budget);
    const suitableAll = all.filter(b => b.r >= 1);
    const info = { builds: [], mode: "ok", minPrice: suitableAll.length ? Math.min(...suitableAll.map(b => b.total)) : null };
    if (!within.length) { info.mode = "none"; if (info.minPrice === null && all.length) info.minPrice = Math.min(...all.map(b => b.total)); return info; }
    const suitable = within.filter(b => b.r >= 1);
    if (!suitable.length) {
      info.mode = "effort";
      info.builds = [{ tag: "only", b: within.slice().sort((a, b) => b.r - a.r || a.total - b.total)[0] }];
      return info;
    }
    const minBy = (list, f) => list.reduce((a, b) => (f(b) < f(a) ? b : a));
    const value = minBy(suitable, b => b.total);
    const goal = Math.min(1.4, Math.max(...suitable.map(b => b.r)));
    const balanced = minBy(suitable.filter(b => b.r >= goal), b => b.total);
    const max = suitable.reduce((a, b) => (b.r > a.r || (b.r === a.r && b.total < a.total) ? b : a));
    const map = new Map();
    [["value", value], ["balanced", balanced], ["max", max]].forEach(([tag, b]) => {
      if (!map.has(b.key)) map.set(b.key, { b, tags: new Set() });
      map.get(b.key).tags.add(tag);
    });
    const list = [...map.values()].map(({ b, tags }) => ({
      b, tag: tags.has("balanced") ? "balanced" : (map.size === 1 ? "only" : (tags.has("max") ? "max" : "value"))
    })).sort((x, y) => x.b.total - y.b.total);
    info.builds = list;
    return info;
  }

  const rating = r => (r >= 2 ? "rate_overkill" : r >= 1.3 ? "rate_excellent" : r >= 1 ? "rate_smooth" : r >= 0.75 ? "rate_playable" : "rate_weak");
  let shown = [];

  function runAdvisor(scroll) {
    const a = readAdvInputs();
    const game = GAMES.find(g => g.id === a.game) || GAMES[0];
    if (!game) return;
    lastRun = { ...a };
    const budget = Number(a.budget);
    if (!Number.isFinite(budget) || budget <= 0) { shown=[]; $("adv-results").textContent=({hy:"Մուտքագրիր դրական բյուջե։",en:"Enter a positive budget.",ru:"Введите положительный бюджет."})[lang()]; return; }
    const info = chooseBuilds(enumerateBuilds(game, a.res, Number(a.fps), a.quality, budget), budget);
    shown = info.builds;
    const box = $("adv-results");
    if (info.mode === "none" || !info.builds.length) {
      box.innerHTML = `<div class="adv-empty"><i class="fa-solid fa-circle-info"></i> ${tr("res_none", { n: info.minPrice ? money(info.minPrice) : "—" })}</div>`;
      return;
    }
    box.innerHTML = (info.mode === "effort" ? `<div class="adv-empty"><i class="fa-solid fa-circle-info"></i> ${tr("res_effort")}</div>` : "") +
      `<div class="adv-grid">${info.builds.map(({ b, tag }, i) => `
        <article class="adv-card${tag === "balanced" ? " rec" : ""}">
          <span class="adv-tag">${tr("tag_" + tag)}</span>
          <div class="adv-rating">${tr(rating(b.r))}</div>
          <div class="adv-meter"><i style="width:${Math.min(100, Math.round(b.r / 2.2 * 100))}%"></i></div>
          <ul class="adv-parts">${b.parts.map(p => `<li>${imageTag(p)}<span><em>${p.category === "COOLER" ? "COOL" : p.category}</em> ${safe(p.name)}</span><b>${money(p.price)}</b></li>`).join("")}</ul>
          <ul class="adv-why"><li>${tr("why_gpu", { a: b.gpuR.toFixed(1) })}</li><li>${tr("why_cpu", { a: b.cpuR.toFixed(1) })}</li><li>${tr("why_ok")}</li></ul>
          <div class="adv-total"><span>${tr("res_total")}</span><b>${money(b.total)}</b></div>
          <small>${tr("res_left", { n: money(budget - b.total) })}</small>
          <div class="adv-actions"><button class="secondary-btn" type="button" data-load="${i}">${tr("res_load")}</button><button class="primary-btn" type="button" data-cart="${i}">${tr("res_cart")}</button></div>
        </article>`).join("")}</div>`;
    if (scroll) box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function loadBuild(parts) {
    SLOTS.forEach(s => { sel[s.cat] = ""; });
    parts.forEach(p => { sel[p.category] = String(p.id); });
    refreshManual();
    const m = $("manual"); if (m) m.scrollIntoView({ behavior: "smooth" });
  }

  /* ---------------- Events ---------------- */
  root.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.gameChoice) { $("adv-game").value = t.dataset.gameChoice; readAdvInputs(); syncAdvisorControls(); }
    else if (t.dataset.resChoice) { $("adv-res").value = t.dataset.resChoice; readAdvInputs(); syncAdvisorControls(); }
    else if (t.dataset.fpsChoice) { $("adv-fps").value = t.dataset.fpsChoice; readAdvInputs(); syncAdvisorControls(); }
    else if (t.dataset.qualityChoice) { $("adv-quality").value = t.dataset.qualityChoice; readAdvInputs(); syncAdvisorControls(); }
    else if (t.id === "adv-run") runAdvisor(true);
    else if (t.dataset.budget) { $("adv-budget").value = t.dataset.budget; readAdvInputs(); syncAdvisorControls(); runAdvisor(true); }
    else if (t.dataset.load !== undefined) { const s = shown[Number(t.dataset.load)]; if (s) loadBuild(s.b.parts); }
    else if (t.dataset.cart !== undefined) { const s = shown[Number(t.dataset.cart)]; if (s) App.addBuild(s.b.parts, tr("custom_pc")); }
    else if (t.id === "b-auto") autoComplete();
    else if (t.id === "b-clear") { SLOTS.forEach(s => { sel[s.cat] = ""; }); refreshManual(); }
    else if (t.id === "builder-add") {
      const parts = selected(); if (!parts.length) return;
      if (!window.validateBuild(parts).complete) return;
      App.addBuild(parts, tr("custom_pc"));
    }
  });
  root.addEventListener("change", e => {
    if (e.target.classList.contains("bsel")) { sel[e.target.dataset.cat] = e.target.value; refreshManual(); }
    if (e.target.id === "adv-budget-range") { $("adv-budget").value = e.target.value; readAdvInputs(); syncAdvisorControls(); }
  });
  root.addEventListener("input", e => {
    if (e.target.id === "adv-budget-range") { $("adv-budget").value = e.target.value; readAdvInputs(); syncAdvisorControls(); }
    if (e.target.id === "adv-budget") { readAdvInputs(); syncAdvisorControls(); }
  });
  root.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "adv-budget") { readAdvInputs(); syncAdvisorControls(); runAdvisor(true); } });
  document.addEventListener("nexus:lang", buildShell);

  window.NexusBuilder = { refresh() { refreshManual(); if (lastRun) runAdvisor(false); } };
  buildShell();
})();
