#!/usr/bin/env python3
"""Love in Code Studio — local YouTube audio helper (runs on YOUR computer).

A static website cannot run yt-dlp in the browser, so this small script
downloads the audio of a YouTube link you provide, as an mp3 you can then
pick in the studio website. Only download content you have the right to use.

Setup (once):
    pip install yt-dlp
    # ffmpeg should also be installed: https://ffmpeg.org/download.html

Use:
    python yt_helper.py "https://youtube.com/watch?v=..."
    python yt_helper.py "https://youtu.be/..." --out downloads

Then open Love in Code Studio, paste the same link (lyrics auto-fill),
choose the downloaded mp3, and the video builds itself.
"""
import argparse
import subprocess
import sys


def main() -> int:
    ap = argparse.ArgumentParser(description="Download YouTube audio as mp3 for Love in Code Studio")
    ap.add_argument("url", help="YouTube link")
    ap.add_argument("--out", default="downloads", help="output folder (default: downloads)")
    args = ap.parse_args()

    cmd = [
        sys.executable, "-m", "yt_dlp",
        "-x", "--audio-format", "mp3", "--audio-quality", "0",
        "--no-playlist",
        "-o", f"{args.out}/%(title).80s.%(ext)s",
        args.url,
    ]
    print("Downloading audio with yt-dlp ...")
    r = subprocess.run(cmd)
    if r.returncode != 0:
        print("\nFailed. Is yt-dlp installed?  pip install yt-dlp", file=sys.stderr)
        return r.returncode
    print(f"\nDone. MP3 is in '{args.out}/'. Pick it in Love in Code Studio.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
