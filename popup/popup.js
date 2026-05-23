/**
 * Popup logic — handles form submit, renders result, lists recent verifications.
 * Talks to the background service worker so caching + recent list are shared
 * across the popup, content script and context menu paths.
 *
 * Built by Noby Tebulo · https://nobie.netlify.app
 */

const form     = document.getElementById('verify-form')
const input    = document.getElementById('inv-input')
const btn      = document.getElementById('verify-btn')
const resultEl = document.getElementById('result')
const recentEl = document.getElementById('recent')
const recentUl = document.getElementById('recent-list')
const clearBtn = document.getElementById('clear-recent')

const ZIMFDMS_HOME = 'https://zimrafdms.netlify.app'

function send(type, payload = {}) {
  return new Promise((resolve) => chrome.runtime.sendMessage({ type, ...payload }, resolve))
}

function fmtMoney(amount, currency = 'USD') {
  const n = Number(amount) || 0
  return `${currency} ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function renderResult({ data, ref, error }) {
  resultEl.classList.remove('hidden')
  if (error || !data) {
    resultEl.innerHTML = `<div class="result-bad">⚠ ${escapeHtml(error || 'Receipt not found.')}</div>`
    return
  }
  const seller = escapeHtml(data.merchant_name || 'Unknown merchant')
  const items  = (data.lines || []).length
  resultEl.innerHTML = `
    <div class="result-ok">
      <span class="badge">✓ Genuine · FDMS signed</span>
      <h3>${escapeHtml(ref)}</h3>
      <p class="meta">${seller}${data.merchant_tin ? ' · TIN ' + escapeHtml(data.merchant_tin) : ''}</p>
      <p class="meta">${items} item${items === 1 ? '' : 's'} · ${escapeHtml(new Date(data.receipt_date || data.created_at).toLocaleString())}</p>
      <div class="total">${fmtMoney(data.receipt_total, data.receipt_currency)}</div>
      <a class="full" href="${ZIMFDMS_HOME}/verify/${encodeURIComponent(ref)}" target="_blank" rel="noopener noreferrer">View full receipt →</a>
    </div>
  `
}

async function loadRecent() {
  const recent = await send('GET_RECENT')
  if (!recent || recent.length === 0) { recentEl.classList.add('hidden'); return }
  recentEl.classList.remove('hidden')
  recentUl.innerHTML = recent.map((r) => `
    <li data-ref="${escapeHtml(r.ref)}">
      <span class="ref">${escapeHtml(r.ref)}</span>
      <span class="merch">${escapeHtml(r.merchantName || '—')}</span>
      <span class="amt">${fmtMoney(r.total, r.currency)}</span>
    </li>
  `).join('')
  for (const li of recentUl.querySelectorAll('li')) {
    li.addEventListener('click', () => {
      input.value = li.dataset.ref
      form.requestSubmit()
    })
  }
}

clearBtn.addEventListener('click', async () => {
  await send('CLEAR_RECENT')
  loadRecent()
})

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  const ref = input.value.trim()
  if (!ref) return
  btn.disabled = true; btn.textContent = '…'
  resultEl.classList.remove('hidden')
  resultEl.innerHTML = `<div class="result-bad" style="background:#FFFBEB;border-color:#FDE68A;color:#92400E">Looking up ${escapeHtml(ref)}…</div>`
  const r = await send('VERIFY', { ref })
  renderResult(r)
  btn.disabled = false; btn.textContent = 'Verify'
  loadRecent()
})

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

// Initial load
loadRecent()
input.focus()
