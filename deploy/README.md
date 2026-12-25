# The public demo

`weather.dawidolko.pl` runs from this folder: one container of at most 160 MB with nginx, PHP-FPM, the built React pages and one SQLite file. The file is emptied at every start and every night at 02:00 UTC, so there is no database server and nothing to back up.

| File | What it is |
| --- | --- |
| `Dockerfile`, `Dockerfile.dockerignore` | The image, built on the server |
| `nginx.conf`, `nginx-headers.conf`, `php-fpm.conf`, `php.ini`, `start.sh` | What runs in the container |
| `compose.yaml`, `.env.example` | Project `demo-weather`, no published port, the network of the shared nginx |
| `demo.env.example`, `init-env.sh` | The settings, with a key made on the server |
| `release.sh` | Builds a commit, starts it, checks two pages and goes back when they do not answer |
| `weather.dawidolko.pl.conf` | The server block for the shared nginx |

## First start

On the server, in a clone of this repository:

```bash
sudo deploy/init-env.sh
sudo deploy/release.sh main
```

Then point the DNS name at the server, add it to the certificate, copy `weather.dawidolko.pl.conf` to the sites of the shared nginx, test the configuration and reload it. The container needs to reach `api.open-meteo.com` and `geocoding-api.open-meteo.com`.

```bash
curl -sI https://weather.dawidolko.pl/ | grep -iE '^HTTP|x-robots-tag|content-security-policy'
curl -s 'https://weather.dawidolko.pl/api/weather?q=London' | head -c 200
```

## A new version

```bash
sudo git fetch origin
sudo deploy/release.sh origin/main
```

## What the demo does differently

`DEMO_MODE=true` turns on `App\Http\Middleware\DemoMode` (settings in `backend/config/demo.php`), and the pages are built with `VITE_DEMO=true`:

- Registration, signing in with an address and the account settings are off. One button makes a guest with three cities, at most 20 a day from one address.
- The only things a visitor can store are the ids of up to ten cities, until the next night.
- The invented team, reviews, statistics, partner logos and contact details are left out of the build.
- The weather comes from Open-Meteo, free for non-commercial use up to 10 000 requests a day. Answers are kept for half an hour, places for a week. The forecasts and the suggestions of the search field have a budget each, 8000 (`WEATHER_DAILY_LIMIT`) and 1500 (`PLACES_DAILY_LIMIT`) a day; keep the sum below 10 000. One address gets a tenth of each (`WEATHER_ADDRESS_LIMIT`, `PLACES_ADDRESS_LIMIT`), counted in what its requests cost. A forecast counts as four, because Open-Meteo counts requests with many variables that way. When a budget is used up the demo gives the last answer of twelve hours, or says so in the page.
- One address may ask for the weather 40 times a minute and 600 times a day, and for suggestions 60 times a minute and 300 times a day. The address comes from `X-Forwarded-For`, which the nginx of the server sets itself (`snippets/proxy.conf` overwrites what the visitor sent) and which the application believes only from `TRUSTED_PROXIES`. Never set that to `*`.
- The counters are in `counters.sqlite` next to the demo's database. The nightly reset removes only the expired ones, so neither a reset nor a new release gives anybody a new day.
- The location of a visitor goes to the server only after a click, rounded to about a kilometre and in the body of the request, so it is in no log and no file.
- Search engines are kept out until `DEMO_INDEX=true`.
