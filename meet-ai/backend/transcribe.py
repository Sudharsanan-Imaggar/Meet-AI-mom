import sys
import shutil
import whisper

def main():
    if len(sys.argv) != 2:
        print("Usage: python transcribe.py <audio-path>", file=sys.stderr)
        return 2
    if not shutil.which("ffmpeg"):
        print("FFmpeg was not found. Install FFmpeg and add it to PATH, or configure FFMPEG_EXECUTABLE.", file=sys.stderr)
        return 1
    audio_path = sys.argv[1]
    try:
        # First run downloads the selected model if it is not already cached.
        model = whisper.load_model("base")
        result = model.transcribe(audio_path, fp16=False)
        print(result.get("text", "").strip())
        return 0
    except Exception as exc:
        print(f"Whisper transcription failed: {exc}", file=sys.stderr)
        return 1

if __name__ == "__main__":
    raise SystemExit(main())
