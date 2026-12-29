# English words in Dewdrop Words and Letter Loom

The word data is a length-filtered copy of **ENABLE, the Enhanced North American Benchmark Lexicon**, millennial edition, by Alan Beale and M. Cooper. We use only the master list (`WORD.LST`), not code or any other dictionary from the distribution. Its original [release statement, lines 104–118](https://github.com/BartMassey/wordlists/blob/af52415c13af809bd8757a40f17f46e79d09583c/README-enable2k.txt#L104-L118) says: “The ENABLE master word list, WORD.LST, is herewith formally released into the Public Domain.” The authors explicitly allow game use and request credit. The word list remains freely redistributable; the licence of this project’s code and art does not restrict it. Credits also appear under Settings → About & privacy in the offline file.

The [archived master](https://github.com/BartMassey/wordlists/blob/af52415c13af809bd8757a40f17f46e79d09583c/enable2k.txt.gz) has 173,528 alphabetic entries. The shared baseline includes all 105,636 entries of length 3–9, uppercase, sorted, one per line. This is an older North American list with inflections, uncommon, dated and potentially offensive words. It is not a children’s dictionary. Names, abbreviations, contractions, new words, regional variants and accented spellings may be missing. There is no stemming, online lookup, system dictionary or automatic acceptance of plurals. The file `enable.txt` ships in the source archive and is embedded by the build. Playing, building and testing require no vocabulary download.

## Letter Loom only

The 15-square cloth uses a second, disjoint slice of that **same public-domain master**. `loom-extra.txt` adds all 96 two-letter connectors and all 63,534 words of lengths 10–15, without guessing extra words or mixing in a modern tournament list. That makes 169,266 exact entries of length 2–15 in Loom. Reviewed short forms include AT, IN, TO, OF and AX, but also uncommon AA, HM and XU; QI and ZA are not in this edition. No one-letter words. Wild tiles must resolve to a letter before lookup. The extension is bundled, sorted ASCII text too; Dewdrop still uses only `vocabulary()` / `enable.txt`. SHA-256 of `loom-extra.txt`: `27f749608da201dee8a9f0235794afc0455075d8a1d287b07b72e8d8d9b937df`.

## Reproduce from the project root

The extractor accepts only the pinned archive. It refuses to overwrite an existing file. Keep the source data in a separate, new directory.

```sh
dir=$(mktemp -d) || exit 1
curl -fsS --max-time 30 --max-filesize 1000000 https://raw.githubusercontent.com/BartMassey/wordlists/af52415c13af809bd8757a40f17f46e79d09583c/enable2k.txt.gz -o "$dir/enable2k.txt.gz"
python3 -I src/wordplay/extract.py "$dir/enable2k.txt.gz" "$dir/rebuilt.txt"
cmp src/wordplay/enable.txt "$dir/rebuilt.txt"
python3 -I src/wordplay/extract.py "$dir/enable2k.txt.gz" "$dir/loom-extra.txt" --loom
cmp src/wordplay/loom-extra.txt "$dir/loom-extra.txt"
```

SHA-256 of the gzip archive: `2c1093669cd16439bdb0a693a0058626c9c9f82e59244c9b0bde89515d44d3ad`. SHA-256 of `enable.txt`: `75a4391a8fb5f7e2857d22bc0208d64d45948e487dcc316244afa7ad11736ec8`.
