"""Local-only study server. No model or cloud credentials required."""
from fastapi import Request
import chat_images
import learner_sync
from accounts import protect, versioned_page
from tutor import router as tutor_router
from learner_sync import router as learner_router
from starlette.concurrency import run_in_threadpool
import json
import subprocess
from threading import BoundedSemaphore

from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from pronunciation import PronunciationTool
from reader import router as reader_router
from listening import router as listening_router

core = FastAPI(title="Parléo Study")
core.include_router(reader_router)
core.include_router(learner_router)
core.include_router(tutor_router)
core.include_router(listening_router)
root = Path(__file__).resolve().parent
# Optional read-only course source for the isolated tutor preview.
course_source: Path | None = None
core.mount("/study", StaticFiles(directory=root / "web"), name="study")
app = protect(core)
lookup = PronunciationTool()


@core.get("/")
def index():
    return HTMLResponse(versioned_page("web/index.html"))


@core.get("/speech-engine/{asset}")
def speech_engine(asset: str):
    # The recognizer has no upload endpoint. Never serve arbitrary private files.
    types = {"ThirdPartyNotices.txt": "text/plain", "phones.onnx": "application/octet-stream", "labels.json": "application/json",
             "ort.wasm.min.mjs": "text/javascript", "ort-wasm-simd-threaded.mjs": "text/javascript",
             "ort-wasm-simd-threaded.wasm": "application/wasm"}
    folder = Path(__file__).resolve().parent / "private" / "phones"
    if asset not in types or not (folder / asset).is_file():
        raise HTTPException(404)
    return FileResponse(folder / asset, media_type=types[asset])


@core.get("/word")
def word(word: str):
    try:
        return lookup(word)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@core.get("/vocabulary")
def vocabulary():
    return FileResponse(root / "fixtures/lesson.json")


OCR_LIMIT = 12 * 1024 * 1024
ocr_slot = BoundedSemaphore(1)


def recognize(data, chat=False):
    if not ocr_slot.acquire(blocking=False):
        raise HTTPException(429, "正在识别另一张图片，请稍后重试")
    try:
        command = [root / ".venv/bin/slide-ocr"] + (["--chat"] if chat else [])
        result = subprocess.run(command, input=data,
                                capture_output=True, timeout=40)
        if result.returncode == 2:
            raise HTTPException(422, "图片损坏或超过 3200 万像素，请裁剪后重试")
        if result.returncode:
            raise HTTPException(503, "系统文字识别失败，可手动粘贴文字")
        return json.loads(result.stdout)
    except (OSError, subprocess.TimeoutExpired, ValueError):
        raise HTTPException(503, "本地识别工具不可用或超时，请重新启动或手动粘贴文字")
    finally:
        ocr_slot.release()


@core.post("/slides/ocr")
async def slide_ocr(request: Request):
    if request.headers.get("x-parleo") != "slides":
        raise HTTPException(403, "请使用本机课程导入页")
    return {"lines": await run_in_threadpool(recognize, await image_bytes(request))}


async def image_bytes(request, *, chat=False):
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > OCR_LIMIT:
            raise HTTPException(413, "每张图片最多 12 MB")
        data.extend(chunk)
    if chat and chat_images.is_webp(data):
        return bytes(data)
    if not data.startswith((b"\x89PNG\r\n\x1a\n", b"\xff\xd8\xff")):
        raise HTTPException(415, "请选择 PNG 或 JPEG 截图")
    return bytes(data)


@core.post("/chat/images")
async def chat_upload(request: Request):
    profile = chat_images.account(request)
    data = await image_bytes(request, chat=True)
    lines = await run_in_threadpool(recognize, data, chat=True)
    key = await run_in_threadpool(chat_images.stage, learner_sync.database, profile, data)
    return {"id": key, "lines": lines}


@core.api_route("/chat/images/{key}", methods=["GET","DELETE"])
def chat_image(key: str, request: Request, thumbnail: bool = False):
    return chat_images.access(learner_sync.database, request, key, thumbnail)


@core.get("/textbook/one")
def textbook_one(request: Request):
    catalog = (course_source or root / "private") / "book/catalog.json"
    if request.headers.get("x-parleo") != "textbook" or not catalog.is_file():
        raise HTTPException(404)
    from fastapi.responses import JSONResponse
    data = json.loads(catalog.read_text())
    index = (course_source or root / "private") / "references/index.json"
    if index.is_file():
        data["tracks"] = json.loads(index.read_text())
        workbook = [3,5,7,9,10,12,14,16,17,19,21,23,24,27,30,33,35,38,
                    41,44,46,49,52,55,57,60,63,66,68,71,74,77,79,83,87,91]
        for lesson in data["lessons"]:
            n = int(lesson["number"])
            regular = lesson["unit"] != "0"
            offset = 6 if regular and n >= 8 else 5 if regular and n == 7 else 4
            lesson["student"] = lesson["page"] + offset
            if regular:
                lesson["workbook"] = workbook[n-1] + 3
                lesson["answers"] = next(page for page, last in enumerate(
                    [4,9,13,16,19,23,26,29,32,35,36],1) if n<=last)
    progress = root / "private/book/progress.json"
    if getattr(request.state, "profile", "personal") != "personal":
        data.pop("start", None)
    elif progress.exists():
        data["start"] = json.loads(progress.read_text())
    return JSONResponse(data, headers={"Cache-Control": "no-store"})


@core.get("/textbook/assets/{name}")
def reference(name: str, request: Request):
    import re
    if request.headers.get("sec-fetch-site","same-origin") not in {"same-origin","none"}:
        raise HTTPException(403)
    if not re.fullmatch(r"(student|workbook|answers)\.pdf|[1-9][0-9]{0,2}\.mp4", name):
        raise HTTPException(404)
    path = (course_source or root / "private") / "references" / name
    if not path.is_file() or path.is_symlink():
        raise HTTPException(404)
    return FileResponse(path, headers={"Cache-Control":"private, no-store",
        "Cross-Origin-Resource-Policy":"same-origin","X-Content-Type-Options":"nosniff"})
