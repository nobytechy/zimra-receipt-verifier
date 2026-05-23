/**
 * ZIMRA Receipt Verifier — shared verify module.
 *
 * Calls the public Supabase RPC `fdms_verify_receipt(p_invoice_no)` exposed
 * by zimFDMS (zimrafdms.netlify.app). The RPC returns ONLY public receipt
 * fields — no merchant secrets — so the anon key is safe to ship inside
 * the extension.
 *
 * Built by Noby Tebulo · https://nobie.netlify.app
 */

const SUPABASE_URL = 'https://zjnxowlpiuujofmxsyfq.supabase.co'
// Public anon key — safe to ship; RLS + RPC grants restrict what it can read.
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpqbnhvd2xwaXV1am9mbXhzeWZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1Nzk2ODUsImV4cCI6MjA5NDE1NTY4NX0.BxZ6Amc_sP1rp9nxmLS4V8zoEwxd6M85qDJf_-azcQo'

export const ZIMFDMS_HOME = 'https://zimrafdms.netlify.app'

/**
 * INV-XXXXXXX-N — zimFDMS's invoice-number pattern.
 * Returns the normalised reference (uppercase) or null.
 */
export function extractInvoiceRef(text) {
  if (!text) return null
  const s = String(text).trim()
  const m = s.match(/INV-\d{4,}-\d+/i)
  return m ? m[0].toUpperCase() : null
}

/**
 * Find every INV-* match in a longer string.
 * @returns {string[]}
 */
export function findAllInvoiceRefs(text) {
  if (!text) return []
  const matches = String(text).match(/INV-\d{4,}-\d+/gi) || []
  return [...new Set(matches.map((m) => m.toUpperCase()))]
}

/**
 * Verify a receipt by calling the Supabase RPC. Returns the receipt blob
 * on success or { error } on failure.
 */
export async function verifyReceipt(invoiceNo) {
  const ref = extractInvoiceRef(invoiceNo) || String(invoiceNo || '').trim()
  if (!ref) return { error: 'Invoice number required.' }

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/fdms_verify_receipt`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_invoice_no: ref }),
    })
    if (!res.ok) {
      const t = await res.text().catch(() => '')
      return { error: `HTTP ${res.status}: ${t.slice(0, 200)}` }
    }
    const data = await res.json()
    if (!data) return { error: `No receipt found for ${ref}.` }
    return { data, ref }
  } catch (err) {
    return { error: err.message || 'Network error' }
  }
}
