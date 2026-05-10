# Trade Analyzator — Stock & Crypto Dashboard

Особистий веб-додаток для відстеження акцій і криптовалют: графіки в реальному часі (через бекенд-проксі), конвертація валют і адаптивна панель з кількома віджетами.

**Чи відповідає код наведеній специфікації?** У цілому **так для архітектури та основного потоку даних**, з кількома **важливими відхиленнями UX/деталей** (див. розділ [Відповідність вимогам](#відповідність-вимогам--spec-compliance) нижче).

---

## Відповідність вимогам / Spec compliance

| Вимога | Статус |
|--------|--------|
| Express, `PORT \|\| 3000`, роутери `/api/stock`, `/api/crypto`, `/api/rates` | Виконано |
| CORS: у dev дозволено `*` (якщо не задано `ALLOWED_ORIGIN`); у prod — обмеження через `ALLOWED_ORIGIN` | Виконано (додано порівняно з чернеткою специфікації) |
| Кеш відповідей (зменшення навантаження на безкоштовні API) | Виконано: **окремий** `node-cache` у кожному роуті; акції/крипто **5 хв**, курси **1 год** |
| Акції: Alpha Vantage → fallback Yahoo Finance | Виконано; опційно `FORCE_YAHOO_FINANCE=true` |
| Крипто: CoinGecko (OHLC + об’єми), `interval` + `currency` | Виконано |
| Курси: ExchangeRate-API як у чернетці | **Інакше:** основне джерело — **Frankfurter** (без ключа), ExchangeRate-API — **запасний** варіант |
| Frontend: `provideHttpClient(withFetch())`, `provideAnimationsAsync()` | Виконано |
| `tsconfig.json` з `strict: true` | Виконано |
| `angular.json`: `baseHref` `/trade-analyzator/`, збірка в `docs` | Виконано; вихід **`/docs` у корені репо** (`frontend/` → `../docs`), не всередині `frontend/` |
| Моделі `Asset`, `Panel`, валюти; сервіси asset / currency / layout | Виконано |
| `AssetService`: `retry(1)`, `catchError` | Виконано (+ toast через `NotificationService`) |
| Dashboard: CDK drag-and-drop, модалка пошуку, перемикач валют | Частково — див. нижче |
| Chart: lightweight-charts, інтервали, об’єм, закриття панелі | Виконано |
| Дефолтні 10 активів (BTC, ETH + перелік акцій) | Виконано (`layout.service.ts` / `KNOWN_ASSETS`) |
| Пошук активів: каталог + **CoinGecko `/search`** | **Не виконано:** пошук лише по локальному **`KNOWN_ASSETS`** |
| Глобальний перемикач USD \| EUR \| UAH «оновлює всі ціни» | **Не повністю:** перемикач задає **базу** для завантаження курсів (`CurrencyService`); відображувана валюта на картці береться з **`panel.currency`** (`setPanelCurrency` у коді **не підключений** до UI) |
| CSS Grid `repeat(auto-fill, minmax(320px, 1fr))` | **Інакше:** сітка через **фіксовану кількість колонок** у breakpoints (`styles.css`) |
| Кореневі файли: README, `.gitignore` | README оновлено; `.gitignore` відповідає |

**Додатково реалізовано (понад специфікацію):** `/health` на бекенді, глобальні сповіщення про fallback джерел даних, кнопка «Reset» для повернення дефолтних панелей.

**Безпека:** у репозиторії не повинно бути справжніх секретів у `.env.example`. Якщо ключ колись потрапив до git — згенеруйте новий у [Alpha Vantage](https://www.alphavantage.co/support/#api-key).

---

## Prerequisites

- **Node.js** ≥ 18 (для бекенду також зазначено в `backend/package.json`)
- **npm**
- Безкоштовний ключ **Alpha Vantage** (ліміт 25 запитів/день — критично важливий кеш на бекенді)
- Для backup-курсів: необов’язковий ключ **ExchangeRate-API** (якщо Frankfurter недоступний)

---

## Локальний запуск

### Backend

```bash
cd backend
cp .env.example .env
# Відредагуйте .env: ALPHA_VANTAGE_KEY=...
npm install
npm start
```

Сервер слухає порт **3000** (або `PORT` з оточення). Перевірка: `http://localhost:3000/health`.

### Frontend

```bash
cd frontend
npm install
npm start
# або: npx ng serve — за замовчуванням http://localhost:4200
```

У `frontend/src/environments/environment.ts` уже вказано `apiUrl: 'http://localhost:3000'`.

### Що перевірити вручну

- Бекенд відповідає на `/api/stock/AAPL?interval=1M`, `/api/crypto/bitcoin?interval=1M&currency=eur`, `/api/rates?base=USD`
- У браузері завантажуються графіки, DnD зберігається після оновлення сторінки
- Модалка додає панелі з каталогу (але **не** розширює пошук через CoinGecko API)

---

## Alpha Vantage

1. Зареєструйтесь на [alphavantage.co/support/#api-key](https://www.alphavantage.co/support/#api-key).
2. Додайте ключ у `backend/.env` як `ALPHA_VANTAGE_KEY=...`.
3. При вичерпанні квоти бекенд перемкнеться на Yahoo Finance (і UI може показати повідомлення).

---

## GitHub Pages (frontend)

У `frontend/angular.json` для production вже задано `outputPath: "../docs"` та `baseHref: "/trade-analyzator/"`.

```bash
cd frontend
npm run build:prod
cd ..
git add docs/
git commit -m "deploy: GitHub Pages build"
git push origin main
```

У репозиторії GitHub: **Settings → Pages → Source**: гілка `main`, папка **`/docs`**.

Якщо репозиторій називається інакше, підлаштуйте `baseHref` під ваш шлях `https://<user>.github.io/<repo>/`.

---

## Railway (backend)

1. [railway.app](https://railway.app) — увійдіть через GitHub.
2. **New Project** → **Deploy from GitHub repo** → виберіть репозиторій.
3. **Root Directory** = `backend`.
4. Змінні оточення: `ALPHA_VANTAGE_KEY`, опційно `EXCHANGE_RATE_API_KEY`, `PORT=3000`, для продакшену **`ALLOWED_ORIGIN`** (URL вашого GitHub Pages, наприклад `https://user.github.io`).
5. Railway запустить `npm start` (`node server.js`).
6. Скопіюйте публічний URL → вставте в `frontend/src/environments/environment.prod.ts` як `apiUrl`, після чого знову зробіть `npm run build:prod` і закомітьте `docs/`.

---

## Render (backend)

1. [render.com](https://render.com) — підключіть GitHub.
2. **New** → **Web Service** → репозиторій.
3. **Root Directory** = `backend`, **Build** = `npm install`, **Start** = `node server.js`.
4. Додайте ті самі змінні оточення, що й для Railway (включно з `ALLOWED_ORIGIN` для CORS).
5. URL сервісу пропишіть у `environment.prod.ts` і перезберіть фронтенд.

---

## Зміна дефолтних активів

1. Список для стартових панелей: `frontend/src/app/services/layout.service.ts` — масив у `buildDefaultPanels()` (ідентифікатори мають збігатися з `KNOWN_ASSETS` для крипто/тикерів для акцій).
2. Розширення каталогу пошуку: `frontend/src/app/models/asset.model.ts` — константа **`KNOWN_ASSETS`**.

---

## Структура проєкту (фактична)

```
trade-scaner/
├── README.md
├── .gitignore
├── docs/                    ← артефакт production-збірки Angular (у корені репо)
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── server.js
│   └── routes/
│       ├── stock.js
│       ├── crypto.js
│       └── rates.js
└── frontend/
    ├── angular.json
    ├── package.json
    ├── tsconfig.json
    └── src/
        ├── main.ts
        ├── index.html
        ├── styles.css
        ├── environments/
        └── app/
            ├── app.config.ts
            ├── app.ts
            ├── app.html
            ├── models/
            ├── services/
            └── components/
                ├── dashboard/
                ├── chart-panel/
                ├── asset-search-modal/
                └── currency-toggle/
```

---

## Потік даних

```
Browser → Angular → Backend (Express) → Alpha Vantage / Yahoo Finance
                                      → CoinGecko
                                      → Frankfurter / ExchangeRate-API
```

---

## Відкриті питання з оригінальної специфікації (рекомендації)

- **Alpha Vantage:** безкоштовний рівень обмежений — тримайте бекенд увімкненим з кешем і розгляньте `FORCE_YAHOO_FINANCE=true` для розробки.
- **Курси:** запасний варіант без ключа вже є (Frankfurter); ключ ExchangeRate-API потрібен лише як fallback.
- **Версія Angular:** у `package.json` змішані лінії залежностей (^20 / ^21 для окремих пакетів) — варто вирівняти під одну мінорну версію, коли оновлюєте залежності.
