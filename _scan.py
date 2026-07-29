import json, sys
sys.stdout.reconfigure(encoding='utf-8')
nb = json.load(open(r'C:\Users\moham\Desktop\tt\SRM_RSK_ML_Pipeline_Client.ipynb', 'r', encoding='utf-8'))
cells = nb['cells']
print(f"Total cells: {len(cells)}\n")
for i, c in enumerate(cells):
    ctype = c['cell_type']
    src = ''.join(c.get('source', []))
    first_line = src.split('\n')[0][:100]
    n_outputs = len(c.get('outputs', []))
    print(f"[{i:2d}] {ctype:8s} (out:{n_outputs:2d}): {first_line}")
