"""Second OCR pass for task headings missed by the first scan pass."""
from __future__ import annotations

import json
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOOK = ROOT / 'grade8' / 'tasks.json'
CACHE = ROOT / 'tmp' / 'grade8-psm11'
TESSERACT = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
TESSDATA = ROOT / 'tmp' / 'pdf' / 'tessdata'
TASK = re.compile(r'^\s*([123])\.(\d{1,3})\.\s+(.+)$')


def ocr(page: int, side: str) -> tuple[int, str, list[str]]:
    label = f'{page:03d}-{side}'
    cached = CACHE / f'{label}.txt'
    if cached.exists():
        text = cached.read_text(encoding='utf-8')
    else:
        image = ROOT / 'grade8' / 'pages' / f'{label}.webp'
        result = subprocess.run([TESSERACT, str(image), 'stdout', '-l', 'rus+eng',
                                 '--tessdata-dir', str(TESSDATA), '--psm', '11'],
                                capture_output=True, text=True, encoding='utf-8', errors='replace')
        if result.returncode:
            raise RuntimeError(f'{label}: {result.stderr[:200]}')
        text = result.stdout
        cached.write_text(text, encoding='utf-8')
    return page, side, text.splitlines()


def main() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    tasks = json.loads(BOOK.read_text(encoding='utf-8'))
    by_id = {task['id']: task for task in tasks}
    sources = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = [pool.submit(ocr, page, side) for page in range(5, 145) for side in ('L', 'R')]
        for count, future in enumerate(as_completed(futures), 1):
            sources.append(future.result())
            if count % 25 == 0:
                print(f'Second OCR {count}/{len(futures)}', flush=True)

    updated = 0
    located = 0
    for page, side, lines in sorted(sources):
        candidates = []
        active = None
        for line in lines:
            match = TASK.match(line)
            if match:
                task_id = f'{match.group(1)}.{int(match.group(2))}'
                active = {'id': task_id, 'parts': [match.group(3).strip()]}
                candidates.append(active)
            elif active and line.strip():
                active['parts'].append(line.strip())
        for candidate in candidates:
            task = by_id.get(candidate['id'])
            if not task:
                continue
            # A matching number on an unrelated page is likely a caption or OCR error.
            if abs(task['page'] - page) > (3 if task['page_estimated'] else 1):
                continue
            text = re.sub(r'-\s+(?=[а-яё])', '', ' '.join(candidate['parts']))
            text = re.sub(r'\s+', ' ', text).strip()[:1600]
            if len(text) < 40 or re.search(r'\b[123]\.\d{1,3}\.', text):
                continue
            if task['page_estimated']:
                task['page_estimated'] = False
                task['page'] = page
                task['side'] = side
                task['image'] = f'grade8/pages/{page:03d}-{side}.webp'
                task['images'] = [task['image']]
                located += 1
            if not task['recognized'] and '|' not in text[:350]:
                task['text'] = text
                task['recognized'] = True
                updated += 1
    # The book uses headings 2.1–2.8 as well as task numbers. The actual
    # tasks 2.1–2.9 are together on the left half of spread 40.
    opening = next(lines for page, side, lines in sources if (page, side) == (40, 'L'))
    current = None
    opening_tasks = []
    for line in opening:
        match = TASK.match(line)
        if match:
            current = None
            if match.group(1) == '2' and 1 <= int(match.group(2)) <= 9:
                title = match.group(3).strip()
                current = None if title == title.upper() else {'id': f'2.{int(match.group(2))}', 'parts': [title]}
                if current:
                    opening_tasks.append(current)
        elif current and line.strip():
            current['parts'].append(line.strip())
    for candidate in opening_tasks:
        task = by_id[candidate['id']]
        text = re.sub(r'-\s+(?=[а-яё])', '', ' '.join(candidate['parts']))
        text = re.sub(r'\s+', ' ', text).strip()[:1600]
        task.update(page=40, side='L', image='grade8/pages/040-L.webp',
                    images=['grade8/pages/040-L.webp', 'grade8/pages/040-R.webp'],
                    page_estimated=False, text=text,
                    recognized=len(text) >= 40 and '|' not in text[:350])
    # The printed final task is 3.241; OCR mistakes its leading 3 for 8.
    last = by_id['3.241']
    last.update(page=144, side='L', image='grade8/pages/144-L.webp',
                images=['grade8/pages/144-L.webp'], page_estimated=False,
                text='Построением определите области, из которых видны изображения точечного источника S после прохождения системы из двух линз с параллельными главными оптическими осями.',
                recognized=True)
    BOOK.write_text(json.dumps(tasks, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    report_path = ROOT / 'grade8' / 'report.json'
    report = json.loads(report_path.read_text(encoding='utf-8'))
    report['recognized'] = sum(task['recognized'] for task in tasks)
    report['page_estimated'] = sum(task['page_estimated'] for task in tasks)
    report['second_pass_located'] = max(report.get('second_pass_located', 0), located)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'Located {located}; text recovered {updated}; total readable {report["recognized"]}', flush=True)


if __name__ == '__main__':
    main()
