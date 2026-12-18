"""Add a mock company ("Leland", 41 finished responses + 3 in progress) to a
local AI Inventory database, by cloning one real finished run and varying it.
Additive only: everything it writes hangs off company id CID, and re-running
replaces that company's rows.   python3 -I seed_mock.py <db.sqlite>"""
import copy, json, random, sqlite3, sys, uuid

DB = sys.argv[1]
SRC = "00000000-0000-4000-a000-000000000001"
CID = "00000000-0000-4000-a000-000000000041"
CAMP = "00000000-0000-4000-a000-0000000000c1"
random.seed(41)
c = sqlite3.connect(DB)
c.row_factory = sqlite3.Row

# clean any earlier mock
for t, col in [("campaign_invitees", "campaign_id"), ("campaigns", "id")]:
    c.execute(f"delete from {t} where {col}=?", (CAMP,))
for t in ["runs", "company_departments", "company_tools", "company_admins", "company_policies"]:
    c.execute(f"delete from {t} where company_id=?", (CID,))
c.execute("delete from companies where id=?", (CID,))

def clone_rows(table, **over):
    rows = c.execute(f"select * from {table} where company_id=?", (SRC,)).fetchall()
    for r in rows:
        d = dict(r); d.update(over)
        if "id" in d: d["id"] = str(uuid.uuid4())
        c.execute(f"insert into {table} ({','.join(d)}) values ({','.join('?' * len(d))})", list(d.values()))
    return rows

co = dict(c.execute("select * from companies where id=?", (SRC,)).fetchone())
settings = json.loads(co["settings"]); settings["timeZone"] = "America/Los_Angeles"
co.update(id=CID, slug="leland-mock", name="Leland", code="410041", website="https://www.joinleland.com", settings=json.dumps(settings))
c.execute(f"insert into companies ({','.join(co)}) values ({','.join('?' * len(co))})", list(co.values()))
clone_rows("company_departments", company_id=CID)
clone_rows("company_tools", company_id=CID)

AREAS = {
    "product": ["roadmap", "stakeholders", "prototyping", "user_research"],
    "engineering": ["code", "review", "specs", "testing"],
    "design": ["concepts", "systems", "synthesis", "handoff"],
    "sales": ["prospecting", "calls", "demos", "crm"],
    "growth": ["content", "campaigns", "performance", "creative"],
    "community": ["responding", "onboarding", "help_docs", "triage"],
    "people": ["recruiting", "onboarding", "policies", "performance"],
    "gm": ["process_docs", "reporting", "forecasting", "vendors"],
    "ceo": ["strategy", "board", "hiring", "internal_comms"],
}
STARTERS = ["writing", "email", "data", "docs"]
# (department, how many people, how far above or below the company it runs)
TEAMS = [("engineering", 9, .45), ("product", 6, .3), ("design", 4, .2), ("growth", 6, 0), ("sales", 6, -.35),
         ("community", 5, -.2), ("people", 2, -.5), ("gm", 2, -.1), ("ceo", 1, .3)]
NAMES = """Avery Lindqvist|Mateo Okafor|Priya Raman|Jonas Whitfield|Lucía Ferrand|Devin Achterberg|Noor Haddad|Caleb Stroud|Imani Bekele|Theo Marchetti|Sana Qureshi|Rowan Castellanos|Mei Tanaka|Elias Brandt|Zoe Abernathy|Kofi Mensah|Hana Sorensen|Marcus Delacroix|Anya Petrov|Gideon Larkspur|Leila Navarro|Owen Fitzgerald|Tariq Suleiman|Freya Halloran|Dmitri Vasquez|Carmen Oyelaran|Silas Whitaker|Ingrid Novak|Rafael Montoya|Bea Kowalski|Jalen Underwood|Mira Castell|Hugo Bergstrom|Nadia Ferreira|Emmett Hawthorne|Yuki Sandoval|Cora Blackwood|Amara Nwosu|Felix Thornbury|Selin Kaya|Desmond Ashby|Paloma Reyes|Quentin Sato|Willa Corrigan""".split("|")
# company averages to aim for, from the live report
TARGET = {"opportunity_awareness": 4.4, "workflow_integration": 4.0, "delegation_depth": 4.1, "output_judgement": 4.0,
          "compounding_impact": 3.7, "responsible_use": 3.0, "strategic_clarity": 3.6, "infrastructure_readiness": 3.5, "shared_learning": 3.2}
BLOCKERS = [("time", 9), ("examples", 7), ("possible", 6), ("skills", 5), ("allowed", 4), ("quality", 4), ("access", 3), ("fit", 2), ("limits", 2), ("approval", 2), ("nothing", 2)]
VALUE = ["It drafts the first version of nearly everything I write, so I start from an edit instead of a blank page.",
         "I hand it the weekly numbers and get a readout I can check in ten minutes.",
         "Call notes become a follow-up and CRM update before I've left the meeting.",
         "It caught an edge case in a migration that would have cost us a day.",
         "I can put a clickable prototype in front of a customer the same afternoon."]
WISH = ["Have it prepare my Monday pipeline review from the CRM.", "Keep our help docs in step with what ships.",
        "Draft the monthly board update from the dashboards.", "Triage the support queue before I look at it.",
        "Turn interview transcripts into a running list of themes.", "Write first-pass test plans from the spec."]
IDEAS = {
    "engineering": ["A review agent that reads each pull request against our conventions before a person does.", "A script that turns a failing test into a first-pass fix and a note on why.", "A weekly digest of flaky tests, ranked by time lost."],
    "product": ["A decision helper that pressure-tests a roadmap trade-off against our goals.", "A weekly metrics readout that names the one number that moved most.", "An interview analyzer that keeps a running list of validated pain points."],
    "design": ["Three copy variants for every empty state and error, ready to drop into the file.", "A check that flags components drifting from the design system.", "A handoff note written from the file's own annotations."],
    "growth": ["A content brief from the top ten search queries, refreshed each Monday.", "An A/B readout in plain language with one recommended next test.", "A first draft of every campaign email in our voice."],
    "sales": ["A pre-call brief on the account, pulled from the CRM and the last three emails.", "A follow-up email and CRM update written from each call recording.", "A weekly list of deals that have gone quiet, with a nudge drafted for each."],
    "community": ["A first reply drafted for every incoming ticket, tagged by urgency.", "Help docs updated from the week's most common questions.", "A monthly themes report from tickets, reviews and surveys."],
    "people": ["A structured scorecard written from each job description.", "An onboarding guide that walks a new hire through week one.", "Interview debriefs summarised against the scorecard."],
    "gm": ["Recurring reports drafted with last period's comparison built in.", "A process doc written from a recorded walkthrough.", "A vendor comparison assembled from their own pricing pages."],
    "ceo": ["A Monday briefing naming the three decisions that need you.", "The board update drafted from the dashboards.", "A hiring-plan sanity check against the forecast."],
}

base = c.execute("select * from runs where company_id=? and status='finished' and principles is not null", (SRC,)).fetchone()
base_state, base_pr = json.loads(base["state"]), json.loads(base["principles"])
clamp = lambda x: max(1, min(5, int(round(x))))
wchoice = lambda pairs: random.choices([p[0] for p in pairs], [p[1] for p in pairs])[0]
STAGE = lambda a: "L4" if a >= 4.5 else "L3" if a >= 4 else "L2" if a >= 3 else "L1" if a >= 2 else "L0"
BAND = lambda a: "native" if a >= 4.5 else "proficient" if a >= 4 else "fluent" if a >= 3 else "explorer" if a >= 2 else "starter"

people, names = [], iter(NAMES)
for dept, n, off in TEAMS:
    for _ in range(n):
        people.append((next(names), dept, off + random.gauss(0, .45)))
extra = [(next(names), d, 0) for d in ("sales", "growth", "community")]  # started, not finished
c.execute("insert into campaigns (id,company_id,name,status,starts_at,due_at,created_by,created_at,started_at) values (?,?,?,?,?,?,?,?,?)",
          (CAMP, CID, "Fall 2026", "active", "2026-10-28T16:00:00.000Z", "2026-11-12T07:59:00.000Z", "you@leland.example", "2026-10-27T18:00:00.000Z", "2026-10-28T16:00:00.000Z"))

def run_for(i, name, dept, off, finished):
    first = name.split()[0]
    email = f"{first.lower()}.{name.split()[-1].lower()}@leland.example".replace("í", "i")
    rid = str(uuid.uuid4())
    st, pr = copy.deepcopy(base_state), copy.deepcopy(base_pr)
    day = 28 + (i * 2 % 17)  # spread from Oct 28 into November
    started = f"2026-{10 if day <= 31 else 11}-{day if day <= 31 else day - 31:02d}T{15 + i % 8:02d}:{(i * 7) % 60:02d}:00.000Z"
    done = started.replace(":00.000Z", ":41.000Z").replace(f"T{15 + i % 8:02d}", f"T{16 + i % 8:02d}")
    lv = {k: clamp(t - .06 + off + random.gauss(0, .55)) for k, t in TARGET.items()}
    use = sum(lv[k] for k in ("workflow_integration", "delegation_depth")) / 2
    st["draft"].update(name=name, department=dept, level=random.choice(["ic", "ic", "ic", "manager", "lead"]))
    st["draft"]["experienceScore"] = max(2, min(10, int(round(6.6 + off * 2.5 + random.gauss(0, 1.4)))))
    st["draft"]["experience"] = "advanced" if st["draft"]["experienceScore"] >= 8 else "intermediate" if st["draft"]["experienceScore"] >= 5 else "beginner"
    st.update(email=email, runId=rid, companySlug="leland-mock", companyCode="410041", campaignId=CAMP)
    areas = AREAS[dept] + STARTERS
    grid = ["never", "little", "sometimes", "often", "always"]
    sv = st["survey"]
    sv["q3"] = wchoice([("daily", 4 + use * 3), ("most_days", 8), ("weekly", max(.5, 9 - use * 2)), ("monthly", max(.2, 4 - use)), ("rarely", max(.1, 3 - use))])
    sv["q11"] = {a: grid[max(0, min(4, int(round(use - 1.6 + random.gauss(0, 1.1) - (1 if a in STARTERS else 0)))))] for a in areas}
    sv["q13"] = random.sample(AREAS[dept], 3)
    sv["q15"] = list(dict.fromkeys(wchoice(BLOCKERS) for _ in range(random.choice([1, 2, 2, 3]))))
    if "nothing" in sv["q15"] and len(sv["q15"]) > 1: sv["q15"].remove("nothing")
    st["obstaclesPicked"] = {"picked": sv["q15"], "biggest": sv["q15"][0]}
    sv["q19"] = {"strategy": clamp(lv["strategic_clarity"] + random.gauss(0, .6)), "manager": clamp(4 + off + random.gauss(0, .8)),
                 "experiment": clamp(4.2 + off + random.gauss(0, .7)), "access": clamp(lv["infrastructure_readiness"] + random.gauss(0, .7)),
                 "help": clamp(lv["shared_learning"] + random.gauss(0, .8)), "uncertain": clamp(2.6 - off + random.gauss(0, 1))}
    sv["q18"] = {"extra": clamp(2.3 - off + random.gauss(0, .9)), "results": clamp(4 + off + random.gauss(0, .7)), "more": clamp(3.8 + off + random.gauss(0, .8))}
    sv["q16"] = wchoice([("saves_lot", 3 + use), ("saves_some", 6), ("neutral", 2), ("adds_some", .6)])
    sv["q17"] = random.sample(["same", "higher", "learning"], random.choice([1, 1, 2]))
    sv["q8"] = wchoice([("asis", 1), ("light", 5), ("check", 6), ("rework", 3), ("varies", 2)])
    sv["q20"] = random.choice([["company"], ["company"], ["company", "personal"], ["personal"]])
    sv["q28"] = random.sample(["keep_out", "company_accounts", "check_reach"], random.choice([1, 2])) if lv["responsible_use"] >= 3 else [random.choice(["unsure", "not_thought"])]
    sv["q12"], sv["q14"] = random.choice(VALUE), random.choice(WISH)
    st["surveyIdeas"] = [{"key": f"i{j + 1}", "label": t} for j, t in enumerate(IDEAS[dept])]
    sv["q31"] = [f"i{j + 1}" for j in sorted(random.sample(range(3), random.choice([1, 2, 2, 3])))]
    for row in pr["individual"]: row["level"] = lv[row["key"]]
    for row in pr["conditions"]: row["level"] = lv[row["key"]]
    six = [r["level"] for r in pr["individual"]]
    pr.update(average=round(sum(six) / len(six), 2), points=sum(six), scoredAt=done)
    pr.update(band=BAND(pr["average"]), stage=STAGE(pr["average"]))
    pp = st.get("principlesProfile") or {}
    pp["stage"] = pr["stage"]
    for row in pp.get("rows", []): row["level"] = lv.get(row["key"], row["level"])
    if not finished:
        st.update(done=False, screen="survey", principlesProfile=None)
    r = dict(base)
    r.update(id=rid, company_id=CID, participant_name=name, participant_email=email, campaign_id=CAMP, started_at=started, updated_at=done,
             finished_at=done if finished else None, status="finished" if finished else "in_progress", phase=base["phase"] if finished else "survey",
             state=json.dumps(st), principles=json.dumps(pr) if finished else None)
    c.execute(f"insert into runs ({','.join(r)}) values ({','.join('?' * len(r))})", list(r.values()))
    c.execute("insert into campaign_invitees (id,campaign_id,email,name,invited_at,created_at) values (?,?,?,?,?,?)",
              (str(uuid.uuid4()), CAMP, email, name, "2026-10-28T16:00:00.000Z", "2026-10-28T16:00:00.000Z"))

for i, (name, dept, off) in enumerate(people): run_for(i, name, dept, off, True)
for i, (name, dept, off) in enumerate(extra): run_for(100 + i, name, dept, off, False)
c.commit()
print(c.execute("select status,count(*) from runs where company_id=? group by status", (CID,)).fetchall())
