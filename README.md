# Storm Passage

[**Play in your browser**](https://storm-passage.pages.dev/) · [Play without lightning flashes](https://storm-passage.pages.dev/?lightning=off)

Pilot a small boat through a storm at sea in this 3D browser game. Watch for whales and drifting jellyfish beneath the waves. A flash of lightning might reveal the ruins far below.

## Preview

https://github.com/user-attachments/assets/34fef485-d919-4ff1-ad47-4452a3c3f353

[![A small boat crossing rough seas as lightning strikes in the distance](docs/storm-horizon.jpg)](https://storm-passage.pages.dev/)

## Controls

- **Desktop** — Use WASD or the arrow keys to steer and control speed. Drag to look around and scroll to zoom.
- **Mobile** — Use the left joystick to steer and control speed. Swipe to look around and slide along the right edge to zoom.
- **Rare encounters** — Open **Settings → Rare encounters** in the top-left corner or press **E** to toggle whales, jellyfish, underwater ruins, and rogue waves together.

## Phone helm

Choose **Use phone as helm** before setting sail, or open **Settings** on the water.
Choose **Connect** to use the external Controller+ service. Scan the QR with a phone
camera and open the browser controller, or enter the displayed code at controller.plus
when available. No installation or account is required. Keep the invitation private.
The first phone takes P1, the same boat as the keyboard and touch controls.

Tap **Set sail** on either screen. With the phone in landscape and the gamepad layout
on Auto, push the left stick up to accelerate, down to slow or reverse, and sideways
to steer. The first throttle input ends automatic cruise. Use the right stick to look
and tap its center to reset. Hold the zoom buttons to change distance. Select toggles
rare encounters and Start pauses. Tap **Resume** to continue.

Return on the same phone after a temporary drop. To change phones, disconnect in
Settings and make a new invitation. You can always use the original controls. Audio,
lightning and fullscreen remain local.

### Service and build

The single HTML file embeds the browser code imported from
[`@controller-plus/sdk` v0.40.0](https://github.com/controller-plus/sdk/tree/e0f534255a4457a3ae4babc0a3939e61003eb775)
(`relay-host` for rooms and tracking, `surface` for menus). No remote scripts load
in the game. The SDK is a pinned build dependency. To omit its runtime code and
start directly on the water, run `VITE_PHONE_HELM=off npm run build`.

Local sailing works offline. Only **Connect** or **Retry** opens a one-seat room
at `https://controller.plus`. The service supplies the phone page, invitation and
WebSocket endpoint. It can see network metadata, the game name and identifier,
the controller layout and phase, player name, connection status and input. The
game sends no vessel telemetry, score, account data or promotional analytics.
Room credentials stay in memory on the host. Direct peer links and SDK gamepad
discovery are off. Disconnect or leave the page to end the room.

## Run locally

Use Node.js 24 and a browser that supports WebGL 2.

```sh
npm ci
npm run dev
```

Use `npm test` to run the test suite. For offline play, run `npm run build` and open `dist/index.html` in your browser.

## License

Storm Passage is released under the [MIT License](LICENSE). The optional Controller+
SDK remains under the [Controller+ SDK Integration License](https://github.com/controller-plus/sdk/blob/e0f534255a4457a3ae4babc0a3939e61003eb775/LICENSE.md)
from All Blue LLC. The enabled build includes its notice and license.
