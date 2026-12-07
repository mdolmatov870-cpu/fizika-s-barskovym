"""Render source PDF pages for tasks whose OCR needs checking."""
import json
import re
from pathlib import Path

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BOOK = ROOT / 'books' / 'fizika-7-zamyatnin.pdf'
OUT = ROOT / 'problem-pages'
raw = (ROOT / 'taskbook-7.js').read_text(encoding='utf-8')
tasks = json.loads(raw.split('=', 1)[1].rstrip(' ;\n'))
page_fixes = json.loads((ROOT / 'task-page-fixes.js').read_text(encoding='utf-8').split('=', 1)[1].rstrip(' ;\n'))
for task in tasks:
    task.update(page_fixes.get(task['id'], {}))
verified = {'1.30','1.31','1.33','1.34','1.35','1.36','1.37','1.38','1.39',
            '1.42','1.48','1.49','1.50','1.51','5.1'}

def needs_review(task):
    if task['id'] in verified:
        return False
    text = task['text']
    return (task.get('recognized') is False or re.search(r'[|#©$^]', text)
            or (task.get('figure') and (
                len(text) > 500 and re.search(r'\bРис\.\s*\d+[.,]\d+', text)
                or '№' in text)))

pages = sorted({task['page'] for task in tasks if needs_review(task)})
OUT.mkdir(exist_ok=True)
with pymupdf.open(BOOK) as pdf:
    for page_number in pages:
        target = OUT / f'{page_number}.webp'
        if target.exists():
            continue
        pix = pdf[page_number - 1].get_pixmap(matrix=pymupdf.Matrix(1.7, 1.7), alpha=False)
        image = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
        image.save(target, 'WEBP', quality=78, method=5)
print(f'Rendered {len(pages)} pages for review')
