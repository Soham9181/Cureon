var map, userPos, placesService, directionsService, directionsRenderer;
var hospitalMarkers = [];
var activeInfoWindow = null;
var selectedHospital = null;

function initMap() {
    // Default center (Bangalore) while we get user location
    var defaultCenter = { lat: 12.9716, lng: 77.5946 };

    map = new google.maps.Map(document.getElementById("google-map"), {
        zoom: 14,
        center: defaultCenter,
        styles: [
            { elementType: "geometry", stylers: [{ color: "#f5f5f5" }] },
            { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#616161" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#f5f5f5" }] },
            { featureType: "poi", elementType: "geometry", stylers: [{ color: "#eeeeee" }] },
            { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
            { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#e5e5e5" }] },
            { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
            { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#dadada" }] },
            { featureType: "water", elementType: "geometry", stylers: [{ color: "#c9c9c9" }] }
        ],
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false
    });

    placesService = new google.maps.places.PlacesService(map);
    directionsService = new google.maps.DirectionsService();
    directionsRenderer = new google.maps.DirectionsRenderer({
        map: map,
        suppressMarkers: true,
        polylineOptions: {
            strokeColor: "#2563eb",
            strokeWeight: 5,
            strokeOpacity: 0.85
        }
    });

    // Close InfoWindow when clicking on the map background
    map.addListener("click", function() {
        if (activeInfoWindow) {
            activeInfoWindow.close();
            activeInfoWindow = null;
        }
    });

    // Try to get user location
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function(position) {
                userPos = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                map.setCenter(userPos);
                map.setZoom(14);
                addUserMarker(userPos);
                searchNearbyHospitals(userPos);
            },
            function() {
                // Geolocation denied or timed out — use default
                userPos = defaultCenter;
                addUserMarker(userPos);
                searchNearbyHospitals(userPos);
            },
            { timeout: 5000 } // 5 seconds timeout
        );
    } else {
        userPos = defaultCenter;
        addUserMarker(userPos);
        searchNearbyHospitals(userPos);
    }
}

function addUserMarker(pos) {
    new google.maps.Marker({
        position: pos,
        map: map,
        title: "You are here",
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: "#2563eb",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 3
        },
        zIndex: 999
    });

    // Pulsing ring around user
    new google.maps.Circle({
        strokeColor: "#2563eb",
        strokeOpacity: 0.3,
        strokeWeight: 1,
        fillColor: "#2563eb",
        fillOpacity: 0.08,
        map: map,
        center: pos,
        radius: 200
    });
}

function searchNearbyHospitals(location) {
    var urlParams = new URLSearchParams(window.location.search);
    var target = urlParams.get('target');

    if (target) {
        var request = {
            query: target,
            location: location,
            radius: 20000
        };
        placesService.textSearch(request, function(results, status) {
            document.getElementById("loading-overlay").classList.add("hidden");
            if (status === google.maps.places.PlacesServiceStatus.OK && results.length > 0) {
                displayHospitals(results);
                setTimeout(function() { selectHospital(0); }, 500);
            } else {
                fallbackSearch(location);
            }
        });
    } else {
        fallbackSearch(location);
    }
}

function fallbackSearch(location) {
    var request = {
        location: location,
        radius: 5000,
        type: "hospital"
    };

    placesService.nearbySearch(request, function(results, status) {
        document.getElementById("loading-overlay").classList.add("hidden");

        if (status === google.maps.places.PlacesServiceStatus.OK && results.length > 0) {
            // Sort by rating descending
            results.sort(function(a, b) {
                return (b.rating || 0) - (a.rating || 0);
            });
            displayHospitals(results);
        } else {
            var listEl = document.getElementById("hospital-list");
            listEl.style.display = "block";
            listEl.innerHTML = '<div class="hospital-list__title">Nearby Hospitals</div>' +
                '<p style="padding:1rem;color:#94a3b8;font-size:0.85rem;text-align:center;">No hospitals found nearby.</p>';
        }
    });
}

function displayHospitals(hospitals) {
    var listEl = document.getElementById("hospital-list");
    listEl.style.display = "block";

    var html = '<div class="hospital-list__header">' +
        '<div class="hospital-list__title">🏥 Nearby Hospitals (' + hospitals.length + ')</div>' +
        '<button class="panel-close-btn" onclick="closeHospitalList()" title="Close list">✕</button>' +
    '</div>';

    hospitals.forEach(function(place, index) {
        var rating = place.rating ? place.rating.toFixed(1) : "N/A";
        var dist = getDistance(userPos, place.geometry.location);
        var isOpen = place.opening_hours ? place.opening_hours.open_now : null;
        var statusClass = isOpen === true ? "status--open" : (isOpen === false ? "status--closed" : "");
        var statusText = isOpen === true ? "Open" : (isOpen === false ? "Closed" : "");

        html += '<div class="hospital-list__item" data-index="' + index + '" onclick="selectHospital(' + index + ')">' +
            '<div class="hospital-list__icon">🏥</div>' +
            '<div class="hospital-list__info">' +
                '<div class="hospital-list__name">' + place.name + '</div>' +
                '<div class="hospital-list__meta">' +
                    '<span class="hospital-list__rating">★ ' + rating + '</span>' +
                    '<span class="hospital-list__distance">' + dist + '</span>' +
                    (statusText ? '<span class="hospital-list__status ' + statusClass + '">' + statusText + '</span>' : '') +
                '</div>' +
            '</div>' +
        '</div>';

        // Add map marker
        addHospitalMarker(place, index);
    });

    listEl.innerHTML = html;

    // Store globally
    window.hospitalResults = hospitals;
}

function addHospitalMarker(place, index) {
    var rating = place.rating || 0;
    var color;
    if (rating >= 4) color = "#10b981";
    else if (rating >= 3) color = "#f59e0b";
    else color = "#ef4444";

    var marker = new google.maps.Marker({
        position: place.geometry.location,
        map: map,
        title: place.name,
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 3
        }
    });

    var stars = renderStars(rating);
    var ratingText = rating ? rating.toFixed(1) : "N/A";
    var totalRatings = place.user_ratings_total || 0;

    var content =
        '<div style="font-family:Inter,sans-serif;padding:4px 0;min-width:180px;">' +
            '<strong style="font-size:14px;color:#1e293b;">' + place.name + '</strong><br>' +
            '<span style="font-size:13px;color:#f59e0b;">' + stars + '</span> ' +
            '<span style="font-size:12px;color:#64748b;">' + ratingText + ' (' + totalRatings + ' reviews)</span><br>' +
            (place.vicinity ? '<span style="font-size:11px;color:#94a3b8;">' + place.vicinity + '</span><br>' : '') +
            '<button onclick="selectHospital(' + index + ')" style="margin-top:6px;padding:5px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;">Get Directions</button>' +
        '</div>';

    var infoWindow = new google.maps.InfoWindow({ content: content });

    marker.addListener("click", function() {
        if (activeInfoWindow) activeInfoWindow.close();
        infoWindow.open(map, marker);
        activeInfoWindow = infoWindow;
    });

    infoWindow.addListener("closeclick", function() {
        activeInfoWindow = null;
    });

    hospitalMarkers.push({ marker: marker, infoWindow: infoWindow });
}

function selectHospital(index) {
    var place = window.hospitalResults[index];
    if (!place) return;

    selectedHospital = place;

    var items = document.querySelectorAll(".hospital-list__item");
    items.forEach(function(item) { item.classList.remove("active"); });
    var activeItem = document.querySelector('.hospital-list__item[data-index="' + index + '"]');
    if (activeItem) {
        activeItem.classList.add("active");
        activeItem.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    if (activeInfoWindow) activeInfoWindow.close();

    var markerObj = hospitalMarkers[index];
    if (markerObj) {
        markerObj.infoWindow.open(map, markerObj.marker);
        activeInfoWindow = markerObj.infoWindow;
    }

    updateRoutePanel(place);
}

function updateRoutePanel(place) {
    var panel = document.getElementById("route-panel");
    var content = document.getElementById("route-content");
    var rating = place.rating ? place.rating.toFixed(1) : "N/A";
    var stars = place.rating ? renderStars(place.rating) : "";
    var dist = getDistance(userPos, place.geometry.location);

    content.innerHTML =
        '<div class="route-details">' +
            '<div class="route-step">' +
                '<div class="route-icon">📍</div>' +
                '<div class="route-text">Your Location</div>' +
            '</div>' +
            '<div class="route-line"></div>' +
            '<div class="route-step">' +
                '<div class="route-icon">🏥</div>' +
                '<div>' +
                    '<div class="route-hospital-name">' + place.name + '</div>' +
                    '<div class="route-hospital-rating">' + stars + ' ' + rating + '</div>' +
                    (place.vicinity ? '<div class="route-hospital-addr">' + place.vicinity + '</div>' : '') +
                '</div>' +
            '</div>' +
        '</div>' +
        '<div class="route-eta" id="route-eta">' +
            '<div class="stat"><span class="highlight">' + dist + '</span> Away</div>' +
            '<div class="stat" id="route-time"><span class="highlight">—</span> Drive</div>' +
        '</div>' +
        '<button class="btn btn--primary btn--full" onclick="startNavigation()">Start Navigation</button>';

    panel.classList.remove("has-route");
}

function startNavigation() {
    if (!selectedHospital || !userPos) return;

    var request = {
        origin: userPos,
        destination: selectedHospital.geometry.location,
        travelMode: google.maps.TravelMode.DRIVING
    };

    directionsService.route(request, function(result, status) {
        if (status === google.maps.DirectionsStatus.OK) {
            directionsRenderer.setDirections(result);

            var leg = result.routes[0].legs[0];
            var panel = document.getElementById("route-panel");
            var content = document.getElementById("route-content");
            var place = selectedHospital;
            var rating = place.rating ? place.rating.toFixed(1) : "N/A";
            var stars = place.rating ? renderStars(place.rating) : "";

            content.innerHTML =
                '<div class="route-details">' +
                    '<div class="route-step">' +
                        '<div class="route-icon">📍</div>' +
                        '<div>' +
                            '<div style="font-weight:700;color:#1e293b;">Start</div>' +
                            '<div style="font-size:0.75rem;color:#94a3b8;">' + leg.start_address + '</div>' +
                        '</div>' +
                    '</div>' +
                    '<div class="route-line"></div>' +
                    '<div class="route-step">' +
                        '<div class="route-icon">🏥</div>' +
                        '<div>' +
                            '<div class="route-hospital-name">' + place.name + '</div>' +
                            '<div class="route-hospital-rating">' + stars + ' ' + rating + '</div>' +
                            '<div class="route-hospital-addr">' + leg.end_address + '</div>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="route-eta">' +
                    '<div class="stat"><span class="highlight">' + leg.distance.text + '</span> Total</div>' +
                    '<div class="stat"><span class="highlight">' + leg.duration.text + '</span> Drive</div>' +
                '</div>' +
                '<button class="btn btn--primary btn--full" onclick="openGoogleMapsNav()">Open in Google Maps</button>' +
                '<button class="cancel-nav-btn" onclick="cancelNavigation()">Cancel Route</button>';

            panel.classList.add("has-route");
        } else {
            alert("Could not calculate route: " + status);
        }
    });
}

function openGoogleMapsNav() {
    if (!selectedHospital) return;
    var dest = selectedHospital.geometry.location;
    var url = "https://www.google.com/maps/dir/?api=1" +
        "&origin=" + userPos.lat + "," + userPos.lng +
        "&destination=" + dest.lat() + "," + dest.lng() +
        "&travelmode=driving";
    window.open(url, "_blank");
}

function cancelNavigation() {
    directionsRenderer.setDirections({ routes: [] });
    var panel = document.getElementById("route-panel");
    panel.classList.remove("has-route");
    document.getElementById("route-content").innerHTML =
        '<p style="font-size:0.875rem;color:#94a3b8;text-align:center;padding:1rem 0;">Click a hospital marker or list item to see route details.</p>';
    selectedHospital = null;

    if (activeInfoWindow) {
        activeInfoWindow.close();
        activeInfoWindow = null;
    }

    var items = document.querySelectorAll(".hospital-list__item");
    items.forEach(function(item) { item.classList.remove("active"); });
}

function closeHospitalList() {
    var list = document.getElementById("hospital-list");
    list.classList.add("collapsed");
    document.getElementById("reopen-list-btn").classList.add("visible");
}

function reopenHospitalList() {
    var list = document.getElementById("hospital-list");
    list.classList.remove("collapsed");
    document.getElementById("reopen-list-btn").classList.remove("visible");
}

function closeRoutePanel() {
    var panel = document.getElementById("route-panel");
    panel.classList.add("hidden-panel");
    document.getElementById("reopen-panel-btn").classList.add("visible");

    if (activeInfoWindow) {
        activeInfoWindow.close();
        activeInfoWindow = null;
    }
}

function reopenRoutePanel() {
    var panel = document.getElementById("route-panel");
    panel.classList.remove("hidden-panel");
    document.getElementById("reopen-panel-btn").classList.remove("visible");
}

function renderStars(rating) {
    var full = Math.floor(rating);
    var half = (rating - full) >= 0.5 ? 1 : 0;
    var empty = 5 - full - half;
    var s = "";
    for (var i = 0; i < full; i++) s += "★";
    if (half) s += "½";
    for (var i = 0; i < empty; i++) s += "☆";
    return s;
}

function getDistance(pos1, pos2) {
    var lat2 = typeof pos2.lat === "function" ? pos2.lat() : pos2.lat;
    var lng2 = typeof pos2.lng === "function" ? pos2.lng() : pos2.lng;
    var R = 6371;
    var dLat = (lat2 - pos1.lat) * Math.PI / 180;
    var dLng = (lng2 - pos1.lng) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(pos1.lat * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    var d = R * c;
    if (d < 1) return (d * 1000).toFixed(0) + " m";
    return d.toFixed(1) + " km";
}
