import os

OPENWEATHER_API_HOSTS = {
    "BASE_URL": "http://api.openweathermap.org/geo/1.0/",
    "API_KEY": os.environ.get("OPENWEATHER_API_KEY", "your-openweather-api-key")
}
