#!/usr/bin/env python3
"""Sync data/papers.json into static HTML (index.html & zh.html).

Zero external dependencies (Python 3 stdlib only).

Usage:
    python3 scripts/sync_papers.py
    python3 scripts/sync_papers.py --check   # verify files & links without writing
"""
from __future__ import annotations

import argparse
import html
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "papers.json"
TARGETS = [
    ("en", ROOT / "index.html"),
    ("zh", ROOT / "zh.html"),
]

START_MARKER = "<!-- PAPERS:START -->"
END_MARKER = "<!-- PAPERS:END -->"

ICON_ZOOM = (
    '<svg class="icon i-zoom" viewBox="0 0 24 24" fill="none" '
    'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
    'stroke-linejoin="round" aria-hidden="true">'
    '<circle cx="10" cy="10" r="6.7"/>'
    '<path d="m15 15 6 6M7 10h6m-3-3v6"/>'
    "</svg>"
)

ICON_LINK = (
    '<svg class="icon i-link" viewBox="0 0 24 24" fill="none" '
    'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
    'stroke-linejoin="round" aria-hidden="true">'
    '<path d="m9.5 14.5 5-5M7 10l-2 2a5 5 0 1 0 7 7l2-2'
    'M10 7l2-2a5 5 0 0 1 7 7l-2 2"/>'
    "</svg>"
)


def esc(value: str) -> str:
    return html.escape(str(value), quote=True)


def render_authors(authors: list[dict], lang: str) -> str:
    cofirst_txt = "Co-first author" if lang == "en" else "共同第一作者"
    corr_txt = "Corresponding author" if lang == "en" else "通讯作者"
    parts = []
    for a in authors:
        name = esc(a["name"])
        if a.get("me"):
            name = f"<strong>{name}</strong>"
        sup = ""
        if a.get("cofirst"):
            sup += f'<sup title="{cofirst_txt}" aria-label="{cofirst_txt}">*</sup>'
        if a.get("corresponding"):
            sup += f'<sup title="{corr_txt}" aria-label="{corr_txt}">†</sup>'
        parts.append(f"<span>{name}{sup}</span>")
    return ", ".join(parts)


def render_paper(paper: dict, lang: str) -> str:
    pid = esc(paper["id"])
    title = esc(paper["title"])
    venue = esc(paper["venue"])
    preview = esc(paper["preview"])
    preview_label = esc(paper["preview_label"][lang])
    figures = paper.get("figures", [])
    first_fig = esc(figures[0]["file"]) if figures else preview

    if lang == "en":
        aria_fig = f"View original figures for {title}"
        title_attr = "View original paper figures"
    else:
        aria_fig = f"查看论文原图 · {title}"
        title_attr = "查看论文原图"

    tpl_lines = []
    for fig in figures:
        ffile = esc(fig["file"])
        fsrc = esc(fig.get("source", ""))
        fnum = esc(fig["number"][lang])
        finfo = esc(fig["info"][lang])
        flbl = esc(fig["label"][lang])
        tpl_lines.append(
            f'              <button type="button" data-file="{ffile}" '
            f'data-source="{fsrc}" data-number="{fnum}" '
            f'data-info="{finfo}">{flbl}</button>'
        )
    tpl_html = "\n".join(tpl_lines)

    vlink = paper.get("venue_link")
    if vlink and vlink.get("url"):
        vlink_html = (
            f'<a href="{esc(vlink["url"])}" target="_blank" '
            f'rel="noopener noreferrer">{ICON_LINK}<span>{esc(vlink["label"])}</span></a>'
        )
    else:
        vlink_html = "<!-- Add link in data/papers.json -->"

    extra_txt = (paper.get("extra") or {}).get(lang, "")
    extra_html = f'<span class="pub-extra">{esc(extra_txt)}</span>' if extra_txt else ""
    byline = render_authors(paper["authors"], lang)

    return (
        f'        <article class="paper" id="{pid}">\n'
        f'          <a class="figure" href="{first_fig}" aria-haspopup="dialog" '
        f'aria-label="{aria_fig}" title="{title_attr}">\n'
        f'            <img src="{preview}" decoding="async" alt="{preview_label}">\n'
        f'            <span class="fig-label" aria-hidden="true">{preview_label}{ICON_ZOOM}</span>\n'
        f"          </a>\n"
        f"          <template>\n"
        f"{tpl_html}\n"
        f"          </template>\n"
        f"          <div>\n"
        f'            <p class="venue"><strong>{venue}</strong>{vlink_html}{extra_html}</p>\n'
        f'            <h3 lang="en">{title}</h3>\n'
        f'            <p class="byline">{byline}</p>\n'
        f"          </div>\n"
        f"        </article>"
    )


def validate(papers: list[dict]) -> list[str]:
    warnings = []
    errors = []
    seen_ids = set()
    for p in papers:
        pid = p.get("id", "")
        if not pid or pid in seen_ids:
            errors.append(f"Duplicate or empty paper id: {pid!r}")
        seen_ids.add(pid)
        prev = ROOT / p["preview"]
        if not prev.is_file():
            errors.append(f"[{pid}] Missing preview image: {p['preview']}")
        for fig in p.get("figures", []):
            fp = ROOT / fig["file"]
            if not fp.is_file():
                errors.append(f"[{pid}] Missing figure image: {fig['file']}")
        if not (p.get("venue_link") or {}).get("url"):
            warnings.append(f"[{pid}] venue_link is empty (add URL in data/papers.json when available)")
    if errors:
        for e in errors:
            print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)
    return warnings


def inject_block(html_text: str, block: str, path: Path) -> str:
    s_idx = html_text.find(START_MARKER)
    e_idx = html_text.find(END_MARKER)
    if s_idx == -1 or e_idx == -1 or e_idx < s_idx:
        raise RuntimeError(f"Markers {START_MARKER} / {END_MARKER} not found in {path}")
    prefix = html_text[: s_idx + len(START_MARKER)]
    suffix = html_text[e_idx:]
    return f"{prefix}\n{block}\n        {suffix}"


def main() -> None:
    parser = argparse.ArgumentParser(description="Sync data/papers.json into index.html and zh.html")
    parser.add_argument("--check", action="store_true", help="Validate files only; do not modify HTML")
    args = parser.parse_args()

    papers = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    warnings = validate(papers)

    for lang, target in TARGETS:
        block = "\n".join(render_paper(p, lang) for p in papers)
        original = target.read_text(encoding="utf-8")
        updated = inject_block(original, block, target)
        if args.check:
            status = "in sync" if updated == original else "OUT OF SYNC"
            print(f"CHECK {target.name}: {status}")
        else:
            target.write_text(updated, encoding="utf-8")
            print(f"UPDATED {target.name} ({len(papers)} papers)")

    for w in warnings:
        print(f"WARN: {w}")


if __name__ == "__main__":
    main()
