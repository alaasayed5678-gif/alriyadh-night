import os
"""Contact sheet of public/still/_*.webp test frames: python tools/sheet.py out.jpg cols name name ..."""
import sys
from PIL import Image
out, cols, names = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(os.path.join(os.path.dirname(__file__),'..','public','still',f'{n}.webp')).convert('RGB') for n in names]
w = 1900 // cols; h = int(w * ims[0].height / ims[0].width)
s = Image.new('RGB', (w * cols, h * -(-len(ims) // cols)))
for i, m in enumerate(ims): s.paste(m.resize((w, h), Image.LANCZOS), (i % cols * w, i // cols * h))
s.save(out, quality=88)
