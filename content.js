/**
 * Content script — runs on every page, looks for INV-XXXXXXX-N patterns
 * and tags them with a small clickable "✓ Verify" badge. One click opens
 * zimrafdms.netlify.app/verify/{ref} in a new tab.
 *
 * Designed to be unobtrusive: skips inputs, code blocks and elements that
 * already have a badge. Re-scans when DOM mutates so SPAs work too.
 *
 * Built by Noby Tebulo · https://nobie.netlify.app
 */

(function () {
  const INV_RE = /\bINV-\d{4,}-\d+\b/g
  const TAGGED = 'data-zimra-verified'
  const SKIP_TAGS = new Set(['INPUT', 'TEXTAREA', 'SCRIPT', 'STYLE', 'CODE', 'PRE', 'OPTION', 'SELECT'])
  const HOME = 'https://zimrafdms.netlify.app'

  function shouldSkip(node) {
    let el = node.parentElement
    while (el) {
      if (SKIP_TAGS.has(el.tagName)) return true
      if (el.isContentEditable) return true
      if (el.classList && el.classList.contains('zimra-skip')) return true
      el = el.parentElement
    }
    return false
  }

  function scan(root = document.body) {
    if (!root) return
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !INV_RE.test(node.nodeValue)) return NodeFilter.FILTER_SKIP
        INV_RE.lastIndex = 0   // reset after .test()
        if (shouldSkip(node)) return NodeFilter.FILTER_REJECT
        if (node.parentElement?.dataset && node.parentElement.dataset.zimraTagged) return NodeFilter.FILTER_REJECT
        return NodeFilter.FILTER_ACCEPT
      },
    })

    const targets = []
    let n
    while ((n = walker.nextNode())) targets.push(n)

    for (const textNode of targets) {
      tagInvoiceRefs(textNode)
    }
  }

  function tagInvoiceRefs(textNode) {
    const text = textNode.nodeValue
    const matches = [...text.matchAll(INV_RE)]
    if (matches.length === 0) return

    const frag = document.createDocumentFragment()
    let cursor = 0
    for (const m of matches) {
      const before = text.slice(cursor, m.index)
      if (before) frag.appendChild(document.createTextNode(before))

      const ref = m[0].toUpperCase()
      const wrapper = document.createElement('span')
      wrapper.className = 'zimra-inline-ref'
      wrapper.dataset.zimraTagged = '1'
      wrapper.appendChild(document.createTextNode(m[0]))

      const badge = document.createElement('a')
      badge.className = 'zimra-verify-badge'
      badge.href = `${HOME}/verify/${ref}`
      badge.target = '_blank'
      badge.rel = 'noopener noreferrer'
      badge.title = `Verify this ZIMRA receipt on zimrafdms.netlify.app — added by ZIMRA Receipt Verifier by Noby Tebulo`
      badge.textContent = '✓ Verify'
      wrapper.appendChild(badge)
      frag.appendChild(wrapper)

      cursor = m.index + m[0].length
    }
    const tail = text.slice(cursor)
    if (tail) frag.appendChild(document.createTextNode(tail))

    textNode.parentNode.replaceChild(frag, textNode)
  }

  // Initial pass + observe future mutations so SPA route changes are caught.
  function init() {
    scan()
    const obs = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const added of m.addedNodes) {
          if (added.nodeType === 1) scan(added)
          else if (added.nodeType === 3 && added.parentElement) scan(added.parentElement)
        }
      }
    })
    obs.observe(document.body, { childList: true, subtree: true })
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
