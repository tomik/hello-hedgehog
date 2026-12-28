import ctypes as c
import io
import wave
import re
import espeakng_loader

LANGUAGES = {'fr-FR':'French', 'en-GB':'English (UK)', 'de-DE':'German',
             'es-ES':'Spanish', 'it-IT':'Italian', 'pl-PL':'Polish'}


class Reference:
    def __init__(self):
        # eSpeak's voice and input cursor are global. The server serializes requests.
        self.lib = c.CDLL(espeakng_loader.get_library_path())
        path = str(espeakng_loader.get_data_path()).encode()
        self.rate = self.lib.espeak_Initialize(2, 0, path, 0)
        if self.rate <= 0:
            raise RuntimeError('Could not initialize eSpeak NG')
        self.lib.espeak_TextToPhonemes.restype = c.c_char_p

    def expected(self, text, locale):
        if locale not in LANGUAGES or not isinstance(text, str) or not 0 < len(text.strip()) <= 120 or '\0' in text:
            raise ValueError('Enter a word or short phrase of up to 120 characters.')
        voice = locale[:2]
        if self.lib.espeak_SetVoiceByName(voice.encode()):
            raise ValueError('Voice unavailable for this language.')
        cursor = c.c_char_p(text.encode('utf8'))
        phones = []
        # UTF-8 input, IPA output with a separator between phone tokens.
        while cursor.value:
            value = self.lib.espeak_TextToPhonemes(c.byref(cursor), 1, 2 | (124 << 8))
            if not value:
                break
            ipa = re.sub(r'[ˈˌ-]|\([^)]*\)', '', value.decode())
            phones.extend(filter(None, re.split(r'[|\s]+', ipa)))
        if not phones:
            raise ValueError('Enter a pronounceable phrase.')
        return phones

    def synthesize(self, text, locale):
        self.expected(text, locale)
        data = io.BytesIO()
        with wave.open(data, 'wb') as output:
            output.setparams((1, 2, self.rate, 0, 'NONE', 'uncompressed'))

            @c.CFUNCTYPE(c.c_int, c.c_void_p, c.c_int, c.c_void_p)
            def capture(samples, count, events):
                if samples and count:
                    output.writeframesraw(c.string_at(samples, count * 2))
                return 0

            self.lib.espeak_SetSynthCallback(capture)
            encoded = text.encode('utf8')
            try:
                if self.lib.espeak_Synth(encoded, c.c_size_t(len(encoded)+1), 0, 1, 0, 1, None, None):
                    raise ValueError('Could not generate the reference.')
            finally:
                self.lib.espeak_SetSynthCallback(None)
        return data.getvalue()
