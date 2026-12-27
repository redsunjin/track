# HW-041 · GitHub projects on Pitwall Circuit

Build from the repository root with `npm run build`, then `node scripts/pitwall-demo.mjs > pitwall.html`. Open the generated page in a browser. This separate Pages build starts with synthetic data. The private CLI export keeps its offline-only policy.

Enter up to ten public GitHub repository URLs or owner/repo pairs separated by commas or whitespace. Submit to replace the sample projects. Edit the list to add or remove repositories and reload to refresh. The optional browser setting stores normalized addresses only. No token or write access is used.

Automatic mode reads the default branch's Track state first. Without it, the board picks the first populated open milestone in the first page sorted by due date. Its percentage counts completed items, including pull requests. If neither is available, the board reports the share of closed issues among the most recent 100 issues and pull requests, excluding pull requests. Use the issues-only mode to apply the same sample rule to every repository. This ratio does not measure project completion.

Unavailable metrics remain in the list without a position. A failed lookup is reported separately. If every lookup fails or the user cancels, the last board stays visible. Repository links, filters, pins, copy and export work locally. Test with `npm test`, then verify two public URLs, a missing repository, cancellation and a second refresh in a browser.
