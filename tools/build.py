import base64
import gzip
from collections import Counter
from pathlib import Path
import csv
import hashlib
import json
import re
import subprocess
import unicodedata

from wording import professional_wording

root = Path(__file__).resolve().parents[1]
baseline = root / "baseline/Software_Engineering_Academy_V15.html"
expected_hash = (root / "baseline/SHA256SUMS").read_text().split()[0]
assert hashlib.sha256(baseline.read_bytes()).hexdigest() == expected_hash, "Baseline failed SHA-256"
original = baseline.read_text(encoding="utf-8")
html = original


def read_constant(name):
    start = original.index(f"const {name}=") + len(f"const {name}=")
    if name in {"labInfo", "quizzes"}:
        end = original.index("\n", start) if name == "labInfo" else original.index("\n];", start) + 3
        source = original[start:end].removesuffix(";")
        result = subprocess.run(
            ["node", "-e", "const fs=require('node:fs'),vm=require('node:vm'); "
             "process.stdout.write(JSON.stringify(vm.runInNewContext('(' + "
             "fs.readFileSync(0,'utf8') + ')', Object.create(null), "
             "{timeout: 1000, contextCodeGeneration: {strings:false, wasm:false}})));"],
            input=source, text=True, capture_output=True, check=True)
        return json.loads(result.stdout), source
    value, length = json.JSONDecoder().raw_decode(original[start:])
    return value, original[start:start + length]


def replace_once(old, new):
    global html
    assert html.count(old) == 1, old[:100]
    html = html.replace(old, new, 1)


def json_for_script(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")


data, old_data = read_constant("DATA")
areas, old_areas = read_constant("v15Curriculum")
labs, _ = read_constant("labInfo")
quizzes, old_quizzes = read_constant("quizzes")
posts, _ = read_constant("saasPostsV12")
competencies, _ = read_constant("careerMatrixV11")

baseline_ids = {lesson["id"] for lesson in data["lessons"]}
baseline_state = dict(lessons=len(data["lessons"]), tracks=len(data["tracks"]),
                      schools=len({track["school"] for track in data["tracks"]}),
                      labs=len(labs), objective_questions=len(quizzes),
                      open_questions=sum(bool(lesson.get("q")) for lesson in data["lessons"]),
                      posts=len(posts), competency_rows=len(competencies))
assert len(baseline_ids) == baseline_state["lessons"]
files = ["v16.json", "v17-frontend.json", "v17-cloud.json", "v18-priority.json"]
tracks_by_version = [json.loads((root / f"content/{name}").read_text(encoding="utf-8")) for name in files]
practice = json.loads((root / "content/v17-practice.json").read_text(encoding="utf-8"))
lab = json.loads((root / "content/v19-lab.json").read_text(encoding="utf-8"))
study = json.loads((root / "content/v20-study.json").read_text(encoding="utf-8"))
studio = json.loads((root / "content/v21-studio.json").read_text(encoding="utf-8"))
applied_cases = json.loads((root / "content/v22-cases.json").read_text(encoding="utf-8"))
competencies_v23 = json.loads((root / "content/v23-competencies.json").read_text(encoding="utf-8"))
curriculum_v24 = json.loads((root / "content/v24-curriculum.json").read_text(encoding="utf-8"))
for track in (track for group in tracks_by_version for track in group):
    index = len(data["tracks"])
    ids = []
    for entry in track["lessons"]:
        lesson = dict(entry)
        quiz = lesson.pop("quiz")
        identifier = lesson["id"]
        ids.append(identifier)
        quizzes.append([identifier, *quiz])
        data["lessons"].append(dict(lesson, track=index, lab="none"))
    data["tracks"].append(dict(title=track["title"], desc=track["desc"], school=track["school"], ids=ids))
    areas[track["area"]]["ids"].extend(ids)

by_id = {lesson["id"]: lesson for lesson in data["lessons"]}
assert len(by_id) == len(data["lessons"])
memberships = Counter(identifier for track in data["tracks"] for identifier in track["ids"])
assert set(memberships) == set(by_id) and set(memberships.values()) == {1}
for index, track in enumerate(data["tracks"]):
    assert all(by_id[identifier]["track"] == index for identifier in track["ids"])
for lesson in data["lessons"]:
    assert lesson["lab"] == "none" or lesson["lab"] in labs, lesson["id"]
    assert all(requirement in by_id for requirement in lesson.get("requires", [])), lesson["id"]
    if lesson["id"] not in baseline_ids:
        assert all(lesson.get(field) for field in ("hypothesis", "hint", "transfer", "ref", "q", "a"))
        assert lesson["ref"].startswith("https://")
lab_ids = {item["id"] for item in practice["labs"]}
assert lab_ids == {f"CL{i:02}" for i in range(1, 16)}
assert all(item["lesson"] in by_id for item in practice["labs"])
assert all(lesson.get("practice", "") in (lab_ids | {""}) for lesson in data["lessons"])
def glossary_key(value):
    return "".join(ch for ch in unicodedata.normalize("NFD", value.lower().strip())
                   if unicodedata.category(ch) != "Mn")


glossary = []
term_names = {}
for number, line in enumerate((root / "content/v18-glossary.txt").read_text(encoding="utf-8").splitlines(), 1):
    if not line.strip() or line.startswith("#"):
        continue
    term, aliases, definition, origin, importance, usage, example = [part.strip() for part in line.split("|")]
    aliases = [alias.strip() for alias in aliases.split(",") if alias.strip()]
    assert all(len(value) >= 20 for value in (definition, origin, importance, usage, example)), number
    entry = dict(term=term, aliases=aliases, definition=definition, origin=origin, importance=importance,
                 usage=usage, example=example)
    for label in [term, *aliases]:
        key = glossary_key(label)
        assert key not in term_names or term_names[key] == term, (number, label, term_names.get(key))
        term_names[key] = term
    glossary.append(entry)
for lesson in data["lessons"]:
    assert all(glossary_key(term) in term_names for term in lesson.get("terms", [])), lesson["id"]


def module_ids(module):
    return module.get("ids") or [identifier for identifier in by_id
                   if identifier.startswith(module["prefix"]) and identifier[len(module["prefix"]):].isdigit()]


placed = set()
for path in practice["paths"]:
    for module in path["modules"]:
        matched = set(module_ids(module))
        assert matched.issubset(by_id), module["title"]
        assert matched and not placed.intersection(matched), module["title"]
        assert all(identifier in by_id for identifier in module.get("pinned", [])), module["title"]
        placed.update(matched)
v17_ids = {lesson["id"] for group in tracks_by_version[1:3] for track in group for lesson in track["lessons"]}
v18_ids = {lesson["id"] for track in tracks_by_version[3] for lesson in track["lessons"]}
assert placed == v17_ids | v18_ids
priority = next(path for path in practice["paths"] if path["id"] == "priority")
priority_ids = [identifier for module in priority["modules"] for identifier in module_ids(module)]
assert len(priority_ids) == len(v18_ids) and set(priority_ids) == v18_ids
assert [item["id"] for item in lab] == priority_ids
assert [step["id"] for step in study] == priority_ids
review_ids = set()
for step in study:
    assert all(step.get(key) for key in ("goal", "instruction", "expected", "troubleshoot", "challenge", "solution", "practice"))
    assert len(step["reviews"]) == 2
    for card in step["reviews"]:
        assert card["id"].startswith(step["id"] + "-") and card["id"] not in review_ids
        assert card["prompt"] and card["answer"]
        review_ids.add(card["id"])
studio_ids = set()
assert len({path["id"] for path in studio["paths"]}) == len(studio["paths"])
plan_lesson_ids = {identifier for path in studio["paths"] for _, ids, _ in path["steps"] for identifier in ids}
assert plan_lesson_ids.issubset(by_id), plan_lesson_ids - set(by_id)
for item in studio["labs"]:
    identifier = item["id"]
    assert identifier in plan_lesson_ids and identifier not in studio_ids, identifier
    assert all(item.get(field) for field in ("mode", "context", "mechanism", "version", "steps", "limit",
                                             "challenge", "debug", "starter", "solution")), identifier
    assert item["source"].startswith("https://") and len(item["cases"]) >= 2, identifier
    assert all(len(case["call"]) == 1 and "expected" in case for case in item["cases"])
    card = item["review"]
    assert card["id"].startswith(identifier + "-") and card["id"] not in review_ids
    assert card["prompt"] and card["answer"]
    review_ids.add(card["id"])
    studio_ids.add(identifier)
assert len({case["id"] for case in applied_cases}) == len(applied_cases)
for case in applied_cases:
    assert re.fullmatch(r"[a-z0-9-]+", case["id"])
    assert all(case.get(key) for key in ("organization", "area", "period", "title", "kind", "lessons",
                                          "context", "decision", "outcome", "limit", "practice", "criteria", "sources")), case["id"]
    assert len(case["lessons"]) == len(set(case["lessons"])) and set(case["lessons"]).issubset(by_id), case["id"]
    assert all(source["label"] and source["url"].startswith("https://") for source in case["sources"]), case["id"]
    assert not case.get("lab") or case["lab"] in studio_ids, case["id"]
    card = case["review"]
    assert card["id"].startswith(case["lessons"][0] + "-caso-") and card["id"] not in review_ids, case["id"]
    assert card["prompt"] and card["answer"]
    review_ids.add(card["id"])
assert len(competencies_v23) == 6
assert len({item["id"] for item in competencies_v23}) == len(competencies_v23)
for item in competencies_v23:
    assert re.fullmatch(r"[a-z]+", item["id"]) and item["lesson"] in by_id
    assert all(item.get(field) for field in ("title", "goal", "project", "quality")), item["id"]
    assert len(item["stages"]) == 2 and item["stages"][0]["context"] != item["stages"][1]["context"], item["id"]
    for stage in item["stages"]:
        assert stage["contract"] and stage["context"] and len(stage["cases"]) >= 3
        assert all(case["title"] and len(case["call"]) == 1 and "expected" in case for case in stage["cases"])
assert set(curriculum_v24["focus"]).issubset(by_id)
assert {item[0] for item in curriculum_v24["mastery"]} == {area["title"] for area in areas}
assert all(item[1] in by_id and item[2] and item[3] for item in curriculum_v24["mastery"])
assert all(lesson["q"] and lesson["a"] for lesson in by_id.values())
for identifier, record in curriculum_v24["reviews"].items():
    assert identifier in by_id and re.fullmatch(r"\d{4}-\d{2}-\d{2}", record["date"])
    assert record["version"] and record["practice"] and record["limit"]
    assert record["sources"] and all(source.startswith("https://") for source in record["sources"])
    assert 0 <= record["answer"] < len(record["choices"])
for item in lab:
    assert all(glossary_key(term) in term_names for term in item["terms"]), item["id"]
    if item.get("cases"):
        assert re.fullmatch(r"[a-zA-Z_$][a-zA-Z_$0-9]*", item["entry"])
        assert item["starter"]
    else:
        assert item["mode"] in {"visual", "evidence"} and item["manual"]
assert by_id[priority_ids[0]]["onboarding"] and by_id[priority_ids[0]]["requires"] == []
for i, identifier in enumerate(priority_ids):
    assert set(by_id[identifier]["requires"]).issubset(priority_ids[:i]), identifier
completed = set(baseline_ids)
for lesson in data["lessons"]:
    assert set(lesson.get("requires", [])).issubset(completed), lesson["id"]
    completed.add(lesson["id"])
def gather_prerequisites(identifier, visited, ordered):
    if identifier in visited:
        return
    for requirement in by_id[identifier].get("requires", []):
        gather_prerequisites(requirement, visited, ordered)
    visited.add(identifier)
    ordered.append(identifier)


for path in studio["paths"]:
    visited = set()
    chosen = {identifier for _, identifiers, _ in path["steps"] for identifier in identifiers}
    for step in path["steps"]:
        ordered = []
        for identifier in step[1]:
            gather_prerequisites(identifier, visited, ordered)
        step[1] = ordered
    path["prerequisites"] = sorted(visited - chosen)
studio_map_ids = {identifier for path in studio["paths"] for _, ids, _ in path["steps"] for identifier in ids}

for identifier, question, choices, correct, feedback in quizzes:
    assert identifier in by_id and question and choices and feedback and correct in range(len(choices))

for name, old, new in [("DATA", old_data, data), ("quizzes", old_quizzes, quizzes),
                       ("v15Curriculum", old_areas, areas)]:
    replace_once(f"const {name}={old}", f"const {name}={json_for_script(new)}")

shuffle = re.search(r"function shuffle\(a\).*?(?=function stop\()", html).group()
replace_once(shuffle, "")
replace_once("<script>", "<script>\n" + shuffle + "\n")
replace_once("</style>", (root / "src/academy.css").read_text(encoding="utf-8") + "\n</style>")
runtime = "\n".join((root / "src" / source).read_text(encoding="utf-8")
                    for source in ["academy.js", "paths.js", "cloud.js", "glossary.js", "sandbox.js", "workbench.js", "drafts.js", "study.js", "typecheck.js", "studio.js", "applied.js", "assessment.js", "session.js", "short-study.js", "curriculum-check.js", "navigation.js"])
replace_once("<script>", "<script>\nconst ACADEMY_PRACTICE=" + json_for_script(practice) + ";\nconst ACADEMY_GLOSSARY=" + json_for_script(glossary) + ";\nconst ACADEMY_LAB=" + json_for_script(lab) + ";\nconst ACADEMY_STUDY=" + json_for_script(study) + ";\n" + "const ACADEMY_STUDIO=" + json_for_script(studio) + ";\n" + "const ACADEMY_CASES=" + json_for_script(applied_cases) + ";\n" + "const ACADEMY_COMPETENCIES=" + json_for_script(competencies_v23) + ";\n" + "const ACADEMY_V24=" + json_for_script(curriculum_v24) + ";\n" + runtime)
nav = '''<nav class="topnav" aria-label="Menu principal">
<button class="menu" id="menuBtn" aria-expanded="false" aria-controls="sidebar">Trilhas</button>
<button data-page="home">Início</button><button data-page="catalog">Explorar</button>
<button data-page="review">Revisão</button><button data-page="resources">Dados</button>
<button class="theme" id="themeBtn" aria-label="Alternar tema">◐</button>
</nav>'''
start = html.index('<nav class="topnav"')
end = html.index('</nav>', start) + len('</nav>')
html = html[:start] + nav + html[end:]
replace_once('<div id="tracks"></div>', '''<label class="mini" for="levelFilter">Nível</label>
<select id="levelFilter"><option value="all">Todos os níveis</option><option value="foundation">Fundamentos</option>
<option value="intermediate">Intermediário</option><option value="advanced">Avançado</option></select><div id="tracks"></div>''')
replace_once("const q=$('#search').value.trim().toLowerCase();$('#tracks')",
             "const q=$('#search').value.trim();const ids=matchingLessons();updateCatalog(ids);$('#tracks')")
replace_once("if($('#schoolFilter').value!=='all'&&$('#schoolFilter').value!==t.school)return '';let list=t.ids.map(id=>byId[id]).filter(l=>!q||[l.title,l.id,l.intro,l.q,l.pitfalls,l.exercise,l.a,l.code,l.deep||''].join(' ').toLowerCase().includes(q));",
             "let list=t.ids.filter(id=>ids.has(id)).map(id=>byId[id]);")
replace_once("else if(page==='home')home();", "else if(page==='home')renderStudyHome();else if(page==='shortstudy')renderShortStudy(id);else if(page==='masterymap')renderMasteryMap();else if(page==='curriculumcheck')renderCurriculumCheck();else if(page==='studyplan')renderStudyPlan(id);else if(page==='studio')renderStudio(id);else if(page==='applied')renderAppliedCases(id);else if(page==='expertise')renderExpertise(id);else if(page==='expertreview')renderExpertReviewer();else if(page==='prioritypath')renderPath('priority');else if(page==='priorityreview')renderPathReview('priority');else if(page==='glossary')renderGlossary();else if(page==='workbench')renderWorkbench(id);else if(page==='transferreview')renderTransferReview(id);else if(page==='catalog')renderCatalog();else if(page==='diagnostic')renderDiagnostic();else if(page==='frontendpath')renderPath('frontend');else if(page==='cloudpath')renderPath('cloud');else if(page==='cloudlabs')renderCloudLabs();")
replace_once("function openLab(id){navigate('labs');", "function renderLegacyLab(id){")
replace_once("function reviewPage(){const studied=lessons.filter(",
             "function reviewPage(scope=lessons){const studied=scope.filter(")
replace_once("else if(page==='cloudlabs')renderCloudLabs();",
             "else if(page==='cloudlabs')renderCloudLabs();else if(page==='frontendreview')renderPathReview('frontend');else if(page==='cloudreview')renderPathReview('cloud');")
replace_once("active=page;activeId=id;", "active=page;activeId=page==='lesson'?id:null;")
replace_once("function navigate(page,id=null,focus=true){stopLab();",
             "function renderPage(page,id=null,focus=true){document.body.classList.remove('reading-focus');stopLab();")
replace_once("${v15LessonProtocol(l)}${section('01", "${l.requires?activePractice(l):v15LessonProtocol(l)}${section('01")
replace_once("${v15Rubric(l)}${evidenceSection(l)}",
             "${practiceSection(l)}${studioLessonSection(l)}${lessonStudyGuide(l)}${appliedCaseSection(l)}${assessmentLessonSection(l)}${sourceCheckSection(l)}${l.transfer&&!studyFor(l.id)?section('Resolva uma variação',`<p>${esc(l.transfer)}</p>`):''}${pathLessonDetails(l)}${v15Rubric(l)}${evidenceSection(l)}")
replace_once("Trecho didático. Imports, dependências e funções auxiliares podem precisar ser implementados no seu projeto.",
             "${studyFor(l.id)?'Para executar, use os passos em Prática desta etapa e no roteiro abaixo.':'Confira a linguagem e as dependências citadas neste exemplo antes de executar.'}")
replace_once("if(page==='lesson')renderLesson(id);", "if(page==='lesson'&&Object.hasOwn(byId,id)){renderLesson(id);completeLessonLayout(byId[id]);}")
replace_once("$('#schoolFilter').addEventListener('change',side);", "$('#schoolFilter').addEventListener('change',side);$('#levelFilter').addEventListener('change',side);")
replace_once("const idx=lessons.indexOf(l),t=tracks[l.track];",
             "const path=pathForLesson(l),sequence=sequenceForLesson(l,path),position=sequence.indexOf(l);"
             "const trackTitle=path?ACADEMY_PRACTICE.paths.find(item=>item.id===path).title:tracks[l.track].title;")
replace_once('${esc(t.title)} / ${esc(id)} · Aula ${idx+1} de ${lessons.length}',
             "${esc(trackTitle)}${sequence===lessons?'':' · Aula '+(position+1)+' de '+sequence.length}")
replace_once("${idx===0?'disabled':''} data-lesson=\"${lessons[idx-1]?.id||id}\">← Aula anterior",
             "${position===0?'disabled':''} data-lesson=\"${sequence[position-1]?.id||id}\">← Aula anterior")
replace_once("${idx===lessons.length-1?'disabled':''} data-lesson=\"${lessons[idx+1]?.id||id}\">Próxima aula",
             "${position===sequence.length-1?'disabled':''} data-lesson=\"${sequence[position+1]?.id||id}\">Próxima aula")
replace_once("defense15:{},last:null", "defense15:{},pathLast:{},practiceResults:{},benchDrafts:{},transferReview:{},studioResults:{},assessment:{},lessonPositions:{},activePractice:null,shortStudy:{},shortStudyActive:null,last:null")
replace_once("if(raw)state={...empty(),...JSON.parse(raw)}",
             "if(raw){const parsed=JSON.parse(raw);state={...empty(),...parsed,pathLast:{},practiceResults:{},benchDrafts:{},transferReview:{},studioResults:{},assessment:{},lessonPositions:{},activePractice:null,shortStudy:{},shortStudyActive:null};restorePracticeState(parsed,state);restoreAssessment(parsed,state);restoreStudyWorkspace(parsed,state);restoreShortStudy(parsed,state)}")
replace_once("state.last=id;persist();", "state.last=id;rememberPathLesson(l);persist();")
replace_once("next.last=byId[raw.last]?raw.last:null;",
             "next.last=Object.hasOwn(byId,raw.last)?raw.last:null;restorePracticeState(raw,next);restoreAssessment(raw,next);restoreStudyWorkspace(raw,next);restoreShortStudy(raw,next);")
html = re.sub(r"<title>[^<]+</title>", "<title>Software Engineering Academy · V24</title>", html, count=1)

replace_once("navigate('home',null,false);", "startAcademyNavigation();enableContextualGlossary();")
html = professional_wording(html)
assert not re.search(r"\bentrevist\w*|processo seletivo|recrutador|SoftExpert|Otus7|Atman", html.replace(r"\n", "\n"), re.I)
assert "Afirmação do CV" not in html
assert len(html.encode("utf-8")) <= 3_350_000, "Offline HTML exceeds the 3.35 MB budget"
ts_root = root / "node_modules/typescript"
ts_version = json.loads((ts_root / "package.json").read_text(encoding="utf-8"))["version"]
assert ts_version == json.loads((root / "package.json").read_text(encoding="utf-8"))["devDependencies"]["typescript"]
ts_lib = ts_root / "lib"
libraries = {}


def include_types(name):
    path = "/" + name
    if path in libraries:
        return
    content = (ts_lib / name).read_text(encoding="utf-8")
    libraries[path] = content
    for lib in re.findall(r'<reference lib="([.\w]+)"', content):
        include_types(f"lib.{lib}.d.ts")


include_types("lib.es2023.d.ts")
ts_compiler = (ts_lib / "typescript.js").read_text(encoding="utf-8")
ts_license = (ts_root / "LICENSE.txt").read_text(encoding="utf-8")
engine = ts_compiler + "\nconst tsLibraries=" + json_for_script(libraries) + ";const tsVersion=" + json_for_script(ts_version) + ";"
encoded = base64.b64encode(gzip.compress(engine.encode("utf-8"),compresslevel=6,mtime=0)).decode("ascii")
ts_asset = '<script id="tsEngine" type="application/octet-stream">\n' + encoded + '\n</script>'
ts_third_party = (ts_root / "ThirdPartyNoticeText.txt").read_text(encoding="utf-8")
ts_notice = '<!-- TypeScript binary distribution notice\n' + (ts_license + ts_third_party).replace("--", "—") + '\n-->'
react_bundle = subprocess.check_output(["node", "tools/build_studio_react.mjs"], cwd=root, text=True)
react_license = (root / "node_modules/react/LICENSE").read_text(encoding="utf-8")
react_dom_license = (root / "node_modules/react-dom/LICENSE").read_text(encoding="utf-8")
assert react_dom_license == react_license
react_notice = '<!-- React and React DOM notices\n' + react_license.replace("--", "—") + '\n-->'
react_asset = "<script>" + re.sub(r"</script", lambda _: r"<\/script", react_bundle, flags=re.I) + "</script>"
replace_once("</head>", ts_notice + ts_asset + react_notice + react_asset + "\n</head>")
assert len(html.encode("utf-8")) <= 6_000_000, "Offline HTML with compiler exceeds the 6 MB budget"
out = root / "dist"
out.mkdir(exist_ok=True)
(out / "Software_Engineering_Academy_V24.html").write_text(html, encoding="utf-8")
with (out / "Inventario_Curricular_V24.csv").open("w", encoding="utf-8-sig", newline="") as manifest:
    rows = csv.writer(manifest)
    rows.writerow(["ID", "Título", "Escola", "Trilha", "Área primária", "Nível", "Evidência editorial",
                   "Pré-requisitos explícitos", "Referência", "Laboratório no navegador", "Pergunta aberta", "Questões objetivas", "Verificação", "Consultada em", "Versão conferida", "Prática verificada"])
    primary = {identifier: area["title"] for area in areas for identifier in area["ids"]}
    question_count = Counter(quiz[0] for quiz in quizzes)
    for lesson in data["lessons"]:
        track = data["tracks"][lesson["track"]]
        editorial = ("Nova V18" if lesson["id"] in v18_ids else "Nova V17" if lesson["id"] in v17_ids else "Nova V16" if lesson["id"] not in baseline_ids else
                     "Texto aprofundado herdado" if lesson.get("deep") else "Base herdada")
        verification = curriculum_v24["reviews"].get(lesson["id"], {})
        rows.writerow([lesson["id"], professional_wording(lesson["title"]), track["school"], professional_wording(track["title"]), primary.get(lesson["id"], ""),
                       lesson["level"], editorial, " ".join(lesson.get("requires", [])), lesson.get("ref", ""),
                       lesson["lab"], "sim" if lesson.get("q") else "", question_count[lesson["id"]], "Recorte verificado" if verification else "Conferência pendente",
                       verification.get("date", ""), verification.get("version", ""), verification.get("practice", "")])
stats = {"v15": baseline_state,
         "v24": dict(baseline_state, lessons=len(by_id), tracks=len(data["tracks"]), objective_questions=len(quizzes),
                     open_questions=sum(bool(lesson.get("q")) for lesson in data["lessons"])),
         "v17_frontend_lessons": sum(len(track["lessons"]) for track in tracks_by_version[1]),
         "v17_cloud_lessons": sum(len(track["lessons"]) for track in tracks_by_version[2]),
         "v18_priority_lessons": len(v18_ids),
         "glossary_entries": len(glossary),
         "short_study_sessions": len(by_id),
         "reviewed_lesson_slices": len(curriculum_v24["reviews"]),
         "mastery_areas": len(curriculum_v24["mastery"]),
         "verified_practice_steps": len(lab),
         "transfer_review_cards": len(review_ids),
         "assessed_competencies": len(competencies_v23),
         "assessment_challenges": sum(len(item["stages"]) for item in competencies_v23),
         "assessment_cases": sum(len(stage["cases"]) for item in competencies_v23 for stage in item["stages"]),
         "real_world_cases": len(applied_cases),
         "lessons_with_real_world_cases": len({identifier for case in applied_cases for identifier in case["lessons"]}),
         "editorially_revised_lessons": len(study),
         "automatic_practice_cases": sum(len(item.get("cases", [])) for item in lab),
         "interactive_studio_labs": len(studio_ids),
         "interactive_studio_cases": sum(len(item["cases"]) for item in studio["labs"]),
         "mapped_learning_paths": len(studio["paths"]),
         "mapped_lessons": len(studio_map_ids),
         "guided_cloud_labs": len(practice["labs"]),
         "path_lesson_counts": {path["id"]: sum(
             len(set(module.get("pinned", [])) | set(module_ids(module)))
             for module in path["modules"]) for path in practice["paths"]},
         "baseline_sha256": hashlib.sha256(baseline.read_bytes()).hexdigest(),
         "area_memberships": {area["title"]: len(area["ids"]) for area in areas},
         "areas_unassigned": sorted(set(by_id) - set(primary)),
         "area_overlaps": sum(len(area["ids"]) for area in areas) - len(primary),
         "typescript_compiler": ts_version,
         "release_bytes": len(html.encode("utf-8"))}
(out / "Auditoria_V24.json").write_text(json.dumps(stats, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(json.dumps(stats, indent=2, ensure_ascii=False))
