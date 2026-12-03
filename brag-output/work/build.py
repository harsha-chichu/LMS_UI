"""Builds scene.html (inlines the app's Lucide icons) and app.out.css (the project's own
globals.css, compiled with Tailwind v4, with scene.html as the only content source).

Run from anywhere: python3 -I build.py <work dir> <project globals.css>
"""
import pathlib
import re
import subprocess
import sys

work = pathlib.Path(sys.argv[1]).resolve()
globals_css = pathlib.Path(sys.argv[2]).resolve()
icons = work / "node_modules" / "lucide-static" / "icons"

src = (work / "scene.src.html").read_text()


def icon(m: re.Match) -> str:
    attrs = dict(re.findall(r'(\w+)="([^"]*)"', m.group(1)))
    svg = (icons / f"{attrs['name']}.svg").read_text()
    svg = re.sub(r"<!--.*?-->", "", svg, flags=re.S).strip()
    svg = re.sub(r'class="[^"]*"', f'class="{attrs.get("class", "")}" aria-hidden="true"', svg, count=1)
    svg = svg.replace('stroke-width="2"', f'stroke-width="{attrs.get("sw", "2")}"', 1)
    return " ".join(svg.split())


html = re.sub(r"<icon ([^>]*)></icon>", icon, src)
assert "<icon" not in html
(work / "scene.html").write_text(html)

# The project's stylesheet, verbatim except for where Tailwind looks for classes.
# shadcn/tailwind.css only adds variants for shadcn's own components (none are in the video).
css = globals_css.read_text()
css = css.replace('@import "tailwindcss";', '@import "tailwindcss" source(none);\n@source "./scene.html";', 1)
css = css.replace('@import "shadcn/tailwind.css";\n', "", 1)
(work / "app.css").write_text(css)

subprocess.run(
    [str(work / "node_modules" / ".bin" / "tailwindcss"), "-i", "app.css", "-o", "app.out.css"],
    cwd=work,
    check=True,
)
print("built", work / "scene.html", work / "app.out.css")
