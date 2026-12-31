const { execFile } = require("child_process");

/**
 * Lightweight active-speaker horizontal focus detector (0..100).
 * Uses python3 + OpenCV Haar cascade if installed on EC2; gracefully falls back to 50 (center)
 * so rendering never fails when OpenCV is absent.
 */
function detectFaceFocusX(videoFile, fallback = 50) {
  return new Promise((resolve) => {
    const pyScript = `
import sys
try:
    import cv2
except Exception:
    print("50")
    sys.exit(0)

path = sys.argv[1]
cap = cv2.VideoCapture(path)
if not cap.isOpened():
    print("50")
    sys.exit(0)

total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
xs = []
for frac in (0.15, 0.5, 0.85):
    if total > 0:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(total * frac))
    ok, frame = cap.read()
    if not ok or frame is None:
        continue
    h, w = frame.shape[:2]
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = cascade.detectMultiScale(gray, 1.15, 4, minSize=(40, 40))
    if len(faces) > 0:
        # Pick largest face (active foreground speaker)
        x, y, fw, fh = max(faces, key=lambda f: f[2] * f[3])
        cx = (x + fw / 2.0) / float(w) * 100.0
        xs.append(max(15.0, min(85.0, cx)))
cap.release()
if xs:
    xs.sort()
    print(f"{xs[len(xs)//2]:.1f}")
else:
    print("50")
`;
    execFile("python3", ["-c", pyScript, videoFile], { timeout: 12000 }, (err, stdout) => {
      if (err) return resolve(fallback);
      const val = Number(String(stdout || "").trim());
      if (!Number.isFinite(val) || val < 0 || val > 100) return resolve(fallback);
      resolve(Math.round(val));
    });
  });
}

module.exports = { detectFaceFocusX };
