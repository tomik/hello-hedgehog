#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -m venv data/speech-env
data/speech-env/bin/python -m pip install -U pip
data/speech-env/bin/python -m pip install -r speech/requirements.txt
# Use only the IPA data table.
data/speech-env/bin/python -m pip install --no-deps panphon==0.22.2
model=data/speech-model
mkdir -p "$model"
base=https://huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft/resolve/ae45363bf3413b374fecd9dc8bc1df0e24c3b7f4
for file in config.json vocab.json pytorch_model.bin; do
  if [ ! -f "$model/$file" ]; then
    curl -fsSL --retry 3 "$base/$file" -o "$model/$file.partial"
    mv "$model/$file.partial" "$model/$file"
  fi
done
echo "3173bde9e9ce490fa0f989e413c42f25bc1820c020adc1e6b9b87025b3cfcc5e  $model/pytorch_model.bin" | shasum -a 256 -c -
