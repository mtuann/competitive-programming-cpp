#!/usr/bin/env python3
"""Convert British spellings to American ones (the site uses American English, teacher decision 2026-12-03).

Every whole word in the table below is replaced, keeping its case (colour -> color, Colour -> Color,
COLOUR -> COLOR), in prose, headings, in-page anchors, UI strings, comments and identifiers alike. Because the
same word always maps to the same word, an identifier renamed in one file is renamed in every file that uses it.

Left unchanged on purpose:
- URLs (http://, https://) and relative link paths (the part before `#`; the `#anchor` part follows the headings,
  so it is converted);
- the text of a markdown link to an external site (a problem or book title keeps its official spelling);
- path-like tokens (anything joined to a `/`), `#include` lines and import paths;
- the official names in PROPER_NAMES below;
- `data/` (external names and verbatim quotes; the generated catalogs there are rebuilt by
  scripts/generate_problem_catalog.py).

Usage:
    python3 scripts/us_spelling.py FILE_OR_DIR ...         # rewrite in place, print a summary
    python3 scripts/us_spelling.py --check FILE_OR_DIR ...  # exit 1 and list the words if anything would change
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

SUFFIXES = {".mdx", ".md", ".astro", ".ts", ".svelte", ".json", ".yml", ".yaml", ".cpp", ".h", ".py", ".mjs", ".css"}

# British -> American. Only words whose American form is the same word (no -ise words like "otherwise", "precise").
_IZE = """organise organised organises organising organiser organisers organisation organisations organisational
optimise optimised optimises optimising optimisation optimisations optimiser minimise minimised minimises minimising
minimisation maximise maximised maximises maximising maximisation normalise normalised normalises normalising
normalisation recognise recognised recognises recognising realise realised realises realising generalise generalised
generalises generalising generalisation generalisations initialise initialised initialises initialising initialisation
summarise summarised summarises summarising visualise visualised visualises visualising visualisation visualisations
visualiser visualisers utilise utilised utilises utilising prioritise prioritised prioritises prioritising serialise
serialised serialises serialising serialisation memoise memoised memoises memoising memoisation randomise randomised
randomises randomising randomisation specialise specialised specialises specialising specialisation emphasise
emphasised emphasises emphasising categorise categorised categorises characterise characterised characterises
characterising characterisation characterisations parallelise parallelised parallelises parallelising
parallelisation synchronise synchronised linearise linearised linearises linearising linearisation discretise
discretised discretisation finalise finalised finalises penalise penalised penalises stabilise stabilised standardise
standardised tokenise tokenised tokeniser vectorise vectorised customise customised customisable authorise authorised
criticise criticised apologise amortise amortised amortises amortising amortisation hypothesise hypothesised idealised
localise localised localisation memorise memorised memorising modernise polarise rationalise symbolise symbolised
trivialise trivialised centralise centralised harmonise harmonised legalise mobilise neutralise neutralised
patronise publicise sanitise sanitised sanitiser sanitisers stigmatise summarisation theorise unrecognised
unoptimised unnormalised uninitialised unorganised randomiser""".split()
_OUR = """colour colours coloured colouring colourings colourful recolour recoloured recolouring neighbour neighbours
neighbouring neighbourhood neighbourhoods behaviour behaviours behavioural favour favours favoured favouring favourite
favourites favourable favourably honour honours honoured labour labours flavour flavours harbour rumour armour vigour
endeavour endeavours humour""".split()

MAP: dict[str, str] = {}
for w in _IZE:
    MAP[w] = re.sub(r"is(e|es|ed|ing|ation|ations|ational|er|ers|able)$", r"iz\1", w)
for w in _OUR:
    MAP[w] = w.replace("our", "or", 1) if not w.startswith("recolour") else w.replace("colour", "color")
MAP.update({
    "analyse": "analyze", "analysed": "analyzed", "analyses_verb": "analyzes", "analysing": "analyzing",
    "analyser": "analyzer", "catalyse": "catalyze", "paralyse": "paralyze",
    "centre": "center", "centres": "centers", "centred": "centered", "centring": "centering",
    "metre": "meter", "metres": "meters", "litre": "liter", "fibre": "fiber", "theatre": "theater",
    "modelling": "modeling", "modelled": "modeled", "labelled": "labeled", "labelling": "labeling",
    "travelled": "traveled", "travelling": "traveling", "traveller": "traveler", "cancelled": "canceled",
    "cancelling": "canceling", "signalled": "signaled", "signalling": "signaling", "levelled": "leveled",
    "tunnelling": "tunneling", "totalling": "totaling", "totalled": "totaled", "fuelled": "fueled",
    "counsellor": "counselor", "marshalled": "marshaled", "channelled": "channeled", "funnelled": "funneled",
    "defence": "defense", "offence": "offense", "licence": "license",
    "practise": "practice", "practised": "practiced", "practises": "practices", "practising": "practicing",
    "grey": "gray", "greyed": "grayed", "greys": "grays",
    "whilst": "while", "amongst": "among", "learnt": "learned", "spelt": "spelled",
    "judgement": "judgment", "judgements": "judgments", "acknowledgement": "acknowledgment",
    "catalogue": "catalog", "catalogues": "catalogs", "programme": "program", "programmes": "programs",
    "maths": "math", "fulfil": "fulfill", "fulfils": "fulfills", "skilful": "skillful", "enrolment": "enrollment",
})
MAP.pop("analyses_verb")  # "analyses" is also the plural noun of "analysis"; leave it

# Official names of problems and resources keep their own spelling. Add a name here when a problem title
# uses a British spelling (the catalogs list every problem title, so a changed title shows up in their diff).
PROPER_NAMES = [
    "Travelling Salesperson 2D",  # Kattis tsp
    "Travelling Salesman and Special Numbers",  # Codeforces 914C
    "ABC406 G Travelling Salesman Problem",  # AtCoder
    "Travelling Salesman Problem",  # AtCoder ABC406 G, also written in italics or after " - "
    "yyy loves Maths VI",  # Luogu P2397
    "`colour`",  # the regex example colou?r on Regular Expressions And Finite Automata
    "colour(",  # APIO 2017 Rainbow: the grader calls the function colour()
    "Infinite games on finitely coloured graphs",  # W. Zielonka 1998, paper title on Game Theory
    "Intercity Travelling",  # Codeforces 1009E
    "'colour'",  # the regex example colou?r in RegexViz and its test (string literal)
]

WORD = re.compile(r"[A-Za-z]+")
PROTECT = [
    re.compile("|".join(re.escape(n) for n in PROPER_NAMES)),
    re.compile(r"https?://[^\s)\]\"'<>`]+"),                         # URLs
    re.compile(r"\[[^\]\n]*\]\(https?://[^)\s]+\)"),                  # external link text + URL
    re.compile(r"(?<=\]\()[^)#\s]+"),                                 # relative link path (before #)
    re.compile(r"(?<=href=\")[^\"#]+|(?<=src=\")[^\"#]+|(?<=href=')[^'#]+|(?<=src=')[^'#]+"),
    re.compile(r"#include\s*[<\"][^>\"]+[>\"]"),
    re.compile(r"\b(?:from|import)\s+['\"][^'\"]+['\"]|\bimport\(\s*['\"][^'\"]+['\"]"),
    re.compile(r"[A-Za-z0-9_.~-]*/[A-Za-z0-9_./~-]*"),               # path-like tokens
]


def convert_word(w: str) -> str:
    us = MAP.get(w.lower())
    if us is None:
        return w
    if w.isupper() and len(w) > 1:
        return us.upper()
    if w[0].isupper():
        return us[0].upper() + us[1:]
    return us


def convert(text: str) -> tuple[str, list[str]]:
    protected = [False] * len(text)
    for rx in PROTECT:
        for m in rx.finditer(text):
            for i in range(m.start(), m.end()):
                protected[i] = True
    out, last, changed = [], 0, []
    for m in WORD.finditer(text):
        w = m.group(0)
        if w.lower() in MAP and not protected[m.start()]:
            out.append(text[last:m.start()])
            out.append(convert_word(w))
            last = m.end()
            changed.append(w)
    out.append(text[last:])
    return "".join(out), changed


def files_of(paths: list[str]) -> list[Path]:
    result = []
    for p in map(Path, paths):
        if p.is_dir():
            result += sorted(f for f in p.rglob("*") if f.is_file() and f.suffix in SUFFIXES and "node_modules" not in f.parts)
        elif p.suffix in SUFFIXES:
            result.append(p)
    return result


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="+")
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    total, touched = 0, 0
    for f in files_of(args.paths):
        text = f.read_text(encoding="utf-8")
        new, changed = convert(text)
        if not changed:
            continue
        touched += 1
        total += len(changed)
        if args.check:
            print(f"{f}: {', '.join(sorted(set(changed)))}")
        else:
            f.write_text(new, encoding="utf-8")
    print(f"{'would change' if args.check else 'changed'} {total} words in {touched} files", file=sys.stderr)
    return 1 if args.check and total else 0


if __name__ == "__main__":
    sys.exit(main())
