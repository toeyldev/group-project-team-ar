# AisleVision

## Team

| Name | GitHub | Email |
|------|--------|-------|
| Jumana Ayoub | [@jumanaayoub1](https://github.com/jumanaayoub1) | jumana.ayoub@sjsu.edu |
| Joshua Pastores | [@jjpastores](https://github.com/jjpastores) | joshua.pastores@sjsu.edu |
| Toey Lui | [@toeyldev](https://github.com/toeyldev) | toey.lui@sjsu.edu |
| Bush Nguyen | [@bush-nguyen](https://github.com/bush-nguyen) | bush.nguyen@sjsu.edu |

**Advisor:** Mark Rayes

---

## Project Description

AisleVision is an Augmented Reality (AR) grocery assistant designed for Snap Spectacles. It uses computer vision to detect and track grocery items in real time while displaying an in-view checklist that helps shoppers locate items efficiently. The long-term vision is to integrate real-time object detection, smart checklist management, and indoor path planning into a hands-free shopping experience that makes navigating stores more efficient and accessible.

---

## Prototype Scope

#### Works end to end:
- **Real-time Object detection:**
    -  YOLOv7-tiny runs on Spectacles through SnapML.
    -  Detected objects are labeled with confidence score and bounding box in the AR view.
    -  Bounding boxes are shown only for items on the checklist that aren't checked off yet.
- **Backend:**
    - Connects to Lens Studio.
    - A Node.js/Express server exposes the checklist as a REST API (`GET`/`POST` items, `PATCH` to check an item, `DELETE`), plus store navigation, trip estimate and checkout. It also serves the website.
    - The Spectacles lens reads the checklist from the server over HTTPS (ngrok tunnel) and refreshes it every 5 seconds.
- **Database:**
  - Checklist items are stored in MySQL (`aislevision` database) so the list persists between sessions.
- **Checklist:**
  - The checklist is shown in the AR view as one row per item with a progress bar and percentage.
  - User can pinch to check items off the checklist.
  - The aisle number of the checklist is displayed.
  - Auto check-off: when the user's hand touches a detected item that is on the list, a 5-second countdown starts and then the item is checked off. Holding an open palm toward the glasses cancels it. The "Auto check-off" toggle above the checklist turns the feature on or off (on by default) and shows its state: ON (green) or OFF (gray).
  - When every item is picked up, a "Checked out" row appears (pinch on the glasses, or click on the website). It removes the picked-up items and resets the route to the entrance.
- **Path Planning:**
  - 2D store-map data collection and an A* pathfinding algorithm with unit tests.
  - 2D path planning is integrated into the checklist, so items are reordered based on their location in the store (Documentation for reference: [Target store navigation](docs/target-store-navigation.md), [checklist ordering](docs/checklist-ordering.md)).
  - The remaining trip time is estimated from the route distance plus checkout time, and shown on the glasses and the website.

---

## System Architecture
<img src="./assets/images/system-architecture-diagram-11-22-2026.png" width="90%">

---

## Prerequisites

#### Hardware and Account
- Snap Spectacles 24 device (SnapOS v.5.64+)
- A Snap account for Lens Studio and the Spectacles app

#### AR Glasses
- **Desktop**: [Snap AR Lens Studio For Spectacles](https://ar.snap.com/spectacles?utm_campaign=LensStudio_PM_P0_RET&utm_content=LS_ProductPage&utm_medium=PAIDPLATFORM&utm_source=GooglePM&utm_term=Retargeting_LS_Downloaders) (v.5.15.4+)
- **Mobile**: Spectacles app
  - [iOS](https://apps.apple.com/us/app/spectacles-by-snap-inc/id6502670261)
  - [Android](https://play.google.com/store/apps/details?id=com.snap.spectacles.app&hl=en_US&pli=1)
  - Ensure Spectacles firmware is up to date via the mobile app (Check Settings → Software Update)

#### Backend and Web
- MySQL Community Server (8.x+)
- Node.js LTS (with `npm`)
- ngrok
- Git
- macOS/Windows development machine

---

## Installation
#### Clone and Install Tools
1. Install the tools listed under Prerequisites: Lens Studio, MySQL, Node.js, ngrok.
2. Clone the repository:
   ```bash
   git clone https://github.com/SJSU-CMPE-195/group-project-team-ar.git
   ```
   Navigate to the project folder:
   ```bash  
   cd group-project-team-ar
   ```
#### Database and Backend
3. Start MySQL and set a password for your MySQL user.
4. Create a database from the repo root:
   ```bash  
   mysql -u root -p < server/sql/init.sql
   ```
5. Create server settings file and fill in your MySQL credentials:
   ```bash
   cp server/.env.example server/.env
   ```
6. Install server packages:
   ```bash
   cd server
   npm install
   ```

#### Spectacles and Lens Studio
7. Install and open Lens Studio.
8. Pair Spectacles with the Spectacles mobile app.
9. Connect Spectacles to Lens Studio.
    - **Wireless**: Ensure Spectacles and your computer are on the same WiFi network.
    - **Wired**: Connect Spectacles to your computer using a USB-C cable.
10. Open `src/lensstudio-snapMLstarter/lensstudio-snapMLstarter.esproj`.
11. For testing on Spectacles, install ngrok and add your authtoken once: `ngrok config add-authtoken <your-token>`.

---

## Running the Prototype
1. Start MySQL server.
2. Start API server and website (from the repository root):
   ```bash
   cd server
   npm start
   ```
   Check: (should return `{"ok":true,"service":"aislevision","db":"mysql"}`)
   ```bash
   curl localhost:3000/api/health
   ```
   Open `http://localhost:3000/app.html` and add a few grocery items.
3. Start the tunnel (to run on Spectacles glasses, optional for Lens Studio preview):
   ```bash
   ngrok http 3000
   ```
4. Launch Lens Studio.
5. Open the Lens.
   - Click File → Open project file `src/lensstudio-snapMLstarter/lensstudio-snapMLstarter.esproj`.
   - Select GroceryListText and set Api Url on GroceryListController to:
       - Preview: `http://127.0.0.1:3000/api/items` (enable Allow Experimental API in Project Settings).
       - Spectacles: `https://<your-ngrok-address>/api/items`
6. Power on and connect Spectacles to mobile app and Lens Studio.
7. In Lens Studio, Click `Preview Lens`.
8. Wait for the lens to load on the Spectacles.
9. Look through the glasses at the grocery list, point at a row, and pinch to check an item off, or touch an item on the list and wait 5 seconds for it to check itself off (show an open palm to cancel). The website updates and changes made on the website appear on the glasses within ~5 seconds.
10. When every item is picked up, pinch "Checked out" on the glasses (or click it on the website) to finish the trip.

---

## Testing

All tests run without Spectacles hardware. Finish Installation steps 3–6 first (MySQL, `aislevision` database, `server/.env`, `npm install`).

**Unit and integration tests** (from the repository root):
```bash
cd server
npm test
```
Covers A* pathfinding, checklist ordering, store navigation, aisle mappings, website refresh, and API tests.

**Load test** (start the server first with `npm start`):
```bash
cd server
npm run test:load
```
Results: [tests/load-test-results.md](tests/load-test-results.md)

**API smoke test (Windows PowerShell)**: with the server running (`npm start` in `server/`), from the repository root:
```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\tests\test-api.ps1
```
It finds the server on port 3000 automatically; to test a different server, set `$env:API_BASE_URL`.
Step-by-step Windows setup: [tests/README.md](tests/README.md).

---
## Demo

### Video:
- 12/11/2026 (Final): [AisleVision Final Prototype Demo Video](https://drive.google.com/file/d/1u5SQ1GEWLyrCv8LNYt6JuiYCT0YskK7r/view?usp=sharing)
- 10/26/2026 (Prototype): [AisleVision Prototype Demo Video](https://drive.google.com/file/d/1zuYUwf4mVuQKaxN_3KR-a3IoUTkmXzV9/view?usp=sharing)


### Screenshots:

#### Overview:
<table>
  <tr>
    <td align="center" valign="top">
      <b>Figure 1. Website overview</b><br>
      <sub>Website with checklist, trip time estimate, and path planning embedded in an interactive store map.</sub>
    </td>
    <td align="center" valign="top">
      <b>Figure 2. AR view</b><br>
      <sub>AR view with the auto check-off toggle, remaining trip time, progress bar, checklist with aisle numbers, hand tracking status, a detected item's bounding box and confidence, and the logger.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" valign="top">
      <img src="./assets/images/prototype-website-overview.png" width="70%">
    </td>
    <td align="center" valign="top">
      <img src="./assets/images/prototype-final-ar-overview.png" width="90%">
    </td>
  </tr>
</table>

**1. Object Detection:**
<table>
  <tr>
    <td align="center">
      Figure 3. Detected object with bounding box
    </td>
    <td align="center">
      Figure 4. Object detection logger
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="./assets/images/prototype-object-detection-bounding-box.png" width="60%">
    </td>
    <td align="center">
      <img src="./assets/images/prototype-object-detection-logger.png" width="80%">
    </td>
  </tr>
</table>

**2. Checklist:**
<table>
  <tr>
    <td align="center">
      Figure 5. Initial
    </td>
    <td align="center">
      Figure 6. In Progress
    </td>
    <td align="center">
      Figure 7. Completed
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="./assets/images/prototype-checklist-initial.png" width="60%">
    </td>
    <td align="center">
      <img src="./assets/images/prototype-checklist-in-progress.png" width="90%">
    </td>
    <td align="center">
      <img src="./assets/images/prototype-checklist-completed.png" width="60%">
    </td>
  </tr>
</table>

**3. Hand Gesture Detection and Control:**

- Text indicator:

<table>
  <tr>
    <td align="center">
      Figure 8. Hands Not Detected
    </td>
    <td align="center">
      Figure 9. Right Hand Detected
    </td>
    <td align="center">
      Figure 10. Right Hand Pinch Detected
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="./assets/images/prototype-hand-gesture-text-not-detected.png" width="95%">
    </td>
    <td align="center">
      <img src="./assets/images/prototype-hand-gesture-text-detected.png" width="75%">
    </td>
    <td align="center">
      <img src="./assets/images/prototype-hand-gesture-text-pinch.png" width="90%">
    </td>
  </tr>
</table>

- Cursor:
<table>
  <tr>
    <td align="center">
      Figure 11. Default cursor
    </td>
    <td align="center">
      Figure 12. Pinch cursor
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="./assets/images/prototype-hand-gesture-default.png" width="60%">
    </td>
    <td align="center">
      <img src="./assets/images/prototype-hand-gesture-pinch.png" width="60%">
    </td>
  </tr>
</table>

- Auto-check off:
<table>
  <tr>
    <td align="center">
      Figure 13. Auto check-off with 5-second countdown
    </td>
    <td align="center">
      Figure 14. Open palm cancels
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="./assets/images/prototype-hand-gesture-auto-check-off.png" width="50%">
    </td>
    <td align="center">
      <img src="./assets/images/prototype-hand-gesture-open-palm-cancels.jpg" width="60%">
    </td>
  </tr>
</table>

---

## Technical Stack

| Category | Technology |
|----------|------------|
| Spectacles Lens | Lens Studio, JavaScript, TypeScript |
| Backend | Node.js, Express, TypeScript |
| Web App | HTML, CSS, JavaScript (served by Express) |
| Database | MySQL |
| Networking | REST API, ngrok (HTTPS tunnel for Spectacles) |
| Object Detection | SnapML framework, YOLOv7-tiny (ONNX) |
| Hand Tracking | Spectacles Interaction Kit (pinch, cursor, hand-touch, open palm) |
| Path Planning | TypeScript, A* algorithm on 2D map |
| Hardware | Snap Spectacles |
| Deployment | Snap Spectacles / Lens Studio |


*CMPE 195A/B - Senior Design Project | San Jose State University | Spring-Fall 2026*
