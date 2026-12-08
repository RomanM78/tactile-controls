#!/usr/bin/env python3
"""Builds dist/tactile-controls.js: bundles three.js (MIT) and the Oswald font (SIL OFL 1.1)."""
import base64, json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
pkg = json.loads((root / "package.json").read_text())
three = (root / "vendor/three.min.js").read_text()
font = base64.b64encode((root / "vendor/oswald-latin-500-normal.woff2").read_bytes()).decode()
src = "\n".join((root / "src" / f).read_text() for f in ["core.js", "machined.js", "gel.js", "editor.js", "cards.js"])
head = f"""/*! Tactile Controls {pkg['version']} | MIT License | (c) 2026 RomanM78 | https://github.com/RomanM78/tactile-controls
 *  Bundles three.js r149 (MIT License, (c) 2010-2023 three.js authors) and the Oswald font
 *  (SIL Open Font License 1.1, (c) 2016 The Oswald Project Authors). See THIRD_PARTY_NOTICES.md. */
"""
out = head + "(() => {\n\"use strict\";\nconst VERSION = " + json.dumps(pkg["version"]) + ";\nconst OSWALD_WOFF2 = \"" + font + "\";\n" \
  + "const THREE = (() => { const module = { exports: {} }; (function (module, exports, define) {\n" + three + "\n}).call({}, module, module.exports, undefined); return module.exports; })();\n" \
  + src + "\n})();\n"
(root / "dist").mkdir(exist_ok=True)
(root / "dist/tactile-controls.js").write_text(out)
(root / "docs/tactile-controls.js").write_text(out)
print("dist/tactile-controls.js", len(out) // 1024, "KB")
