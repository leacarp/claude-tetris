---
name: clima
description: Busca el clima actual y el pronóstico de una ciudad. Por defecto usa la provincia de Córdoba, Argentina. Usar cuando el usuario pida el clima, el tiempo, la temperatura, el pronóstico o "cómo está afuera", con o sin ciudad.
---

# Clima

Busca el clima con Open-Meteo (gratis, sin API key). Ciudad por defecto: **Córdoba, Argentina**.

## Ciudad por defecto

Si el usuario no nombra ciudad, usar:

- Nombre: Córdoba, Córdoba, Argentina
- Latitud: `-31.4201`
- Longitud: `-64.1888`
- Zona horaria: `America/Argentina/Cordoba`

## Si el usuario pide otra ciudad

Resolver coordenadas con geocoding:

```bash
curl -s "https://geocoding-api.open-meteo.com/v1/search?name=<CIUDAD>&count=1&language=es&format=json"
```

Tomar `latitude`, `longitude`, `timezone`, `name`, `admin1`, `country` del primer resultado. Si no hay resultados, avisar y ofrecer usar Córdoba.

## Consulta del clima

```bash
curl -s "https://api.open-meteo.com/v1/forecast?latitude=-31.4201&longitude=-64.1888&timezone=America%2FArgentina%2FCordoba&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3"
```

Reemplazar latitud, longitud y timezone si la ciudad es otra.

## Códigos `weather_code` (WMO)

| Código | Significado |
|---|---|
| 0 | Despejado |
| 1, 2, 3 | Mayormente despejado / parcialmente nublado / nublado |
| 45, 48 | Niebla |
| 51, 53, 55 | Llovizna |
| 61, 63, 65 | Lluvia (leve / moderada / fuerte) |
| 71, 73, 75 | Nieve |
| 80, 81, 82 | Chaparrones |
| 95 | Tormenta |
| 96, 99 | Tormenta con granizo |

## Formato de respuesta

Responder en español, breve:

- Ciudad y hora de la consulta
- Ahora: temperatura, sensación térmica, condición, humedad, viento (km/h)
- Próximos 3 días: mín/máx, condición, probabilidad de lluvia

Si la API falla, decirlo claro; no inventar datos.
