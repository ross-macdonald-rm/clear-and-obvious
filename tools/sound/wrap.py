# Fades the end of the crowd recording into its start, so it can go round without a join: j.wav in, l.wav out.
import subprocess, array, math, wave

R = 44100
a = array.array(
    "h",
    subprocess.run("ffmpeg -v error -i j.wav -f s16le -ar 44100 -ac 2 -".split(), capture_output=True).stdout,
)
n = len(a) // 2
x = 2 * R
P = n - x
o = array.array("h", a[2 * x :])  # 2..end, whose last 2s fade into 0..2
base = (P - x) * 2
for i in range(x):
    t = i / x * math.pi / 2
    c, s = math.cos(t), math.sin(t)
    for k in (0, 1):
        o[base + 2 * i + k] = max(-32768, min(32767, int(o[base + 2 * i + k] * c + a[2 * i + k] * s)))
print("period", P / R, len(o) // 2)
o.extend(o[: int(0.6 * R) * 2])
w = wave.open("l.wav", "wb")
w.setnchannels(2)
w.setsampwidth(2)
w.setframerate(R)
w.writeframes(o.tobytes())
