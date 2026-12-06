"""Find unambiguous task-page mismatches in OCR page transcripts."""
import json
import re
from collections import defaultdict
from pathlib import Path

root = Path(__file__).resolve().parents[1]
tasks = json.loads((root / 'taskbook-7.js').read_text(encoding='utf-8').split('=', 1)[1].rstrip(' ;\n'))
found = defaultdict(set)
for path in sorted((root / 'tmp/pdf/psm6').glob('book-*.txt')):
    page = int(path.stem.split('-')[-1])
    for line in path.read_text(encoding='utf-8', errors='replace').splitlines():
        match = re.match(r'^\s*(\d{1,2}\.\d{1,3})\.\s+[А-ЯЁA-Z]', line)
        if match:
            found[match.group(1)].add(page)

fixes = {}
ambiguous = []
for task in tasks:
    pages = found.get(task['id'], set())
    near = sorted(page for page in pages if abs(page-task['originalPage']) <= 2)
    if len(near) == 1 and near[0] != task['originalPage']:
        fixes[task['id']] = {'originalPage': near[0], 'page': near[0]-7}
    elif len(near) != 1:
        ambiguous.append((task['id'], task['originalPage'], near))

out = root / 'task-page-fixes.js'
out.write_text('window.__barskovPageFixes = ' + json.dumps(fixes, ensure_ascii=False, indent=2) + ';\n', encoding='utf-8')
print(f'Unambiguous fixes: {len(fixes)}; ambiguous or missing: {len(ambiguous)}')
print('Examples:', list(fixes.items())[:12])
