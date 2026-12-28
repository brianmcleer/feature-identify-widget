# Changelog

## 1.3.6 (2026-12-28)

- Accessibility (WCAG 2.4.4): the default link text is now "Open link" (it was "Click here for more info."). Existing widgets keep the link text saved in their settings.

## 1.3.5 (2026-12-04)

- Esri check against Maps SDK for JavaScript 5.2.0 (the version Experience Builder 1.22 ships).
- Accessibility: error messages are announced (`role="alert"`); warnings and the no-result note are announced politely (`role="status"`).
- Language: five data source error messages that could show in the widget were hard-coded English. They now come from the translation file (`errRuntimeDataSource`, `errMapCannotRegister`, `errDataSourceNoLayer`, `errDataSourceNoLayerReturned`, `errLayerNotLinked`). Other languages show English for these until the next localize run.
- Popups: the widget now takes over map clicks with `mapComponent.popupDisabled` (Maps SDK 5.2 deprecates `view.popupEnabled`). The value it finds is restored when the widget closes or leaves popup mode, and is never forced on. Every popup the widget opens lifts the switch for that moment only. `view.popupEnabled`, `view.openPopup` and `view.closePopup` are used only when the map has no map component. Switching maps gives the previous map its own value back.
- Popups: removed the deprecated `view.popup` fallbacks (open, close, no-result popup, and the selection watch). The Experience Builder 1.22 Map widget always provides the popup component, so these never ran. `esri/core/reactiveUtils` is no longer loaded.
- Titles: configured layers without a title field or title expression now follow Esri's order: service popup title (with `{FIELD}` tokens filled), first attribute table column, label field, display field, object id. The layer name is still the last fallback. Title sources are read once when the layer loads, so the widget's own popup template never feeds back into later titles.
- Settings: the layer test's "HTTP <status>" and "service error" messages come from the translation file (`testHttpStatus`, `testServiceError`).
- Docs: README requirements name Experience Builder 1.22.

## 1.3.4 (2026-11-25)

- Fixed: placed as a hidden 0 x 0 widget, Feature Identify showed a small white square with a help button in the corner of the map. Experience Builder gives every layout item a 16 x 16 px minimum, so the widget now draws nothing of its own (no background, shadow, help button, first-run hint or messages) when its box is under 40 px wide or tall. Map clicks, popups and the diagnostic overlay work as before.

## 1.3.3 (2026-09-18)

- Settings: a **Show help guide** option. Turn it off and the question-mark button and the first-run hint both disappear; the guide itself is untouched. Undefined means on, so apps configured before this release keep their help button.

## 1.3.2 (2026-09-18)

- Security: the beacon's session id now falls back to `crypto.getRandomValues` and then to a clock value instead of `Math.random`, which CodeQL flags as insecure randomness (shared beacon 1.1.1). The id only groups one page load's events; it is never a secret or a credential.
- Build: `tsconfig.json` is `jsx: react-jsx` with `jsxImportSource: @emotion/react`, matching the Experience Builder client. ts-loader reads the widget tsconfig, and the previous classic `jsx: react` setting made the settings panel and runtime fail with "Cannot convert undefined or null to object" after a full rebuild. No functional change.

## 1.3.1 (2026-09-18)

- Added: anonymous usage and error telemetry (shared beacon module; off unless the portal publishes an exb-beacon-sink table; telemetry: false in config disables it).

## 1.3.0 (2026-09-17)

### Added

- In-widget help guide (Help button, searchable guide, first-run hint).
- Packaging: the Visual Studio editor shims are no longer in the release zip. `publish.ps1` strips them from a staging copy (`$ReleaseOnlyExclude`) and refuses to zip if any ambient `declare module` of react, jimu or esri survives. The shims stay in the GitHub repo; clone users delete them before building.
- Editor: widget-level `tsconfig.json` moved to the self-contained mode B setup for Experience Builder 1.21 (pnpm): no `paths`, `"types": []`, master `src/exb-editor-shims.d.ts` copied from `widgets\_vs`, widget-specific declarations in `src/vendor-shims.d.ts`. `npx tsc -p .` reports 0 errors. Webpack output is unchanged (jsx settings kept).

## 1.1.2 (2026-09-02)

### Fixed

- The widget no longer writes to the browser console unless the diagnostic overlay is enabled (settings switch or fi_debug=1).

## 1.1.1 (2026-09-02)

### Fixed

- Right-click and middle-click on the map no longer trigger identify or open a popup. Only the primary mouse button (and touch or pen taps) identifies, so context menus and other widgets can use the secondary buttons.

## 1.1.0 (2026-09-02)

### Added

- Per-layer configuration. Each configured REST layer now has its own name, enabled switch, title field, title expression, hidden fields, format rules, and Arcade expressions, and layers can be reordered. Existing single-URL configurations are converted automatically the first time the settings panel opens, and version 1 and 2 XML files convert on import.
- Test button beside each layer URL. It queries the service from the browser and reports the layer name, geometry type, record count, and response time. Inline warnings flag direct ArcGIS Server ports (such as :6443), http URLs, URLs without a layer number, and URLs that are not ArcGIS REST endpoints.
- Field format rules per layer: number, integer, currency (USD), percent, date, and date-time with decimals, prefix, and suffix, plus link rules that build a URL from a template using {FIELD_NAME} tokens.
- Selection messaging. The selected result is published as a DataRecordsSelectionChange message (new "Notify other widgets of the selected result" setting, on by default) so Table, Property Report, and other widgets can respond to identify clicks.
- Spanish (es) translations for the runtime and settings panel.
- Copy and Clear buttons on the diagnostic overlay.
- A "Reuse results for repeated clicks" performance setting, and the widget version shown in the settings panel footer.
- XML configuration format version 3 with a layers section.

### Changed

- Arcade expressions are compiled once at startup (and after settings changes) and evaluated concurrently for every feature; features returned by a query build their popup content in parallel.
- Each configured layer query is bounded to 8 seconds and reported as a partial failure if it stalls, so one slow endpoint cannot hold the popup.
- A repeat click at the same place at the same scale is answered from a short-lived result cache (60 seconds by default, configurable, 0 disables).
- Changing titles, expressions, hidden fields, or formats no longer tears down and rebuilds the runtime layers; only a change to the set of layer URLs does.
- Manifest and package version updated to 1.1.0.

## 1.0.3 (2026-09-02)

### Fixed

- Intermittent missing configured results on the first app load, recoverable only by reloading the app. A runtime data source left half-built or destroyed by a startup race or page navigation was reused unvalidated under its fixed id, poisoning every later click in the session. The widget now health-checks a reused data source with a bounded wait and rebuilds it when it is destroyed, unready, or carries a destroyed layer.
- A failed configured-layer query now evicts its cached layer entry, so the next click rebuilds it fresh instead of failing for the rest of the session.
- Identify queries fall back to the map bridge layer if the dedicated query layer has been destroyed.

### Changed

- Visual Studio type errors resolved (1.0.2): id declared on WidgetProps, and Object.values results typed at all three call sites. No runtime behavior change.
- Manifest and package version updated to 1.0.3.

## 1.0.0 (2026-08-26)

First public release on GitHub.

### Features

- One coordinated native popup per map click, combining web map popup layers and one or more configured REST identify layers.
- Popup source modes: map layers only, configured REST layers only, or both combined.
- Native map popup results always appear first; configured REST endpoint results are appended last.
- Duplicate removal by layer URL and ObjectID, REST service path and ObjectID, or GlobalID. The web map's graphic is preferred only when it can actually render a popup, so a map layer with a broken or missing popup configuration cannot swallow the configured result.
- Configured endpoint results are registered as runtime Experience Builder data sources and hidden JimuLayerView instances, so the native popup data-action menu (Add marker, View in table, Export, and other app actions) works on them.
- The hidden runtime bridge layer is starved of drawing (definitionExpression 1=0), so it never re-downloads the configured service. Identify queries run against a separate query layer that is never added to the map.
- Automatic popup suppression uses the supported JimuMapView.disableClickOpenPopup() and enableClickOpenPopup() API, the same pattern Esri's built-in map tools use, with view.popupEnabled retained as a fallback.
- Every popup open and close call is time-bounded; a stalled strategy falls through to the next one, and map popup sources are bounded to 6 seconds per click so a slow layer cannot block the popup.
- If no popup path succeeds, the first identify result is rendered in the widget body with a notice, so a map tap never ends in silence.
- Selected-feature highlighting that follows popup selection without panning, recentering, or rescaling the map. The native Zoom To action remains the only navigation path.
- Field aliases, coded-value descriptions, date formatting, hyperlinks, title fields, and hidden fields for configured REST results.
- Custom Arcade title expressions, scalar row expressions, and full Popup Element expressions for configured REST results.
- Configurable click tolerance, per-layer and total result limits, no-result popup, and highlight outline style.
- XML configuration export and import.
- Legacy panel display mode for configured-layer-only workflows.
- Controller-state awareness: a closed or hidden widget releases popup ownership and stops handling map clicks.
- Troubleshooting tools: a diagnostic overlay switch in the settings panel, or add fi_debug=1 to the app URL, to see a live on-screen event log of what each map tap did on any device, including phones.
