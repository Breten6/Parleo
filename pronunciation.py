"""Read-only French pronunciation tool. Catalog entries are not listening reviews."""
from dataclasses import dataclass, replace
from html import unescape
import re
from urllib.parse import quote, unquote

import httpx

from coverage_demo import normalize

LICENSE = "https://creativecommons.org/licenses/by/4.0/"
COMMONS = "https://commons.wikimedia.org"
CATALOG = {"jeudi": "LoquaxFR", "chat": "Yug"}


@dataclass(frozen=True)
class Recording:
    word: str
    speaker: str
    lang: str = "fr"
    region: str | None = None
    artist: str = ""
    license_name: str = ""
    license_url: str = ""
    audio: str = ""
    reviewed_sense: str = ""
    changes: str = "none"

    @property
    def title(self):
        return f"File:LL-Q150 (fra)-{self.speaker}-{self.word}.wav"

    @property
    def page(self):
        return COMMONS + "/wiki/" + quote(self.title.replace(" ", "_"), safe=":()")


def catalog(word):
    speaker = CATALOG.get(word)
    if not speaker:
        return []
    return [Recording(word, speaker, artist=speaker, license_name="CC BY 4.0",
                      license_url=LICENSE)]


def evaluate(item, word, sense):
    errors = []
    if item.lang != "fr":
        errors.append("wrong_language")
    if normalize(item.word) != word:
        errors.append("wrong_word")
    if not item.reviewed_sense.strip() or (sense and item.reviewed_sense != sense):
        errors.append("sense_or_audio_unverified")
    if item.region not in ("FR", "CA"):
        errors.append("region_unverified")
    if not item.artist.strip() or not item.speaker.strip():
        errors.append("missing_credit")
    if item.license_name != "CC BY 4.0" or item.license_url not in (LICENSE, LICENSE[:-1]):
        errors.append("license_unverified")
    pattern = r"https://upload\.wikimedia\.org/wikipedia/commons/[0-9a-f]/[0-9a-f]{2}/"
    if not (re.fullmatch(pattern + r"[^/?#]+", item.audio) and
            unquote(item.audio.split("/")[-1]) == item.title[5:].replace(" ", "_")):
        errors.append("source_unverified")
    return dict(word=item.word, lang=item.lang, speaker=item.speaker, region=item.region,
                artist=item.artist, page_url=item.page, license_name=item.license_name,
                license_url=LICENSE if "license_unverified" not in errors else None,
                changes=item.changes, sense=item.reviewed_sense or None, reasons=errors,
                playback_allowed=not errors, audio_url=None if errors else item.audio)


def query(client, site, **params):
    response = client.get(site + "/w/api.php", params=dict(format="json", formatversion=2, **params))
    response.raise_for_status()
    data = response.json()
    if "error" in data:
        if data["error"]["code"] == "missingtitle":
            return None
        raise ValueError("MediaWiki error")
    return data


def discover(client, word):
    data = query(client, "https://fr.wiktionary.org", action="parse", page=word, prop="wikitext")
    speakers = [item.speaker for item in catalog(word)]
    if data:
        sections = re.split(r"(?m)^==\s*\{\{langue\|([^}]+)\}\}\s*==\s*$",
                            data["parse"]["wikitext"])
        for lang, section in zip(sections[1::2], sections[2::2]):
            if lang != "fr":
                continue
            pattern = r"LL-Q150[ _]\(fra\)-([\w .']+?)-" + re.escape(word) + r"\.wav(?=[\s|}\]])"
            speakers.extend(re.findall(pattern, section))
    items = [Recording(word, s) for s in dict.fromkeys(speakers)][:5]
    if not items:
        return []
    result = query(client, COMMONS, action="query", prop="imageinfo",
                   titles="|".join(i.title for i in items), iiprop="url|extmetadata|mediatype")
    pages = {p["title"]: p for p in result["query"]["pages"]}
    candidates = []
    for item in items:
        info = (pages.get(item.title, {}).get("imageinfo") or [{}])[0]
        meta = info.get("extmetadata", {})
        def field(name):
            return meta.get(name, {}).get("value", "").strip()
        artist = unescape(re.sub("<[^>]+>", " ", field("Artist"))).strip()
        candidates.append(replace(item, artist=artist, license_name=field("LicenseShortName"),
                                  license_url=field("LicenseUrl"),
                                  audio=info.get("url", "") if info.get("mediatype") == "AUDIO" else ""))
    return candidates


class PronunciationTool:
    def __init__(self, local=(), user_agent="", transport=None):
        self.local = tuple(local)
        self.user_agent = user_agent
        self.transport = transport

    def __call__(self, word, sense=None):
        word = normalize(word.strip())
        if not re.fullmatch(r"[^\W\d_]+(?:['-][^\W\d_]+)*", word) or len(word) > 64:
            raise ValueError("Expected one word")
        rows = [evaluate(i, word, sense) for i in self.local if normalize(i.word) == word]
        source = "local"
        error = None
        if not any(row["playback_allowed"] for row in rows):
            source = "catalog"
            items = catalog(word)
            if self.user_agent:
                try:
                    with httpx.Client(headers={"User-Agent": self.user_agent}, timeout=8,
                                      transport=self.transport) as client:
                        items = discover(client, word)
                    source = "wikimedia"
                except (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError, AttributeError):
                    error = "lookup_failed"
            rows.extend(evaluate(i, word, sense) for i in items)
        rows.sort(key=lambda r: (not r["playback_allowed"], r["region"] != "FR"))
        status = "missing"
        if rows:
            status = "ready" if rows[0]["playback_allowed"] else "needs_review"
        elif error:
            status = "unavailable"
        return dict(word=word, lang="fr", source=source, status=status, candidates=rows,
                    error=error, simulated=self.transport is not None)
