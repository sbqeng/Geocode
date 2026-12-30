import os

BASE_URL = "https://api.openweathermap.org/geo/1.0/"
API_KEY_NAME = "OPENWEATHER_API_KEY"


def get_api_key() -> str:
    """ Read the OpenWeather key from the environment, so that it is never saved in the code """
    api_key = os.environ.get(API_KEY_NAME, "").strip()
    if not api_key:
        raise SystemExit(f"The OpenWeather key is missing. Set the environment variable {API_KEY_NAME} (see README.md).")
    return api_key
