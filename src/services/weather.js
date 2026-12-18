import * as Location from 'expo-location';

const WEATHER_TIMEOUT_MS = 12000;

/**
 * Requests foreground location, fetches current conditions from Open-Meteo
 * (no API key required), and returns normalized values for the game engine.
 */
export async function fetchLocalWeather() {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission || permission.status !== 'granted') {
      return {
        ok: false,
        code: 'permission',
        error: 'Location permission is needed to check your local forecast.',
      };
    }

    let position = null;
    try {
      position = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000, requiredAccuracy: 5000 });
    } catch (error) {
      position = null;
    }
    if (!position) {
      position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    }
    if (!position || !position.coords) {
      return { ok: false, code: 'location', error: 'Could not determine your location. Try again in a moment.' };
    }

    const { latitude, longitude } = position.coords;
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude.toFixed(3))}` +
      `&longitude=${encodeURIComponent(longitude.toFixed(3))}` +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code&timezone=auto';

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), WEATHER_TIMEOUT_MS) : null;
    let response;
    try {
      response = await fetch(url, controller ? { signal: controller.signal } : undefined);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
    if (!response || !response.ok) {
      throw new Error(`Forecast service returned ${response ? response.status : 'no response'}`);
    }
    const payload = await response.json();
    const current = payload && payload.current;
    if (!current) throw new Error('Forecast data was missing.');

    const tempC = Number(current.temperature_2m);
    const feelsLikeC = Number(current.apparent_temperature);
    const humidity = Number(current.relative_humidity_2m);
    const code = Number(current.weather_code);
    if (![tempC, feelsLikeC, humidity, code].every(Number.isFinite)) {
      throw new Error('Forecast data was incomplete.');
    }

    return {
      ok: true,
      data: {
        tempC: Math.round(tempC * 10) / 10,
        feelsLikeC: Math.round(feelsLikeC * 10) / 10,
        humidity: Math.round(humidity),
        code: Math.round(code),
      },
    };
  } catch (error) {
    const aborted = error && (error.name === 'AbortError' || /aborted/i.test(String(error.message)));
    return {
      ok: false,
      code: aborted ? 'timeout' : 'network',
      error: aborted
        ? 'The forecast took too long to respond. Check your connection and try again.'
        : 'Could not fetch the forecast. Check your connection and try again.',
      detail: error?.message || null,
    };
  }
}
