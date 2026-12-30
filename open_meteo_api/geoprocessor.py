from open_meteo_api.geolocator import OpenMeteoAPI
from typing import List, Dict, Any

class GeoProcessor:
    def process_locations(locations: List[str]) -> List[Dict[str, Any]]:
        """ Process list of locations and fetch geolocation data """
        results = []

        for loc in locations:
            if loc.replace(",", "").replace(" ", "").isdigit():
                result = OpenMeteoAPI.get_location_by_zip_code(loc)
            else:
                result = OpenMeteoAPI.get_location_by_city_name(loc)
            results.append(result)

        return results
