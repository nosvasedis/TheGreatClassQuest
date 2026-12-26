// Keep browser checks independent of Open-Meteo outages. The normal fetch,
// response parsing and live sky rendering still run.
exports.routeForecast = async ({ page }) => {
  await page.route('https://api.open-meteo.com/v1/forecast**', route => route.fulfill({
    json: {
      current: {
        time: Math.floor(Date.now() / 1000), weather_code: 1, temperature_2m: 18,
        cloud_cover: 20, wind_speed_10m: 6, wind_direction_10m: 90
      },
      daily: { temperature_2m_max: [20], temperature_2m_min: [12] }
    }
  }));
};
