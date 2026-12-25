# CoolGrid — 2D Urban Heat Island & Shade-Corridor Microclimate Solver

> **UrbanForge: Engineering Tomorrow's Cities · Sustainable Cities Prototype**  
> **Live Demo:** https://coolgrid-urban.vercel.app

Interactive 16×12 city-block thermal grid simulator using a **2D finite-difference surface energy balance & Laplacian heat-diffusion solver** to model how tree canopies, high-albedo cool roofs, and permeable parks reduce peak summer heat islands and stormwater runoff.

## Screenshots
- [01_asphalt_baseline.png](screenshots/01_asphalt_baseline.png)
- [02_green_corridor_retrofit.png](screenshots/02_green_corridor_retrofit.png)

## Quick Start (Zero Dependencies)
Open `index.html` directly in any modern browser, or serve locally:
```bash
python -m http.server 8086
```

## Prototype Notice & AI Disclosure
- Uses representative urban thermal parameters (albedo, evapotranspiration cooling, permeability) for educational planning rather than site-specific LiDAR or SCADA feeds.
- Built with pure HTML5, CSS3, vanilla JavaScript, and Canvas 2D; AI coding assistance (Antigravity / Gemini) helped scaffold the UI and solver.
