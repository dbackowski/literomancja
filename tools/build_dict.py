"""Builds slowa.bin: SJP.PL game word list (GPL 2 / CC BY 4.0), words 2..10 letters,
front-coded (byte 64+shared_prefix, then letter indices 1..32), gzip-compressed."""
import gzip, re, sys
ALPHA = 'aąbcćdeęfghijklłmnńoóprsśtuwyzźż'
IDX = {c: i + 1 for i, c in enumerate(ALPHA)}
src, dst = sys.argv[1], sys.argv[2]
pat = re.compile('[' + ALPHA + ']{2,10}')
words = sorted({w for w in (l.strip() for l in open(src, encoding='utf-8')) if pat.fullmatch(w)},
               key=lambda w: [IDX[c] for c in w])
out, prev = bytearray(), ''
for w in words:
    p = 0
    while p < len(prev) and p < len(w) and prev[p] == w[p]: p += 1
    out.append(64 + p); out.extend(IDX[c] for c in w[p:]); prev = w
open(dst, 'wb').write(gzip.compress(bytes(out), 9))
print(len(words), 'words,', len(out), 'raw bytes')
