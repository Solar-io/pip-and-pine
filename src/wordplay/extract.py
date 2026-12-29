"""Rebuild the bundled Dewdrop baseline or Letter Loom extension from the documented ENABLE archive."""
import gzip
import hashlib
from pathlib import Path
import sys

if len(sys.argv) not in (3, 4) or (len(sys.argv) == 4 and sys.argv[3] != '--loom'):
    raise SystemExit('Usage: python3 -I extract.py enable2k.txt.gz NEW-OUTPUT.txt [--loom]')
source = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(source).hexdigest() != '2c1093669cd16439bdb0a693a0058626c9c9f82e59244c9b0bde89515d44d3ad':
    raise SystemExit('Unexpected archive: review source and rights before updating')
words = gzip.decompress(source).decode('ascii').upper().splitlines()
if len(words) != 173528 or not all(w.isalpha() for w in words) or words != sorted(dict.fromkeys(words)):
    raise SystemExit('Expected the sorted, distinct alphabetic ENABLE master list')
# Letter Loom draws only the disjoint missing lengths from this same master.
def include(length):
    if len(sys.argv) == 4:
        return length == 2 or 10 <= length <= 15
    return 3 <= length <= 9


output = ''.join(w + '\n' for w in words if include(len(w))).encode('ascii')
with Path(sys.argv[2]).open('xb') as dest:
    dest.write(output)
print(output.count(b'\n'), 'entries, SHA-256', hashlib.sha256(output).hexdigest())
