import os
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANDROID_ASSETS = os.path.join(ROOT, "android-app", "app", "src", "main", "assets")


def sync():
    if os.path.exists(ANDROID_ASSETS):
        shutil.rmtree(ANDROID_ASSETS)
    os.makedirs(os.path.join(ANDROID_ASSETS, "assets"), exist_ok=True)

    for fname in ("index.html", "styles.css", "app.js"):
        shutil.copy2(os.path.join(ROOT, fname), os.path.join(ANDROID_ASSETS, fname))

    shutil.copy2(
        os.path.join(ROOT, "assets", "tawaf-diagram.png"),
        os.path.join(ANDROID_ASSETS, "assets", "tawaf-diagram.png"),
    )
    print(f"Synced PWA files to Android assets: {ANDROID_ASSETS}")


if __name__ == "__main__":
    sync()
