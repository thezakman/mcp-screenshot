# Changelog

## 1.0.1

- Update the shared Codex and Claude Code skill for version 1 search, galleries, editor history and build checks.
- Ship a local installer with per-client selection, read-only checks and backups on explicit updates. Test both clients in isolated directories.

## 1.0.0

- Ship the bundled server, native helper, changelog, logo and optional skill together. Add CLI help and a repeatable macOS release check.
- Validate the packaged stdio server in a temporary home directory, including search, retrieval, review and export of legacy records. Check exported hashes and original files.
- Keep all 17 tool names and the existing version 1 capture format. No data migration is required.

## 0.11.0

- Add offline thumbnail and comparison views with review filters, keyboard controls and full-detail printing. Gallery controls need no JavaScript.
- Search across projects and applications without matching accents. Filter saved images by application and applied masks.

## 0.10.0

- Undo or redo up to 100 crop and mask edits per open preview, including moves, deletions, styles and coverage. No additional PNGs are held in the history.
- Add 1.5×, 3× and 6× zoom steps and an offline native editor regression check.

## 0.9.4

- Render masks using Core Graphics and Accelerate when previewing and saving. This removes the dependency on a working Core Image context. Blur and pixelation may look different.
- Keep black blocks fully opaque even where other filters overlap. Add a macOS pixel regression test for all coverage levels, transparent inputs and both layer orders.

## 0.9.3

- Evict expired previews during idle sessions, cancel superseded timers and recheck expiry after asynchronous window lookup.
- Report preview count, capacity and lifetime in status without returning image data or identifiers.

## 0.9.2

- Use native CRC32, reuse verified PNG dimensions and hashes for unchanged images, and reject invalid chunk names or missing terminal chunks.
- Read large images into one output buffer, retain bounded metadata-only reads and propagate cancellation during batch reads and native cropping.
- Add a repeatable synthetic 4K benchmark with `npm run bench`.

## 0.9.1

- Scan the library once per export or duplicate check. Verify each source on read and include source item references in HTML and Markdown.
- Clear item metadata after refresh, target changes or stale suggestions. Keep the project selected.
- Move crops and active masks by source pixels at every zoom level.
- Shorten initialization instructions while retaining the full guide. Report build revision and entrypoint in status and doctor.

## 0.9.0

- Add optional visual descriptions with explicit language and caller-supplied source attribution in evidence.json. Preserve conversation-language text without server-side OCR or translation.
- Allow description editing/removal in the selector; clear stale descriptions after preview refresh or target changes.
- Include descriptions in metadata summaries, evidence search and escaped HTML/Markdown exports; keep older evidence compatible.

## 0.8.4

- Ignore leading iTerm2 braille progress-spinner frames when checking window identity; retain process, geometry and meaningful title checks. Validated during a real iTerm2 capture.

- Isolate malformed discovery manifests, report incomplete discovery and reject ambiguous duplicate evidence IDs instead of silently choosing a copy.
- Include source-preview hashes and confirmation timestamps in HTML and Markdown exports.

- Record the source preview hash and confirmation time for interactive captures, preserving the original capture timestamp and compatibility with older evidence.
- Cache native builds by source/compiler/SDK identity and executable digest; stage replacement helpers so failed compilation preserves the previous binary. Support forced rebuilds.

- Protect the entire interactive session from concurrent selectors, including preview generation and persistence. Release the lock on completion, errors and cancellation.
- Honor client cancellation before applying a returned dialog action or saving a profile.
- Bind refreshes to the inspected window identity even when the initial target was selected by application name.
- Clarify that cancelling selection does not undo previously confirmed settings or profile-management actions.

## 0.8.3

- Bound profile identifiers and reference dimensions, reject mismatched profile filenames on direct use, and return actionable errors for missing profiles, name conflicts and partial renames.

- Add explicit preview refresh, clearing stale crop geometry while retaining project context.
- Preserve optional labels, notes, tags and caller-supplied exchange IDs through interactive capture.
- Reject oversized UTF-8 manifests before publication and validate crop provenance and exclusive capture identity.

- Save the approved frozen preview instead of taking another screenshot; retain its capture timestamp and keep it stable during settings changes and retries.
- Separate local selector previews (64 MiB) from MCP inline transport limits (5 MiB).
- Resolve profiles independently of evidence destination and skip invalid profile files with explicit warnings.
- Create optional profiles only after evidence persistence succeeds; report partial success if profile creation fails.
- Preserve original PNG bytes for full-image crops and avoid unnecessary native processing.

## 0.8.2

- Expose a self-contained read-only capture guide and structured initialization instructions for fresh AI sessions, including coordinate conversion, confirmation lifecycle and recovery.
- Distinguish one-off content-fitted suggestions from explicitly requested fixed geometric profiles in UI and tool schemas.
- Support duplicate guards on captures saved through the interactive selector.

## 0.8.1

- Reuse the exact inspected ephemeral preview for suggested selections in the same MCP session (up to four previews, five-minute expiry), validating window identity and bounds. Dynamic counters no longer invalidate the selection.

## 0.8.0

- Accept agent-proposed regions tied to an inspected preview hash, with the original request and explanation in the editable confirmation dialog. Discard stale proposals.
- Advertise the inspect/propose/confirm workflow and per-item visual verification explicitly in MCP instructions and schemas.
- Add opt-in `reject_same_as` to reject identical batch screenshots before persistence.

## 0.7.1

- Generate a timestamp + UUID project name when the project is empty, recording it in evidence metadata.
- Use compact UTC capture folders (YYYY-MM-DD_HH-mm-ss-SSS), preserving full evidence IDs in JSON. Reserve collision suffixes exclusively and publish the manifest last.
- Recognize timestamp-named projects during evidence lookup, review and export.
- Show the automatic naming behavior in the project field placeholder.

## 0.7.0

- Redesign capture controls into a compact sidebar beside a proportional preview, with a resizable window and explicit action hierarchy.
- Preserve normalized selection geometry when resizing the workspace.
- Organize new evidence by project/app/capture-ID using case_id, with sem-projeto as the default.
- Retain read/review/export compatibility with previous directory layouts and add project-storage regression tests.

## 0.6.1

- Keep the capture workspace above other applications by default, with a visible toggle and no hiding on deactivation.
- Move controls above the image, clarify confirmation versus capture, and show live selection dimensions and keyboard hints.

## 0.6.0

- Add target/profile menus, full-image selection, named profile creation and capture-and-save to the native workspace.
- Add settings modal with folder chooser and profile rename/delete, keeping existing evidence intact.
- Persist the evidence destination independently from the profile library; environment configuration takes precedence.
- Add workflow and rename-conflict regression coverage.

## 0.5.1

- Make visual selections movable and resizable with eight handles, keyboard nudging, dimmed surroundings and explicit confirm/cancel/reset buttons.
- Explicitly focus the selection view and support both Return and keypad Enter. Allow five minutes for selection.

## 0.5.0

- Add normalized crops, frozen native region selection, persistent named profiles, and foreground-app capture.
- Organize new evidence by application while retaining legacy lookup, reviews and exports.
- Record crop geometry and source dimensions; reject incompatible profiles without full-window fallback.
- Add profile persistence, geometry and legacy-storage regression coverage.

## 0.4.0 — 2026-10-08

- Add `review_evidence`: append-only screenshot-quality reviews, explicit reviewer attribution, and optimistic revision conflicts.
- Add `export_evidence`: offline HTML gallery, Markdown report, original images/metadata/review events, and verified checksums.
- Filter evidence by review status and retrieve complete review history on demand.
- Keep review notes out of default compact responses while preserving them on disk.
- Expose the running server version in capture diagnostics.
- Expand the MCP catalog from nine to eleven tools; reconnect the client after rebuilding.

## 0.3.0 — 2026-10-08

- Add window-selection tokens to reject stale captures.
- Return compact summaries by default, with full metadata available explicitly.
- Stream integrity checks instead of loading full PNGs for metadata requests.
- Validate evidence manifests and PNG chunk integrity before saving.
- Keep version 1 evidence manifests readable.

## 0.2.0 — 2026-10-08

- Distinguish Burp Suite windows from Burp Browser.
- Publish optional exported copies atomically without overwriting existing files.
- Ignore unrelated directories when paginating evidence.
- Filter evidence by case, exchange ID, or text in labels, notes, and tags.
- Add real stdio smoke tests and a Linux/macOS CI template for Node 22 and 24. Activation requires a GitHub credential with workflow permissions.
- Document setup, MCP tools, evidence integrity, storage, permissions, and automation boundaries.
- Validate a real Burp window capture and evidence retrieval on macOS.

## 0.1.0 — 2026-10-08

- Initial standalone implementation with nine MCP tools.
- Native macOS window/display discovery and window-isolated PNG capture.
- Bounded serial capture queue, native timeouts, and window identity checks.
- Metadata-only responses by default, optional inline images, and explicit size limits.
- Local PNG/JSON evidence pairs with case metadata and SHA-256 verification.
- Evidence listing and retrieval without another screenshot.
