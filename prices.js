/* Shared client logic for the Myan Market prices pages.
   Mirrors the merchandiseprice Flutter app: token handling, latest
   prices per market, status arrows, number formatting, currency flags. */
(() => {
    'use strict';

    // =====================================================================
    // Configuration - mirrors the Flutter app (AppConstant + AppConfig)
    // =====================================================================
    const TOKEN_HEADER_KEY = 'myan_market_header_key';

    // Tried in order until one answers.
    const API_BASES = [
        new URLSearchParams(location.search).get('api'),
        'https://api.myanmarket.site/api/v1',
        'http://150.95.82.179:7000/api/v1',
    ].filter(Boolean);

    const CACHE_KEY = 'mpCacheV1';
    const TOKEN_KEY = 'mpToken';

    // One entry per separate market page. The ids are the seeds created by
    // the API (also used as fallback when /market is unreachable).
    const MARKETS = {
        currency: { id: '52be16c5-a1e3-41b6-ab06-e38ba2f5cac7', name: 'Currency', flag: true, icon: 'fa-coins' },
        fuel: { id: '4271a883-50a0-43fc-adf8-f984c16888b8', name: 'Petrol And Diseal Price', icon: 'fa-gas-pump' },
        gold: { id: 'f8229a00-d52b-48f9-8270-ad44d860afb3', name: 'Gold Price', icon: 'fa-dollar-sign' },
        vegetable: { id: '64c9972e-090a-4af0-a12f-4542f5c285a6', name: 'Vegetable', icon: 'fa-cart-shopping' },
        cbm: { id: '67fba4c0-0e47-4429-9bb7-6daf2afc06a5', name: 'CBM Official Rate', flag: true, icon: 'fa-building-columns' },
    };

    // Currency code -> country code, same mapping as the app's
    // CurrencyFlag util. Flags are regional-indicator pairs, which live
    // above the BMP, so they must be built with fromCodePoint.
    const CURRENCY_TO_COUNTRY = {
        'AED': 'AE', 'AFN': 'AF', 'ALL': 'AL', 'AMD': 'AM', 'ANG': 'CW',
        'AOA': 'AO', 'ARS': 'AR', 'AUD': 'AU', 'AWG': 'AW', 'AZN': 'AZ',
        'BAM': 'BA', 'BBD': 'BB', 'BDT': 'BD', 'BGN': 'BG', 'BHD': 'BH',
        'BIF': 'BI', 'BMD': 'BM', 'BND': 'BN', 'BOB': 'BO', 'BRL': 'BR',
        'BSD': 'BS', 'BTN': 'BT', 'BWP': 'BW', 'BYN': 'BY', 'BZD': 'BZ',
        'CAD': 'CA', 'CDF': 'CD', 'CHF': 'CH', 'CLP': 'CL', 'CNY': 'CN',
        'COP': 'CO', 'CRC': 'CR', 'CUP': 'CU', 'CZK': 'CZ', 'DJF': 'DJ',
        'DKK': 'DK', 'DOP': 'DO', 'DZD': 'DZ', 'EGP': 'EG', 'ERN': 'ER',
        'ETB': 'ET', 'EUR': 'EU', 'FJD': 'FJ', 'FKP': 'FK', 'GBP': 'GB',
        'GEL': 'GE', 'GHS': 'GH', 'GIP': 'GI', 'GMD': 'GM', 'GNF': 'GN',
        'GTQ': 'GT', 'GYD': 'GY', 'HKD': 'HK', 'HNL': 'HN', 'HRK': 'HR',
        'HTG': 'HT', 'HUF': 'HU', 'IDR': 'ID', 'ILS': 'IL', 'INR': 'IN',
        'IQD': 'IQ', 'IRR': 'IR', 'ISK': 'IS', 'JMD': 'JM', 'JOD': 'JO',
        'JPY': 'JP', 'KES': 'KE', 'KGS': 'KG', 'KHR': 'KH', 'KMF': 'KM',
        'KPW': 'KP', 'KRW': 'KR', 'KWD': 'KW', 'KYD': 'KY', 'KZT': 'KZ',
        'LAK': 'LA', 'LBP': 'LB', 'LKR': 'LK', 'LRD': 'LR', 'LSL': 'LS',
        'LYD': 'LY', 'MAD': 'MA', 'MDL': 'MD', 'MGA': 'MG', 'MKD': 'MK',
        'MMK': 'MM', 'MNT': 'MN', 'MOP': 'MO', 'MRU': 'MR', 'MUR': 'MU',
        'MVR': 'MV', 'MWK': 'MW', 'MXN': 'MX', 'MYR': 'MY', 'MZN': 'MZ',
        'NAD': 'NA', 'NGN': 'NG', 'NIO': 'NI', 'NOK': 'NO', 'NPR': 'NP',
        'NZD': 'NZ', 'OMR': 'OM', 'PAB': 'PA', 'PEN': 'PE', 'PGK': 'PG',
        'PHP': 'PH', 'PKR': 'PK', 'PLN': 'PL', 'PYG': 'PY', 'QAR': 'QA',
        'RON': 'RO', 'RSD': 'RS', 'RUB': 'RU', 'RWF': 'RW', 'SAR': 'SA',
        'SBD': 'SB', 'SCR': 'SC', 'SDG': 'SD', 'SEK': 'SE', 'SGD': 'SG',
        'SHP': 'SH', 'SLE': 'SL', 'SOS': 'SO', 'SRD': 'SR', 'SSP': 'SS',
        'STN': 'ST', 'SVC': 'SV', 'SYP': 'SY', 'SZL': 'SZ', 'THB': 'TH',
        'TJS': 'TJ', 'TMT': 'TM', 'TND': 'TN', 'TOP': 'TO', 'TRY': 'TR',
        'TTD': 'TT', 'TWD': 'TW', 'TZS': 'TZ', 'UAH': 'UA', 'UGX': 'UG',
        'USD': 'US', 'UYU': 'UY', 'UZS': 'UZ', 'VES': 'VE', 'VND': 'VN',
        'VUV': 'VU', 'WST': 'WS', 'XCD': 'AG', 'YER': 'YE', 'ZAR': 'ZA',
        'ZMW': 'ZM', 'ZWL': 'ZW',
    };

    function flagOf(currencyCode) {
        const country = CURRENCY_TO_COUNTRY[String(currencyCode || '').trim().toUpperCase()];
        if (!country || country.length !== 2) return null;
        const base = 0x1F1E6;
        return String.fromCodePoint(base + country.charCodeAt(0) - 65) +
               String.fromCodePoint(base + country.charCodeAt(1) - 65);
    }

    // Vegetables display in Myanmar with an icon, same as the app's
    // vegetableDisplayNames map. item.name stays the API enum value.
    const VEGETABLE_DISPLAY_NAMES = {
        'PAW SAN MWE': '🍚 ပေါ်ဆန်းမွှေး',
        'POTATO': '🥔 အာလူး',
        'ONION': '🧅 ကြက်သွန်နီ',
        'GARLIC': '🧄 ကြက်သွန်ဖြူ',
        'TOMATO': '🍅 ခရမ်းချဥ်သီး',
        'GINGER': '🫚 ချင်း',
        'CHILI': '🌶️ ငရုတ်သီး',
        'CARROT': '🥕 မုန်လာဥနီ',
        'EGGPLANT': '🍆 ခရမ်းသီး',
        'CAULIFLOWER': '🥦 ပန်းဂေါ်ဖီ',
        'CABBAGE': '🥬 ဂေါ်ဖီထုပ်',
        'MUSHROOM': '🍄 မှို',
    };

    // =====================================================================
    // Helpers
    // =====================================================================
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));

    // Comma-grouped number with 2 decimals, same output as the app's
    // _formatNumber(toStringAsFixed(2))
    function formatNumber(value) {
        const n = Number(value);
        if (value == null || isNaN(n)) return '';
        const [intPart, decPart] = n.toFixed(2).split('.');
        return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + decPart;
    }

    // Today's date in local time, same as the app's
    // DateTime.now().toIso8601String().split('T').first
    function todayString() {
        const d = new Date();
        return d.getFullYear() + '-' +
            String(d.getMonth() + 1).padStart(2, '0') + '-' +
            String(d.getDate()).padStart(2, '0');
    }

    function statusIconHtml(status) {
        if (status === 'UP') {
            return '<i class="fas fa-arrow-up status-up row-status" title="Price went up"></i>';
        }
        if (status === 'DOWN') {
            return '<i class="fas fa-arrow-down status-down row-status" title="Price went down"></i>';
        }
        return '<i class="fas fa-circle-minus status-flat row-status" title="No change"></i>';
    }

    function fetchWithTimeout(url, options = {}, ms = 12000) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), ms);
        return fetch(url, { ...options, signal: controller.signal })
            .finally(() => clearTimeout(timer));
    }

    // =====================================================================
    // API access - token handling mirrors the app's AppService/ApiService
    // =====================================================================
    async function getToken(force = false) {
        if (!force) {
            const stored = sessionStorage.getItem(TOKEN_KEY);
            if (stored) return stored;
        }
        const data = await apiGet('/generateToken', { auth: false });
        sessionStorage.setItem(TOKEN_KEY, data.token);
        return data.token;
    }

    async function apiGet(path, { auth = true } = {}) {
        let lastError;
        for (const base of API_BASES) {
            try {
                const headers = {};
                if (auth) headers[TOKEN_HEADER_KEY] = await getToken();

                let res = await fetchWithTimeout(base + path, { headers });
                // Access token expired: regenerate once and retry, like the
                // app's 401 interceptor.
                if (res.status === 401 && auth) {
                    const fresh = await getToken(true);
                    res = await fetchWithTimeout(base + path, {
                        headers: { [TOKEN_HEADER_KEY]: fresh },
                    });
                }
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return await res.json();
            } catch (err) {
                lastError = err;
            }
        }
        throw lastError || new Error('No API endpoint reachable');
    }

    // =====================================================================
    // Cache - last successful results so pages have something to show
    // when the API is unreachable
    // =====================================================================
    function readCache() {
        try {
            return JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
        } catch (err) {
            return {};
        }
    }

    function writeCacheSection(marketId, items) {
        const cache = readCache();
        cache[marketId] = { items, fetchedAt: Date.now() };
        localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    }

    // =====================================================================
    // Status chip / hint
    // =====================================================================
    function setChip(state, text) {
        const chip = document.getElementById('statusChip');
        if (!chip) return;
        chip.className = 'status-chip ' + state;
        chip.innerHTML = text;
    }

    function showHint(html) {
        const hint = document.getElementById('connHint');
        if (!hint) return;
        if (!html) {
            hint.style.display = 'none';
            return;
        }
        hint.innerHTML = html;
        hint.style.display = 'block';
    }

    function setRefreshBusy(busy) {
        const btn = document.getElementById('refreshBtn');
        if (!btn) return;
        btn.disabled = busy;
        const icon = btn.querySelector('i');
        if (icon) icon.classList.toggle('running', busy);
    }

    // =====================================================================
    // Dashboard - category cards only, like the app's CategoryPage
    // =====================================================================
    async function initDashboard() {
        const grid = document.getElementById('categoryGrid');
        const slugByName = Object.fromEntries(
            Object.entries(MARKETS).map(([slug, m]) => [m.name, slug]));

        let markets;
        try {
            const list = await apiGet('/market');
            markets = (Array.isArray(list) ? list : [])
                .filter(m => slugByName[m.name])
                .map(m => ({ ...m, slug: slugByName[m.name] }));
        } catch (err) {
            console.warn('Could not load market list, using fallback:', err);
            markets = Object.entries(MARKETS)
                .map(([slug, m]) => ({ name: m.name, slug, id: m.id }));
        }

        grid.innerHTML = markets.map((m, i) => `
            <a class="category-card" href="${esc(m.slug)}.html" style="animation-delay:${i * 100}ms">
                <div>
                    <div class="card-name">${esc(m.name)}</div>
                    <div class="card-avatar"><i class="fas ${MARKETS[m.slug].icon}"></i></div>
                </div>
                <i class="fas fa-chevron-right card-chevron"></i>
            </a>
        `).join('');
    }

    // =====================================================================
    // Market list page - the app's list pages (date badge, table, rows)
    // =====================================================================
    async function loadMarket(slug) {
        const cfg = MARKETS[slug];
        if (!cfg) return;

        const colCount = Number(document.body.dataset.cols || 4);
        const rowsEl = document.getElementById('rows');
        const staleEl = document.getElementById('staleNote');
        const flags = Boolean(cfg.flag);
        const isVegetable = slug === 'vegetable';

        function renderItems(allItems) {
            // Items with no price yet (both sides zero, e.g. a fuel grade the
            // scheduler has not fetched) are hidden entirely.
            const items = allItems.filter(it =>
                !(Number(it.buyPrice) === 0 && Number(it.sellPrice) === 0));

            rowsEl.innerHTML = items.map((item, index) => {
                const flag = flags ? flagOf(item.name) : null;
                const displayName = isVegetable
                    ? (VEGETABLE_DISPLAY_NAMES[item.name] || item.name) : item.name;
                const nameHtml = `${flag ? `<span class="flag">${flag}</span>` : ''}${esc(displayName)}`;

                if (colCount === 3) {
                    // Vegetable / fuel pages show one retail price column
                    return `
                        <div class="price-row cols-3" style="animation-delay:${index * 40}ms">
                            <span class="c-name">${nameHtml}</span>
                            <span class="c-unit">${esc(item.unit)}</span>
                            <span class="c-price">${formatNumber(item.sellPrice)}${statusIconHtml(item.status)}</span>
                        </div>
                    `;
                }
                return `
                    <div class="price-row cols-4" style="animation-delay:${index * 40}ms">
                        <span class="c-name">${nameHtml}</span>
                        <span class="c-unit">${esc(item.unit)}</span>
                        <span class="c-price">${formatNumber(item.buyPrice)}${statusIconHtml(item.status)}</span>
                        <span class="c-price">${formatNumber(item.sellPrice)}${statusIconHtml(item.status)}</span>
                    </div>
                `;
            }).join('');
        }

        function showError(message) {
            rowsEl.innerHTML = `
                <div class="section-error">
                    ${esc(message)}
                    <br>
                    <button class="retry-link" type="button">
                        <i class="fas fa-rotate-right"></i> Retry
                    </button>
                </div>
            `;
            rowsEl.querySelector('.retry-link').addEventListener('click', () => loadMarket(slug));
        }

        async function fetchAndRender() {
            rowsEl.innerHTML = '<div class="section-loading"><div class="spinner"></div></div>';
            if (staleEl) staleEl.style.display = 'none';
            showHint(null);
            setChip('', '<i class="fas fa-satellite-dish"></i> Loading...');

            try {
                const items = await apiGet('/allItemWithLatestPrice?marketId=' + encodeURIComponent(cfg.id) + '&locationId=');
                writeCacheSection(cfg.id, items);
                renderItems(items);
                setChip('live', '<i class="fas fa-circle-check"></i> Live prices &bull; updated ' +
                    new Date().toLocaleTimeString());
            } catch (err) {
                const cached = readCache()[cfg.id];
                if (cached && Array.isArray(cached.items)) {
                    renderItems(cached.items);
                    if (staleEl) {
                        staleEl.textContent = 'Showing saved prices from ' +
                            new Date(cached.fetchedAt).toLocaleString();
                        staleEl.style.display = 'block';
                    }
                    setChip('stale', '<i class="fas fa-clock"></i> Showing saved prices');
                } else {
                    showError('Failed to load data');
                    setChip('error', '<i class="fas fa-triangle-exclamation"></i> Prices unavailable');
                }
                // The API is served over plain HTTP too, so browsers block
                // the request from this HTTPS page (mixed content).
                showHint('Could not reach the price API. Please check your internet ' +
                    'connection and retry. If this page was reached over http, note that ' +
                    'browsers block calls to the HTTPS API - open ' +
                    '<a href="https://www.myanmarket.site/prices.html">https://www.myanmarket.site</a> instead.');
            }
        }

        document.getElementById('refreshBtn').addEventListener('click', () => {
            sessionStorage.removeItem(TOKEN_KEY);
            fetchAndRender();
        });

        await fetchAndRender();
    }

    // =====================================================================
    // Entry point - page mode comes from <body data-page="...">
    // =====================================================================
    const pageMode = document.body.dataset.page;
    if (pageMode === 'dashboard') {
        initDashboard();
    } else if (pageMode === 'market') {
        const dateEl = document.getElementById('dateBadge');
        if (dateEl) dateEl.textContent = todayString();
        loadMarket(document.body.dataset.market);
    }
})();
