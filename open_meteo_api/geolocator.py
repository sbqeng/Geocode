import requests
from typing import Dict, Any
from system.config import SEARCH_URL

class OpenMeteoAPI:
    """ Class to interact with Open-Meteo Geocoding API """

    @staticmethod
    def get_location_by_city_name(city_state: str) -> Dict[str, Any]:
        """Fetch latitude and longitude using city and state."""
        return OpenMeteoAPI._find_first({"name": city_state})

    @staticmethod
    def get_location_by_zip_code(zip_code: str) -> Dict[str, Any]:
        """Fetch latitude and longitude of the city that a US zip code belongs to."""
        location = OpenMeteoAPI._find_first({"name": zip_code, "countryCode": "US"})
        return {"zip": zip_code, **location} if location else {}

    @staticmethod
    def _find_first(search: Dict[str, str]) -> Dict[str, Any]:
        """Return the best match, or an empty dictionary when nothing is found."""
        response = requests.get(SEARCH_URL, params={**search, "count": 1})
        found = response.json().get("results") if response.ok else None
        if not found:
            return {}
        place = found[0]
        return {
            "name": place["name"],
            "lat": place["latitude"],
            "lon": place["longitude"],
            "country": place.get("country_code"),
            "state": place.get("admin1"),
        }
