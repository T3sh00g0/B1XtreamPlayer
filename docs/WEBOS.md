# Aniultimatium for LG webOS TV

> Status: **packaging only.** The `.ipk` builds and `ares-package -c` validates it, but the app has **never been
> loaded on a webOS TV or on the Simulator.** Nothing in this document is a transcript of a successful run. Read
> the open questions at the bottom before trusting any of it.

LG is not in the README's supported list yet, and should not be until the questions below are answered on real
hardware.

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

## Open questions

Each of these decides something real about whether a packaged app works at all. They are ordered by how much they
block.

1. **`localStorage` on the `file:` scheme.** The app keeps the playlist, settings and the player-engine choice in
   `localStorage`. LG documents that packaged web apps get **no cookies** on `file:`, and `localStorage` is
   unverified. If it is unavailable, a packaged app cannot hold state at all and the answer becomes a hosted web
   app or a JS service.
2. **CORS.** webOS follows the standard and offers no override — on Tizen we bypass it with
   `<access origin="*"/>`, and the Android shell disables it in the WebView. An IPTV provider that sends no
   CORS headers **will not work** here. The mitigation already exists: `worker/` + `api/` on Cloudflare.
3. **Key handling.** `public/main.js` calls `tizen.tvinputdevice.registerKey` and listens for `tizenhwkey`; neither
   exists on webOS. `webOSTV.js` has no key-registration API at all (`deviceInfo`, `fetchAppId`, `fetchAppInfo`,
   `fetchAppRootPath`, `platformBack`, `systemInfo`, `keyboard.isShowing`, `service.request`). Arrows / OK / Back
   arrive as DOM `keydown`; **media, colour and channel keys have no path yet** other than the Luna service
   *Magic Remote*, which also needs an `requiredACG` entry.
4. **Player engine.** There is no AVPlay equivalent. Only HTML5/MSE, which the bundled `hls.min.js` covers. The
   Samsung-only "player engine" setting must be hidden on webOS.
5. **Web app type.** basic (packaged) vs hosted. Answer depends on question 1.

## See also

- [ANDROID.md](ANDROID.md) — the Android TV / Fire TV shell, and how it disables CORS
- [IPTV.md](IPTV.md) — playlist, guide and time shift
- [ASSINATURA.md](ASSINATURA.md) — the Samsung signing story, which is a different problem