"""Index the user-provided 8th-grade scan. Keep the original page beside every OCR draft."""
from __future__ import annotations

import json
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path.home() / 'Downloads' / 'Замятнин_8_класс.pdf'
OUT = ROOT / 'grade8' / 'pages'
TESSERACT = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
TESSDATA = ROOT / 'tmp' / 'pdf' / 'tessdata'
TASK = re.compile(r'^\s*(\d{1,2})\.(\d{1,3})\.\s+(.+)$')


def render_and_ocr(pdf_page: int, side: str) -> dict:
    with pymupdf.open(SOURCE) as pdf:
        page = pdf[pdf_page - 1]
        bounds = page.rect
        clip = pymupdf.Rect(0 if side == 'L' else bounds.width / 2, 0,
                            bounds.width / 2 if side == 'L' else bounds.width, bounds.height)
        pix = page.get_pixmap(matrix=pymupdf.Matrix(3, 3), clip=clip, alpha=False)
    image = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
    name = f'{pdf_page:03d}-{side}'
    image_path = OUT / f'{name}.webp'
    image.save(image_path, 'WEBP', quality=78, method=4)
    process = subprocess.run([TESSERACT, str(image_path), 'stdout', '-l', 'rus+eng',
                              '--tessdata-dir', str(TESSDATA), '--psm', '6'],
                             capture_output=True, text=True, encoding='utf-8', errors='replace')
    if process.returncode:
        raise RuntimeError(f'OCR {name}: {process.stderr[:300]}')
    return {'pdf_page': pdf_page, 'side': side, 'image': f'grade8/pages/{name}.webp',
            'lines': process.stdout.splitlines()}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    with pymupdf.open(SOURCE) as pdf:
        count = len(pdf)
    spreads: dict[tuple[int, str], dict] = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = {pool.submit(render_and_ocr, page, side): (page, side)
                   for page in range(1, count + 1) for side in ('L', 'R')}
        for n, future in enumerate(as_completed(futures), 1):
            result = future.result()
            spreads[(result['pdf_page'], result['side'])] = result
            if n % 20 == 0:
                print(f'OCR {n}/{count * 2}', flush=True)

    tasks: list[dict] = []
    issues: list[dict] = []
    active = None
    for spread in sorted(spreads.values(), key=lambda item: (item['pdf_page'], item['side'])):
        for line in spread['lines']:
            match = TASK.match(line)
            if match and len(match.group(3).strip()) >= 8:
                title = match.group(3).strip()
                if title == title.upper() and re.search(r'[А-ЯЁ]{5}', title):
                    continue
                task_id = f'{int(match.group(1))}.{int(match.group(2))}'
                active = {'id': task_id, 'grade': '8', 'chapter': int(match.group(1)),
                          'page': spread['pdf_page'], 'side': spread['side'],
                          'image': spread['image'], 'text_parts': [title], 'images': [spread['image']]}
                tasks.append(active)
            elif active and line.strip():
                if spread['image'] not in active['images']:
                    active['images'].append(spread['image'])
                active['text_parts'].append(line.strip())
    ids = set()
    cleaned = []
    for task in tasks:
        if task['id'] in ids:
            issues.append({'id': task['id'], 'issue': 'duplicate-id', 'page': task['page']})
            continue
        ids.add(task['id'])
        raw = ' '.join(task.pop('text_parts'))
        text = re.sub(r'-\s+(?=[а-яё])', '', raw)
        text = re.sub(r'\s+', ' ', text).strip()
        task['text'] = text
        task['recognized'] = len(text) > 30 and len(text) < 1600 and not re.search(r'[|©№$^]{2,}', text)
        task['needs_review'] = True
        task['topic'] = {1:'Тепловые явления',2:'Электричество',3:'Оптика'}.get(task['chapter'],f'Глава {task["chapter"]}')
        cleaned.append(task)
    for previous, current in zip(cleaned, cleaned[1:]):
        if previous['chapter'] == current['chapter'] and int(current['id'].split('.')[1]) != int(previous['id'].split('.')[1]) + 1:
            issues.append({'after': previous['id'], 'before': current['id'], 'issue':'number-gap'})
    (ROOT / 'grade8' / 'tasks.json').write_text(json.dumps(cleaned, ensure_ascii=False, indent=2), encoding='utf-8')
    (ROOT / 'grade8' / 'report.json').write_text(json.dumps({'tasks':len(cleaned),'pages':count,'issues':issues}, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'{len(cleaned)} unique tasks; {len(issues)} issues', flush=True)


if __name__ == '__main__':
    main()
