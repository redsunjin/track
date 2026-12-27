# HW-040 · Pitwall circuit

Use Pitwall's workspace scan to position each project by its own completion percentage. Project health, update freshness and blocked status are independent. Identical positions stack in terminal lanes and cycle on the circuit. The original overview and JSON schema remain unchanged.

- Live terminal board — `track pitwall --root /path/to/workspace --circuit --watch`
- Offline report — `track pitwall --root /path/to/workspace --html > pitwall.html`
- Append `--queue` to restrict either view to the existing queue. Use `--detail repo-name` separately to inspect a project.

Open the HTML locally. Select a car or project row, search by owner and pin projects to export a follow-up list. Pins expire on reload. Regenerate the file to refresh it. Treat the report as private because it contains project and owner names, blockers and next actions. No project files are modified. Incomplete scans display a warning and return exit status 1.

Verify with npm test, a watch refresh and desktop/mobile browser checks for overlapping cars, filters and follow-up export.
