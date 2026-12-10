# Smart Campus Navigation System

A modern, responsive digital campus navigation web application built with **HTML5**, **CSS3**, **JavaScript**, **Leaflet.js**, **OpenStreetMap**, and **LocalStorage**.

**Live Demo:** [https://smart-campus-navigation-system-1n11.onrender.com](https://smart-campus-navigation-system-1n11.onrender.com)

## Features
- **Home Dashboard (`index.html`)**: Search bar with live suggestions, quick facility shortcuts, campus stats, featured facilities, and an About overview.
- **Interactive Campus Map (`map.html`)**: Leaflet.js + OpenStreetMap integration with custom category markers, building popups, facility details sidebar, and **Dijkstra shortest-path walking navigation** along campus walkways with distance, walking time, and turn-by-turn directions.
- **Facilities Directory (`facilities.html`)**: Searchable and category-filterable directory of all campus buildings and services.
- **Admin Panel (`admin.html`)**: Add, edit, delete, and reset campus locations in `localStorage` with an interactive Leaflet coordinate picker (demo passcode: `admin123`).

## Running Locally
Open `index.html` with **Live Server** in Visual Studio Code or run:
```bash
python -m http.server 8000
```
Then visit `http://localhost:8000`.
