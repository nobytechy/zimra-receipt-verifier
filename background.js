/**
 * ZIMRA Receipt Verifier — background service worker.
 *
 * Owns:
 *   - Right-click context menu on selected text → "Verify ZIMRA receipt"
 *   - Right-click context menu on links / images that contain INV-*
 *   - Message bus between content scripts / popup / panel
 *   - Storing recent verifications in chrome.storage.local
 *
 * Built by Noby Tebulo · https://nobie.netlify.app
 */

import { extractInvoiceRef, verifyReceipt, ZIMFDMS_HOME } from './lib/verify.js'

const MENU_ID = 'zimra-verify-selection'

// ─── Context menu registration ────────────────────────────────────────────
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Verify ZIMRA receipt: "%s"',
    contexts: ['selection'],
  })
})

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID) return
  const ref = extractInvoiceRef(info.selectionText)
  if (!ref) {
    // Selection didn't match — open the verify page with the raw selection
    // so the user can fix it inline.
    const q = encodeURIComponent((info.selectionText || '').slice(0, 64))
    chrome.tabs.create({ url: `${ZIMFDMS_HOME}/verify?q=${q}` })
    return
  }
  // Hand off to the live verify page — recruiter-friendly: opens our
  // branded URL in a new tab with the result already rendered.
  chrome.tabs.create({ url: `${ZIMFDMS_HOME}/verify/${ref}` })
})

// ─── Message bus ─────────────────────────────────────────────────────────
// Popup + content script call verifyReceipt via background so the result
// is centrally cached and recent verifications are shared everywhere.
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'VERIFY') {
    verifyReceipt(msg.ref).then(async (result) => {
      if (result.data) await rememberRecent(result.ref, result.data)
      sendResponse(result)
    })
    return true   // keep the channel open for the async response
  }
  if (msg?.type === 'GET_RECENT') {
    chrome.storage.local.get({ recent: [] }).then(({ recent }) => sendResponse(recent))
    return true
  }
  if (msg?.type === 'CLEAR_RECENT') {
    chrome.storage.local.set({ recent: [] }).then(() => sendResponse({ ok: true }))
    return true
  }
})

async function rememberRecent(ref, data) {
  const { recent = [] } = await chrome.storage.local.get({ recent: [] })
  const entry = {
    ref,
    merchantName: data.merchant_name,
    total: data.receipt_total,
    currency: data.receipt_currency,
    when: Date.now(),
  }
  // De-dupe + cap at 10
  const next = [entry, ...recent.filter((r) => r.ref !== ref)].slice(0, 10)
  await chrome.storage.local.set({ recent: next })
}
