/**
 * Shared accessibility patch for Experience Builder apps. Version 1.0.0.
 *
 * Why this exists: a few parts that Esri ships (the builder Window, the Views
 * Navigation and Menu widgets, the layer list component, the Select dropdown
 * and the Text widget) put ARIA roles and attributes on the page that fail
 * WCAG 2.1 AA scans (axe 4.10.2), and there is no setting to change them.
 * This module corrects that markup after the page renders.
 *
 * It only touches the specific patterns listed below, it is safe to call from
 * several widgets (the first call installs it, later calls do nothing), and it
 * does not run inside the builder.
 *
 * To switch it off for a page, set `window.__cgjA11yPatchOff = true` before the
 * widgets load.
 *
 * Checked against Experience Builder 1.22 (December 2026). Re-check after each
 * Experience Builder upgrade: if Esri fixes an item, delete its function here.
 *
 * Master copy: your-extensions/widgets/_shared/a11y-patch.ts. Widgets carry a
 * copy in src/shared/a11y-patch.ts, the same way they carry beacon.ts.
 */

export const A11Y_PATCH_VERSION = '1.0.0'

const INSTALL_FLAG = '__cgjA11yPatch'
const OFF_FLAG = '__cgjA11yPatchOff'
const MARK = 'data-cgj-a11y'
const DEFAULT_WINDOW_LABEL = 'Window'

const cleanText = (value: string | null | undefined): string =>
  (value || '').replace(/[\s\ufeff]+/g, ' ').trim()

/**
 * 1. Builder Window.
 * Esri renders <div role="dialog" aria-modal="true"> around
 * <div role="document" aria-modal="true" aria-label="Window">.
 * aria-modal is not allowed on role="document" (axe: aria-allowed-attr), and
 * the dialog itself has no name, so screen readers only say "Window".
 * Fix: drop aria-modal from the inner element and name the dialog from the
 * window's own label, or from its first line of text when the label is still
 * the default.
 */
function fixWindows (): void {
  document.querySelectorAll('.modal-dialog[role="document"]').forEach((inner) => {
    if (inner.hasAttribute('aria-modal')) inner.removeAttribute('aria-modal')

    const outer = inner.closest('[role="dialog"]')
    if (!outer) return
    const ours = outer.getAttribute(MARK) === 'window'
    if (!ours && (outer.hasAttribute('aria-label') || outer.hasAttribute('aria-labelledby'))) return

    const label = cleanText(inner.getAttribute('aria-label')) || cleanText(outer.getAttribute(`${MARK}-label`))
    let name = label && label !== DEFAULT_WINDOW_LABEL ? label : ''
    if (!name) {
      const texts = Array.from(inner.querySelectorAll('.widget-text'))
        // innerText keeps a break between paragraphs, so two lines do not run together.
        .map((el) => cleanText((el as HTMLElement).innerText || el.textContent))
        .filter((text) => text.length > 2)
      name = (texts[0] || label).slice(0, 90)
    }
    if (!name) return

    if (outer.getAttribute('aria-label') !== name) outer.setAttribute('aria-label', name)
    if (!ours) outer.setAttribute(MARK, 'window')
    // Keep the original label so a later pass can still read it, then remove
    // it from the inner element so the name is not announced twice.
    if (inner.hasAttribute('aria-label')) {
      outer.setAttribute(`${MARK}-label`, cleanText(inner.getAttribute('aria-label')))
      inner.removeAttribute('aria-label')
    }
  })
}

/**
 * 2. Views Navigation and Menu widgets.
 * Esri wraps a role="tablist" (or role="navigation") list in an element with
 * role="menu". A menu may only hold menu items (axe: aria-required-children).
 * Fix: remove the menu role when the element holds no menu items.
 */
function fixNavRoles (): void {
  document.querySelectorAll('.jimu-nav[role="menu"]').forEach((nav) => {
    if (nav.querySelector('[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]')) return
    if (!nav.querySelector('[role="tablist"], [role="navigation"]')) return
    nav.removeAttribute('role')
    nav.setAttribute(MARK, 'nav')
  })
}

/**
 * 3. Layer list (arcgis-layer-list, built on calcite-list).
 * Each group layer renders a nested calcite-list with its own role="treegrid"
 * and live regions inside the parent's role="rowgroup". A rowgroup may only
 * hold rows (axe: aria-required-children).
 * Fix: make the nested list's wrappers presentational so its rows belong to
 * the one top-level treegrid (the rows already carry aria-level), and hide the
 * nested lists' duplicate live regions. The top-level list is left alone.
 */
const observedLayerLists = new WeakSet<Node>()

function fixLayerLists (schedule: () => void): void {
  document.querySelectorAll('arcgis-layer-list').forEach((layerList) => {
    const root = (layerList as HTMLElement).shadowRoot
    if (!root) return

    if (!observedLayerLists.has(root)) {
      observedLayerLists.add(root)
      // The page-level observer cannot see inside a shadow root.
      new MutationObserver(schedule).observe(root, { childList: true, subtree: true })
    }

    root.querySelectorAll('calcite-list-item calcite-list').forEach((nested) => {
      const nestedRoot = (nested as HTMLElement).shadowRoot
      if (!nestedRoot) return
      const table = nestedRoot.querySelector('.table')
      const container = nestedRoot.querySelector('.table-container')
      if (table && table.getAttribute('role') !== 'presentation') {
        table.setAttribute('role', 'presentation')
        table.removeAttribute('aria-label')
      }
      if (container && container.getAttribute('role') !== 'presentation') {
        container.setAttribute('role', 'presentation')
      }
      nestedRoot.querySelectorAll('[aria-live]').forEach((live) => {
        if (live.getAttribute('aria-hidden') !== 'true') live.setAttribute('aria-hidden', 'true')
      })
    })
  })
}

/**
 * 4. Select dropdown buttons with no accessible name.
 * Some Esri dropdowns (for example the List widget's sort menu) render
 * <button role="combobox"> with no label (axe: button-name).
 * Fix: name the button from the text it shows, and keep it in step when the
 * selection changes. Buttons that already have a name are left alone.
 */
function fixComboNames (): void {
  document.querySelectorAll('button[role="combobox"]').forEach((el) => {
    const button = el as HTMLButtonElement
    const ours = button.getAttribute(MARK) === 'combo'
    if (!ours) {
      if (button.hasAttribute('aria-label') || button.hasAttribute('aria-labelledby')) return
      if (button.labels && button.labels.length > 0) return
      if (cleanText(button.getAttribute('title'))) return
    }
    const text = cleanText(button.textContent)
    if (!text) return
    if (button.getAttribute('aria-label') !== text) button.setAttribute('aria-label', text)
    if (!ours) button.setAttribute(MARK, 'combo')
  })
}

/**
 * 5. Text widgets that scroll.
 * When a Text widget's content is taller than its box, Esri's scroll container
 * cannot be reached with the keyboard (axe: scrollable-region-focusable,
 * WCAG 2.1.1). This happens at some screen sizes and not others.
 * Fix: make the container focusable while it overflows and has nothing
 * focusable inside, so arrow keys can scroll it. The tab stop is removed again
 * when the content fits.
 */
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'

function fixScrollables (): void {
  document.querySelectorAll('.jimu-scrollable-scroll-container').forEach((el) => {
    const box = el as HTMLElement
    const ours = box.getAttribute(MARK) === 'scroll'
    const overflows = box.scrollHeight > box.clientHeight || box.scrollWidth > box.clientWidth
    if (overflows) {
      if (box.hasAttribute('tabindex')) return
      if (box.querySelector(FOCUSABLE)) return
      box.setAttribute('tabindex', '0')
      box.setAttribute(MARK, 'scroll')
    } else if (ours) {
      box.removeAttribute('tabindex')
      box.removeAttribute(MARK)
    }
  })
}

/**
 * Installs the patch once per page. Safe to call from any number of widgets.
 */
export function installA11yPatch (): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const w = window as any
  if (w[OFF_FLAG] || w[INSTALL_FLAG]) return
  // Leave the builder canvas alone.
  if (w.jimuConfig?.isInBuilder) return
  if (typeof MutationObserver === 'undefined') return

  let timer: ReturnType<typeof setTimeout> | null = null
  const schedule = (): void => {
    if (timer) return
    timer = setTimeout(() => {
      timer = null
      run()
    }, 250)
  }

  const run = (): void => {
    if (w[OFF_FLAG]) return
    const steps: Array<() => void> = [
      fixWindows,
      fixNavRoles,
      () => { fixLayerLists(schedule) },
      fixComboNames,
      fixScrollables
    ]
    steps.forEach((step) => {
      try { step() } catch { /* one failed step must not stop the others */ }
    })
  }

  w[INSTALL_FLAG] = { version: A11Y_PATCH_VERSION, run }

  const start = (): void => {
    if (!document.body) return
    new MutationObserver(schedule).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['role', 'aria-modal']
    })
    window.addEventListener('resize', schedule)
    run()
    // Web components finish rendering after the first pass.
    ;[1000, 3000, 7000, 15000].forEach((delay) => { setTimeout(run, delay) })
  }

  if (document.body) start()
  else document.addEventListener('DOMContentLoaded', start, { once: true })
}
