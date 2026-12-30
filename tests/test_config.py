import pytest
from system.config import API_KEY_NAME, get_api_key


def test_key_is_read_from_environment(monkeypatch):
    monkeypatch.setenv(API_KEY_NAME, "example-key")
    assert get_api_key() == "example-key"


@pytest.mark.parametrize("empty_value", ["", "  "])
def test_empty_key_stops_with_clear_message(monkeypatch, empty_value):
    monkeypatch.setenv(API_KEY_NAME, empty_value)
    with pytest.raises(SystemExit, match=API_KEY_NAME):
        get_api_key()


def test_missing_key_stops_with_clear_message(monkeypatch):
    monkeypatch.delenv(API_KEY_NAME, raising=False)
    with pytest.raises(SystemExit, match=API_KEY_NAME):
        get_api_key()
