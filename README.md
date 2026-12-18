# ThunderDora’s CSE FYP Calculator

An unofficial grade calculator for HKUST CSE Final Year Project (FYP) students. The calculator also supports the Final Year Thesis (FYT) track. [Open the calculator](https://thunderdoraemonbolt.github.io/ThunderDora-CSE-FYP-Calculator/) or open `index.html` locally. The site uses plain HTML, CSS and JavaScript and needs no build step.

## Using the dashboard

- Choose the academic year beside the title. Settings lets you select FYP or FYT, enable automatic collapse and opt into local drafts.
- **Import from FYPMS** opens the selected year’s sign-in link and a guided paste form. Check the preview before applying results. Existing grades are protected by default.
- **Enter manually** focuses an empty criterion. Expand any component to see weights, select grades, fill the component or clear it.
- **Try example** fills the Advisor assessment with A and the Reader assessment with B, producing **A− (3.6000)**.
- **Quick fill** sets an assessment, fills empty criteria or copies shared Advisor grades to the Reader. Use Ctrl/⌘+Z and Ctrl/⌘+Shift+Z to undo and redo edits within the active scenario.
- **Compare scenarios** creates independent copies. Switching scenarios clears the undo and redo stacks.
- **View breakdown** shows contributions and lets you copy the estimate, download a PNG or save a PDF through the browser’s print dialog. On smaller screens, open **Summary** in the bottom bar first.

## Interpreting the score

Each criterion contributes its grade points multiplied by its criterion, component and assessor weights. The Advisor accounts for 60% and the Reader for 40%. The three monthly reports have equal weight.

| Mode | Calculation |
| --- | --- |
| Current average | Earned points divided by completed weight. Blank until the first grade is entered. |
| Final estimate | Full weighted sum once all 32 grades are entered. |
| Simulation | Earned points plus the assumed grade’s points multiplied by remaining weight. |

An F counts as completed and contributes zero. Blank criteria are ungraded. Completion counts fields separately from their weight. The calculator rounds scores to four decimal places before applying its estimated thresholds. For example, 3.4999 is B+ and 3.5000 is A−.

The target simulator uses only entered grades. It divides the gap between the target threshold and earned points by the remaining weight, rounding the required average up to four decimals. A required average above 4.3000 is out of reach.

### Sources and limitations

The weights and FYP/FYT criteria were checked on 18 December 2026 against the HKUST CSE grading schemes for [2024–25](https://cse.hkust.edu.hk/ug/fyp/grading/?fyp_year=2024-2025), [2025–26](https://cse.hkust.edu.hk/ug/fyp/grading/?fyp_year=2025-2026) and [2026–27](https://cse.hkust.edu.hk/ug/fyp/grading/). The calculator retains its own estimated letter-grade thresholds. HKUST and the department determine official grades.

The importer expects tab-separated table rows with an eight-digit student ID, evaluator and grade columns. It also recognizes monthly report lines. Tests use synthetic rows. Check inferred roles and criterion order against [FYPMS](https://fypms.cse.ust.hk/), particularly if the source layout has changed.

## Disclaimer

This calculator is an independent, unofficial project developed by ThunderDora for educational and informational purposes.

This website is not affiliated with, authorized, sponsored or endorsed by The Hong Kong University of Science and Technology (HKUST) or its Department of Computer Science and Engineering.

All calculated grades are estimates based on publicly available grading information and stated calculation assumptions. Actual grades may differ. Please refer to official university records for confirmed results.

All third-party names, trademarks and intellectual property belong to their respective owners.

## Copyright and licence

© 2026 ThunderDora. Independently developed. All rights reserved.

The [personal use licence](LICENSE) allows you to run the calculator for personal, non-commercial purposes and share your own results. See the licence for details on copying, modifying and redistributing the project.

## Privacy and offline use

All grade calculations and imported assessment information are processed locally in your browser. No university login credentials are required, and no assessment data is transmitted to our servers. The app discards the pasted text after parsing or closing the form. It never includes student IDs or source text in drafts. Grades and scenarios remain in memory unless you enable draft saving. Disable saving or choose **Delete saved draft** in Settings to remove stored data. Close the tab to clear unsaved work.

On HTTPS or localhost the service worker caches the application for offline use after the first successful load. Official resources require internet access. To deploy on GitHub Pages, serve the repository root. When changing cached assets, update the cache version in `sw.js`.

## Development and tests

- `assets/js/config.js` defines grade points, thresholds, weights, criteria, translations and FYPMS column mappings.
- `assets/js/core.js` and `assets/js/parser.js` contain the calculations and import logic, independent of the DOM.
- `assets/js/app.js` manages the dashboard, grade edits and drafts. `assets/js/dialogs.js` contains the import, results, settings and scenario views.

Run the unit tests with Node.js 22 or later.

```sh
node --test tests/calculator.test.cjs
```

The optional browser test needs Google Chrome and Playwright Core. Start a static server from the repository root.

```sh
python -m http.server 8127 --bind 127.0.0.1
```

In a second terminal, run the browser test.

```sh
npm install --no-save --no-package-lock playwright-core
node --test tests/browser.cjs
```
