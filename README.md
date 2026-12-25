<p align="center">
  <a href="https://weather.dawidolko.pl/"><img src="docs/readme/share-banner.jpg" alt="Weather App: the weather in Lublin with the temperature of the next hours, above a band with the name and weather.dawidolko.pl" width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/dawidolko/Weather-App-Laravel-React"><img src="docs/readme/banner.webp" alt="Weather App banner: current weather and the temperature chart for a Polish city" width="100%"></a>
</p>

# Weather App

> **Weather that remembers** — a Laravel API and a React front end that keep the readings instead of throwing them away

**Weather App** shows the current weather for any city and keeps every reading it fetches. A logged-in user builds their own list of cities; the backend asks a weather service for the conditions (Open-Meteo without any key, or OpenWeatherMap when you give it one), writes the answer into the database and serves the history back, so each city has a chart of where the temperature has actually been — not just where it is right now.

The two halves run separately: Laravel 12 exposes a JSON API secured with Sanctum, React 18 talks to it. The database is the point of the project — without it the app would be a thin proxy in front of somebody else's API.

![Laravel](https://img.shields.io/badge/Laravel-12-FF2D20?logo=laravel&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.2-777BB4?logo=php&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Sass](https://img.shields.io/badge/Sass-1.83-CC6699?logo=sass&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

## Features

- **Readings are kept, not discarded**: every fetch lands in `weather_data`, so a city has a history and the front end can draw it with Recharts rather than showing one number.
- **Your own list of cities**: a logged-in user adds and removes cities; the list lives against the account, not in the browser, so it survives a change of device.
- **Search any city in the world**: `/api/weather?q=` asks the weather service and reports honestly when the city is not there. An answer is kept for half an hour when it comes from Open-Meteo.
- **The weather where you are**: one button asks the browser for the location; it is rounded to about a kilometre, used once and saved nowhere.
- **A five-day forecast beside the current reading**: the search answer carries it, so the page answers "what now" and "what next" without a second lookup.
- **Token authentication**: Laravel Sanctum issues the token, React keeps it in `localStorage` and attaches it to every call; the protected routes sit behind `auth:sanctum`.
- **A front end that is a site, not a dashboard**: home, about, blog and FAQ, with scroll animations (Framer Motion), a slider and an animated counter.
- **Responsive and measured**: the layout works down to a phone, and Lighthouse results for desktop and mobile are in `docs/Screenshots`.

## Screenshots

| The home page                                        | Weather for a chosen city                                |
| ---------------------------------------------------- | -------------------------------------------------------- |
| ![The Weather App home page](docs/Screenshots/home1.png) | ![Current conditions for a selected city](docs/Screenshots/home2.png) |

| History drawn as a chart                              | The account area                                        |
| ----------------------------------------------------- | ------------------------------------------------------- |
| ![A chart of stored readings for one city](docs/Screenshots/home4.png) | ![The sign-in screen](docs/Screenshots/auth1.png) |

| Lighthouse, desktop                                    | Lighthouse, mobile                                       |
| ------------------------------------------------------ | -------------------------------------------------------- |
| ![Lighthouse report for the desktop build](docs/Screenshots/lighthouse_desktop.png) | ![Lighthouse report for the mobile build](docs/Screenshots/lighthouse_mobile.png) |

## How It Is Put Together

The backend keeps three tables of its own: `cities` (what can be tracked), `user_cities` (who tracks what) and `weather_data` (every reading ever fetched). A request for a city's history reads the third one; a request for current conditions calls the weather service and writes the answer, at most once in half an hour, into it on the way back.

That is the whole idea of the project. The browser never meets the weather service: React talks only to Laravel, Laravel talks to the service (`app/Weather`), which also means a key cannot be read out of the front-end bundle.

### API endpoints

| Method | Path                       | Guard   | Purpose                                  |
| ------ | -------------------------- | ------- | ---------------------------------------- |
| `POST` | `/api/register`            | —       | Create an account.                       |
| `POST` | `/api/login`               | —       | Issue a Sanctum token.                   |
| `POST` | `/api/logout`              | sanctum | Revoke the current token.                |
| `POST` | `/api/user/update`         | sanctum | Change the account; a new password needs `current_password`. |
| `GET`  | `/api/user/cities`         | sanctum | The cities this user tracks.             |
| `POST` | `/api/user/add-city`       | sanctum | Start tracking a city.                   |
| `POST` | `/api/user/remove-city`    | sanctum | Stop tracking it.                        |
| `GET`  | `/api/user/update-weather` | sanctum | Refresh the readings for tracked cities. |
| `GET`  | `/api/city-history/{id}`   | sanctum | Stored readings for one city.            |
| `GET`  | `/api/weather?q=`          | —       | Current conditions for a city name.      |
| `POST` | `/api/weather/here`        | —       | Current conditions for `lat` and `lon` in the body; nothing is stored. |
| `GET`  | `/api/weather/forecast`    | —       | Five-day forecast for `lat` and `lon`.   |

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
| **Sass**           | 1.83    | Styles, organised per component.                             |
| **Recharts**       | 2.15    | Charts of stored readings.                                   |
| **Framer Motion**  | 12      | Page transitions and scroll animations.                      |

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

The front end calls `/api` and Vite passes the requests on to `http://127.0.0.1:8000`. When the API runs elsewhere, set its address in `VITE_API_URL`.

### 4. Keeping the readings fresh

The history grows whenever a reading is fetched. `GET /api/user/update-weather` refreshes every city the signed-in user tracks and writes the results into `weather_data`; calling it on a schedule (cron, a queued job) is what turns the table into a real archive.

## Project Structure

```
Weather-App-Laravel-React/
├── deploy/                         # The public demo in one container, see deploy/README.md
├── backend/                        # Laravel 12 API
│   ├── app/
│   │   ├── Http/Controllers/
│   │   │   ├── AuthController.php      # register, login, logout, profile
│   │   │   ├── UserCityController.php  # tracked cities and their history
│   │   │   └── WeatherController.php   # OpenWeatherMap: current and forecast
│   │   └── Models/
│   │       ├── City.php
│   │       ├── WeatherData.php         # one stored reading
│   │       └── User.php
│   ├── database/migrations/            # users, cities, user_cities, weather_data
│   └── routes/api.php                  # the table above
├── frontend/                       # React 18 + Vite
│   └── src/
│       ├── components/                 # Navbar, Hero, Map, Counter, Footer…
│       ├── pages/                      # Home, About, Blog, Faq, Auth
│       ├── Context/                    # session and API state
│       └── global.scss                 # shared styles
├── database/                       # SQL dump for a quick import
└── docs/                           # documentation and screenshots
```

## Accessibility

An accessibility panel in the corner of every page changes text size, contrast, font and motion, and remembers the choice on the device. It sits on top of the markup and does not replace accessible markup.

## License

[MIT](LICENSE) © [Dawid Olko](https://dawidolko.pl).

## Author

**Dawid Olko**, Fullstack / AI Developer

[Website](https://dawidolko.pl) · [Portfolio](https://olkodawid.dawidolko.pl) · [CV](https://cv.dawidolko.pl) · [LinkedIn](https://www.linkedin.com/in/dawidolko/) · [GitHub](https://github.com/dawidolko)
