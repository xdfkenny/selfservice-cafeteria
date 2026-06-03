# Self-Service Cafeteria 0.1.0 Alpha 2

- switches Windows distribution to the bundled production app flow
- adds `CafeteriaLauncher.exe` as the primary packaged entrypoint
- bundles private Node and Python runtimes for kiosk startup
- excludes `node_modules` from the Velopack payload and installs production Node dependencies on first launch
- keeps the existing smoke-test coverage in the packaged app output
- hardens admin, PIN, biometric, checkout, and P2P cache flows
- adds focused security and integration coverage for the kiosk backend
- adds launcher-side GitHub Release update checks for Velopack setup packages
- adds GitHub Actions automation for tagged Velopack prerelease builds
- reduces the Windows bundle by excluding dev `node_modules`, npm tooling, Python build files, and unused face model modules
