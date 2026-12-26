<p align="center">
  <a href="https://weather.dawidolko.pl/"><img src="docs/readme/share-banner.jpg" alt="WeatherApp: the weather in Warsaw now, with a photo of a sky like it, above a band with the name and weather.dawidolko.pl" width="100%"></a>
</p>

# Weather App

> **Weather that remembers**: a Laravel API and a React front end that keep the readings instead of throwing them away

**Weather App** shows the weather of any city now and hour by hour for a week, and keeps the readings of the cities you save. The first page needs no account: it opens with the city of your time zone, a search with suggestions and one long drawing of the sky, temperature, rain and wind on a shared time axis. The backend asks a weather service (Open-Meteo without any key, or OpenWeatherMap when you give it one), writes the readings into the database and serves the history back.

The two halves run separately: Laravel 12 exposes a JSON API secured with Sanctum, React 18 talks to it. The database is the point of the project: without it the app would be a thin proxy in front of somebody else's API.

![Laravel](https://img.shields.io/badge/Laravel-12-FF2D20?logo=laravel&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.2-777BB4?logo=php&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

**[Live demo](https://weather.dawidolko.pl)** · [Screenshots](#screenshots) · [Getting started](#getting-started)

## Features

- **The weather at once**: the first visit opens the city your time zone is named after and says so; later ones open the city you looked at last. Every city has an address of its own (`/city/759734`).
- **Search with suggestions**: places appear while you type, by keyboard too. "Where I am" asks the browser for the location; it is rounded to about a kilometre, used once and saved nowhere.
- **In words first**: when the rain begins and ends, how much of it, the lowest and highest temperature, and whether it is warmer than yesterday at this time.
- **Hour by hour for a week**: clouds, temperature, rain with its chance, wind and night on one time axis. Point at an hour or use the arrow keys to read it; the same numbers are in a table.
- **The next days**: temperatures on one shared scale, rain, the strongest wind, sunrise and sunset, and how long the daylight lasts.
- **Readings are kept**: a saved city has its last two days at once and grows from there, with temperature, humidity and pressure on scales of their own.
- **°C or °F**: with metres per second, millimetres and hPa, or miles per hour, inches and inHg.
- **Colour and photograph follow the sky**: day, night, twilight, rain, snow, fog. The photographs are real, from Wikimedia Commons, with their authors in [CREDITS.md](CREDITS.md).
- **Honest about age**: the time of the reading and the source are always shown. When no fresh answer comes, the last one of twelve hours is shown and marked.
- **Light and dark**, a phone layout and no request to anybody else from the page.

## Screenshots

| A city, on a computer | The same in the dark theme |
| --- | --- |
| ![The weather of a city now, next to a photograph of the sky, above the hours](docs/img/city.webp) | ![The same page in dark colours](docs/img/city-dark.webp) |

| Saved cities with the history of one | On a phone |
| --- | --- |
| ![A list of saved cities, one opened with lines of temperature, humidity and pressure](docs/img/saved.webp) | ![The weather of a city on a phone](docs/img/phone.webp) |

## How It Is Put Together

The backend keeps three tables of its own: `cities` (what can be tracked), `user_cities` (who tracks what) and `weather_data` (every reading ever fetched). A request for a city's history reads the third one; a request for current conditions calls the weather service and writes the answer, at most once in half an hour, into it on the way back.

That is the whole idea of the project. The browser never meets the weather service: React talks only to Laravel, Laravel talks to the service (`app/Weather`), which also means a key cannot be read out of the front-end bundle.

### API endpoints

| Method | Path                       | Guard   | Purpose                                  |
| ------ | -------------------------- | ------- | ---------------------------------------- |
| `POST` | `/api/register`            | none    | Create an account.                       |
| `POST` | `/api/login`               | none    | Issue a Sanctum token.                   |
| `POST` | `/api/logout`              | sanctum | Revoke the current token.                |
| `POST` | `/api/user/update`         | sanctum | Change the account; a new password needs `current_password`. |
| `GET`  | `/api/user/cities`         | sanctum | The cities this user tracks.             |
| `POST` | `/api/user/add-city`       | sanctum | Start tracking a city.                   |
| `POST` | `/api/user/remove-city`    | sanctum | Stop tracking it.                        |
| `GET`  | `/api/user/update-weather` | sanctum | Refresh the three oldest readings; `left` says how many wait. |
| `GET`  | `/api/city-history/{id}`   | sanctum | Stored readings for one city, from two days before it was saved. |
| `GET`  | `/api/places?q=`           | none    | Up to six places whose name begins like this. |
| `GET`  | `/api/weather?q=`          | none    | The weather of a city by its name: now, `hours`, `days`. |
| `GET`  | `/api/weather/city/{id}`   | none    | The same by the id of the place.         |
| `POST` | `/api/weather/here`        | none    | Current conditions for `lat` and `lon` in the body; nothing is stored. |
| `GET`  | `/api/weather/forecast`    | none    | Five-day forecast for `lat` and `lon`.   |

## Technology Stack

### Backend

| Technology           | Version | Role                                                              |
| -------------------- | ------- | ----------------------------------------------------------------- |
| **Laravel**          | 12      | API, Eloquent models, migrations.                                 |
| **PHP**              | 8.2     | Runtime.                                                          |
| **Laravel Sanctum**  | 4       | Token authentication for the SPA.                                 |
| **MySQL**            | 8       | Cities, subscriptions and the reading history.                    |
| **Open-Meteo**       | 1       | Source of the weather without a key (CC BY 4.0, non-commercial).  |
| **OpenWeatherMap**   | 2.5     | Source of the weather when `OPENWEATHER_API_KEY` is set.          |

### Frontend

| Technology         | Version | Role                                                         |
| ------------------ | ------- | ------------------------------------------------------------ |
| **React**          | 18      | Component model and routing (`react-router-dom` 7).          |
| **Vite**           | 6       | Dev server and build.                                        |
| **CSS**            | none    | `light-dark()` colours, no framework. The charts are plain SVG. |

## Getting Started

### Prerequisites

- PHP 8.2 or newer with Composer
- Node.js 18 or newer with npm
- MySQL 8 (or MariaDB)
- Optional: an OpenWeatherMap API key. Without one the weather comes from Open-Meteo

### 1. Clone the repository

```bash
git clone https://github.com/dawidolko/Weather-App-Laravel-React.git
cd Weather-App-Laravel-React
```

### 2. Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Set the database in `.env`, and the key if you have one:

```env
DB_DATABASE=weather_app
DB_USERNAME=root
DB_PASSWORD=

OPENWEATHER_API_KEY=
```

Then create the schema and start the API:

```bash
php artisan migrate --seed
php artisan serve          # http://127.0.0.1:8000
```

### 3. Frontend

```bash
cd ../frontend
npm install
npm run dev                # http://localhost:5173
```

`npm test` runs the tests of the units, clocks and sentences, `php artisan test` in `backend` the tests of the API.

The front end calls `/api` and Vite passes the requests on to `http://127.0.0.1:8000`. When the API runs elsewhere, set its address in `VITE_API_URL`.

### 4. Keeping the readings fresh

The history grows whenever a reading is fetched. `GET /api/user/update-weather` refreshes the three cities of the signed-in user whose reading is the oldest and answers how many are `left`; calling it on a schedule is what turns the table into a real archive.

### 5. How much of the weather service is used

Open-Meteo is free for non-commercial use up to 10 000 requests a day. The forecasts and the suggestions of the search field have a daily budget each (`WEATHER_DAILY_LIMIT`, 8000, and `PLACES_DAILY_LIMIT`, 1500), and one address gets a tenth of it. The counters are in the tables `counters` and `counters_locks`, which clearing the cache does not empty.

## Project Structure

```
Weather-App-Laravel-React/
├── deploy/                         # The public demo in one container, see deploy/README.md
├── backend/                        # Laravel 12 API
│   ├── app/
│   │   ├── Http/Controllers/
│   │   │   ├── AuthController.php      # register, login, logout, profile
│   │   │   ├── UserCityController.php  # tracked cities and their history
│   │   │   └── WeatherController.php   # places, the weather of a city or a position
│   │   ├── Weather/                    # Open-Meteo, OpenWeatherMap, the daily budget
│   │   └── Models/
│   │       ├── City.php
│   │       ├── WeatherData.php         # one stored reading
│   │       └── User.php
│   ├── database/migrations/            # users, cities, user_cities, weather_data, counters
│   └── routes/api.php                  # the table above
├── frontend/                       # React 18 + Vite
│   ├── tests/                          # units, clocks, sentences (node --test)
│   └── src/
│       ├── components/                 # CitySearch, Now, Meteogram, Days, Sun, History…
│       ├── pages/                      # Weather, MyCities, About, sign-in and account
│       ├── lib/                        # units, time, sky, sentences, loading
│       ├── Context/                    # session and units
│       ├── photos/                     # skies with their credits
│       └── styles/                     # three style sheets
├── database/                       # SQL dump for a quick import
└── docs/                           # documentation and screenshots
```

## Accessibility

An accessibility panel in the corner of every page changes text size, contrast, font and motion, and remembers the choice on the device. It sits on top of the markup and does not replace accessible markup.

## Support

If Weather App was useful to you, you can support further work through [GitHub Sponsors](https://github.com/sponsors/dawidolko) or [Buy Coffee](https://buycoffee.to/dawidolko).

## License

[MIT](LICENSE) © [Dawid Olko](https://dawidolko.pl). Fonts and other third-party material keep their own licences, listed in [CREDITS.md](CREDITS.md).

## Author

**Dawid Olko**, Fullstack / AI Developer

[Website](https://dawidolko.pl) · [Portfolio](https://olkodawid.dawidolko.pl) · [CV](https://cv.dawidolko.pl) · [LinkedIn](https://www.linkedin.com/in/dawidolko/) · [GitHub](https://github.com/dawidolko)
