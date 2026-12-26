"""Isolate the native eSpeak NG engine and its global state per request."""
import ctypes as c
import sys
import espeakng_loader as engine


def transcribe(text):
    lib = c.CDLL(engine.get_library_path())
    if lib.espeak_Initialize(2, 0, engine.get_data_path().encode(), 0x8000) <= 0:
        raise RuntimeError("Initialization failed")
    if lib.espeak_SetVoiceByName(b"fr"):
        raise RuntimeError("French unavailable")
    convert = lib.espeak_TextToPhonemes
    convert.restype = c.c_char_p
    convert.argtypes = [c.POINTER(c.c_char_p), c.c_int, c.c_int]
    raw = text.encode()
    cursor = c.c_char_p(raw)
    parts = []
    while cursor.value:
        before = cursor.value
        part = convert(c.byref(cursor), 1, 2)
        if cursor.value == before or part is None:
            raise RuntimeError("Conversion failed")
        if part:
            parts.append(part.decode().strip())
    return " | ".join(parts).replace("ˈ", "").replace("ˌ", "")


if __name__ == "__main__":
    print(transcribe(sys.stdin.read()))
