# HEATSHIELD AI: Speaking Script (about 4 minutes)

## Slide 1: Title (20 s)
Hello, we are [Team Name]. This is HEATSHIELD AI, our answer to Problem Statement 08, Heat-Safe Urban and Campus Movement. It helps people choose walking routes with lower estimated heat exposure. The project supports SDG 11 and SDG 13.

## Slide 2: Problem (35 s)
Extreme heat turns a short walk into a risky one. Shade moves as the sun changes direction, so a cool path in the morning can be fully exposed by afternoon. Buildings and trees create shade, while open asphalt soaks up sun and radiates heat back at walkers. Drinking-water stations are often empty or broken, and you only find out when you get there.
Navigation apps choose routes by distance and time alone. The fastest route is often the most exposed one, so pedestrians also need to know how much heat they will face.

## Slide 3: Solution (30 s)
HEATSHIELD AI compares walking routes by estimated heat exposure. The user checks current conditions, compares the routes, and reads why one is recommended. They can then see which water stations along the way are working and set off with that information. The app works on desktop and on mobile.

## Slide 4: Key features (35 s)
The dashboard shows temperature, humidity, heat index and risk level. The interactive map uses Leaflet and OpenStreetMap, and colours each route by its score. Route comparison shows shade and sun-exposed minutes for each route. Water Guardian lets people report station status and flags duplicate, conflicting and stale reports. Heat alerts give guidance that matches the risk level. Everything on this slide is a screenshot of the running prototype with demo data.

## Slide 5: How it works (35 s)
Temperature and humidity go into the NOAA heat index formula, which sets a risk level. Each route then gets a score from 0 to 100 made of four capped parts: heat, sun-exposed minutes, duration and distance. The route with the lowest score is recommended, and the app explains why in plain language. It is transparent JavaScript logic, not a trained AI model. Water station status is weighted toward recent reports, goes stale after two hours, and ignores repeat reports within ten minutes.

## Slide 6: Demo results (35 s)
These numbers are demo estimates from the prototype. The direct route is 1.4 km and 18 minutes with 15% shade, and it scores 55.2. The shaded route is 1.7 km and 22 minutes with 65% shade, and it scores 50.1. Both routes get the same heat component, so the difference comes from shade: sun-exposed walking drops from 15.3 to 7.7 minutes. The cost is four more minutes of walking.

## Slide 7: Tech, limitations, future (30 s)
We built it with React, Vite, JavaScript, Tailwind CSS, Leaflet, OpenStreetMap and browser local storage. The prototype has clear limits. It uses sample data, the score is a heuristic rather than a validated model, shade is a fixed estimate per route, and water reports are stored in one browser only. Next we would add live weather, shade modelling that follows the sun's position, validated exposure calculations and a shared backend for reports.

## Slide 8: Impact and conclusion (20 s)
For SDG 11, HEATSHIELD AI makes streets and campuses safer to walk during heat. For SDG 13, it helps people adapt to rising temperatures in their daily movement. The shortest path is not always the safest, and HEATSHIELD AI helps people walk cooler. Thank you.
