# Hillside Drive

A self-contained 3D browser free-roam prototype inspired by third-person open-world driving games. All geometry is generated in code. No GTA game assets are included.

## Run locally

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a production build run `npm run build` and `npm run preview`.

## Controls

WASD or arrow keys to move and drive. Click the scene to capture the mouse, then move it to look. Shift runs. E enters or exits the car when nearby. Space brakes. Escape releases the mouse. Touch controls appear on touch devices.

The prototype includes a walkable house, a sports car, a winding hillside road, night lighting, a minimap, and a reset button. Vehicle motion and collisions are simplified. Graphics and characters are procedural and are still being refined.
