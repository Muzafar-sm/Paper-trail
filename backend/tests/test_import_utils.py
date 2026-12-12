from app.import_utils import file_to_tiptap, markdown_to_tiptap, text_to_tiptap


def test_text_to_tiptap_paragraphs():
    doc = text_to_tiptap("Hello\nWorld")
    assert doc["type"] == "doc"
    assert len(doc["content"]) == 2
    assert doc["content"][0]["content"][0]["text"] == "Hello"


def test_markdown_headings_and_lists():
    doc = markdown_to_tiptap("# Title\n\n- a\n- b\n\n1. one\n")
    types = [n["type"] for n in doc["content"]]
    assert "heading" in types
    assert "bulletList" in types
    assert "orderedList" in types


def test_file_to_tiptap_rejects_unknown():
    try:
        file_to_tiptap("x.pdf", b"data")
        assert False, "expected ValueError"
    except ValueError as exc:
        assert "Unsupported" in str(exc)
