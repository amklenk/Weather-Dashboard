//global variables (selected containers and moment current date);
var userFormEl = document.querySelector("#weather-form");
var userInputEl = document.querySelector("#city-name");
var searchBtnEl = document.querySelector("#search-btn");
var cityDivEl = document.querySelector("#city-list");
var weatherDivEl = document.querySelector("#weather-div");
var m = moment().format('L');
var cityButtonEl;

//functions
//function that handles user submission and calls on lat/lon api
var formSubmitHandler = function (event) {
    event.preventDefault();
    // get value from input element
    var cityName = userInputEl.value.trim();
    if (cityName) {
        inputCity(cityName);
        var city = cityName;
        userInputEl.value = "";
    } else {
        alert("Please enter a city name.");
    }
};
userFormEl.addEventListener("submit", formSubmitHandler);

//function that fetches from api to get lat and lon from city name
var inputCity = function (city) {
    var apiUrl = "https://api.openweathermap.org/geo/1.0/direct?q=" + city + "&limit=1&appid=eb850d2c4486fceb7521b3ec8f51fc59"
    fetch(apiUrl)
        .then(function (response) {
            if (response.ok) {
                response.json().then(function (data) {
                    // the geocoding API returns an empty array (not an error) when no city matches
                    if (data.length === 0) {
                        alert("Error: City Not Found");
                        return;
                    }
                    var lat = data[0].lat;
                    var lon = data[0].lon;
                    getWeatherInfo(lat, lon, city);
                });
            } else {
                alert("Error: City Not Found");
            }
        })
        .catch(function (error) {
            alert("Unable to connect to OpenWeather");
        });
};

//function that uses the latitude and longitude to obtain the current weather and 5-day forecast data
//(the One Call 2.5 API was retired, so this uses the free Current Weather and 5 Day / 3 Hour Forecast APIs)
var getWeatherInfo = function (lat, lon, city) {
    var query = "?lat=" + lat + "&lon=" + lon + "&units=imperial&appid=eb850d2c4486fceb7521b3ec8f51fc59";
    var currentUrl = "https://api.openweathermap.org/data/2.5/weather" + query;
    var forecastUrl = "https://api.openweathermap.org/data/2.5/forecast" + query;
    Promise.all([fetch(currentUrl), fetch(forecastUrl)])
        .then(function (responses) {
            if (!responses[0].ok || !responses[1].ok) {
                alert("Error: Data Not Found");
                return;
            }
            return Promise.all([responses[0].json(), responses[1].json()]).then(function (data) {
                var current = data[0];
                var icon = current.weather[0].icon;
                var temp = current.main.temp;
                var wind = current.wind.speed;
                var humid = current.main.humidity;
                var dailyForecast = getDailyForecast(current, data[1]);
                displayWeather(city, icon, temp, wind, humid, dailyForecast);
            });
        })
        .catch(function (error) {
            alert("Unable to connect to OpenWeather");
        });
};

//function that turns the 3-hour forecast list into one entry per day (the one closest to noon, city's local time), starting tomorrow
var getDailyForecast = function (current, forecast) {
    var offset = forecast.city.timezone; // seconds from UTC
    var localDate = function (dt) {
        return new Date((dt + offset) * 1000);
    };
    var today = localDate(current.dt).toISOString().slice(0, 10);
    var days = {};
    for (var i = 0; i < forecast.list.length; i++) {
        var entry = forecast.list[i];
        var local = localDate(entry.dt);
        var date = local.toISOString().slice(0, 10);
        if (date === today) {
            continue;
        }
        var distanceFromNoon = Math.abs(local.getUTCHours() - 12);
        if (!days[date] || distanceFromNoon < days[date].distanceFromNoon) {
            days[date] = { date: date, distanceFromNoon: distanceFromNoon, entry: entry };
        }
    }
    return Object.keys(days).sort().slice(0, 5).map(function (date) {
        return days[date];
    });
};

//function that renders the current weather and 5-day forecast
var displayWeather = function (city, icon, temp, wind, humid, dailyForecast) {
    weatherDivEl.innerHTML = "";

    var cityButtonRepeatEl = document.getElementById(city);
    if (!cityButtonRepeatEl){
    cityButtonEl = document.createElement("button");
    cityButtonEl.setAttribute("class", "city-btn");
    cityButtonEl.setAttribute("id", city);
    cityButtonEl.textContent = city;
    cityDivEl.appendChild(cityButtonEl);
    saveCity(city);
};

    var titleDivEl = document.createElement("div");
    titleDivEl.setAttribute("class", "card forecast col-12");
    weatherDivEl.append(titleDivEl);

    var weatherTitle = document.createElement("h3");
    weatherTitle.setAttribute("class", "card-header card-head-back today-date");
    weatherTitle.innerHTML = city + " (" + m + ")" + " <img class = 'icon-image' src = './assets/images/icons/" + icon + ".png' >";
    titleDivEl.append(weatherTitle);

    var weatherInfoDivEl = document.createElement("div");
    weatherInfoDivEl.setAttribute("class", "card-body");
    titleDivEl.appendChild(weatherInfoDivEl);

    //the API returns imperial units (°F and MPH) because the request uses units=imperial
    temp = Math.round(temp);
    var infoArray = ["Temp: " + temp + "°F", "Wind: " + wind + " MPH", "Humidity: " + humid + " %"];
    for (var i = 0; i < infoArray.length; i++) {
        var infoItem = document.createElement("p");
        infoItem.setAttribute("class", "card-text");
        infoItem.innerHTML = infoArray[i];
        weatherInfoDivEl.appendChild(infoItem);
    }
    var fiveDayHeaderDivEl = document.createElement("div");
    fiveDayHeaderDivEl.setAttribute("class", "col-12 mt-20");
    fiveDayHeaderDivEl.innerHTML = "<h4 class='five-day-header'>Five-Day Forecast:</h4>"
    weatherDivEl.appendChild(fiveDayHeaderDivEl);

    for (var i = 0; i < dailyForecast.length; i++){
        var cardDivEl = document.createElement("div");
        cardDivEl.setAttribute("class", "card col-sm-12 col-lg-2 mb-2");
        weatherDivEl.appendChild(cardDivEl);

        var forecastDate = document.createElement("h4");
        forecastDate.setAttribute("class", "card-header card-head-back forecast-head px-auto");
        var newM = moment(dailyForecast[i].date, "YYYY-MM-DD").format('L');
        forecastDate.textContent = newM;
        cardDivEl.append(forecastDate);

        var forecastInfoDiv = document.createElement("div");
        forecastInfoDiv.setAttribute("class", "card-body");
        cardDivEl.appendChild(forecastInfoDiv);

        var day = dailyForecast[i].entry;
        var iconF = day.weather[0].icon;
        var forecastImg = document.createElement("img");
        forecastImg.setAttribute("class", "icon-image");
        forecastImg.setAttribute("src", "./assets/images/icons/" + iconF + ".png");
        forecastInfoDiv.append(forecastImg);

        var tempF = Math.round(day.main.temp);
        var windF = day.wind.speed;
        var humidF = day.main.humidity;
        var infoArrayForecast = ["Temp: " + tempF + "°F", "Wind: " + windF + " MPH", "Humidity: " + humidF + " %"];
        for (var j = 0; j < infoArrayForecast.length; j++) {
            var infoItemForecast = document.createElement("p");
            infoItemForecast.setAttribute("class", "card-text");
            infoItemForecast.innerHTML = infoArrayForecast[j];
            forecastInfoDiv.appendChild(infoItemForecast);
    }
};
};

//function that saves the city names to an array in local storage
var saveCity = function (city) {
var cityArray= JSON.parse(window.localStorage.getItem("cityArray")) || [];
var cityName = city;
if (!cityArray.includes(cityName)){
 cityArray.push(cityName);
}
localStorage.setItem("cityArray", JSON.stringify(cityArray));
};

//the function that takes the array out of local storage and calls on the inputCity function to render the city buttons and weather
var loadCity = function () {
    cityDivEl.innerHTML = " ";
    var savedCities = JSON.parse(localStorage.getItem("cityArray")) || [];
    for (var i = 0; i < savedCities.length; i++) {
        inputCity(savedCities[i])
};
};
loadCity();

//click event that takes the name from the city button and feeds that name through the inputCity function
//had to use jQuery here to target each button
$("body").on("click",".city-btn", function(){
    console.log("click!");
    var buttonText = $(this).text();
    console.log(buttonText);
    inputCity(buttonText);
});
