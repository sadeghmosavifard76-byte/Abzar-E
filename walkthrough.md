# Security Summary

**Reviewed Files**: 17
**Issues Resolved**: 2

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| HTML Attribute Injection | `src/utils/offlineHtmlGenerator.ts` | 430 | In the standalone offline HTML generator, Quick Message bodies and IDs were interpolated directly inside `onclick="..."` double/single-quoted HTML attributes (`copyStr(JSON.stringify(...))` and `delMsgOffline(...)`), allowing double/single quotes in edited or imported messages to break out of the attribute and execute scripts. | High | Fixed | Replaced inline string/JSON interpolation in `onclick` handlers with a numeric index lookup (`renderedMsgsCache[idx]`) via `copyMsgIdx(idx, this)`, `startEditMsgIdx(idx)`, `askDelMsgIdx(idx)`, and `confirmDelMsgIdx(idx)`, and added single-quote escaping (`&#39;`) in `escHtml()` plus Unicode line-separator escaping (`\u2028`, `\u2029`) in `safeJsonForHtml()`. |
| Unvalidated Backup & Storage Parsing | `src/data/defaults.ts`, `src/components/SingleFileExportModal.tsx`, `src/utils/offlineHtmlGenerator.ts` | 681, 325, 130 | Imported JSON backups and `localStorage` payloads were merged directly onto `DEFAULT_SETTINGS` without schema validation, allowing malformed nested arrays/primitives or prototype keys (`__proto__`) to corrupt state or cause runtime errors. | Medium | Fixed | Added `sanitizeSettings()` in `src/data/defaults.ts` (and `sanitizeS()` in `offlineHtmlGenerator.ts`) to allowlist keys, exclude prototype keys (`__proto__`, `constructor`, `prototype`), enforce numeric bounds/types, and fall back safely to valid defaults. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Client-Side Architecture & Secrets | `.env.example`, `src/App.tsx` | Purely client-side offline toolkit with zero external API calls, zero embedded API keys/secrets, and zero external CDN scripts in generated standalone HTML. |
| Camera & Media Permissions | `src/components/tools/BarcodeTool.tsx` | Camera (`getUserMedia`) and `BarcodeDetector` run strictly on explicit user click, provide manual/image fallbacks, and clean up tracks/timers on stop or unmount (`mountedRef` + `stopCamera()`). |
| Privacy & Non-CRM Scope | `src/components/tools/QuickMessagesTool.tsx`, `src/components/tools/OperationsTools.tsx` | Quick message placeholders and postal receipt extraction remain ephemeral in browser session state without building or persisting customer CRM databases. |
| Archive & HTML Export | `src/utils/zipBuilder.ts`, `src/utils/offlineHtmlGenerator.ts` | Standalone HTML escapes `<`, `>`, `&`, `"`, `'` and `\u2028`/`\u2029` when embedding initial JSON and rendering user templates; ZIP archives are generated locally with standard CRC-32 checksums. |

## PoC Verification

### 1. Attribute Breakout & Script Injection in Standalone Offline Quick Messages

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsanitized HTML Attribute Rendering |
| Impact | High |
| Affected File | `src/utils/offlineHtmlGenerator.ts:520` |
| Test Scenario | A quick message item with `id: "m'\"><script>"`, `title: "<img src=x onerror=alert(1)>"`, and `body: "سلام \" onmouseover=\"alert(1) <script>alert(2)</script> {مبلغ}"` passed to `generateStandaloneOfflineHtml()`. |

#### How It Was Fixed
Message rendering in the offline HTML now caches rendered items in `renderedMsgsCache` and binds buttons strictly via integer array indices (`copyMsgIdx(idx, this)`), while `escHtml()` escapes `&`, `<`, `>`, `"`, and `'` and `safeJsonForHtml()` escapes `<`, `>`, `&`, `\u2028`, and `\u2029`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Hostile message object enters `generateStandaloneOfflineHtml(hostileSettings)` | Embedded JSON escapes `<`, `>`, `&` via `safeJsonForHtml()` |
| 2 | Offline script executes `renderMsgListOffline()` | Message `title`, `category`, and `resolved` body are passed through `escHtml()` before insertion, and buttons emit only integer `idx` (`onclick="copyMsgIdx(0,this)"`) |
| 3 | User clicks Copy or views the card | **Handled Safely** — clipboard receives the literal string via JS array lookup with zero HTML attribute breakout or script execution |

#### Conclusion
**Fix Verified** - Because user-controlled message text and IDs are never interpolated into HTML event handler attributes and all rendered text is HTML-escaped, injected quotes or tags cannot execute script.

### 2. Malformed JSON Backup & Prototype Key Injection

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated JSON State Deserialization |
| Impact | Medium |
| Affected File | `src/data/defaults.ts:722`, `src/components/SingleFileExportModal.tsx:329` |
| Test Scenario | Importing a crafted JSON payload `{"mg":"bad","rd":777,"role":"superuser","theme":"purple","bnpl":[null,{"name":"تست","fee":"5"}],"shipTbl":{"post":"bad"},"quickMsgs":[null,{"title":123}],"collapsed":{"__proto__":true,"finance":true}}`. |

#### How It Was Fixed
Both `loadSettings()` and `handleImportJson()` now pass parsed objects through `sanitizeSettings()`, which allowlists properties, skips `__proto__`/`constructor`/`prototype` keys, validates array entries element-by-element, and falls back to `DEFAULT_SETTINGS` values for invalid fields.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Crafted JSON enters `handleImportJson()` or `loadSettings()` | Parsed object is passed to `sanitizeSettings(parsed)` |
| 2 | `sanitizeSettings()` validates primitives, nested tables (`shipTbl`, `bnpl`, `quickMsgs`), and `collapsed` keys | Invalid values (`mg: "bad"`, `rd: 777`, `role: "superuser"`, `shipTbl.post: "bad"`, invalid `quickMsgs`) revert to safe defaults and `__proto__` is skipped |
| 3 | State updates and tools re-render | **Handled Safely** — no uncaught runtime exceptions or polluted keys occur |

#### Conclusion
**Fix Verified** - All external JSON backup and localStorage inputs are strictly sanitized to a valid typed schema before entering application state.
