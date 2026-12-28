import json
from pathlib import Path
import numpy as np
import torch
from transformers import Wav2Vec2ForCTC

from score import compare
from reference import Reference

MODEL = Path(__file__).resolve().parents[1] / 'data/speech-model'


class Engine:
    def __init__(self):
        self.reference = Reference()
        self.vocab = {v:k for k,v in json.loads((MODEL/'vocab.json').read_text()).items()}
        torch.set_num_threads(min(torch.get_num_threads(), 4))
        self.model = Wav2Vec2ForCTC.from_pretrained(str(MODEL), local_files_only=True).eval()

    @torch.inference_mode()
    def assess(self, text, locale, pcm):
        expected = self.reference.expected(text, locale)
        samples = np.frombuffer(pcm, dtype='<i2').astype('float32') / 32768
        if not 3200 <= len(samples) <= 16*16000:
            raise ValueError('Record between 0.2 and 15 seconds of speech.')
        samples -= samples.mean()
        if samples.std() < .001 or np.abs(samples).max() < .006:
            raise ValueError('Too quiet to assess. Move closer and try again.')
        samples /= np.sqrt(samples.var() + 1e-7)
        logits = self.model(torch.from_numpy(samples)[None]).logits[0]
        stride = self.model.config.inputs_to_logits_ratio / 16000
        # Greedy CTC decoding. Preserve peak times, including gaps between repeated phones.
        events = []
        previous = None
        for frame, token in enumerate(logits.argmax(-1).tolist()):
            if token >= 4 and token != previous:
                events.append(dict(phone=self.vocab[token], time=round(frame*stride + .0125, 4)))
            previous = token
        if not events:
            raise ValueError('No speech detected. Check the microphone and retry.')
        return compare(expected, events)
