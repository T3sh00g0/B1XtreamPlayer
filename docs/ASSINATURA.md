# Signing the Samsung `.wgt`

> Status: **not verified on hardware.** Nothing below has been run on a physical TV or on the emulator. Treat it as a
> checked-in procedure, not a transcript.

## Why this file exists

`tools/build_wgt.py` produces an **unsigned** archive: it is a plain `zip` of `public/`. That is enough for
Tizen 4 (2018) and possibly Tizen 5, and **not enough for Tizen 6.0 (2021) and newer**, where Samsung requires
every installed app to carry a certificate chain the television trusts. Without it you get
`Invalid certificate chain`, or an install that never appears in the launcher.

Samsung does not publish a plain "how to sign a TV app" page for sideloaded packages; the route is a
**distributor certificate issued by Samsung and bound to one TV's Device Unique ID (DUID)**. That is why this is
a per-TV setup.

| TV platform | Year | Signature needed |
|---|---|---|
| Tizen 4.0 – 5.5 | 2018–2020 | No, an unsigned `.wgt` sideloads |
| Tizen 6.0 and newer | 2021– | **Yes** |

## Before you start

- A **Samsung Developer account** (free) — <https://developer.samsung.com/samsung/join>.
- The TV in **Developer Mode**: on the TV, `Settings → Support → Smart TV → Developer Mode` (firmware wording varies),
  or the manual sequence below.
- A PC with JDK 17+ and the **Android SDK** is *not* needed for this; Tizen Studio brings its own JDK.

## 1. Read the DUID off the TV

With the TV on its Home screen, press **`1` `2` `3` `4` `5`** in quick succession. A hidden panel shows the
**Device Unique ID (DUID)**. Write it down — the certificate is bound to it.

(Tizen Studio's *Device Manager → Remote Device Manager → Add Device* also fetches the DUID over `sdb`, if you
already have the TV connected.)

## 2. Create the certificate

### Path A — Tizen Studio (the documented route)

1. Install **Tizen Studio**, then *Help → Samsung TV Extension for Tizen Studio → About* and update it.
2. *Tools → Certifcate Manager* → `+` → **Samsung** → device type **TV**.
3. Create an **author** certificate (sign in with the Samsung account when asked).
4. Create a **distributor** certificate: privilege **Public**, and add the DUID from step 1.
5. Make the profile **active** (`O` in the profile list).

Tizen Studio is an Eclipse distribution of roughly 1–2 GB. The Certificate Manager is GUI-only and cannot be
scripted or run headless — that is the main reason path B exists.

### Path B — CLI (`npx samsung-tv-cert`)

```bash
npx samsung-tv-cert --duid ABCDEFGH12345
```

It signs you in with a browser, writes `author.p12` and `distributor.p12`, and needs the two Samsung CA
certificates that ship inside Tizen Studio (`tizen-studio-data/samsung-ca/`). The IDE itself is not needed.

**Tizen's own bundled distributor certificates do not work on 2023+ sets.** Both `tizen-distributor-signer`
(expired 2022) and `tizen-distributor-signer-new` fail with `Invalid certificate chain` on a 2023 or newer TV —
it is a trust-chain problem, not an expiry one. There is no way around it: the television only trusts what Samsung
issued.

## 3. Package and install

From Tizen Studio's CLI (`~/tizen-studio/tools/ide/bin/tizen`, or `tizen` on `PATH`):

```bash
python tools/build_wgt.py                 # unsigned app.wgt, version from package.json

tizen security-profiles list              # the profile must show O (active)
tizen package -t wgt -s <profile> -o ./signed -- app.wgt

sdb connect <tv-ip>:26101
tizen install -n ./signed/app.wgt -t <device-name>
```

Notes that cost people an afternoon:

- **`sdb install` pushes the file but does not register the app.** Use `tizen install`. An app that "installed"
  and then never shows up in the launcher is almost always this.
- Re-signing an already-signed `.wgt`: unzip it, delete `author-signature.xml` and `signature1.xml`, then
  `tizen package` again with your profile.
- An **update must be signed with the same author certificate** as the original, or the TV treats it as a
  different app instead of an update.

## 4. Scale beyond your own TV

A DUID-bound certificate only ever covers the TV it was issued for. To reach other people's televisions you need
one of:

- the **Galaxy Store**, which handles signing and distribution;
- a **partner/public certificate** with a wider device scope, obtained from Samsung;
- each user generating their own certificate for their own TV (the `samsung-tv-cert` route).

Deciding this is a product decision, not a build step, and it is the main blocker for reaching Tizen 6.0+ users
at all.

## The emulator has the same rule

Since **TV Extension 7.0.1**, *only applications signed with a Samsung certificate can be installed on the TV
Emulator*. So the emulator cannot be used to sideload an unsigned build on the newer images. Older images
(Tizen 4.0 – 6.0) still accept one.

Emulator limitations worth knowing before you trust a green run: no 4K playback, no DRM, seeking from a second
video does not work before the first one finishes, app search does not work, and the **AVPlay web API
(`webapis.avplay`) is not emulated** — AVPlay is the TV's hardware decoder, so `public/avp.js` has to be
validated on real hardware.

## Hyper-V

Samsung's FAQ says the Tizen emulator *"must disable the Hyper-V feature"* on Windows 10 and later. **That did
not apply here.** The **Samsung TV Extension 10.0.0** emulator booted normally with the Windows hypervisor
running, because it accelerates through **WHPX** (the `check-whpx` package ships with the TV extension), which
is the Windows Hypervisor Platform itself.

Measured on Tizen Studio 10.0 with `tv-samsung-10.0-x86_64`:

```
sdb devices       -> emulator-26101   device   T-samsung-10.0-x86_64
sdb capability    -> profile_name: tv, vendor_name: Samsung, can_launch: tv-samsung
vm_config.xml     -> platform: tv-samsung-10.0-x86_64, hwVirtualization: true
```

So do not turn Hyper-V off for this. If it was already disabled, turning
`Microsoft-Windows-Subsystem-Linux` and `VirtualMachinePlatform` back on costs nothing and gives WSL2 back.
Whether *other* Tizen emulators (a wearable or a phone image) behave the same has not been tested here — this
was only the Samsung TV one.

## The emulator has no DUID to bind to

`sdb capability` reports no `unique_name`, and `vm_config.xml` holds no DUID, so there is nothing to copy into
the certificate's DUID field when the target is an emulator. Signing and installing are covered in
[How to package and install](#1-read-the-duid-off-the-tv); a DUID only matters for a physical television.