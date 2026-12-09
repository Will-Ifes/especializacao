from collections import Counter
from pathlib import Path
import csv
import hashlib
import json
import re
import subprocess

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
files = ["v16.json", "v17-frontend.json", "v17-cloud.json"]
tracks_by_version = [json.loads((root / f"content/{name}").read_text(encoding="utf-8")) for name in files]
practice = json.loads((root / "content/v17-practice.json").read_text(encoding="utf-8"))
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
placed = set()
for path in practice["paths"]:
    for module in path["modules"]:
        matched = {identifier for identifier in by_id if identifier.startswith(module["prefix"]) and identifier[len(module["prefix"]):].isdigit()}
        assert matched and not placed.intersection(matched), module["title"]
        assert all(identifier in by_id for identifier in module.get("pinned", [])), module["title"]
        placed.update(matched)
v17_ids = {lesson["id"] for group in tracks_by_version[1:] for track in group for lesson in track["lessons"]}
assert placed == v17_ids
completed = set(baseline_ids)
for lesson in data["lessons"]:
    assert set(lesson.get("requires", [])).issubset(completed), lesson["id"]
    completed.add(lesson["id"])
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
                    for source in ["academy.js", "paths.js", "cloud.js"])
replace_once("<script>", "<script>\nconst ACADEMY_PRACTICE=" + json_for_script(practice) + ";\n" + runtime)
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
replace_once("else if(page==='home')home();", "else if(page==='home')renderStudyHome();else if(page==='legacyhome')home();else if(page==='catalog')renderCatalog();else if(page==='diagnostic')renderDiagnostic();else if(page==='frontendpath')renderPath('frontend');else if(page==='cloudpath')renderPath('cloud');else if(page==='cloudlabs')renderCloudLabs();")
replace_once("function reviewPage(){const studied=lessons.filter(",
             "function reviewPage(scope=lessons){const studied=scope.filter(")
replace_once("else if(page==='cloudlabs')renderCloudLabs();",
             "else if(page==='cloudlabs')renderCloudLabs();else if(page==='frontendreview')renderPathReview('frontend');else if(page==='cloudreview')renderPathReview('cloud');")
replace_once("function navigate(page,id=null,focus=true){stopLab();",
             "function navigate(page,id=null,focus=true){document.body.classList.remove('reading-focus');stopLab();")
replace_once("${v15LessonProtocol(l)}${section('01", "${l.requires?activePractice(l):v15LessonProtocol(l)}${section('01")
replace_once("${v15Rubric(l)}${evidenceSection(l)}",
             "${l.transfer?section('Resolva uma variação',`<p>${esc(l.transfer)}</p>`):''}${pathLessonDetails(l)}${v15Rubric(l)}${evidenceSection(l)}")
replace_once("if(page==='lesson')renderLesson(id);", "if(page==='lesson'&&Object.hasOwn(byId,id)){renderLesson(id);completeLessonLayout(byId[id]);}")
replace_once("$('#schoolFilter').addEventListener('change',side);", "$('#schoolFilter').addEventListener('change',side);$('#levelFilter').addEventListener('change',side);")
replace_once("const idx=lessons.indexOf(l),t=tracks[l.track];",
             "const idx=lessons.indexOf(l),t=tracks[l.track];const sequence=l.requires?t.ids.map(key=>byId[key]):lessons;const position=sequence.indexOf(l);")
replace_once("${idx===0?'disabled':''} data-lesson=\"${lessons[idx-1]?.id||id}\">← Aula anterior",
             "${position===0?'disabled':''} data-lesson=\"${sequence[position-1]?.id||id}\">← Aula anterior")
replace_once("${idx===lessons.length-1?'disabled':''} data-lesson=\"${lessons[idx+1]?.id||id}\">Próxima aula",
             "${position===sequence.length-1?'disabled':''} data-lesson=\"${sequence[position+1]?.id||id}\">Próxima aula")
replace_once("next.last=byId[raw.last]?raw.last:null;", "next.last=Object.hasOwn(byId,raw.last)?raw.last:null;")
html = re.sub(r"<title>[^<]+</title>", "<title>Software Engineering Academy · V17</title>", html, count=1)

assert len(html.encode("utf-8")) <= 3 * 1024 * 1024, "Offline HTML exceeds the 3 MiB budget"
out = root / "dist"
out.mkdir(exist_ok=True)
(out / "Software_Engineering_Academy_V17.html").write_text(html, encoding="utf-8")
with (out / "Inventario_Curricular_V17.csv").open("w", encoding="utf-8-sig", newline="") as manifest:
    rows = csv.writer(manifest)
    rows.writerow(["ID", "Título", "Escola", "Trilha", "Área primária", "Nível", "Evidência editorial",
                   "Pré-requisitos explícitos", "Referência", "Laboratório no navegador", "Pergunta aberta", "Questões objetivas"])
    primary = {identifier: area["title"] for area in areas for identifier in area["ids"]}
    question_count = Counter(quiz[0] for quiz in quizzes)
    for lesson in data["lessons"]:
        track = data["tracks"][lesson["track"]]
        editorial = ("Nova V17" if lesson["id"] in v17_ids else "Nova V16" if lesson["id"] not in baseline_ids else
                     "Texto aprofundado herdado" if lesson.get("deep") else "Base herdada")
        rows.writerow([lesson["id"], lesson["title"], track["school"], track["title"], primary.get(lesson["id"], ""),
                       lesson["level"], editorial, " ".join(lesson.get("requires", [])), lesson.get("ref", ""),
                       lesson["lab"], "sim" if lesson.get("q") else "", question_count[lesson["id"]]])
stats = {"v15": baseline_state,
         "v17": dict(baseline_state, lessons=len(by_id), tracks=len(data["tracks"]), objective_questions=len(quizzes),
                     open_questions=sum(bool(lesson.get("q")) for lesson in data["lessons"])),
         "v17_frontend_lessons": sum(len(track["lessons"]) for track in tracks_by_version[1]),
         "v17_cloud_lessons": sum(len(track["lessons"]) for track in tracks_by_version[2]),
         "guided_cloud_labs": len(practice["labs"]),
         "path_lesson_counts": {path["id"]: sum(
             len(set(module.get("pinned", [])) | {key for key in by_id if key.startswith(module["prefix"]) and key[len(module["prefix"]):].isdigit()})
             for module in path["modules"]) for path in practice["paths"]},
         "baseline_sha256": hashlib.sha256(baseline.read_bytes()).hexdigest(),
         "area_memberships": {area["title"]: len(area["ids"]) for area in areas},
         "areas_unassigned": sorted(set(by_id) - set(primary)),
         "area_overlaps": sum(len(area["ids"]) for area in areas) - len(primary),
         "release_bytes": len(html.encode("utf-8"))}
(out / "Auditoria_V17.json").write_text(json.dumps(stats, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(json.dumps(stats, indent=2, ensure_ascii=False))
