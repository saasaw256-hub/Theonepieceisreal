# Grand Line Idle — expanded character catalogue

A browser-based One Piece fan game for GitHub Pages.

## Character catalogue
- Loads the named canon characters appearing in the TV anime, anime-only TV characters, and named characters exclusive to the theatrical One Piece movies.
- Excludes game-, novel-, stage-show- and live-action-only characters.
- Uses a public fan-maintained One Piece API when online. The catalogue is loaded in pages and merged by character name.
- Includes a small built-in starter roster as an offline fallback. The complete catalogue requires an internet connection on first load.
- Character names and catalogue metadata are used; no official character artwork is bundled. Power ratings and rarity tiers are fan-game estimates, not official rankings.

The database is community-maintained and may not be perfectly exhaustive or current. The One Piece anime and franchise continue to add characters, so the catalogue can change as the upstream database is updated.

## Game features
- Roll and collect characters across nine strength-based rarities: Common, Rare, Epic, Legendary, Secret, Mythical, Divine, Transcendent and Ultra Rare.
- Every character has a fan-estimated power rating from 1 to 100,000; index filters are grouped by rarity and ordered by power. Divine, Transcendent and Ultra Rare have extremely low roll odds.
- Storage starts at 50 spaces and has no maximum; each upgrade adds 10 spaces. The first storage upgrade costs 1,000,000 Berries and each later upgrade costs 2.5× more.
- Sell any owned character for 25% of its current per-second income; selling removes it from the collection and earning crew.
- Upgrades sit beside the player stats and roll area. Upgrade luck, earning-crew slots (starting at 3 and capped at 13), income and storage. Each roll costs exactly 1,000 Berries.
- Character discovery index, search, filters and sorting.
- Distinct animated reveals only for Divine, Transcendent and Ultra Rare rolls. Ten increasingly difficult bosses include Imu at 1,000,000 required power; each boss has a five-minute cooldown after victory.
- Rebirth resets Berries, characters, storage, upgrades, quests and boss progress. Your saved player name remains, and only permanent luck increases (+0.10× per rebirth).
- Daily rewards and quests.
- A saved player display name, browser autosave and up to 8 hours of offline earnings. A timed luck event occurs every two hours for five minutes, alternating between 2× and 5× luck.

## Run locally
Open `index.html` in a modern browser. The character catalogue needs internet access; the built-in starter roster works offline.

## Publish with GitHub Pages
1. Create a GitHub repository.
2. Upload `index.html`, `style.css`, `game.js` and `README.md` to the repository root.
3. Open **Settings → Pages**.
4. Choose **Deploy from a branch**, select `main` and `/(root)`, then save.

## Save data
The player display name and game progress are stored in this browser's `localStorage`; there is no password-based account or cloud sync, so saves do not transfer between devices or browsers.

## Data source and attribution
Character catalogue source: [One Piece API](https://www.onepieceapi.com/), a fan-maintained, open-source database. This game uses the API's character names and metadata. Availability and completeness depend on that service.

This is a fan-made, non-commercial project and is not affiliated with or endorsed by Eiichiro Oda, Shueisha, Toei Animation, or other rights holders.

## Main menu, save codes and leaderboards
- The game opens to a main menu with New Game, Load Browser Save, Load with Save Code, and Leaderboards.
- Use **Save Game** while playing to create a portable save code. Copy it and keep it somewhere safe; paste it into **Load with Save Code** to restore that game on this or another browser/device.
- Save codes contain the full game state. Anyone who has the code can load that save, so do not share it publicly if you want to keep the save private.
- The leaderboard tracks the best money, earning-crew power, and income scores in the current browser. It is local-only; a true shared online leaderboard requires a hosted backend/database and player identity service, which GitHub Pages alone does not provide.
