# ZIMRA Receipt Verifier

[![Chrome Web Store](https://img.shields.io/badge/Chrome-coming%20soon-9C1C2A?style=flat-square&logo=googlechrome&logoColor=white)](#)
[![Firefox Add-ons](https://img.shields.io/badge/Firefox-coming%20soon-D89A00?style=flat-square&logo=firefoxbrowser&logoColor=white)](#)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0F172A?style=flat-square)](#)

> Right-click any ZIMRA fiscal receipt number on the web and **instantly verify it's genuine**. Built as a companion to [zimFDMS](https://zimrafdms.netlify.app) — the open-source ZIMRA Fiscalisation bridge service.

---

## What it does

A small, fast, cross-browser extension (Chrome + Firefox, Manifest V3) that lets anyone confirm whether a fiscal receipt is real:

- **Auto-detects `INV-XXXXXXX-N` patterns on every page** and tags them with a small "✓ Verify" badge. One click → opens the public verification page on **zimrafdms.netlify.app**.
- **Right-click any selected text** → "Verify ZIMRA receipt" — works on emails, screenshots of receipts (text only), bank statements, anywhere.
- **Toolbar icon** → quick input, type or paste an invoice number, see the verified result inline.
- **Recent verifications** kept locally for one click re-checking.

All verification calls hit a public Supabase RPC that returns only customer-facing receipt fields — no merchant data is exposed.

---

## Install (developer mode)

While the extension is awaiting Chrome Web Store / Firefox AMO review:

**Chrome / Edge / Brave / Opera**
1. Visit `chrome://extensions`
2. Turn on **Developer mode** (top-right)
3. Click **Load unpacked** and pick this folder
4. Done — the red Z icon appears in your toolbar

**Firefox**
1. Visit `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on**
3. Select **`manifest.json`** inside this folder
4. Done — the icon appears next to the URL bar

---

## How it works

```
              ┌────────────────────────────────────┐
              │  Any web page                      │
              │                                    │
              │  Receipt INV-1234567-1   [✓ Verify]│  ← inline badge added
              │                          ↓         │
              └────────────────────────────────────┘
                                ↓ click
       ┌─────────────────────────────────────────────────┐
       │ Public Supabase RPC: fdms_verify_receipt(p_ref) │
       │ — returns ONLY customer-facing fields           │
       └─────────────────────────────────────────────────┘
                                ↓
               https://zimrafdms.netlify.app/verify/INV-…
                                ↓
       ┌────────────────────────────────────────┐
       │ Genuine receipt found ✓                │
       │ Merchant: Sample Trader · TIN 1000...  │
       │ Total: USD 14.20                       │
       │ FDMS Signature: zR-abc123...           │
       └────────────────────────────────────────┘
```

The full lifecycle of how those receipts get fiscalised in the first place lives at [github.com/nobytechy/zimraFDMS](https://github.com/nobytechy/zimraFDMS).

---

## File map

```
zimra-receipt-verifier/
├── manifest.json          # Manifest V3, cross-browser (Chrome + Firefox)
├── background.js          # Service worker — context menu + message bus
├── content.js + content.css  # Auto-detects + tags receipt numbers
├── popup/                 # Toolbar icon UI
│   ├── popup.html
│   ├── popup.js
│   └── popup.css
├── lib/
│   └── verify.js          # Shared verify() — calls the public RPC
├── icons/                 # 16 / 48 / 128 px PNGs
└── README.md
```

No build step. No bundler. Plain JS modules. Ships as-is.

---

## Privacy

- The extension **does not** collect, log or transmit personal data.
- The only network calls go to `zjnxowlpiuujofmxsyfq.supabase.co` (the zimFDMS Supabase project) and only when you actively trigger a verification.
- "Recent verifications" are kept in your browser's local storage and never leave your device.
- Open the source files in this folder if in doubt — there are about 250 lines of code total.

---

## Built by

**Noby Tebulo** — Full-stack developer · Harare, Zimbabwe
[nobie.netlify.app](https://nobie.netlify.app) · [GitHub](https://github.com/nobytechy) · [LinkedIn](https://linkedin.com/in/nobytechy) · nobytechy@gmail.com

Companion to **[zimFDMS](https://zimrafdms.netlify.app)** — the open-source ZIMRA Fiscalisation bridge service. Both are open-source. Both ship the way ZIMRA's v7.2 spec demands.

---

## License

MIT — do whatever you like. Attribution to Noby Tebulo appreciated where convenient.
