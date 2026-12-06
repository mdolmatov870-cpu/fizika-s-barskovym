"""Clean scan OCR and keep a searchable, clearly marked entry for every book number."""
from __future__ import annotations

import bisect
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOOK = ROOT / 'grade8' / 'tasks.json'
MAX_NUMBER = {1: 289, 2: 467, 3: 241}
TOPIC = {1: 'Тепловые явления', 2: 'Постоянный ток', 3: 'Оптика'}


def half_image(index: int) -> str:
    page, side = divmod(index, 2)
    return f'grade8/pages/{page + 1:03d}-{("L", "R")[side]}.webp'


def half_index(task: dict) -> int:
    return (task['page'] - 1) * 2 + (task['side'] == 'R')


def main() -> None:
    raw = json.loads(BOOK.read_text(encoding='utf-8'))
    if any('page_estimated' in task for task in raw):
        raise SystemExit('Catalog is already finalized. Run build_grade8_book.py first.')
    found = {}
    for task in raw:
        chapter = task['chapter']
        number = int(task['id'].split('.')[1])
        if chapter not in MAX_NUMBER or not 1 <= number <= MAX_NUMBER[chapter] or not 5 <= task['page'] <= 144:
            continue
        task['text'] = task['text'][:1600].strip()
        task['images'] = task['images'][:2]
        task['topic'] = TOPIC[chapter]
        task['recognized'] = bool(task['recognized'] and len(task['text']) >= 40
                                  and not re.search(r'\b[123]\.\d{1,3}\.', task['text'])
                                  and '|' not in task['text'][:350])
        task['page_estimated'] = False
        found[task['id']] = task

    result = []
    for chapter, maximum in MAX_NUMBER.items():
        anchors = sorted((int(task['id'].split('.')[1]), half_index(task)) for task in found.values() if task['chapter'] == chapter)
        numbers = [number for number, _ in anchors]
        for number in range(1, maximum + 1):
            task_id = f'{chapter}.{number}'
            if task_id in found:
                result.append(found[task_id])
                continue
            pos = bisect.bisect_left(numbers, number)
            lower = anchors[pos - 1] if pos else anchors[0]
            upper = anchors[pos] if pos < len(anchors) else anchors[-1]
            if lower[0] == upper[0]:
                center = lower[1]
            else:
                center = round(lower[1] + (number - lower[0]) * (upper[1] - lower[1]) / (upper[0] - lower[0]))
            center = max(8, min(287, center))
            images = [half_image(index) for index in range(center - 1, center + 2)]
            result.append({'id': task_id, 'grade': '8', 'chapter': chapter,
                           'topic': TOPIC[chapter], 'page': center // 2 + 1,
                           'side': ('L', 'R')[center % 2], 'image': images[1],
                           'images': images, 'text': 'Условие открой на скане страницы.',
                           'recognized': False, 'needs_review': True,
                           'page_estimated': True})
    BOOK.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    report = {'tasks': len(result), 'recognized': sum(task['recognized'] for task in result),
              'page_estimated': sum(task['page_estimated'] for task in result),
              'chapters': MAX_NUMBER, 'source': 'Замятнин_8_класс.pdf',
              'note': 'Estimated pages and OCR require comparison with the scan; no answers are bound automatically.'}
    (ROOT / 'grade8' / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(report)


if __name__ == '__main__':
    main()
