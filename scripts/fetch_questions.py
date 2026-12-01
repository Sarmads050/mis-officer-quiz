#!/usr/bin/env python3
"""Fetch new MCQs from TestPointPK and merge them into data/questions.json and data/questions.js.

Runs on GitHub Actions (see .github/workflows/update-questions.yml). No AI tokens are used.
Each run reads the next few pages of every topic, keeps only questions that pass the quality
filters, skips duplicates and saves where it stopped in data/fetch-state.json.
Usage: python3 scripts/fetch_questions.py [--pages 8] [--dry]
"""
import html, json, os, re, sys, time, urllib.request, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
BASE = "https://testpointpk.com/important-mcqs/"
TOPICS = {  # topic -> (url slug, section in the app)
    "ana": ("analytical-reasoning-past-papers-mcqs", "ana"),
    "math": ("maths-mcqs", "math"),
    "eng": ("english", "eng"),
    "iq": ("verbal-&-non-verbal-intelligence-test-mcqs-pdf", "iq"),
    "comp": ("computer", "excel"),
}
START_PAGE = 41  # pages 1 to 40 were already collected by hand
BAD = re.compile(r"of which number|what percent of which|analytic|differentiab|neighbourhood|neighborhood|continuous|discontinu|\bfunction\b|convergen|eigen|vector|matrix|operator|integral|derivative|topolog|polynomial of degree|imaginary|standard error|percentile|standardi|learner|psychometric|variance|regression|correlation|hypothesis|figure|image|picture|diagram|shown|which set|given analysis|given (data|table|chart|graph|passage)|following (data|table|chart|graph)|based on the (given|above|below)|\btable\b|graph|chart|sovereign|enclave|oblate|landlocked|geopolit|alternating|movements|explanation|complete question", re.I)
GRAM = re.compile(r"error detection|change the voice|passive|plural|singular|preposition|adverb|adjective|article|tense|agreement|correct (form|sentence|spelling|word)|fill in the blank|_{2,}|which of the following sentence|noun|pronoun|verb|conjunction|spelling|synonym|antonym|opposite in meaning|closest in meaning", re.I)
NOGRAM = re.compile(r"literary|sound|poetry|teacher|figure of speech|oxymoron|/.{1,4}/", re.I)
EXCEL = re.compile(r"excel|spreadsheet|worksheet|workbook|vlookup|hlookup|pivot|\bformula|\bcell\b|cells\b|sum\(|if\(|autofill|autosum|\.xlsx|ctrl\s*\+\s*(shift|1|9|d|r|;)|f2|f4|f11", re.I)
NOEXCEL = re.compile(r"ms word|in word\b|powerpoint|slide|\bsql\b|database|access\b|operating system|hardware", re.I)


AR = re.compile(r"[\u0600-\u06FF\u0750-\u077F]+[\u0600-\u06FF\u0750-\u077F\s\u060C\u06D4\u061F.:,;-]*")


def clean_note(s):
    return re.sub(r"\s+", " ", AR.sub("", s or "")).strip(" -:;")


def get(url, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (practice-quiz updater)"})
            return urllib.request.urlopen(req, timeout=40).read().decode("utf-8", "ignore")
        except Exception as e:
            print("  retry", i + 1, e)
            time.sleep(3)
    return ""


def parse(page_html):
    out = []
    parts = re.split(r'<a class="theme-color font-weight-bold" href="([^"]+)">', page_html)
    for k in range(1, len(parts), 2):
        body = parts[k + 1]
        q = html.unescape(re.sub(r"<[^>]+>", "", body.split("</a>")[0])).strip()
        lis = re.findall(r'<li class="(correct|incorrect)[^"]*"[^>]*>(.*?)</li>', body, re.S)
        opts = [(c, html.unescape(re.sub(r"<[^>]+>", "", o)).strip()) for c, o in lis]
        if len(opts) < 2 or sum(c == "correct" for c, _ in opts) != 1:
            continue
        m = re.search(r"Explanation(.*?)(?:Last verified|<hr)", body, re.S)
        ex = re.sub(r"\s*\n\s*", " ", html.unescape(re.sub(r"<[^>]+>", "\n", m.group(1))).strip())[:300] if m else ""
        ex = clean_note(ex)
        out.append({"q": q, "o": [o for _, o in opts], "a": [i for i, (c, _) in enumerate(opts) if c == "correct"][0], "x": ex})
    return out


ARABIC_Q = re.compile(r"[\u0600-\u06FF]")


def keep(topic, q):
    if ARABIC_Q.search(q["q"] + " ".join(q["o"])):
        return False
    if len(q["q"]) > 330 or len(q["q"]) < 8 or BAD.search(q["q"]):
        return False
    if any(re.match(r"^(set [ab]|neither a)", o.strip(), re.I) for o in q["o"]):
        return False
    if topic == "eng":
        return bool(GRAM.search(q["q"])) and not NOGRAM.search(q["q"])
    if topic == "comp":
        return bool(EXCEL.search(q["q"])) and not NOEXCEL.search(q["q"])
    return True


def main():
    pages = 8
    if "--pages" in sys.argv:
        pages = int(sys.argv[sys.argv.index("--pages") + 1])
    dry = "--dry" in sys.argv
    qpath = os.path.join(DATA, "questions.json")
    spath = os.path.join(DATA, "fetch-state.json")
    bank = json.load(open(qpath))
    state = json.load(open(spath)) if os.path.exists(spath) else {}
    added = {}
    for topic, (slug, sec) in TOPICS.items():
        nxt = state.get(topic, START_PAGE)
        known = {x["q"] + "|" + "/".join(x["o"]) for x in bank["bank"][sec]}
        for p in range(nxt, nxt + pages):
            h = get(BASE + urllib.parse.quote(slug, safe="&-") + "?page=%d" % p)
            items = parse(h)
            if not items:  # past the last page, start again from the beginning next time
                nxt = START_PAGE if p == nxt else p
                print(topic, "page", p, "empty, restarting at", START_PAGE)
                state[topic] = START_PAGE
                break
            n = 0
            for q in items:
                key = q["q"] + "|" + "/".join(q["o"])
                if key in known or not keep(topic, q):
                    continue
                known.add(key)
                q["s"] = "TestPointPK (auto-added, page %d)" % p
                bank["bank"][sec].append(q)
                n += 1
            added[topic] = added.get(topic, 0) + n
            state[topic] = p + 1
            time.sleep(1.2)
    print("added", added)
    if dry:
        return
    bank["updated"] = time.strftime("%Y-%m-%d")
    json.dump(bank, open(qpath, "w"), ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(DATA, "questions.js"), "w").write("window.MIS_QUESTIONS=" + json.dumps(bank, ensure_ascii=False, separators=(",", ":")) + ";")
    json.dump(state, open(spath, "w"))


if __name__ == "__main__":
    main()
