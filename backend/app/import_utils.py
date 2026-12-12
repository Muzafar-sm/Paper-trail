"""Convert plain text and simple Markdown into Tiptap JSON documents."""

from __future__ import annotations

import re
from typing import Any


def text_to_tiptap(text: str) -> dict[str, Any]:
    paragraphs = text.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    content: list[dict[str, Any]] = []
    for line in paragraphs:
        if line == "":
            content.append({"type": "paragraph"})
        else:
            content.append({"type": "paragraph", "content": [{"type": "text", "text": line}]})
    if not content:
        content = [{"type": "paragraph"}]
    return {"type": "doc", "content": content}


_HEADING = re.compile(r"^(#{1,3})\s+(.*)$")
_UL = re.compile(r"^[-*]\s+(.*)$")
_OL = re.compile(r"^(\d+)\.\s+(.*)$")
_BOLD = re.compile(r"\*\*(.+?)\*\*")
_ITALIC = re.compile(r"(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)")


def _inline_marks(text: str) -> list[dict[str, Any]]:
    """Very small Markdown inline parser for bold/italic."""
    nodes: list[dict[str, Any]] = []
    i = 0
    pattern = re.compile(r"\*\*(.+?)\*\*|(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)")
    for match in pattern.finditer(text):
        if match.start() > i:
            nodes.append({"type": "text", "text": text[i : match.start()]})
        if match.group(1) is not None:
            nodes.append({"type": "text", "text": match.group(1), "marks": [{"type": "bold"}]})
        else:
            nodes.append({"type": "text", "text": match.group(2), "marks": [{"type": "italic"}]})
        i = match.end()
    if i < len(text):
        nodes.append({"type": "text", "text": text[i:]})
    return nodes or [{"type": "text", "text": text}]


def markdown_to_tiptap(text: str) -> dict[str, Any]:
    lines = text.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    content: list[dict[str, Any]] = []
    i = 0
    while i < len(lines):
        line = lines[i]
        heading = _HEADING.match(line)
        if heading:
            level = len(heading.group(1))
            body = heading.group(2)
            node: dict[str, Any] = {
                "type": "heading",
                "attrs": {"level": level},
            }
            if body:
                node["content"] = _inline_marks(body)
            content.append(node)
            i += 1
            continue

        ul = _UL.match(line)
        if ul:
            items: list[dict[str, Any]] = []
            while i < len(lines):
                m = _UL.match(lines[i])
                if not m:
                    break
                items.append(
                    {
                        "type": "listItem",
                        "content": [
                            {
                                "type": "paragraph",
                                "content": _inline_marks(m.group(1)),
                            }
                        ],
                    }
                )
                i += 1
            content.append({"type": "bulletList", "content": items})
            continue

        ol = _OL.match(line)
        if ol:
            items = []
            while i < len(lines):
                m = _OL.match(lines[i])
                if not m:
                    break
                items.append(
                    {
                        "type": "listItem",
                        "content": [
                            {
                                "type": "paragraph",
                                "content": _inline_marks(m.group(2)),
                            }
                        ],
                    }
                )
                i += 1
            content.append({"type": "orderedList", "content": items})
            continue

        if line.strip() == "":
            content.append({"type": "paragraph"})
        else:
            content.append({"type": "paragraph", "content": _inline_marks(line)})
        i += 1

    if not content:
        content = [{"type": "paragraph"}]
    return {"type": "doc", "content": content}


def file_to_tiptap(filename: str, raw: bytes) -> tuple[str, dict[str, Any]]:
    name = filename.lower()
    text = raw.decode("utf-8", errors="replace")
    title = filename.rsplit(".", 1)[0] if "." in filename else filename
    title = title.strip() or "Imported document"

    if name.endswith(".md") or name.endswith(".markdown"):
        return title, markdown_to_tiptap(text)
    if name.endswith(".txt"):
        return title, text_to_tiptap(text)
    raise ValueError("Unsupported file type. Use .txt or .md")
