# Recipe Finder — Practical Exam

This is a small front-end project (HTML, CSS, JavaScript) that uses TheMealDB public API to search and view recipes. It's designed to be completed within 4 days (4 hours/day).

What's included:
- index.html — app shell & UI
- styles.css — simple responsive styles
- app.js — initial app wiring (search/favorites placeholders)

- Search recipes by name (TheMealDB)
- View recipe detail (ingredients and instructions)
- Random recipe button
- Save / remove favorites (saved in localStorage)

Run locally:
- Open index.html in a browser (no build step required).

Deploy:
- This is a static site — you can host it on GitHub Pages by pushing the folder to a repository and enabling Pages for the main branch.

API: https://www.themealdb.com/api.php

Filters — new stretch feature:
- You can filter results by Category (e.g., "Seafood", "Dessert") and Area/Region (e.g., "Italian", "Moroccan").
- When using the search box, the filter selections will be applied to the search results.
- If you leave the search box empty and choose filters, the app will fetch meals that match selected category/area.

Notes:
- Filtering uses TheMealDB filter endpoints and looks up full recipe details for display.
- Favorites are still saved in localStorage and work the same with results from filters.

Theme switcher:
- This project includes two themes: the default warm orange and a slightly lighter orange variant.
- Use the "Light theme" button in the header to switch themes; your choice is saved in localStorage.

- Search recipes by name (TheMealDB)
- View recipe detail (ingredients and instructions)
- Random recipe button
- Save / remove favorites (saved in localStorage)

Run locally:
- Open index.html in a browser (no build step required).

Deploy:
- This is a static site — you can host it on GitHub Pages by pushing the folder to a repository and enabling Pages for the main branch.

API: https://www.themealdb.com/api.php
