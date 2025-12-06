document.addEventListener("DOMContentLoaded", () => {
  // ====== DOM ELEMENTS ======
  const cityInput = document.getElementById("city-input");
  const getWeatherBtn = document.getElementById("get-weather-btn");
  const useLocationBtn = document.getElementById("use-location-btn");
  const themeToggle = document.getElementById("theme-toggle");

  const weatherInfo = document.getElementById("weather-info");
  const cityNameDisplay = document.getElementById("city-name");
  const temperatureDisplay = document.getElementById("temperature");
  const descriptionDisplay = document.getElementById("description");
  const extraDetailsDisplay = document.getElementById("extra-details");
  const errorMessage = document.getElementById("error-message");

  const aqiValueDisplay = document.getElementById("aqi-value");
  const aqiStatusDisplay = document.getElementById("aqi-status");

  const loader = document.getElementById("loader");
  const forecastCanvas = document.getElementById("forecastChart");
  const forecastList = document.getElementById("forecast-list");
  const weatherAnimation = document.querySelector(".weather-animation");

  
  const API_KEY = "4f54211f19bf7e2671cbb773db036925";
  const LAST_LOCATION_KEY = "neon_weather_last_location";
  const THEME_KEY = "neon_weather_theme";


  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "light") {
    document.body.classList.add("light-theme");
    themeToggle.textContent = "💡 Light Neon";
  } else {
    document.body.classList.remove("light-theme");
    themeToggle.textContent = "🌙 Dark Neon";
  }

  
  getWeatherBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();
    if (!city) {
      alert("Please enter a city name");
      return;
    }
    getWeatherByCity(city);
  });

  cityInput.addEventListener("keyup", (e) => {
    if (e.key === "Enter") {
      getWeatherBtn.click();
    }
  });


  useLocationBtn.addEventListener("click", () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }

    showLoader();
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        getWeatherByCoords(latitude, longitude);
      },
      (err) => {
        console.error(err);
        hideLoader();
        alert("Unable to detect location. Please allow location access.");
      }
    );
  });

  themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("light-theme");
    const isLight = document.body.classList.contains("light-theme");
    themeToggle.textContent = isLight ? "💡 Light Neon" : "🌙 Dark Neon";
    localStorage.setItem(THEME_KEY, isLight ? "light" : "dark");
  });


  loadLastLocation();



  async function getWeatherByCity(city) {
    clearError();
    showLoader();
    try {
      const weatherData = await fetchWeatherByCity(city);

      const { coord } = weatherData;
      const [aqiData, forecastData] = await Promise.all([
        fetchAirQuality(coord.lat, coord.lon),
        fetchForecastByCoords(coord.lat, coord.lon),
      ]);

      updateUI(weatherData, aqiData, forecastData);
      saveLastLocation({ type: "city", value: city });
    } catch (err) {
      console.error(err);
      showError(err.message || "Something went wrong");
    } finally {
      hideLoader();
    }
  }

  async function getWeatherByCoords(lat, lon) {
    clearError();
    showLoader();
    try {
      const weatherData = await fetchWeatherByCoords(lat, lon);
      const [aqiData, forecastData] = await Promise.all([
        fetchAirQuality(lat, lon),
        fetchForecastByCoords(lat, lon),
      ]);

      updateUI(weatherData, aqiData, forecastData);
      saveLastLocation({ type: "coords", value: { lat, lon } });
    } catch (err) {
      console.error(err);
      showError(err.message || "Something went wrong");
    } finally {
      hideLoader();
    }
  }

 

  async function fetchWeatherByCity(city) {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
      city
    )}&appid=${API_KEY}&units=metric`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("City not found");
    }
    return response.json();
  }

  async function fetchWeatherByCoords(lat, lon) {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Unable to fetch weather for your location");
    }
    return response.json();
  }

  async function fetchAirQuality(lat, lon) {
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Unable to fetch air quality");
    }
    return response.json();
  }

  async function fetchForecastByCoords(lat, lon) {
    const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Unable to fetch forecast");
    }
    return response.json();
  }



  function updateUI(weatherData, aqiData, forecastData) {
    const { name, main, weather, wind } = weatherData;

    const tempC = main.temp.toFixed(1);
    const feelsLike = main.feels_like.toFixed(1);
    const humidity = main.humidity;
    const condition = weather[0].description;
    const conditionMain = weather[0].main;

    cityNameDisplay.textContent = name;
    temperatureDisplay.textContent = `${tempC}°C`;
    descriptionDisplay.textContent = condition;
    extraDetailsDisplay.textContent = `Feels like ${feelsLike}°C · Humidity ${humidity}% · Wind ${wind.speed} m/s`;

 
    applyAQI(aqiData);

    
    applyWeatherAnimation(conditionMain.toLowerCase(), condition.toLowerCase());

    applyForecast(forecastData);

    weatherInfo.classList.remove("hidden");
  }

  function applyAQI(aqiData) {
    if (!aqiData || !aqiData.list || !aqiData.list[0]) {
      aqiValueDisplay.textContent = "--";
      aqiStatusDisplay.textContent = "AQI data unavailable";
      return;
    }

    const aqi = aqiData.list[0].main.aqi;
    let status = "";
    let statusText = "";

    switch (aqi) {
      case 1:
        status = "Good";
        statusText = "Air quality is considered satisfactory.";
        break;
      case 2:
        status = "Fair";
        statusText = "Air quality is acceptable.";
        break;
      case 3:
        status = "Moderate";
        statusText = "Sensitive groups should take precautions.";
        break;
      case 4:
        status = "Poor";
        statusText = "Everyone may begin to experience health effects.";
        break;
      case 5:
        status = "Very Poor";
        statusText = "Health warnings of emergency conditions.";
        break;
      default:
        status = "Unknown";
        statusText = "AQI data unavailable.";
    }

    aqiValueDisplay.textContent = `AQI ${aqi} – ${status}`;
    aqiStatusDisplay.textContent = statusText;
  }

  function applyWeatherAnimation(mainCondition, fullDescription) {

    weatherAnimation.className = "weather-animation";

    const cond = fullDescription || mainCondition;

    if (cond.includes("rain") || cond.includes("drizzle")) {
      weatherAnimation.classList.add("rainy");
    } else if (cond.includes("snow")) {
      weatherAnimation.classList.add("snowy");
    } else if (
      cond.includes("fog") ||
      cond.includes("mist") ||
      cond.includes("haze") ||
      cond.includes("smoke")
    ) {
      weatherAnimation.classList.add("foggy");
    } else if (cond.includes("cloud")) {
      weatherAnimation.classList.add("cloudy");
    } else {
      weatherAnimation.classList.add("clear");
    }
  }

  function applyForecast(forecastData) {
    if (!forecastData || !forecastData.list) return;

    const list = forecastData.list;

    const dayMap = new Map();

    list.forEach((entry) => {
      const date = entry.dt_txt.split(" ")[0];
      if (!dayMap.has(date)) {
        dayMap.set(date, []);
      }
      dayMap.get(date).push(entry);
    });

    const labels = [];
    const temps = [];
    forecastList.innerHTML = "";

  
    for (const [date, entries] of dayMap.entries()) {
      if (labels.length >= 5) break;

      let chosen = entries.find((e) => e.dt_txt.includes("12:00:00"));
      if (!chosen) {
        chosen = entries[Math.floor(entries.length / 2)];
      }

      const temp = chosen.main.temp.toFixed(1);
      const dt = new Date(date + "T00:00:00");
      const label = dt.toLocaleDateString(undefined, {
        weekday: "short",
      });

      labels.push(label);
      temps.push(parseFloat(temp));

      const item = document.createElement("div");
      item.className = "forecast-item";
      item.textContent = `${label}: ${temp}°C`;
      forecastList.appendChild(item);
    }

    drawLineChart(forecastCanvas, labels, temps);
  }


  function drawLineChart(canvas, labels, data) {
    if (!canvas.getContext) return;
    const ctx = canvas.getContext("2d");

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (!labels.length || !data.length) return;

    const padding = 30;
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;

    const stepX =
      labels.length === 1
        ? 0
        : (width - padding * 2) / (labels.length - 1);

    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(0, 229, 255, 0.8)";
    ctx.beginPath();

    data.forEach((value, index) => {
      const x = padding + index * stepX;
      const y =
        height - padding - ((value - min) / range) * (height - padding * 2);

      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.stroke();


    data.forEach((value, index) => {
      const x = padding + index * stepX;
      const y =
        height - padding - ((value - min) / range) * (height - padding * 2);
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#00e5ff";
      ctx.fill();
    });

   
    ctx.fillStyle = "#b3b3c2";
    ctx.font = "10px Poppins, sans-serif";
    ctx.textAlign = "center";

    labels.forEach((label, index) => {
      const x = padding + index * stepX;
      const y = height - padding + 14;
      ctx.fillText(label, x, y);
    });
  }


  function showLoader() {
    loader.classList.remove("hidden");
  }

  function hideLoader() {
    loader.classList.add("hidden");
  }

  function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove("hidden");
    weatherInfo.classList.add("hidden");
  }

  function clearError() {
    errorMessage.textContent = "";
    errorMessage.classList.add("hidden");
  }



  function saveLastLocation(locationObj) {
    try {
      localStorage.setItem(LAST_LOCATION_KEY, JSON.stringify(locationObj));
    } catch (e) {
      console.warn("Unable to save last location", e);
    }
  }

  function loadLastLocation() {
    try {
      const raw = localStorage.getItem(LAST_LOCATION_KEY);
      if (!raw) return;

      const obj = JSON.parse(raw);
      if (obj.type === "city" && obj.value) {
        getWeatherByCity(obj.value);
      } else if (
        obj.type === "coords" &&
        obj.value &&
        typeof obj.value.lat === "number" &&
        typeof obj.value.lon === "number"
      ) {
        getWeatherByCoords(obj.value.lat, obj.value.lon);
      }
    } catch (e) {
      console.warn("Unable to load last location", e);
    }
  }
});



