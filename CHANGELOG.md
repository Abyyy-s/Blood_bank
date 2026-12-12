# Life Link changelog

## [2.0.0](docs/releases/v2.0.0.md) · Academic Edition

### Added

- React and TypeScript client with a public walkthrough and six role-based workspaces.
- Synthetic demo dataset, same-origin Gunicorn entry point and Docker Compose packaging.
- Browser tests covering donor intake, testing, inventory, requests, dispatch and audit across all three roles.
- Screenshots, setup instructions, workflow diagrams and troubleshooting guidance.

### Changed

- The API health response and frontend package now report version 2.0.0.
- The hospital view labels sample courier and temperature readings and shows them only after dispatch. Inventory displays a recorded location when available.
- The audit workspace describes stored event records without claiming cryptographic verification.

### Fixed

- Session restoration recovers the CSRF token for subsequent writes.
- Paginated workspaces interpret the API's nested counts and identifiers.
- Backend tests can initialize accounts without seeding inventory that interferes with allocation tests.
