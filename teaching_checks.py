"""Bounded local checks for model-written French and teaching claims."""
import re

import french_tools as fr


def polish_sentence(line):
    """Never alter quotations, explanations or unknown forms."""
    if not re.fullmatch(r"[A-ZÀ-ÜŒ][A-Za-zÀ-ÿœ’' ,\-]{2,250}[.!? ]*",line):
        return line
    question = re.fullmatch(r"Quel(?:le)?( est (?:votre|notre|ma|ta|sa|mon|ton|son|le|la) ([a-zà-ÿœ]+) *\?)", line)
    if question and (noun := fr.noun(question[2])):
        return ("Quelle" if noun[0] == "f" else "Quel") + question[1]
    if m:=re.match(r"Je ([a-zà-ÿœ]+)\b",line):
        if fr.elides(m[1]) and any("/:V" in t and ":1s" in t for t in fr.morphology(m[1])):
            return "J’"+line[3:]
    m=re.match(r"((?:À |En |Dans )?)([Qq]uel(?:le)?) ([a-zà-ÿœ]+)\b",line)
    if m and (entry:=fr.noun(m[3])) and not any("/:A:" in t for t in fr.morphology(m[3])):
        form=m[2][0]+("uel" if entry[0]=="m" else "uelle")
        return m[1]+form+line[m.end(2):]
    return line


