"""Assemble le contenu de ressource/ (cours, flashcards, QCM) dans donnees/, lu par le site.

À relancer après avoir modifié un cours, une carte ou une question :
    python outils/construire.py

Rien n'est écrit si le contenu est incohérent : le script dit alors quoi corriger.
"""
import html
import json
import re
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SOURCE = RACINE / "ressource"
MATIERES = {
    "economie-politique": ("economie", "Economie_politique_support_de_cours.pdf"),
    "institutions-juridictionnelles": ("justice", "Institutions juridictionnelles - Cours complet.pdf"),
}
ENCADRES = {
    "definition": "Définition", "texte": "Texte ou arrêt", "exemple": "Exemple", "maj": "Mise à jour",
    "retenir": "À retenir", "idee": "", "attention": "",
}
erreurs = []


# --- Cours : un petit Markdown -> HTML ---------------------------------------
def en_ligne(texte):
    """**gras**, *italique*, ^exposant^, ~indice~, {haut // bas}, [p. 12]."""
    t = html.escape(texte, quote=False).replace("\\*", "\x01").replace("\\|", "|")
    t = re.sub(r"\[p\. (\d+)\] ?", r'<span class="page" data-page="\1"></span>', t)
    t = re.sub(r"\{([^{}]+?) // ([^{}]+?)\}", r'<span class="fraction"><span>\1</span><span>\2</span></span>', t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"\*(.+?)\*", r"<em>\1</em>", t)
    t = re.sub(r"\^(.+?)\^", r"<sup>\1</sup>", t)
    t = re.sub(r"~(.+?)~", r"<sub>\1</sub>", t)
    return t.replace("\x01", "*")


def liste(lignes):
    """Lignes « - » ou « 1. », avec un niveau de retrait possible (deux espaces)."""
    sortie, ouvertes = [], []
    for ligne in lignes:
        retrait, marque, texte = re.match(r"( *)(-|\d+\.) (.*)", ligne).groups()
        niveau = 1 if retrait else 0
        balise = "ul" if marque == "-" else "ol"
        while len(ouvertes) > niveau + 1 or (len(ouvertes) == niveau + 1 and ouvertes[-1] != balise):
            sortie.append(f"</li></{ouvertes.pop()}>")
        if len(ouvertes) == niveau + 1:
            sortie.append("</li>")
        else:
            debut = f' start="{marque[:-1]}"' if balise == "ol" and marque != "1." else ""
            sortie.append(f"<{balise}{debut}>")
            ouvertes.append(balise)
        sortie.append(f"<li>{en_ligne(texte)}")
    while ouvertes:
        sortie.append(f"</li></{ouvertes.pop()}>")
    return "".join(sortie)


def cellule(texte):
    morceaux = texte.split(" // ") if "{" not in texte else [texte]
    if any(m.startswith("- ") for m in morceaux):
        return liste(morceaux) if all(m.startswith("- ") for m in morceaux) else "<br>".join(en_ligne(re.sub(r"^- ", "• ", m)) for m in morceaux)
    return "<br>".join(en_ligne(m) for m in morceaux)


def tableau(lignes):
    rangs = [[c.strip() for c in re.split(r"(?<!\\)\|", l.strip()[1:-1])] for l in lignes]
    tete, corps = rangs[0], rangs[2:]
    h = "".join(f'<th scope="col">{cellule(c)}</th>' if c else "<td></td>" for c in tete)
    # Une première colonne toute en gras sert d'en-tête de ligne.
    nommes = len(tete) > 1 and all(re.match(r"(\[p\. \d+\] )?\*\*", r[0]) for r in corps)
    c = "".join("<tr>" + "".join(
        f'<th scope="row">{cellule(x)}</th>' if nommes and i == 0 else f"<td>{cellule(x)}</td>" for i, x in enumerate(r)) + "</tr>" for r in corps)
    return f'<div class="defile"><table><thead><tr>{h}</tr></thead><tbody>{c}</tbody></table></div>'


def cours_en_html(fichier):
    lignes = fichier.read_text(encoding="utf-8").splitlines()
    titre = lignes[0][7:] if lignes and lignes[0].startswith("titre: ") else None
    lignes = lignes[1:] if titre else lignes
    sortie, i, titres = [], 0, 0
    while i < len(lignes):
        l = lignes[i]
        if not l.strip():
            i += 1
        elif re.fullmatch(r"\[p\. \d+\]", l):
            sortie.append(en_ligne(l)); i += 1
        elif m := re.match(r"(#{2,6}) (.*)", l):
            titres += 1
            n = len(m[1])
            sortie.append(f'<h{n} id="s{titres}">{en_ligne(m[2])}</h{n}>'); i += 1
        elif l.startswith("= "):
            sortie.append(f'<p class="formule">{en_ligne(l[2:])}</p>'); i += 1
        elif m := re.match(r"::: (\w+) ?(.*)", l):
            j = next((k for k in range(i + 1, len(lignes)) if lignes[k] == ":::"), None)
            if j is None or m[1] not in ENCADRES:
                erreurs.append(f"{fichier.name} : encadré mal formé, « {l} »"); break
            nom = ENCADRES[m[1]]
            tete = f'<p class="titre-encadre">{f"<b>{nom}</b> " if nom else ""}{en_ligne(m[2])}</p>' if nom or m[2] else ""
            sortie.append(f'<div class="encadre {m[1]}">{tete}{blocs(lignes[i + 1:j])}</div>'); i = j + 1
        elif m := re.match(r"!schema\(([\w-]+)\) (.*)", l):
            svg = fichier.parent / "schemas" / f"{m[1]}.svg"
            if svg.exists():
                code = svg.read_text(encoding="utf-8").strip().replace("\n", "")
                sortie.append(f'<figure><div class="defile">{code}</div><figcaption>{en_ligne(m[2])}</figcaption></figure>')
            else:
                erreurs.append(f"{fichier.name} : schéma introuvable, {svg.name}")
            i += 1
        else:
            j = i
            genre = "table" if l.startswith("|") else "liste" if re.match(r" *(-|\d+\.) ", l) else "texte"
            motif = {"table": r"\|", "liste": r" *(-|\d+\.) ", "texte": r"(?!\||- |= |#|:::|!schema|\d+\. )."}[genre]
            while j < len(lignes) and re.match(motif, lignes[j]):
                j += 1
            sortie.append(blocs(lignes[i:j])); i = j
    return titre, "".join(sortie)


def blocs(lignes):
    """Paragraphes, listes et tableaux, sans encadré ni titre."""
    sortie, i = [], 0
    while i < len(lignes):
        l = lignes[i]
        if not l.strip():
            i += 1; continue
        genre = "table" if l.startswith("|") else "liste" if re.match(r" *(-|\d+\.) ", l) else "texte"
        j = i + 1
        if genre != "texte":
            while j < len(lignes) and re.match(r"\|" if genre == "table" else r" *(-|\d+\.) ", lignes[j]):
                j += 1
        sortie.append(tableau(lignes[i:j]) if genre == "table" else liste(lignes[i:j]) if genre == "liste" else f"<p>{en_ligne(l)}</p>")
        i = j
    return "".join(sortie)


# --- Flashcards et QCM --------------------------------------------------------
def lire(chemin):
    try:
        return json.loads((SOURCE / chemin).read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        erreurs.append(f"{chemin} : illisible ({e})")
        return {}


def lot(chemin):
    d = lire(chemin)
    cartes = [{"recto": c["recto"], "verso": c["verso"], "page": c["page"]} for c in d.get("cartes", [])]
    if not cartes:
        erreurs.append(f"{chemin} : aucune carte")
    return {"theme": d.get("theme", ""), "cartes": cartes}


def qcm(chemin):
    d = lire(chemin)
    questions = []
    for q in d.get("questions", []):
        justes = sum(o["correcte"] is True for o in q["options"])
        attendu = d.get("reponsesParQuestion")
        if not 0 < justes < len(q["options"]) or (attendu and justes != attendu):
            erreurs.append(f"{q['id']} : {justes} bonne(s) réponse(s)")
        questions.append({
            "question": q["question"], "options": [{"texte": o["texte"], "juste": o["correcte"] is True} for o in q["options"]],
            "explication": q["explication"], "page": q["page"], "notion": q["notionId"],
        })
    if not questions:
        erreurs.append(f"{chemin} : aucune question")
    return {"attendues": d.get("reponsesParQuestion"), "questions": questions}


# --- Assemblage ---------------------------------------------------------------
def matiere(m):
    cle, pdf = MATIERES[m["id"]]
    cours = SOURCE / m["id"] / "cours"
    notions = []
    for n in m["notions"]:
        fichier = cours / f"{n['id']}.md"
        if not fichier.exists():
            erreurs.append(f"{m['id']} : leçon absente, {fichier.name}"); continue
        if len(n["flashcards"]) != 2:
            erreurs.append(f"{n['id']} : il faut deux lots de flashcards")
        notions.append({"id": n["id"], "nom": n["nom"], "chapitre": n["chapitre"], "lecon": cours_en_html(fichier)[1],
                        "lots": [lot(c) for c in n["flashcards"]], "qcm": {k: qcm(n["qcm"][k]) for k in ("facile", "moyen", "difficile")}})
    bonus = []
    for f in sorted(cours.glob("bonus-*.md")):
        titre, lecon = cours_en_html(f)
        bonus.append({"id": re.sub(r"^bonus-\d+-", "", f.stem), "nom": titre or f.stem, "lecon": lecon})
    if not (SOURCE / pdf).exists():
        erreurs.append(f"PDF absent : {pdf}")
    r = {"nom": m["nom"], "pdf": f"ressource/{pdf}", "notions": notions, "boss": [qcm(c) for c in m["coursComplet"]], "bonus": bonus}

    pages = {int(p) for n in notions for p in re.findall(r'data-page="(\d+)"', n["lecon"])}
    citees = {(c["page"], n["id"]) for n in notions for c in
              [x for l in n["lots"] for x in l["cartes"]] + [x for q in n["qcm"].values() for x in q["questions"]]}
    citees |= {(q["page"], "cours complet") for b in r["boss"] for q in b["questions"]}
    for page, ou in sorted(citees):
        if page not in pages:
            erreurs.append(f"{m['id']}, {ou} : la page {page} n'existe dans aucune leçon")
    return cle, r


def principal():
    index = lire("index.json")
    contenus = [matiere(m) for m in index.get("matieres", [])]
    if {c for c, _ in contenus} != {c for c, _ in MATIERES.values()}:
        erreurs.append("index.json doit décrire les deux matières")
    if erreurs:
        print("Rien n'a été écrit. À corriger :", *(f"  - {e}" for e in erreurs), sep="\n")
        return 1
    (RACINE / "donnees").mkdir(exist_ok=True)
    for cle, r in contenus:
        code = json.dumps(r, ensure_ascii=False, separators=(",", ":"))
        sortie = RACINE / "donnees" / f"{cle}.js"
        sortie.write_text(f"/* Fichier produit par outils/construire.py : ne pas modifier à la main. */\n(window.Contenu ||= {{}}).{cle} = {code};\n", encoding="utf-8", newline="\n")
        exercices = [q for n in r["notions"] for q in n["qcm"].values()] + r["boss"]
        print(f"{sortie.name} : {len(r['notions'])} notions, {sum(len(l['cartes']) for n in r['notions'] for l in n['lots'])} flashcards, "
              f"{sum(len(q['questions']) for q in exercices)} questions, {len(r['bonus'])} lectures bonus, {sortie.stat().st_size // 1024} Ko")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(principal())
