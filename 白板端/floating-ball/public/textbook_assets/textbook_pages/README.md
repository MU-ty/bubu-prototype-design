# 真实教材页资源目录

教材页由 `tool/import_textbooks.py` 生成，按以下命名放入本目录：

- `{bookId}_page_001.webp`
- `{bookId}_page_002.webp`
- `{bookId}_page_003.webp`

页码显示不直接使用资源序号，而是读取 `assets/images/textbook_manifest.json`
里的 `bodyStartPageIndex`，避免把封面、版权页、目录算成正文第 1 页。
