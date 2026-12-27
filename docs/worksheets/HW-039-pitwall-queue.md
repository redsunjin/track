# HW-039 · Pitwall queue accuracy

Pitwall scans the root and its immediate children. A directory with no Track state is outside the board. A detected state that cannot be read or parsed makes the scan incomplete.

- The overview, owner list and queue retain valid rows. One-shot CLI runs report the affected project on stderr and exit with status 1. JSON stdout remains an array. Check the exit status before interpreting an empty array.
- Watch mode displays warnings until the next successful refresh. A partial scan cannot report a clear queue.
- Library scans throw on incomplete results unless the caller supplies an onScanError handler to receive warnings.
- Both queue formats include blocked, non-green and stale entries in the same priority order. Plain JSON overview still lists all valid projects.

Run `node --import tsx --test tests/pitwall-cli.test.ts` and `npm test`. For watch recovery, start `track pitwall --root <temporary-workspace> --queue --watch` with malformed state, replace it with a fresh unblocked green state and check that the warning clears.
