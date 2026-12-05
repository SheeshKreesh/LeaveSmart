# Leave Smart

Tells you the best time to leave so you don’t sit in traffic. It models the predictable
waves that map apps treat generically: school dismissals, work commutes, lunch hour,
shift changes, game days, or anything you add.

**Two modes**
- **Model mode (default, free, no setup):** a rush-wave model built from `presets.json` and your own custom events.
- **Live mode:** real Google traffic predictions for your two addresses, through a serverless function that keeps your API key secret.

## Deploy

1. **GitHub:** create a new repo, then in this folder run
   `git init && git add . && git commit -m "Leave Smart" && git branch -M main`
   `git remote add origin <your-repo-url> && git push -u origin main`
2. **Vercel:** go to vercel.com/new, import the repo, and click Deploy. Leave the framework as "Other" and the build command empty. The site works immediately in model mode.
3. **Live mode (optional):**
   - In Google Cloud, enable the **Routes API** and create an API key.
   - Restrict the key to the Routes API only.
   - Set a daily quota cap and a billing alert, because every run makes up to 24 requests.
   - In Vercel, go to Project, Settings, Environment Variables, add `GOOGLE_MAPS_API_KEY`, and redeploy.
   - The "Use live Google predictions" toggle appears automatically once the key is set.

Check Google’s current Routes API pricing before sharing the site publicly. Anyone who finds your URL can trigger paid requests, so consider the quota cap essential.

## Run locally

`npm i -g vercel`, copy `.env.example` to `.env.local`, then `vercel dev`.

## Customize

Everything lives in `presets.json`. Each source is a congestion wave:

| field | meaning |
|---|---|
| `label`, `group` | name and heading in the UI |
| `when` | `school`, `work`, `weekend` or `all`: which kind of day it applies to |
| `shape` | `dismissal` (sharp spike that decays, like a bell or shift change) or `peak` (broad rush, like a commute) |
| `time` | bell, shift end or peak center, 24-hour `HH:MM` |
| `amp` | intensity: ~0.3 light, ~0.7 medium, ~1.5 heavy (extra delay as a multiple of free-flow time) |
| `width` | for `peak` only: spread in minutes |
| `near` | pre-checked as "on my route" |

To add your city, add an entry to `places` with its schools, hospital shift changes, plants, stadiums and so on.
Pull requests that add places are welcome. Users can also add one-off events in the app, which are saved in their browser.

## Accuracy

Model mode is an estimate, not measured traffic. Use the **calibration** field (a time when you know how long your drive really takes) to scale it to your area.
