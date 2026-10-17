"""Zip /public into app.wgt with config.xml and index.html at the archive root.
The widget version is written from package.json, so package.json is the one place a release is numbered
(the copy in public/config.xml is only the fallback). The public/ files themselves are not modified."""
import json, os, re, sys, zipfile
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pub, out = os.path.join(root, "public"), os.path.join(root, "app.wgt")
WEB_ONLY = {"robots.txt", "sitemap.xml", "llms.txt", "og.png", "link.html", "about.html", "add.html"}      # served by the website only, not needed inside the TV app
LG_ONLY = {"webostv.js"}                                                                                   # LG's platform bridge: dead weight in a Samsung bundle

ver = json.load(open(os.path.join(root, "package.json"), encoding="utf-8"))["version"]                    # e.g. 1.7.0-beta.4
cfg = open(os.path.join(pub, "config.xml"), encoding="utf-8").read()
cfg, n = re.subn(r'(<widget\b[^>]*?\sversion=")[^"]*(")', lambda m: m.group(1) + ver + m.group(2), cfg, count=1)
if n != 1:
    sys.exit('config.xml: expected one version="..." on the <widget> element')

if os.path.exists(out): os.remove(out)
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for d, _, files in os.walk(pub):
        for f in sorted(files):
            if f in WEB_ONLY or f in LG_ONLY or f.startswith('_t.'): continue
            p = os.path.join(d, f)
            if f == "config.xml": z.writestr("config.xml", cfg)                                            # same file, version from package.json
            else: z.write(p, os.path.relpath(p, pub))
print(out, "version %s" % ver, zipfile.ZipFile(out).namelist())