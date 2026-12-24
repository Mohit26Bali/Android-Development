import json
import re
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

KEY_FILE = Path(r"D:\Pexels.txt")
OUTPUT_DIR = Path(__file__).resolve().parent / "frontend" / "assets" / "stock" / "pexels"
SEARCHES = {
    "indian-meals": "Indian home cooked meal thali",
    "indian-community-kitchen": "India community kitchen volunteers serving food",
    "indian-food-handover": "India food donation volunteers community",
    "indian-produce-market": "Indian market fresh vegetables",
}
PER_QUERY = 4

# Pexels sits behind a firewall that blocks Python's default "Python-urllib" User-Agent
# with HTTP 403 (error code 1010). Sending our own User-Agent fixes it.
USER_AGENT = "FoodRescue-App/1.0 (student project)"


def read_api_key() -> str:
    if not KEY_FILE.is_file():
        raise FileNotFoundError(f"API key file not found: {KEY_FILE}")

    for line in KEY_FILE.read_text(encoding="utf-8").splitlines():
        name, separator, value = line.partition("=")
        if separator and name.strip() == "PEXELS_API_KEY" and value.strip():
            return value.strip()

    raise ValueError(f"No PEXELS_API_KEY entry found in {KEY_FILE}")


def fetch_json(url: str, api_key: str) -> dict:
    request = Request(url, headers={"Authorization": api_key, "User-Agent": USER_AGENT})
    try:
        with urlopen(request, timeout=30) as response:
            return json.load(response)
    except HTTPError as error:
        raise RuntimeError(f"Pexels API returned HTTP {error.code}") from error
    except URLError as error:
        raise RuntimeError(f"Could not reach Pexels: {error.reason}") from error


def download(url: str, destination: Path) -> None:
    try:
        with urlopen(Request(url, headers={"User-Agent": USER_AGENT}), timeout=30) as response:
            destination.write_bytes(response.read())
    except (HTTPError, URLError) as error:
        raise RuntimeError(f"Could not download photo to {destination.name}") from error


def main() -> None:
    api_key = read_api_key()
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    credits = []

    for category, query in SEARCHES.items():
        params = urlencode({"query": query, "per_page": PER_QUERY})
        data = fetch_json(f"https://api.pexels.com/v1/search?{params}", api_key)

        for index, photo in enumerate(data.get("photos", []), start=1):
            filename = f"{category}_{index:02}.jpg"
            image_url = photo["src"]["large"]
            download(image_url, OUTPUT_DIR / filename)

            credits.append({
                "file": filename,
                "alt": photo.get("alt", ""),
                "photographer": photo.get("photographer", ""),
                "photographer_url": photo.get("photographer_url", ""),
                "pexels_page": photo.get("url", ""),
                "image_source": image_url,
            })
            print(f"Downloaded {filename}")

    (OUTPUT_DIR / "credits.json").write_text(
        json.dumps(credits, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(f"Saved photos and credits to {OUTPUT_DIR}")


if __name__ == "__main__":
    try:
        main()
    except (FileNotFoundError, ValueError, RuntimeError) as error:
        print(f"Error: {error}", file=sys.stderr)
        sys.exit(1)
