import argparse
import asyncio
import json
import os
import re
import subprocess
import sys
import tempfile
import edge_tts


def detect_proxy() -> str | None:
    for key in ("HTTPS_PROXY", "https_proxy", "HTTP_PROXY", "http_proxy", "ALL_PROXY", "all_proxy"):
        val = (os.environ.get(key) or "").strip()
        if val:
            return val if "://" in val else f"http://{val}"
    if sys.platform == "win32":
        try:
            import winreg

            with winreg.OpenKey(
                winreg.HKEY_CURRENT_USER,
                r"Software\Microsoft\Windows\CurrentVersion\Internet Settings",
            ) as k:
                enabled, _ = winreg.QueryValueEx(k, "ProxyEnable")
                if enabled:
                    server, _ = winreg.QueryValueEx(k, "ProxyServer")
                    server = str(server).strip()
                    if server:
                        if "=" in server:
                            for part in server.split(";"):
                                if part.lower().startswith("https=") or part.lower().startswith("http="):
                                    server = part.split("=", 1)[1].strip()
                                    break
                        return server if "://" in server else f"http://{server}"
        except Exception:
            pass
    return None


def split_into_clauses(text: str, max_len: int = 20) -> list[str]:
    raw_parts = [p.strip() for p in re.split(r"[。！？!?；;\n]+", text) if p.strip()]
    clauses: list[str] = []
    for part in raw_parts:
        if len(part) <= max_len:
            clauses.append(part)
            continue
        subparts = [s.strip() for s in re.split(r"[，,、]+", part) if s.strip()]
        buf = ""
        for sub in subparts:
            if not buf:
                buf = sub
            elif len(buf) + 1 + len(sub) <= max_len:
                buf = f"{buf}，{sub}"
            else:
                clauses.append(buf)
                buf = sub
        if buf:
            clauses.append(buf)
    return clauses or ([text.strip()] if text.strip() else [])


async def synth_line(text: str, voice: str, rate: str, out_path: str, proxy: str | None = None) -> None:
    attempts = [proxy, None] if proxy else [None]
    last_err: Exception | None = None
    for p in attempts:
        try:
            kwargs = {"text": text, "voice": voice, "rate": rate}
            if p:
                kwargs["proxy"] = p
            communicate = edge_tts.Communicate(**kwargs)
            await communicate.save(out_path)
            return
        except Exception as e:
            last_err = e
    if last_err:
        raise last_err


def get_duration(file_path: str) -> float:
    res = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            file_path,
        ],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    return float(res.stdout.strip())


async def run_tts(cfg: dict) -> dict:
    voice = cfg.get("voice", "zh-CN-YunxiNeural")
    rate = cfg.get("rate", "+0%")
    output = cfg["output"]
    mode = cfg.get("mode", "text")
    proxy = cfg.get("proxy") or detect_proxy()

    os.makedirs(os.path.dirname(os.path.abspath(output)), exist_ok=True)

    if mode == "text":
        text = (cfg.get("text") or "").strip()
        if not text:
            raise ValueError("配音文本不能为空")
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmpdir:
            raw_path = os.path.join(tmpdir, "raw.mp3")
            await synth_line(text, voice, rate, raw_path, proxy=proxy)
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    raw_path,
                    "-ar",
                    "44100",
                    "-ac",
                    "2",
                    "-c:a",
                    "libmp3lame",
                    "-b:a",
                    "192k",
                    output,
                ],
                check=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
            )
        dur = get_duration(output)
        return {
            "ok": True,
            "mode": "text",
            "output": output,
            "totalDurationSec": round(dur, 2),
        }

    if mode == "scenes":
        scenes = cfg.get("scenes", [])
        if not scenes:
            raise ValueError("scenes 列表为空，无法合成场景配音")

        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmpdir:
            clause_jobs = []
            scene_clause_indices: list[list[int]] = []

            for s_idx, sc in enumerate(scenes):
                narration = (sc.get("narration") or "").strip()
                clauses = split_into_clauses(narration)
                indices: list[int] = []
                for c_idx, clause in enumerate(clauses):
                    job_idx = len(clause_jobs)
                    clip_path = os.path.join(tmpdir, f"s{s_idx}_c{c_idx}.mp3")
                    clause_jobs.append((clause, clip_path))
                    indices.append(job_idx)
                scene_clause_indices.append(indices)

            if clause_jobs:
                sem = asyncio.Semaphore(2)

                async def run_one(txt: str, path: str) -> None:
                    async with sem:
                        await synth_line(txt, voice, rate, path, proxy=proxy)

                await asyncio.gather(*[run_one(txt, path) for txt, path in clause_jobs])

            cmd = ["ffmpeg", "-y"]
            filter_parts = []
            concat_inputs = []
            stream_idx = 0
            cursor = 0.0
            scene_durations: list[float] = []
            subtitles = []

            for s_idx, sc in enumerate(scenes):
                indices = scene_clause_indices[s_idx]
                scene_start = cursor
                if not indices:
                    silent_dur = max(1.5, float(sc.get("durationSec") or 4.0))
                    sil_label = f"sil_scene_{s_idx}"
                    filter_parts.append(
                        f"anullsrc=channel_layout=stereo:sample_rate=44100:d={silent_dur:.3f}[{sil_label}]"
                    )
                    concat_inputs.append(f"[{sil_label}]")
                    cursor += silent_dur
                    scene_durations.append(round(silent_dur, 2))
                    continue

                for pos, job_idx in enumerate(indices):
                    clause_text, clip_path = clause_jobs[job_idx]
                    clip_dur = get_duration(clip_path)
                    sub_start = cursor
                    sub_end = cursor + clip_dur

                    cmd.extend(["-i", clip_path])
                    norm_label = f"a_{s_idx}_{pos}"
                    filter_parts.append(
                        f"[{stream_idx}:a]aresample=44100,aformat=channel_layouts=stereo[{norm_label}]"
                    )
                    concat_inputs.append(f"[{norm_label}]")
                    stream_idx += 1

                    subtitles.append(
                        {
                            "startSec": round(sub_start, 2),
                            "endSec": round(sub_end, 2),
                            "text": clause_text,
                        }
                    )
                    cursor = sub_end

                    gap = 0.08 if pos < len(indices) - 1 else 0.22
                    gap_label = f"gap_{s_idx}_{pos}"
                    filter_parts.append(
                        f"anullsrc=channel_layout=stereo:sample_rate=44100:d={gap:.3f}[{gap_label}]"
                    )
                    concat_inputs.append(f"[{gap_label}]")
                    cursor += gap

                scene_durations.append(round(max(1.5, cursor - scene_start), 2))

            filter_complex = (
                ";".join(filter_parts)
                + ";"
                + "".join(concat_inputs)
                + f"concat=n={len(concat_inputs)}:v=0:a=1[outa]"
            )
            cmd.extend(
                [
                    "-filter_complex",
                    filter_complex,
                    "-map",
                    "[outa]",
                    "-c:a",
                    "libmp3lame",
                    "-b:a",
                    "192k",
                    output,
                ]
            )
            subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            total_dur = get_duration(output)
            return {
                "ok": True,
                "mode": "scenes",
                "output": output,
                "totalDurationSec": round(total_dur, 2),
                "sceneDurationsSec": scene_durations,
                "subtitles": subtitles,
            }

    # Subtitles timeline-aligned mode with strict non-overlapping sequencing
    raw_subtitles = [s for s in cfg.get("subtitles", []) if (s.get("text") or "").strip()]
    if not raw_subtitles:
        raise ValueError("字幕列表为空，无法合成配音")

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmpdir:
        tasks = []
        clip_paths = []
        for idx, item in enumerate(raw_subtitles):
            clip_path = os.path.join(tmpdir, f"line_{idx}.mp3")
            tasks.append(synth_line(item["text"].strip(), voice, rate, clip_path, proxy=proxy))
            clip_paths.append(clip_path)

        await asyncio.gather(*tasks)

        aligned = []
        prev_end = 0.0
        for idx, item in enumerate(raw_subtitles):
            clip_dur = get_duration(clip_paths[idx])
            req_start = max(0.0, float(item.get("startSec", 0)))
            actual_start = req_start if idx == 0 else max(req_start, prev_end + 0.15)
            actual_end = actual_start + clip_dur
            prev_end = actual_end
            aligned.append(
                {
                    "startSec": round(actual_start, 2),
                    "endSec": round(actual_end, 2),
                    "text": item["text"],
                    **({"highlight": item["highlight"]} if item.get("highlight") else {}),
                }
            )

        # Build sequential audio with exact silence padding (zero amix overlap!)
        cmd = ["ffmpeg", "-y"]
        concat_inputs = []
        filter_parts = []
        stream_idx = 0

        cursor = 0.0
        for idx, seg in enumerate(aligned):
            gap = max(0.0, seg["startSec"] - cursor)
            if gap > 0.02:
                gap_label = f"sil{idx}"
                filter_parts.append(
                    f"anullsrc=channel_layout=stereo:sample_rate=44100:d={gap:.3f}[{gap_label}]"
                )
                concat_inputs.append(f"[{gap_label}]")

            cmd.extend(["-i", clip_paths[idx]])
            norm_label = f"a{idx}"
            filter_parts.append(
                f"[{stream_idx}:a]aresample=44100,aformat=channel_layouts=stereo[{norm_label}]"
            )
            concat_inputs.append(f"[{norm_label}]")
            stream_idx += 1
            cursor = seg["endSec"]

        filter_complex = (
            ";".join(filter_parts)
            + ";"
            + "".join(concat_inputs)
            + f"concat=n={len(concat_inputs)}:v=0:a=1[outa]"
        )

        cmd.extend(
            [
                "-filter_complex",
                filter_complex,
                "-map",
                "[outa]",
                "-c:a",
                "libmp3lame",
                "-b:a",
                "192k",
                output,
            ]
        )
        subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

        total_dur = get_duration(output)
        return {
            "ok": True,
            "mode": "subtitles",
            "lines": len(aligned),
            "totalDurationSec": round(total_dur, 2),
            "alignedSubtitles": aligned,
            "output": output,
        }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="Path to JSON input config")
    args = parser.parse_args()

    with open(args.input, "r", encoding="utf-8") as f:
        cfg = json.load(f)

    result = asyncio.run(run_tts(cfg))
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
