# GeeFrontendWebApplication

[ProjectGee.com](https://projectgee.com/) · [How Gee works](https://projectgee.com/rights/how-it-works) · [Technical documentation](https://github.com/Project-Gee-MH-Advocacy/GeeTechnicalDocumentation#readme) · [Source finder](https://github.com/Project-Gee-MH-Advocacy/GeeTechnicalDocumentation/blob/main/documentation/examples/GeeFrontendWebApplication.md)

**Find a source** searches four public B.C. records by name or number. Enter **Form 7 and Section 25**,
choose **Forms**, then **All** to restore the pair. Search and topic review stay in the tab.
The [website catalogue](https://projectgee.com/rights/data-sources) has a separate build and a larger collection.

[Run locally](#1-run-locally) · [Follow a lookup](#2-follow-a-lookup) ·
[Where to make a change](#3-where-to-make-a-change) · [Review a change](#4-review-a-change)

> **Local verification** · Run `node --test test/*.test.mjs` with Node.js 24 for public search tests. The full build needs private module access.
>
> GitHub Actions is paused. Record the revision, commands and results in your review.
> Keep Actions disabled until the owner explicitly resumes it.

## 1. Run locally

Use Node.js 24 for development, Bash, Git and either `sha256sum` or `shasum`.
Run `node --test test/*.test.mjs` from this checkout to test search without credentials.
The full build needs Git read access to two private repositories. **GeeLargeLanguageModelPrompts** supplies
the browser’s topic selector and **GeePrivacySafeguards** supplies the confirmation and counting logic.
Use your Git credential helper or the offline instructions below. Visitors need no GitHub account.

```bash
bash scripts/build.sh
node scripts/serve.mjs
```

Open the loopback address printed by the server. Stop with Ctrl+C. The server loads only the seven built assets
into memory. Restart it after rebuilding. The generated `dist` directory can be removed between runs.
The [HTML](index.html) also contains all four source links without JavaScript.

The [build](scripts/build.sh) pins both private modules in [modules.lock](modules.lock).
Only `src/routing.mjs` and `src/privacy.mjs` cross into the site. The prompt catalogue stays private.
It checks their SHA-256 digests, syntax, search behaviour, guide decisions and compressed size.
For offline work, check out `GeeLargeLanguageModelPrompts` and `GeePrivacySafeguards` beside this repository
at the revisions in the lock. Run this command from the frontend root.

```bash
GEE_SOURCES="$(cd .. && pwd)" bash scripts/build.sh
```

Expect three passing search tests, five baseline guide attempts, the guide regression checks and `Ready in dist/`.
The offline build checks the same file digests. Local changes require an explicit lock review.
Keep the lock and the tested code together. Never point the lock at a floating branch.

## 2. Follow a lookup

```mermaid
flowchart TD
    accTitle: Look up a source without sharing search text
    accDescr: A local guide can clarify a topic, offer words to say or suggest a search. Only the reader can open a destination.
    A["Four sources and help"] -->|Search| B["Filter this page"]
    A -->|Ask| C{"Routing Logic"}
    C -->|Ambiguous| D["Choose a topic or setting"]
    C -->|Support| E["Offer words to say"]
    D -->|Interpreter or company| E
    C -->|Source| F{"Show sources?"}
    D -->|Source chosen| F
    C -->|Sensitive or unmatched| G["Keep help available"]
    F -->|Cancel| G
    F -->|Confirm once| B
    B -->|Open link| H["Official website"]
```

Enter **Form 7 and Section 25**. Both the hearing application guide and the legislation appear.
Choose **Forms** to see just Form 7. Choose **All** to restore the pair. A search for **Form 25** cannot
select Section 25. **Clear all** clears both inputs, pending choices and guide context, then focuses the search field.

The optional topic guide handles **Form 7 or Form 11?** by asking which purpose the reader means.
**Show sources** applies the approved topic to the local list. It never opens a document or submits a form.
The site makes no model calls. General information cannot determine the reader’s individual circumstances.

### What a reader can check

| Try this in the topic guide | Expected behaviour |
| --- | --- |
| Ask **Form 7**, then click **Find a topic** again with the field empty | The original review stays open. **Show sources** still works once. |
| Ask **Form 7 or Form 11?**, then cancel the choices | The clarification already counted as `ready`. Cancelling cannot change that outcome. |
| Ask **An interpreter for my hearing or rights advice meeting?** | Pick a setting. Ask **Simpler** to keep that setting or **For my hearing** to switch to a hearing. |
| Ask about an unrelated topic | The guide offers examples. Urgent guidance and **Find an advocate** stay available even with scripts off. |

[The guide checks](scripts/verify.mjs) exercise those decisions against the built modules. A nonblank question
starts one local attempt. If the first result is a source review, that attempt waits for confirmation, cancellation
or interruption. If the first result asks the reader to clarify, displaying those choices completes the attempt.
Choosing from them never counts a second submission. Clearing a view invalidates its buttons and setting.

## 3. Where to make a change

| Behaviour                      | Owner                                                                                                     | Boundary                                                  |
| ------------------------------ | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Source title and outbound link | [HTML catalogue](index.html)                                                                              | Render plain links before running scripts.                |
| Reference matching             | [Search](src/search.mjs)                                                                                  | Match the record type with its number.                    |
| Focus, filters and clearing    | [Page](src/page.mjs)                                                                                      | Keep search and topic fields independent.                 |
| Topic choices                  | [Local guide](src/guide.mjs)                                                                              | Translate known IDs to fixed searches.                    |
| Ambiguity, urgency and privacy | [GeeLargeLanguageModelPrompts](https://github.com/Project-Gee-MH-Advocacy/GeeLargeLanguageModelPrompts) **Private** | Return local topics and decisions.                        |
| Approval and counters          | [GeePrivacySafeguards](https://github.com/Project-Gee-MH-Advocacy/GeePrivacySafeguards) **Private**       | Validate a single-use choice and count the first outcome. |

**Data boundary.** The topic codes are local to this source finder. Never send them to an application API.
A topic edit revokes pending review. Page departure and 15 minutes of inactivity clear working state.
Aggregate counters stay in page memory. Clearing cannot remove entries already stored in browser history.
Opening a source deliberately contacts its host with referrer sharing disabled.

## 4. Review a change

Run `node --test test/search.test.mjs` for matching alone. Run the full build for the composed guide.
For event handling and browser counter compatibility, follow the [cross-repository checks](https://github.com/Project-Gee-MH-Advocacy/GeeTestingPlatform/tree/main/modules).
The local tests use a simulated page. Before publishing, test the rendered page with a keyboard and screen reader,
at narrow widths and 200% text, with scripts off and with a missing optional module.

With the setting and duplicate-click checks in place, the seven built assets totalled **12,795 bytes**
when compressed individually with Node.js 24.22.3 gzip. Use the build output to compare a new revision.
The [size check](scripts/verify.mjs) enforces 16 KiB for this source finder. That is an asset budget.
Measure transfer size and input-to-paint times separately in an actual browser before release.

| Symptom                       | First check                                          | Recovery                                                               |
| ----------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------- |
| A result disappears           | Check the active filter and record type.             | Choose All, then try the exact number.                                 |
| Topic suggestions are missing | Check the module digests and JavaScript MIME types.  | Rebuild with reviewed inputs. Keep source links available.             |
| The build refuses an update   | Compare the changed module with the pinned revision. | Restore the reviewed lock and matching source, then rerun both suites. |

Report issues here with a fictional phrase, expected source IDs and revision. Exclude personal details and browser histories.
Follow the [engineering standards](https://github.com/Project-Gee-MH-Advocacy/GeeTechnicalDocumentation/tree/main/documentation/standards).
