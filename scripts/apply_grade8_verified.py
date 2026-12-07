"""Apply manually checked conditions from the user's scan to the catalog."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / 'grade8' / 'tasks.json'
CORRECTIONS = ROOT / 'grade8' / 'verified-conditions.json'
REPORT = ROOT / 'grade8' / 'report.json'


def main() -> None:
    tasks = json.loads(CATALOG.read_text(encoding='utf-8'))
    by_id = {task['id']: task for task in tasks}
    corrections = json.loads(CORRECTIONS.read_text(encoding='utf-8'))
    for task_id, correction in corrections.items():
        task = by_id[task_id]
        page, side = correction['page'], correction['side']
        image = f'grade8/pages/{page:03d}-{side}.webp'
        if not (ROOT / image).exists():
            raise FileNotFoundError(image)
        task.update(page=page, side=side, image=image, images=[image],
                    text=correction['text'], recognized=True,
                    page_estimated=False, needs_review=False,
                    verified_statement=True)
    for task in tasks:
        if not task.get('verified_statement') and '|' in task['text']:
            task['recognized'] = False
    CATALOG.write_text(json.dumps(tasks, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    report = json.loads(REPORT.read_text(encoding='utf-8'))
    report['recognized'] = sum(task['recognized'] for task in tasks)
    report['page_estimated'] = sum(task['page_estimated'] for task in tasks)
    report['verified_statements'] = len(corrections)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'Verified {len(corrections)}; page_estimated={report["page_estimated"]}')


if __name__ == '__main__':
    main()
