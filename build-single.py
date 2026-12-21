#!/usr/bin/env python3
"""Bundle the game into one self-contained HTML file: python3 build-single.py [output.html]"""
import re, sys, os
root = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'HSE-Quest.html')
s = open(os.path.join(root, 'index.html'), encoding='utf-8').read()
css = open(os.path.join(root, 'css/style.css'), encoding='utf-8').read()
s = s.replace('<link rel="stylesheet" href="css/style.css">', '<style>\n' + css + '\n</style>')
s = re.sub(r'<script src="([^"]+)"></script>',
           lambda m: '<script>\n' + open(os.path.join(root, m.group(1)), encoding='utf-8').read().replace('</script', '<\\/script') + '\n</script>', s)
import base64
icon = base64.b64encode(open(os.path.join(root, 'icons/icon-180.png'), 'rb').read()).decode()
s = s.replace('<link rel="manifest" href="manifest.webmanifest">\n', '')
s = s.replace('href="icons/icon-180.png"', 'href="data:image/png;base64,' + icon + '"')
s = s.replace('<link rel="icon" type="image/png" href="icons/icon-192.png">', '<link rel="icon" type="image/png" href="data:image/png;base64,' + icon + '">')
assert '<script src=' not in s and 'href="css/' not in s
open(out, 'w', encoding='utf-8').write(s)
print('wrote', out, len(s), 'bytes')
