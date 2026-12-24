import argparse
import csv
import json
import re
from pathlib import Path

import pymupdf


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src/data"
SKIP_SCAN = "1889-james-6837607-a"

ADDENDUM = [
    ("1865-mary-colgan", "Mary Creavy & Patrick Colgan", "3 May 1865", "Marriage", "Unlinked", "Mary of Staplestown names Thomas Creavy as her father. She is distinct from James’s daughter Mary."),
    ("1867-anne-kane", "Anne Creevey & Thomas Kane", "19 May 1867", "Marriage", "Strong Lead", "Anne of Kilmurry names Thomas Creevy as her father. She may be the Anne baptised in 1831, when James stood as sponsor."),
    ("1869-patrick-donohoe", "Patrick Creevey & Bridget Donohoe", "14 Nov 1869", "Marriage", "Unlinked", "Patrick of Kilmurry names Patt Creevey as his father. This is a distinct local Patrick household."),
    ("1870-julia", "Julia Creevy", "16 Mar 1870", "Death", "Unlinked", "A widow in Robertstown recorded as 83. No link to James’s household, or to Thady’s wife Judy, is established."),
    ("1870-mary-brien", "Mary Anne Creevy & Timothy Brien", "17 Nov 1870", "Marriage", "Strong Lead", "Mary Anne of Coolera names James Creevy, labourer, as her father. The place and father strongly support the 1843 baptism match."),
    ("1871-mary", "Mary Creevy of Kilmurry", "10 Apr 1871", "Death", "Unlinked", "Widowed cottier, 56. Jas Creevy was present, but the record does not state how they were related."),
    ("1872-timothy-behan", "Timothy Creevey & Anne Behan", "26 May 1872", "Marriage", "Strong Lead", "Timothy of Coolera names James Creevey, labourer, as his father. His mother is not named. Michael Mooney appears as a witness."),
    ("1873-catherine-brereton", "Catherine Creevey & Andrew Brereton", "17 Feb 1873", "Marriage", "Strong Lead", "Catherine of Coolera names James Creevey as her father. This confirms the Catholic marriage and supports the 1845 baptism match."),
    ("1875-patrick", "Patrick Creevy of Kilmurry", "11 Mar 1875", "Death", "Strong Lead", "Married labourer, 70, with Rose Creevy present. He is likely the Patrick on the 1853 Kilmurry valuation."),
    ("1876-alice", "Alice Creevy", "18 Mar 1876", "Death", "Unlinked", "The Naas Workhouse register records a widow aged 88. No family relationship is established."),
    ("1877-rose", "Rose Creevy of Kilmurry", "29 Mar 1877", "Death", "Strong Lead", "Widowed cottier, 73; likely Rose Armstrong. James Creevy was present, but his identity and relationship are not stated."),
    ("1889-james", "James McCreevy, canal lock keeper", "31 Oct 1888", "Death", "Excluded", "The 89-year-old lock keeper’s death was registered in March 1889. He is not accepted as James Creevy of Coolearagh; this is the same death as D19."),
]


def gather_addendum(folder):
    records = ROOT / "public/records"
    records.mkdir(parents=True, exist_ok=True)
    results = []
    with (folder / "ADDENDUM-MANIFEST.csv").open(newline="") as manifest:
        sources = {Path(row["path"]).stem: row["source_url"] for row in csv.DictReader(manifest)}
    for prefix, title, date, kind, status, summary in ADDENDUM:
        pdf, = (p for p in (folder / "records").glob(f"{prefix}-*.pdf") if p.stem != SKIP_SCAN)
        with pymupdf.open(pdf) as doc:
            page = doc[0]
            scale = 1400 / page.rect.width
            page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=False).save(records / f"{pdf.stem}.png")
        results.append(dict(id=f"A{len(results) + 1:02}", title=title, date=date, kind=kind,
                            status=status, summary=summary, source=sources[pdf.stem], image=f"records/{pdf.stem}.png"))
    return results


def sections(content, prefix):
    matches = list(re.finditer(rf"^({prefix}\d\d) · (.+)$", content, re.M))
    for i, match in enumerate(matches):
        end = matches[i + 1].start() if i + 1 < len(matches) else len(content)
        body = content[match.end():end].strip()
        yield match[1], match[2], body


def gather_core(content):
    table = content.split("Full document catalogue", 1)[1].split("Complete family profile", 1)[0]
    strong = {"D05", "D08", "D13", "D17", "D22", "D25", "D27", "D31", "D34", "D33"}
    exclusions = {"D03": "Unlinked", "D10": "Unresolved", "D12": "Unresolved", "D19": "Excluded",
                  "D23": "Unlinked", "D24": "Unlinked", "D28": "Unlinked", "D32": "Unlinked", "D35": "Unlinked"}
    results = []
    for id_, title, body in sections(table, "D"):
        header, body = body.split("\n", 1)
        date, kind, *_ = header.split(" · ")
        if id_ in {"D00", "D01", "D03"}:
            date, kind = "1926", "Census"
        elif id_ == "D02":
            date, kind = "1996 & 2013", "Burials"
        summary, source = body.split("• Source:", 1)
        source = source.strip().split()[0]
        if id_ == "D36":
            source = "https://www.irishgenealogy.ie/search/"
        results.append(dict(id=id_, title=title, date=date, kind=kind, summary=" ".join(summary.split()),
                            source=source, status=exclusions.get(id_, "Strong Lead" if id_ in strong else "Confirmed")))
    return results


def gather_people(content):
    table = content.split("Complete family profile and relationship ledger", 1)[1].split("Other indexed evidence", 1)[0]
    redacted = {
        "P00": ("Daniel", "Starting person", "Daniel brought family recollections and archival research together to make this story."),
        "P01": ("David", "Father", "David connects the Creevey and Byrne branches in the family’s recollections."),
        "P02": ("Maria", "Mother", "Maria connects the Lawlor and Hunt branches in the family’s recollections."),
        "P32": ("Name withheld", "Uncle", "Details withheld in this shareable edition."),
    }
    withhold = {"P23", "P24", "P25", "P26", "P27", "P28", "P29", "P30"}
    extra_docs = {"P07": ["D08"], "P08": ["D05"], "P31": ["D09"], "P33": ["D07", "D11"], "P37": ["D17", "D20", "D12", "D19"],
                  "P45": ["D20", "D26", "D29"], "P47": ["A05"], "P53": ["A08"]}
    people = []
    for id_, name, body in sections(table, "P"):
        if id_ == "P08":
            body = body.replace("Also known as: Bridget\nCreevey.", "Also known as: Bridget Creevey.", 1)
        header, body = body.split("\n", 1)
        dates, relation, status, branch = header.split(" | ")
        branch, _, aliases = branch.partition(". Also known as: ")
        clean = " ".join(body.split())
        bio = re.split(r"\b(?:Parents|Siblings|Documents?):", clean)[0].strip()
        parents = re.search(r"Parents: (.*?)(?:\. (?:Siblings|Documents?):|$)", clean)
        siblings = re.search(r"Siblings: (.*?)(?:\. Documents?:|$)", clean)
        docs = re.search(r"Documents?: (.*)$", clean)
        if id_ in redacted:
            name, relation, bio = redacted[id_]
            dates, aliases = "Private", ""
        if id_ in withhold:
            name, bio, dates, aliases = f"Name withheld · {branch.rstrip('.')}", "Details withheld in this shareable edition.", "Private", ""
        if id_ == "P53":
            bio = bio.replace("Later marriage identity not yet proved.", "The 1873 civil marriage to Andrew Brereton (A08) names her father James and residence Coolera, strongly supporting this identity.")
        if id_ == "P47":
            bio += " The 1870 civil marriage to Timothy Brien (A05) names her father James and residence Coolera, strongly supporting the match."
        if id_ == "P03":
            bio = "Christy was the youngest of seven children on the 1926 census page. The family remembers him growing up on St Attracta Road with his brother Paddy. Later records associate him with Dingle Road, Cabra. The birth index confirms his birth date and gives Gray as his mother’s birth surname; the original image is unavailable."
        parents = re.findall(r"\bP\d\d\b", parents[1]) if parents else []
        siblings = [s for s in re.findall(r"\bP\d\d\b", siblings[1]) if s != id_] if siblings else []
        docs = re.findall(r"\bD\d\d\b", docs[1]) if docs else []
        status = "Confirmed" if id_ == "P31" else status.title()
        provisional = {"P07": ["P33", "P34"], "P08": ["P36"], "P10": ["P44"], "P35": ["P39"], "P36": ["P40"]}
        people.append(dict(id=id_, name=name, dates=dates, relation=relation, status=status,
                           branch=branch.rstrip("."), aliases=aliases.rstrip("."), bio=bio, parents=parents,
                           provisionalParents=parents if status == "Strong Lead" else provisional.get(id_, []),
                           siblings=siblings, documents=list(dict.fromkeys(docs + extra_docs.get(id_, [])))))
    for id_, name, dates, bio, documents in [
        ("P56", "Timothy Creevey", "Married 26 May 1872", "Timothy married Anne Behan in Clane. The civil record names his father as James Creevey and gives his residence as Coolera. Marcella is not named; both the family assignment and sibling relationships remain provisional.", ["A07"]),
        ("P57", "Ellen Creevey", "Married 20 Apr 1874 (civil date)", "Ellen of Coolera married Michael Mooney of Blackwood. The civil record names her father as James Creevey, farmer. The church register corroborates her address but does not name her parents. Her assignment to this household remains provisional.", ["D13", "D22"]),
    ]:
        people.append(dict(id=id_, name=name, dates=dates, relation="Possible great-great-grandfather’s sibling", status="Strong Lead",
                           branch="Creevey", aliases="", bio=bio, parents=["P37"], provisionalParents=["P37"],
                           siblings=[], documents=documents))
    return people


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("report", type=Path, help="Extracted core report text (pdftotext)")
    parser.add_argument("addendum", type=Path, help="Extracted addendum folder")
    args = parser.parse_args()
    report = args.report.read_text()
    report = re.sub(r"\s*--- PAGE BREAK ---\s*Creevey family evidence report[^\n]*\n\d+\n", "\n", report)
    records = gather_addendum(args.addendum) + gather_core(report)
    people = gather_people(report)
    DATA.mkdir(parents=True, exist_ok=True)
    for name, data in [("records", records), ("people", people)]:
        (DATA / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(f"Prepared {len(people)} profiles and {len(records)} catalogue entries ({sum('image' in record for record in records)} scans).")


if __name__ == "__main__":
    main()
