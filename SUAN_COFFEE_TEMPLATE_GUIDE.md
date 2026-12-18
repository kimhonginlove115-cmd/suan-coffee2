# SUAN COFFEE — ឯកសារគម្រោងពេញលេញ (Complete Website Blueprint & Template Kit)

ឯកសារនេះប្រមូលផ្តុំរចនាសម្ព័ន្ធ ឯកសារកូដ មុខងារ API គំរូទិន្នន័យ និងជំហានកែសម្រួលដើម្បីយក Website **SUAN COFFEE** ធ្វើជា **គំរូ (Template)** សម្រាប់ហាងកាហ្វេ អាហារ ឬអាជីវកម្មថ្មី។

---

## ១. ទិដ្ឋភាពទូទៅនៃប្រព័ន្ធ (System Architecture)

- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Motion (`motion/react`) + Lucide Icons
- **Map & GPS**: Leaflet (`leaflet`) + Google Maps / Short-link coordinate resolver (`/api/resolve-map-link`)
- **KHQR & Payment**: EMVCo Dynamic KHQR Generator (`src/utils/khqr.ts` + `md5.ts`) + QR Scanner (`jsqr`) + Receipt Image/Bank Slip Verification + Optional Bakong Open API
- **Excel & Print**: ExcelJS (`exceljs`) ជាមួយ Logo ហាង ក្បាលហាង ជួរដេកសរុប និង Thermal Receipt Print (`receiptPrint.ts`)
- **Backend Dual-Runtime**:
  - **Node.js / Express (`server.ts`)**: ប្រើសម្រាប់ Local Development និង Server Deploy (`npm run dev` / `npm start`)
  - **Cloudflare Workers + KV (`worker/index.ts` + `wrangler.jsonc`)**: ប្រើសម្រាប់ Production Edge Hosting (`npm run deploy:cf`)
- **Optional Cloud Sync**: Firebase Realtime Database URL (កំណត់ក្នុងផ្ទាំង Admin Settings)

---

## ២. បញ្ជីឯកសារទាំងអស់ក្នុងគម្រោង (Complete File Inventory)

### A. ឯកសារគោល និងការកំណត់ (Root Configuration)
| ឯកសារ | មុខងារ |
|---|---|
| `index.html` | ទំព័រ HTML គោល, Meta tags (OpenGraph / Twitter), Fonts (`Plus Jakarta Sans`, `Kantumruy Pro`, `JetBrains Mono`) |
| `package.json` | បញ្ជី Dependencies និង Scripts (`dev`, `build`, `start`, `deploy:cf`, `lint`) |
| `wrangler.jsonc` | ការកំណត់ Cloudflare Workers & Assets (`name`, `main`, `assets`) |
| `.env.example` | គំរូអថេរបរិស្ថាន (Bot Token, Admin PIN, SMS OTP, Bakong Token, Session Secret) |
| `metadata.json` | ព័ត៌មាន App, Geolocation permission និង Capabilities |
| `tsconfig.json` / `vite.config.ts` | ការកំណត់ TypeScript និង Vite bundler |

### B. ផ្នែក Frontend (`src/`)
| ឯកសារ | មុខងារ |
|---|---|
| `src/main.tsx` | ចំណុចចាប់ផ្តើម React (`ErrorBoundary` + `App`) |
| `src/App.tsx` | ទំព័រដើមហាង, ម៉ឺនុយ, QR តុ, ការបញ្ជាទិញ, Sync, និងការគ្រប់គ្រងរដ្ឋទូទៅ |
| `src/types.ts` | TypeScript Interfaces (`MenuItem`, `Order`, `Member`, `ShopSettings`, `FinanceEntry`, `ShopReview`) |
| `src/index.css` | Tailwind CSS v4, Typography, Mobile input sizing (`16px`), Thermal Print CSS |
| `src/assets/images/*` | រូបភាពគំរូ Logo, Banner, ភេសជ្ជៈ និងអាហារ (៧ រូបភាព) |

### C. ផ្ទាំង UI Components (`src/components/`)
| Component | មុខងារ |
|---|---|
| `AdminDashboard.tsx` | ផ្ទាំងម្ចាស់ហាង/បុគ្គលិក៖ Orders, POS រហ័ស, ម៉ឺនុយ, QR តុ, សមាជិក, មតិអតិថិជន, ការកំណត់ហាង |
| `AdminFinanceTab.tsx` | សៀវភៅចំណូល-ចំណាយ (USD/KHR), កត់រហ័សបែប Bottom Sheet, តម្រងថ្ងៃ/ខែ, វិភាគប្រភេទ, Export Excel/CSV |
| `CartModal.tsx` | កន្ត្រកទំនិញ, ជម្រើសញ៉ាំនៅហាង/ដឹកជញ្ជូន, Promo & ពិន្ទុសមាជិក, បង្ហាញ KHQR Dynamic & ផ្ទៀងផ្ទាត់ការបង់ប្រាក់ |
| `ItemCustomizerModal.tsx` | ជ្រើសរើសទំហំ កម្រិតផ្អែម ទឹកកក និង Topping បន្ថែម |
| `AuthModal.tsx` | ចូលគណនីតាម Telegram Bot / WebApp, លេខទូរស័ព្ទ OTP, ឬ PIN |
| `ReceiptAndTrackerModals.tsx` | វិក្កយបត្រអតិថិជន, ផ្ទាំងតាមដានស្ថានភាពកម្ម៉ង់, វាយតម្លៃសេវាកម្ម |
| `LiveTrackAndDriver.tsx` | ផែនទីដឹកជញ្ជូនផ្ទាល់សម្រាប់ភ្ញៀវ និងផ្ទាំងអ្នកដឹកជញ្ជូន (Driver Portal) |
| `LocationPickerModal.tsx` | ជ្រើសរើសទីតាំងលើផែនទី Leaflet ឬបិទភ្ជាប់ Link Google Maps |
| `SocialLinksBar.tsx` | ប៊ូតុងទំនាក់ទំនងហាង (Telegram, Facebook, TikTok, Instagram, YouTube, Hotline) |
| `AnimatedIllustrations.tsx` & `TouchFeedbackLayer.tsx` | ចលនា SVG និង Touch feedback សម្រាប់ទូរស័ព្ទ |
| `ErrorBoundary.tsx` | ការពារកុំឱ្យគាំងអេក្រង់ទាំងមូលពេលមាន Error |

### D. ឧបករណ៍ជំនួយ (`src/utils/`)
| ឯកសារ | មុខងារ |
|---|---|
| `cafeUtils.ts` | ម៉ឺនុយគំរូ (`DEFAULT_MENU`), ការកំណត់គំរូ (`DEFAULT_SETTINGS`), គណនាចម្ងាយ & ថ្លៃដឹក, ម៉ោងបើក-បិទភ្នំពេញ, បង្រួមរូបភាព |
| `khqr.ts` & `md5.ts` | បង្កើត EMVCo KHQR Dynamic Payload ជាក់ស្តែង (គាំទ្រ USD/KHR), អាន KHQR ពីរូបភាព, ទាញយក KHQR PNG ស្អាត |
| `excelExport.ts` | បង្កើតតារាង Excel (`.xlsx`) មាន Logo ហាង, ជួរដេកស្អាត, សរុបចំណូល-ចំណាយ និងការលក់ (`exportFinanceWorkbookXlsx`) |
| `receiptPrint.ts` | បង្កើតវិក្កយបត្រសម្រាប់ Print Thermal / Save PNG |
| `i18n.ts` | វចនានុក្រម ២ ភាសា (**ខ្មែរ / English**) និង Template ម៉ឺនុយ |
| `sound.ts` | សំឡេងសារជូនដំណឹងពេលមាន Order ថ្មី និងពេលទូទាត់ជោគជ័យ |

### E. ផ្នែក Backend (`server.ts` និង `worker/index.ts`)
- **Shop & Data**: `GET/PUT /api/shop`, `ALL /api/shop/og-image`, `GET /api/resolve-map-link`
- **Orders & Tracking**: `GET/POST /api/orders`, `DELETE /api/orders/:id`, `POST /api/orders/:id/send-telegram`, `POST /api/orders/:id/feedback`, `POST /api/admin/orders/clear-completed`
- **KHQR Payments**: `POST /api/payments/khqr/create`, `check`, `request-telegram-verify`, `verify-slip`, `GET /api/payments/khqr/pending`, `POST /api/payments/khqr/admin-decide`
- **Auth & Members**: `GET /api/auth/capabilities`, `POST /api/auth/quick-login`, `phone/send-otp`, `phone/verify-otp`, `telegram/verify-widget`, `telegram/init-link`, `telegram/poll-link`, `telegram/verify-webapp`, `GET/PUT /api/auth/me`, `logout`
- **Admin & Accounting**: `POST /api/admin/verify-pin`, `GET/PUT /api/admin/config`, `POST /api/admin/telegram/test`, `bakong/test`, `POST /api/admin/members/:id/points`, `GET/POST /api/admin/finance`, `DELETE /api/admin/finance/:id`
- **Reviews**: `GET/POST /api/reviews`, `DELETE /api/reviews/:id`

---

## ៣. មុខងារសំខាន់ៗសម្រាប់យកធ្វើជាគំរូ

1. **ប្រព័ន្ធកម្ម៉ង់សម្រាប់ភ្ញៀវ (Phone & PC)**:
   - ស្កេន QR តុសម្រាប់ **ញ៉ាំនៅហាង (Dine-In)** ដោយចាក់សោលេខតុស្វ័យប្រវត្តិ
   - កម្ម៉ង់ **ដឹកជញ្ជូន (Delivery)** ជាមួយផែនទី GPS និងគណនាថ្លៃដឹកតាមគីឡូម៉ែត្រ ឬថ្លៃថេរ
   - បង់ប្រាក់ **KHQR Dynamic** ស្វ័យប្រវត្តិតាមទឹកប្រាក់, ផ្ញើរូប Slip បញ្ជាក់, ឬបង់សាច់ប្រាក់
   - គាំទ្រ ២ ភាសា (**ខ្មែរ & អង់គ្លេស**) និងប្រព័ន្ធសន្សំពិន្ទុសមាជិក
2. **ផ្ទាំងម្ចាស់ហាង និងបុគ្គលិក (Admin & POS)**:
   - តាមដាន Order តាមដំណាក់កាល (`Pending` → `Brewing` → `Ready` → `Completed`) + សំឡេងជូនដំណឹង
   - កត់ត្រាការលក់រហ័សនៅ Counter (POS)
   - បង្កើតកូដ QR តាមតុ និង QR KHQR ផ្ទាល់ខ្លួន
   - ផ្ទាំង **ចំណូល & ចំណាយ** បែងចែកថ្ងៃ/ខែ ជា `$ USD` / `៛ KHR` ជាមួយ Bottom Sheet លើទូរស័ព្ទ និងទាញយកតារាង Excel មាន Logo ហាង
3. **ផ្ទាំងអ្នកដឹកជញ្ជូន (Driver Portal)**:
   - បើក Link ដឹកជញ្ជូនដោយផ្ទាល់ ដើម្បីចែករំលែកទីតាំង GPS ផ្ទាល់ទៅកាន់អតិថិជន

---

## ៤. របៀបយកកូដនេះទៅបើកហាងថ្មី (Quick Template Checklist)

1. **ទាញយកគម្រោងទាំងមូល**:
   - ប្រើប៊ូតុង **Download / Export** ក្នុងកម្មវិធីដើម្បីយក Source Code ទាំងអស់ ឬ Clone ពី Repository។
2. **ដំឡើង និងសាកល្បងលើកុំព្យូទ័រ**:
   ```bash
   npm install
   cp .env.example .env
   npm run dev
   ```
   បើកលើ Browser: `http://localhost:3000`
3. **ប្តូរព័ត៌មានហាងថ្មី (Rebrand)**៖
   - ចូលផ្ទាំង **Admin Settings** (PIN ដើម៖ `1234` ឬកំណត់ក្នុង `.env` → `ADMIN_PIN`)
   - កែ **Brand Title, Shop Name, Logo, Banner**, ទីតាំង GPS ហាង, ម៉ោងបើក-បិទ, និង **Bakong ID / KHQR**
   - កែឈ្មោះកញ្ចប់ Worker ក្នុង `wrangler.jsonc` (`"name": "your-shop-name"`) និង Title ក្នុង `index.html` / `metadata.json`
   - កែម៉ឺនុយដំបូងក្នុង `src/utils/cafeUtils.ts` (`DEFAULT_MENU`, `DEFAULT_SETTINGS`) បើចង់ផ្លាស់ប្តូរមុខម្ហូបលំនាំដើម
4. **ភ្ជាប់សេវាកម្មបន្ថែម (Optional)**៖
   - **Telegram Bot**: បង្កើត Bot នៅ `@BotFather` រួចបញ្ចូល Token & Chat ID ក្នុង Admin Settings (ឬ `.env`)
   - **Database អចិន្ត្រៃយ៍**: ភ្ជាប់ Cloudflare KV Namespace ឈ្មោះ `CAFE_KV` ឬបិទភ្ជាប់ Firebase Realtime Database URL
5. **បង្ហោះឡើង Internet (Deploy)**៖
   - Cloudflare Workers: `npm run deploy:cf`
   - Node Server (VPS/Cloud Run): `npm run build` រួច `npm start`
