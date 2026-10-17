# B1XtreamPlayer for LG webOS TV

> Status: **runs on the webOS TV 26 Simulator** (Chromium 132), verified by `?probe=1` — see
> [Measured on webOS 26](#measured-on-webos-26). It has **never run on a physical LG television**, so the
> questions marked open below are open for hardware, not for the engine.

LG is not in the README's supported list yet, and should not be until it has run on real hardware.

## What is different from Samsung

webOS is not a second skin over the same platform. Same `public/` files, genuinely different container and APIs.

| | Samsung Tizen | LG webOS |
|---|---|---|
| Package | `.wgt` (zip) | `.ipk` (`ares-package`) |
| Manifest | `config.xml` (XML) | `appinfo.json` |
| App id | `oXabc12345` | reverse DNS, permanent once published |
| Icons | one `icon.png` | `icon` 80×80 **and** `largeIcon` 130×130, PNG |
| Platform JS | `tizen.*` | `webOSTV.js` (`window.webOS`) |
| Remote keys | `tizen.tvinputdevice.registerKey` | **no registration API** — DOM `keydown` only |
| Hardware back | `tizenhwkey` event | `webOS.platformBack()` (pops a confirm dialog on webOS 6.0+) |
| Exit | `tizen.application.getCurrentApplication().exit()` | `webOS.platformBack()` |
| Luna APIs | none used | `requiredACG` in `appinfo.json` says which are allowed |
| Cross-origin | `<access origin="*"/>` bypasses CORS | **no bypass**, the standard applies |
| Cookies on packaged app | available | **not supported** (`file:` scheme) |

## Build

Needs the webOS CLI once:

```bash
npm install -g @webos-tools/cli
```

```bash
python tools/build_ipk.py            # -> com.advaithavinash.aniultimatium_<version>_all.ipk
python tools/build_ipk.py --check    # validate appinfo.json and the folder, build nothing
python tools/build_ipk.py --stage    # only refresh build/webos/
```

`build/webos/` is left on disk on purpose — it is what the Simulator loads.

`appinfo.json` is **generated** from `package.json`, so the version lives in one place. LG only accepts three
dot-separated integers, so a beta is mapped onto the line below the release it leads to:
`1.7.0-beta.4` → `1.6.4`. Betas therefore still sort before the stable release they are building towards.

## Run it on the Simulator

Download the Simulator from
<https://webostv.developer.lge.com/develop/tools/simulator-installation> — `webOS_TV_26_Simulator_1.5.0_win.zip`
(124 MB), which needs an LG account sign-in. Unzip it anywhere.

```bash
ares-launch -s 26 build/webos        # webOS TV 26 = Chromium 132
ares-launch -s 6.0 build/webos       # webOS TV 6.0 = Chromium 79
```

`-s <version>` picks the Simulator image. The RCU along the bottom of the Simulator window is the remote
control, which is how you drive the key handling.

Available Simulators: **26, 25, 24, 23, 22, 6.0**. There is no Simulator for webOS 5.x or 4.x, so those two are
only covered by `tools/check_compat.py`.

### Engine coverage

| webOS TV | Year | Engine | Our target |
|---|---|---|---|
| 26 | 2026 | Chromium 132 | |
| 25 | 2025 | Chromium 120 | |
| 24 | 2024 | Chromium 108 | |
| 23 | 2023 | Chromium 94 | |
| 22 | 2022 | Chromium 87 | |
| 6.x | 2021 | Chromium 79 | |
| 5.x | 2020 | Chromium 68 | |
| 4.x | 2018–19 | Chromium 53 | **older than our Chromium 56 baseline** |
| 3.x | 2016–17 | Chromium 38 | needs fallbacks we do not have |

`tools/check_compat.py` is written against Chromium 56 (the Tizen 4 target). **webOS 4.x is Chromium 53, below
that baseline**, so it needs a second audit before being claimed. webOS 3.x (Chromium 38) should be declared
unsupported: it lacks `IntersectionObserver`, flex `gap` and `inset`, and the app leans on all three.

webOS does not support UHD resolution for web apps, hence `"resolution": "1920x1080"` in `appinfo.json`; the TV
scales. That is a limitation of the platform, not a quality setting.

## Install on a real TV

1. On the TV, open the **LG Content Store** and install the **Developer Mode** app.
2. Sign in with an LG account, turn **Dev Mode Status** on, start the **Key Server**, and restart the TV.
3. Read the TV's **IP address** and 6-character **passphrase** from the Developer Mode app.
4. ```bash
   ares-setup-device -a tv -i "host=<tv-ip>" -i "passphrase=<passphrase>"
   ares-install --device tv com.advaithavinash.aniultimatium_<version>_all.ipk
   ```

Developer Mode **expires** and has to be re-enabled from the same app when the TV stops accepting installs.
Publishing through the LG Content Store instead means an LG developer account and Seller Lounge review.

## Measured on webOS 26

Run the app on the Simulator with `?probe=1` (or `python tools/build_ipk.py --probe` then
`ares-launch -s 26 build/webos`). It posts its findings to the dev server, because neither the TV nor the
Simulator exposes a debug port to attach to from outside. Measured:

| | Result |
|---|---|
| `window.webOS` | **`false` until `webOSTV.js` is loaded** — the platform bridge is not there by default |
| `webOS.platformBack` | `function` (once the library is bundled) |
| `webOS.service.request` | `object` — Luna calls are possible |
| `webOS.platform.tv` | `true` |
| `localStorage` on `file:` | **works**, so a packaged app can hold state |
| `cookieEnabled` | `true` on `file:`, despite LG documenting no cookies there |
| cross-origin `fetch` | **blocked** (`TypeError`), as LG documents — no bypass |
| `IntersectionObserver`, `fetch`, `Promise` | all present |
| CSS `gap`, CSS `inset` | both supported, the compat layer is not needed |
| user agent | `Mozilla/5.0 (Web0S; Linux/SmartTV) … Chrome/132.0.6834.207 … WebAppManager` |

**What that settles.** A packaged basic app is viable: `localStorage` works on `file:`, so no hosted app and
no JS service is needed to keep the playlist and settings. And `webOSTV.js` has to ship inside the package —
without it there is no `platformBack()` to leave the app and no way to reach a Luna service, which is the
single most important thing this platform taught us. `tools/build_ipk.py` injects it into the webOS copy;
`tools/build_wgt.py` and `tools/build_apk.py` keep it out of the Samsung and Android bundles.

## The Back button (found on the Simulator)

webOS does **not** deliver the remote's Back button as a `keydown`. It consumes the press itself, through the
DOM **history stack**, and only raises `popstate` when something is in that stack. Since this app is a single
page that never calls `history.pushState()`, the stack is always empty, so **every Back press was read as
"back at the entry page"** and webOS raised its own *"Do you want to exit the app?"* popup — even in the middle
of a movie page, where there was plainly somewhere to go back to.

Measured, not guessed: with the probe open, pressing Back on the Magic Remote produced **`keys_seen: []`** — not
a wrong key code, no event at all.

The fix is one line in `appinfo.json`, and LG documents it as the option for exactly this kind of app:

```json
"disableBackHistoryAPI": true
```

The press then arrives as an ordinary `keydown` with key code **461**, which `public/main.js` already treats as
Back, so `goBack()` runs and the app navigates. `webOS.platformBack()` stays as the last resort at the root,
where the platform's exit popup is the right behaviour anyway.

**The Simulator caches the manifest.** Changing `appinfo.json` needs the app to be relaunched, not just
reloaded, or the old value is still in effect and the fix looks like it did nothing.

## Still open

1. **The Magic Remote key codes.** LG publishes no table for its remote and `webOSTV.js` has no
   key-registration API, so media, colour and channel keys have no implementation. `service.request` exists, so
   the Luna *Magic Remote* service is reachable — but it needs the right `requiredACG` in `appinfo.json`, and
   pressing the RCU with the probe open fills `keys_seen`.
2. **Hardware.** AVPlay has no webOS equivalent and `hls.js` is the only engine, which is fine but untested
   against a real 1080p/4K stream on a TV decoder.
3. **Developer Mode expiry.** Sideloading needs it re-enabled periodically; this has only been done on the
   Simulator, where `ares-launch` sidesteps it.

## See also

- [ANDROID.md](ANDROID.md) — the Android TV / Fire TV shell, and how it disables CORS
- [IPTV.md](IPTV.md) — playlist, guide and time shift
- [ASSINATURA.md](ASSINATURA.md) — the Samsung signing story, which is a different problem