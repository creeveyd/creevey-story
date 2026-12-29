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
    strong = {"D05", "D06", "D08", "D13", "D17", "D18", "D22", "D25", "D27", "D30", "D31", "D34", "D33"}
    exclusions = {"D10": "Unresolved", "D12": "Unresolved", "D19": "Excluded",
                  "D23": "Unlinked", "D24": "Unlinked", "D28": "Unlinked", "D32": "Unlinked", "D35": "Unlinked"}
    results = []
    for id_, title, body in sections(table, "D"):
        header, body = body.split("\n", 1)
        date, kind, *_ = header.split(" · ")
        if id_ in {"D00", "D01"}:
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
        if id_ == "P36":
            body = body.replace("Also known as: Catherine\nGray.", "Also known as: Catherine Gray.", 1)
        if id_ == "P45":
            body = body.replace("Also known as:\nMadge Behan", "Also known as: Madge Behan", 1)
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
            bio = bio.replace(" Her later life is unknown.", "")
            bio += " The 1870 civil marriage to Timothy Brien (A05) names her father James and residence Coolera, strongly supporting the match."
        if id_ == "P03":
            bio = "Christy was the youngest of seven children on the 1926 census page. The family remembers him growing up on St Attracta Road with his brother Paddy. Later records associate him with Dingle Road, Cabra. The birth index confirms his birth date and gives Gray as his mother’s birth surname; the original image is unavailable."
        parents = re.findall(r"\bP\d\d\b", parents[1]) if parents else []
        siblings = [s for s in re.findall(r"\bP\d\d\b", siblings[1]) if s != id_] if siblings else []
        docs = re.findall(r"\bD\d\d\b", docs[1]) if docs else []
        status = "Strong Lead" if id_ == "P31" else status.title()
        provisional = {"P07": ["P33", "P34"], "P08": ["P36"], "P10": ["P44"], "P35": ["P39"], "P36": ["P40"]}
        people.append(dict(id=id_, name=name, dates=dates, relation=relation, status=status,
                           branch=branch.rstrip("."), aliases=aliases.rstrip("."), bio=bio, parents=parents,
                           provisionalParents=parents if status == "Strong Lead" else provisional.get(id_, []),
                           siblings=siblings, documents=list(dict.fromkeys(docs + extra_docs.get(id_, [])))))
    for id_, name, dates, bio, documents in [
        ("P58", "Timothy Creevey", "Married 26 May 1872", "Timothy married Anne Behan in Clane. The civil record names his father as James Creevey and gives his residence as Coolera. Marcella is not named; both the family assignment and sibling relationships remain provisional.", ["A07"]),
        ("P57", "Ellen Creevey", "Married 20 Apr 1874 (civil date)", "Ellen of Coolera married Michael Mooney of Blackwood. The civil record names her father as James Creevey, farmer. The church register corroborates her address but does not name her parents. Her assignment to this household remains provisional.", ["D13", "D22"]),
    ]:
        people.append(dict(id=id_, name=name, dates=dates, relation="Possible great-great-grandfather’s sibling", status="Strong Lead",
                           branch="Creevey", aliases="", bio=bio, parents=["P37"], provisionalParents=["P37"],
                           siblings=[], documents=documents))
    return people


def census_supplement(folder, people):
    research = json.loads((folder / "tree.json").read_text())
    updates = {p["id"]: p for p in research["people"]}
    by_id = {p["id"]: p for p in people}
    profiles = {
        "P09": (["N01", "N02", "D09", "D01"], "A Dublin-born bricklayer, Peter appears aged 12 in 1901 and 22 in 1911 at Royal Canal Bank. His 1920 marriage to Marcella at St Columba’s names his father John, and the 1926 return records him working for the Board of Works. Elizabeth Byrne may be his stepmother; his birth registration is needed."),
        "P10": (["N03", "N04", "D09", "D01"], "The Dublin-born Marcella was 13 at 3 Tower View Cottages in 1901, an address also given in her 1920 marriage to Peter Francis Byrne. The marriage names her father Michael Fleming; Bridget, his wife in 1901, is a strong candidate for Marcella’s mother."),
        "P31": (["N03", "N04", "D09", "D01"], "The 1901 and 1911 Fleming censuses list a Bridget, about 11 and 19. Bridget Mary Fleming witnessed Marcella’s wedding, and the 1926 census records a Bridget as Peter’s sister-in-law. These are strong clues, not proof all entries name the same woman."),
        "P35": (["N05", "N06", "N07", "D04", "D06"], "A Dublin-born labourer at 10 South Earl Street, Robert was 46 in 1901 and 56 in 1911. The 1911 marriage names Robert Gray as Bridget’s father. A widowed Robert Gray at Earl Street South in 1926 is a strong match."),
        "P36": (["N05", "N06", "D05", "D06"], "The 1901 and 1911 returns list Dublin-born Catherine Gray at South Earl Street, aged 44 and 52; the latter reports nine children born and six living. Robert Gray married Catherine Thorpe at St Catherine’s in 1879. She is a strong match for Bridget’s mother, not conclusively proved."),
        "P42": (["N01", "N02", "D09"], "The 1901 return records John Byrne, 36, a bricklayer born in Co. Kildare, at 35 Royal Canal Bank with Elizabeth and children including Peter. The address and occupation support the match to the father named on Peter’s 1920 marriage."),
        "P43": (["N03", "N04", "D09", "N08"], "Born in Co. Wicklow, Michael was a general labourer aged 40 in 1901 and a grave digger aged 49 in 1911. The 1920 marriage of his daughter Marcella names him as foreman of Glasnevin Cemetery."),
        "P44": (["N03", "N04"], "Bridget, wife of Michael Fleming in the 1901 household, was 50 and born in Co. Wicklow. She is a strong candidate for Marcella’s mother. The 1911 return names Sarah as Michael’s wife; Bridget’s maiden name and death date still need independent evidence."),
        "P56": (["N01", "N02"], "Elizabeth, from Navan, Co. Meath, was 34 in 1901; the likely same Lizzie was recorded as 36 in 1911. Her 1911 return reports 13 years married, but Peter was 22. This suggests she could be Peter’s stepmother, not his biological mother; a birth registration is needed."),
    }
    by_id["P56"] = dict(id="P56", name=updates["P56"]["name"], relation="Possible great-great-grandmother or stepmother",
                       status="Strong Lead", branch="Byrne", aliases="Lizzie", parents=[], siblings=[], provisionalParents=[])
    people.append(by_id["P56"])
    by_id["P09"]["parents"] = ["P42"]
    by_id["P09"]["associatedPeople"] = ["P56"]
    by_id["P10"]["siblings"] = ["P31"]
    by_id["P31"]["siblings"] = ["P10"]
    for id_, (docs, bio) in profiles.items():
        updated = updates.get(id_, {})
        born = "c. 1890–92" if id_ == "P31" else updated["born"].replace("-", "–")
        age = f"Born {born}"
        if "birthplace" in updated:
            age += f" · {updated['birthplace']}"
        by_id[id_].update(dates=age, bio=bio, documents=docs)
    by_id["P08"]["documents"] += ["N05", "N06"]
    records = json.loads((folder / "evidence.json").read_text())["new_records"]
    return [dict(id=r["id"], title=r["title"], date=r["title"].split()[0], kind="Census",
                 status="Strong Lead" if r["id"] in {"N02", "N07", "N08"} else "Confirmed",
                 source=r["url"], summary=r["summary"])
            for r in records if r["id"] in {f"N{i:02}" for i in range(1, 9)}]


def lawlor_supplement(folder, people):
    records = {r["id"]: r for r in json.loads((folder / "evidence.json").read_text())["new_records"]}
    profiles = {p["id"]: p for p in people}
    profiles["P05"].update(
        aliases="Bill · Sonny",
        bio="Bill worked for Aer Lingus. His family remembers him moving from inner-city Dublin through Donnycarney to Whitehall. Thom’s lists a William Lawlor at the family’s address, 12 Glencorp Road, in 1972 and 1986, a likely match. The Dublin Cemeteries Trust search matches that address and records his burial at Dardistown in 1996, aged 59. The family remembers his mother as Maisie O’Driscoll; her identity is not yet verified in the records, and his father’s name is unknown.",
        documents=["D02", "N10", "N09", "N13", "N14"],
    )
    profiles["P06"].update(
        bio="Missy’s 2013 RIP.ie notice identifies her as the widow of William ‘Sonny’ Lawlor and names Whitehall as her home. The Dublin Cemeteries Trust search matches 12 Glencorp Road and records her burial at Dardistown in 2013, aged 77. Family recollection names Patrick and Catherine Hunt as her parents; Catherine’s birth surname is still unknown.",
        documents=["D02", "N09", "N11"],
    )
    profiles["P11"].update(
        bio="Bill’s father’s name is still unknown. The Donnycarney listings for Leo Lawlor and J. Lalor have not been linked to Bill. A Dublin marriage between a Lawlor and an O’Driscoll before 1936 could give his name; compare it with Bill’s 1936 birth registration.",
        documents=["N15", "N16", "N17"],
    )
    profiles["P12"].update(
        name="Maisie O’Driscoll",
        aliases="Maisie Lawlor",
        dates="Dates unknown",
        status="Family Account",
        bio="The family remembers Bill’s mother as Maisie Lawlor, née O’Driscoll. No record yet verifies the identification. In civil records her given name may appear as Mary or Margaret, but neither is established.",
    )
    catalogue = {
        "N09": ("13 Sep 2013", "Death notice", "Confirmed", "The RIP.ie notice identifies Ellen of Whitehall as the widow of William ‘Sonny’ Lawlor and announces burial at Dardistown Cemetery."),
        "N10": ("1996", "Burials", "Confirmed", "Dublin Cemeteries Trust record 787608 matches an address search for 12 Glencorp Road. William was buried at Dardistown, aged 59. The public preview does not verify the plot."),
        "N11": ("2013", "Burials", "Confirmed", "Dublin Cemeteries Trust record 964974 matches an address search for 12 Glencorp Road. Ellen was buried at Dardistown, aged 77. The public preview does not verify a shared plot."),
        "N12": ("1971", "Directory", "Confirmed", "Thom’s lists Catherine Flanagan at 12 Glencorp Road. No connection to the Lawlor or Hunt family is established."),
        "N13": ("1972", "Directory", "Strong Lead", "Thom’s lists William Lawlor at 12 Glencorp Road. The known family address makes this a likely match to Bill, but the listing does not establish his move date."),
        "N14": ("1986", "Directory", "Strong Lead", "Thom’s again lists William Lawlor at 12 Glencorp Road. The known family address makes this a likely match to Bill."),
        "N15": ("1936", "Directory", "Unlinked", "Thom’s lists Leo Lawlor at 6 Elm Road, Donnycarney. No evidence links this entry to Bill or identifies his parents."),
        "N16": ("1940", "Directory", "Unlinked", "Thom’s lists Leo Lawlor at 6 Elm Road and J. Lalor at 78 Oak Road, Donnycarney. Neither is linked to Bill."),
        "N17": ("1943", "Directory", "Unlinked", "Thom’s again lists Leo Lawlor at 6 Elm Road and J. Lalor at 78 Oak Road, Donnycarney. Neither is linked to Bill."),
    }
    return [dict(id=id_, title=records[id_]["title"], date=date, kind=kind, status=status,
                 source=records[id_]["url"], summary=summary)
            for id_, (date, kind, status, summary) in catalogue.items()]


def hunt_supplement(folder, railway_index):
    evidence = {r["id"]: r for r in json.loads((folder / "evidence.json").read_text())["new_records"]}
    catalogue = {
        "N18": ("1901", "Census", "Two Hunt households lived at the same Lower Gardiner Street address: Patrick and Mary Ellen in one, Thomas and Rosanna in the other. The census does not establish a relationship between the households or to Missy."),
        "N19": ("1911", "Census", "The Lower Gardiner Street return lists Patrick and Mary Hunt with children including nine-year-old Patrick and one-year-old Elizabeth. It gives Mary’s birthplace as Dublin, unlike the 1926 Railway Street return."),
        "N20": ("1911", "Census", "Rosana Hunt, a widowed greengrocer, lived at 110 Lower Tyrone Street, later Railway Street. The shared address is a clue, not proof that she was the Mrs Hunt named in the 1926 return."),
        "N21": ("1926", "Census", "Mary Hunt, a widow recorded as born in India, and four children shared a room at 6 Railway Street. Patrick was 24; Annie worked for a Mrs Hunt at number 110. No record identifies this Patrick as Missy’s father or establishes Indian ancestry for Missy’s family."),
        "N22": ("1960–1986", "Burials", "Dublin Cemeteries Trust address searches surfaced Glasnevin burials for Mary, Michael, Elizabeth, Patrick and Kathleen Hunt. The previews show only the district, not a shared grave or any relationships. Neither Patrick nor Kathleen is established as Missy’s parent."),
        "N23": ("2023", "Death notice", "The notice describes Lolly (Catherine) Lee, née Hunt, as ‘formerly of Liberty House’. The nickname, maiden name and address make her a candidate for Missy’s sister Lolly, but the notice does not name any siblings."),
        "N24": ("1916", "Burials", "A Patrick Hunt died in 1916 aged 40. He is an unproved candidate for the older Patrick in the 1911 census; no address or relationship in the entry establishes the match."),
    }
    additional_sources = {
        "N18": [("Second 1901 census household", evidence["N18"]["second_url"])],
        "N21": [("National Archives census index", railway_index)],
        "N22": list(zip(
            ("Search burials: Mary Hunt", "Search burials: Michael Hunt", "Search burials: Elizabeth Hunt", "Search burials: Kathleen Hunt"),
            evidence["N22"]["other_urls"],
            strict=True,
        )),
    }
    records = []
    for id_, (date, kind, summary) in catalogue.items():
        title = "Dublin Cemeteries Trust — Hunt burials returned by a Liberty House address search" if id_ == "N22" else evidence[id_]["title"]
        entry = dict(id=id_, title=title, date=date, kind=kind, status="Unlinked",
                     source=evidence[id_]["url"], summary=summary)
        if id_ in additional_sources:
            entry["additionalSources"] = [dict(label=label, url=url) for label, url in additional_sources[id_]]
        records.append(entry)
    return records


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("report", type=Path, help="Extracted core report text (pdftotext)")
    parser.add_argument("addendum", type=Path, help="Extracted addendum folder")
    parser.add_argument("research", type=Path, help="Research folder containing tree.json and evidence.json")
    args = parser.parse_args()
    report = args.report.read_text()
    report = re.sub(r"\s*--- PAGE BREAK ---\s*Creevey family evidence report[^\n]*\n\d+\n", "\n", report)
    addendum = gather_addendum(args.addendum)
    records = [r for r in addendum if r["id"] != "A12"] + gather_core(report)
    railway_index = next(r["source"] for r in records if r["id"] == "D03")
    records = [r for r in records if r["id"] != "D03"]
    lock_keeper = next(r for r in records if r["id"] == "D19")
    lock_keeper.update(image=addendum[-1]["image"])
    people = gather_people(report)
    records += census_supplement(args.research, people)
    records += lawlor_supplement(args.research, people)
    records += hunt_supplement(args.research, railway_index)
    DATA.mkdir(parents=True, exist_ok=True)
    for name, data in [("records", records), ("people", people)]:
        (DATA / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(f"Prepared {len(people)} profiles and {len(records)} catalogue entries ({sum('image' in record for record in records)} scans).")


if __name__ == "__main__":
    main()
