"""Builds slowa.bin: SJP.PL game word list (GPL 2 / CC BY 4.0), words 2..10 letters,
front-coded (byte 64+shared_prefix, then letter indices 1..32, then byte 33 if the word is common), gzip-compressed.

  pip install morfeusz2 wordfreq      (morfeusz2 needs Python <= 3.12)
  python3 tools/build_dict.py slowa-sjp.txt slowa.bin

Every word of the list is accepted in the game; "common" only decides what the Oracle suggests.
A word is common if its lemma (Morfeusz 2 / SGJP) is used at least MIN_LEMMA times per million words in KWJP
(Korpus Współczesnego Języka Polskiego, IPI PAN, CC BY 4.0; ARF, so words from a single text do not count)
and the form itself has a wordfreq Zipf frequency of at least MIN_FORM (drops rare forms like owacjo, męże)."""
import collections, csv, gzip, io, re, sys, urllib.request
import morfeusz2, wordfreq

KWJP = 'https://raw.githubusercontent.com/ipipan/kwjp100-varia/main/freqlists/kwjp100-slowa-lemma-all.csv.gz'
KWJP_TOKENS = 81.67e6
MIN_LEMMA, MIN_FORM = 1.0, 1.5
ALPHA = 'aąbcćdeęfghijklłmnńoóprsśtuwyzźż'
IDX = {c: i + 1 for i, c in enumerate(ALPHA)}
src, dst = sys.argv[1], sys.argv[2]
pat = re.compile('[' + ALPHA + ']{2,10}')
words = sorted({w for w in (l.strip() for l in open(src, encoding='utf-8')) if pat.fullmatch(w)},
               key=lambda w: [IDX[c] for c in w])

arf = collections.Counter()  # lemma -> ARF per million; foreign words, abbreviations and noise skipped
for r in csv.reader(io.TextIOWrapper(gzip.GzipFile(fileobj=io.BytesIO(urllib.request.urlopen(KWJP).read())), encoding='utf-8')):
    if len(r) >= 5 and r[1] not in ('xxx', 'xxs', 'brev', 'interp', 'dig', 'romandig', 'frag') and r[2] != 'freq':
        arf[r[0]] += float(r[4]) * 1e6 / KWJP_TOKENS
M = morfeusz2.Morfeusz(generate=False)
def common(w):
    if wordfreq.zipf_frequency(w, 'pl') < MIN_FORM: return False
    an = [a for a in M.analyse(w) if a[2][2] != 'ign']
    if not an: return False
    end = max((a[1] for a in an), default=0)
    if not any(a[0] == 0 and a[1] == end for a in an) and an[-1][2][0] in ('że', 'ż'): return False  # dajże
    return any(arf[a[2][1].split(':')[0]] >= MIN_LEMMA for a in an if a[0] == 0)  # zrobiłem -> zrobić (+ em)

out, prev, n = bytearray(), '', 0
for w in words:
    p = 0
    while p < len(prev) and p < len(w) and prev[p] == w[p]: p += 1
    out.append(64 + p); out.extend(IDX[c] for c in w[p:]); prev = w
    if common(w): out.append(33); n += 1
open(dst, 'wb').write(gzip.compress(bytes(out), 9))
print(len(words), 'words,', n, 'common,', len(out), 'raw bytes')
