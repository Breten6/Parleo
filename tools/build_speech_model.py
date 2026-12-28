"""Export the pinned French phone recognizer from local Safetensors for offline ORT Web."""
from pathlib import Path
import sys
import shutil
import json
import torch
from transformers import Wav2Vec2ForCTC
from onnxruntime.quantization import quantize_dynamic, QuantType

src, runtime, dest = map(Path, sys.argv[1:])
dest.mkdir(parents=True, exist_ok=True)
torch.set_num_threads(3)

class Phones(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.net = Wav2Vec2ForCTC.from_pretrained(src, use_safetensors=True, local_files_only=True,
                                                 attn_implementation="eager")

    def forward(self, pcm):
        return self.net(pcm).logits

with torch.inference_mode():
    torch.onnx.export(Phones().eval(), torch.randn(1, 32000), str(src/'original.onnx'),
                      opset_version=17, dynamo=False, input_names=['pcm'], output_names=['logits'],
                      dynamic_axes={'pcm': {1: 'samples'}, 'logits': {1: 'frames'}})
quantize_dynamic(src/'original.onnx', dest/'phones.onnx', weight_type=QuantType.QInt8,
                 per_channel=True, op_types_to_quantize=['MatMul'])
for name in ('ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm'):
    shutil.copyfile(runtime/'dist'/name,dest/name)
vocab = json.loads((src/'vocab.json').read_text())
(dest/'labels.json').write_text(json.dumps([dict(zip(vocab.values(), vocab)).get(i, '') for i in range(61)]))

# Distribute the pinned runtime notices with the locally served artifacts.
import onnxruntime
ort = Path(onnxruntime.__file__).parent
shutil.copyfile(ort/'ThirdPartyNotices.txt', dest/'ThirdPartyNotices.txt')
