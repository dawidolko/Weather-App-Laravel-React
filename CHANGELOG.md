# Changelog

What changed for the people who use the project. Versions follow [SemVer](https://semver.org).

## Unreleased

- The share pictures carry the new dawidolko.pl logo.

### Fixed
- `composer install` works on PHP 8.2 and 8.3 again: the lock file had been made on PHP 8.4 and asked for packages those versions cannot run.

## 2.0.0 (2026-12-26)

A new interface with the whole week hour by hour, weather without an API key, and a public demo.

### Added
- A new look of the whole application. The first page shows the weather at once, with the city of your time zone on the first visit.
- Suggestions of places while you type, with the keyboard too. Every city has an address of its own.
- A week hour by hour in one drawing: clouds, temperature, rain with its chance, wind and night. The same numbers are in a table.
- The weather in sentences: when rain begins and ends, the temperatures to expect and how it compares with yesterday.
- Sunrise, sunset and the length of the day.
- A switch between °C and °F with the units that go with them, and one between light and dark.
- "Save city" in the demo opens a guest account by itself.
- A page that explains where the data comes from, how old it can be and what the numbers mean.
- Photographs of real skies from Wikimedia Commons that follow the weather and the time of day.
- Weather from Open-Meteo, which needs no key. OpenWeather is used when `OPENWEATHER_API_KEY` is set.
- A button that shows the weather where you are. The location is asked for after a click and saved nowhere.
- The source of the data next to the weather.
- Public demo in one container (`deploy/`): a guest account at one click, no personal data, emptied every night.
- Shared links show a picture of the weather above a band with the logo, the name and the address.
- Tests for the weather, the accounts, the saved cities and the demo.

### Changed
- A saved city shows its last two days at once. The history begins two days before the city was saved.
- Temperature, humidity and pressure have a chart each. Before, two scales shared one drawing.
- When the weather service does not answer, the last answer of twelve hours is shown and marked as old.
- The forecasts and the suggestions have separate daily budgets, and one address can use a tenth of them. Run `php artisan migrate`: the counters have tables of their own.
- Refreshing saved cities asks for the three oldest readings at a time.
- Weather icons are drawn by the application. The browser no longer asks openweathermap.org for them.
- The pages call the API on their own address, or on the one in `VITE_API_URL`.
- A reading is saved at most once in half an hour, and opening the history of a city asks for a new one.
- Sign-in attempts are limited, and logging out ends only the current session.
- A new password needs the current one and ends every other session. A session lasts 30 days.
- Requests are counted per account and per address, and one address can open 20 guest accounts a day in the demo.
- A new password made of spaces only is refused. It was saved without asking for the current one.

### Removed
- The blog, the team, the reviews, the statistics and the contact details. They were invented. The old addresses of the blog and the questions lead to the page about the data.
- The generated pictures and the ones without a recorded source.
- The OpenWeather key from the Docker files. Set your own.

### Fixed
- The tab icon was missing in the demo.
- A wrong password looked like a successful login.
- On a phone the title of the home page did not appear.
- Menu, slider arrows, questions and saved cities work with the keyboard, and page titles are readable on dark pictures.

**Live demo:** https://weather.dawidolko.pl

**Full changelog:** https://github.com/dawidolko/Weather-App-Laravel-React/compare/ver1.1...v2.0.0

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

**Live demo:** https://weather.dawidolko.pl (the current version)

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

**Live demo:** https://weather.dawidolko.pl (the current version)

**Full changelog:** https://github.com/dawidolko/Weather-App-Laravel-React/commits/ver1.0
