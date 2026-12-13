# Contributing to LogicLab

LogicLab is a browser-based digital logic workbench. Contributions that make the simulator more reliable, understandable, or useful for electronics labs are welcome.

## Get started

Use Node.js 22 or 24. There are no third-party package dependencies.

1. Fork this repository and clone your fork.
2. Create a branch from `main` for your change.
3. Run `npm start` and open http://127.0.0.1:5173/.
4. Run `npm test` and `npm run build` before opening a pull request against `main`.

## Make a focused change

- Simulation and gate behavior: add an input/output case to `tests/engine.test.mjs`. Include unknown (`X`) values or clock edges when applicable.
- Circuit editor changes: describe the steps to reproduce and manually check the affected operation in a browser. Include screenshots for visual changes.
- USB or firmware changes: describe the exact board, pin mapping, firmware build toolchain, commands run, and observed behavior. Separate compile results from actual hardware tests.
- Documentation or examples: explain the intended logic concept and verify the expected truth table or trace.

For a bug report, share the smallest circuit JSON that reproduces the issue (remove unrelated or private information), the expected outputs, the actual outputs, and the browser and version. Check existing issues and pull requests first.

## Review

Keep unrelated changes out of the same pull request. Describe the problem, the approach, and what was and was not tested. If AI assistance was used, disclose it and review the changes yourself. Do not claim physical hardware verification when only a simulation or build was run.

Respond to review feedback respectfully. The maintainer may ask for additional tests or a smaller scope before merging.
