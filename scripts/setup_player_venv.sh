#!/bin/sh
set -eu
umask 077
venv=${ARG_BENCH_PLAYER_VENV:-/tmp/arg-bench-player-venv}
case "$venv" in
    /*) ;;
    *) echo "ARG_BENCH_PLAYER_VENV must be an absolute path" >&2; exit 1 ;;
esac
if [ -L "$venv" ] || { [ -e "$venv" ] && [ ! -O "$venv" ]; }; then
    echo "Choose a private directory you own for ARG_BENCH_PLAYER_VENV" >&2
    exit 1
fi
"${PYTHON:-python3}" -m venv "$venv"
"$venv/bin/python" -m pip install requests beautifulsoup4 Pillow numpy scipy matplotlib mutagen opencv-python-headless pypdf openpyxl playwright imageio-ffmpeg
"$venv/bin/python" -m playwright install chromium
binary=$("$venv/bin/python" -c 'from imageio_ffmpeg import get_ffmpeg_exe; print(get_ffmpeg_exe())')
ln -sf "$binary" "$venv/bin/ffmpeg"
echo "Player tools installed in $venv"
