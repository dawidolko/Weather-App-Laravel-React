# Changelog

What changed for the people who use the project. Versions follow [SemVer](https://semver.org).

## Unreleased

## 1.1 (2026-12-07)

The weather app moves its backend to Laravel 12, drops unused react-scripts and gets the shared accessibility panel.

### Highlights
- Backend moved to Laravel 12 with vulnerable dependencies updated.
- Unused react-scripts dropped.
- Shared accessibility panel.
- Docker setup installs dependencies on start.

### Added
- Shared accessibility panel.
- cross-env for the frontend scripts.

### Changed
- Docker command installs dependencies; backend entrypoint updated and an unused volume removed.
- README rewritten in the shared format; code comments in English.

### Fixed
- Vulnerable dependencies updated, backend moved to Laravel 12 and unused react-scripts dropped.

**Live demo:** https://www.youtube.com/watch?v=WTi2i2wHPt0 (video)

**Full changelog:** https://github.com/dawidolko/Weather-App-Laravel-React/compare/ver1.0...ver1.1

## 1.0 (2026-02-15)

First release of the weather app, a Laravel and React application on the OpenWeather API.

### Highlights
- Current weather from the OpenWeather API.
- Laravel backend and React front end.
- Docker configuration for automated deployment.

### Added
- Weather application with Laravel and React.
- Docker configuration.
- Issue templates and a funding file.

**Live demo:** https://www.youtube.com/watch?v=WTi2i2wHPt0 (video)

**Full changelog:** https://github.com/dawidolko/Weather-App-Laravel-React/commits/ver1.0
