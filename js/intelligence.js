var intelMap;
var intelPlacesService;
var intelUserPos;
var intelActiveInfoWindow = null;

function initIntelligenceMap() {
    var defaultCenter = { lat: 12.9716, lng: 77.5946 };
    
    intelMap = new google.maps.Map(document.getElementById("intelligence-map"), {
        zoom: 12,
        center: defaultCenter,
        styles: [
            { elementType: "geometry", stylers: [{ color: "#f8fafc" }] },
            { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#64748b" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#f8fafc" }] },
            { featureType: "poi", elementType: "geometry", stylers: [{ color: "#f1f5f9" }] },
            { featureType: "poi.medical", elementType: "geometry", stylers: [{ color: "#e2e8f0" }] },
            { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
            { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#cbd5e1" }] },
            { featureType: "water", elementType: "geometry", stylers: [{ color: "#e0f2fe" }] }
        ],
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false
    });

    intelPlacesService = new google.maps.places.PlacesService(intelMap);

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function(position) {
                intelUserPos = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                intelMap.setCenter(intelUserPos);
                fetchIntelligenceData(intelUserPos);
            },
            function() {
                intelUserPos = defaultCenter;
                fetchIntelligenceData(intelUserPos);
            },
            { timeout: 5000 }
        );
    } else {
        intelUserPos = defaultCenter;
        fetchIntelligenceData(intelUserPos);
    }
}

function fetchIntelligenceData(location) {
    var request = {
        location: location,
        radius: 15000,
        type: "hospital"
    };

    intelPlacesService.nearbySearch(request, function(results, status) {
        var overlay = document.getElementById("intel-loading-overlay");
        if(overlay) overlay.style.display = "none";

        if (status === google.maps.places.PlacesServiceStatus.OK && results.length > 0) {
            displayIntelligenceMarkers(results);
        } else {
            console.warn("No hospitals found for intelligence map.");
        }
    });
}

function displayIntelligenceMarkers(hospitals) {
    hospitals.forEach(function(place) {
        // Generating mock capacity data for intelligence visualization
        // In a real scenario, this would come from Cureon's backend API
        var loadPercentage = Math.floor(Math.random() * 70) + 30; 
        var color = "#10b981"; // Success/Normal
        var statusText = "Normal Capacity";
        
        if (loadPercentage > 85) {
            color = "#ef4444"; // Critical
            statusText = "Critical ER Load";
        } else if (loadPercentage > 65) {
            color = "#f59e0b"; // Warning
            statusText = "High Capacity";
        }

        var marker = new google.maps.Marker({
            position: place.geometry.location,
            map: intelMap,
            title: place.name,
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: loadPercentage > 85 ? 12 : 9,
                fillColor: color,
                fillOpacity: 0.9,
                strokeColor: "#ffffff",
                strokeWeight: 2
            }
        });

        // Add a "hotspot" radius for high load hospitals
        if (loadPercentage > 65) {
            new google.maps.Circle({
                strokeColor: color,
                strokeOpacity: 0.3,
                strokeWeight: 1,
                fillColor: color,
                fillOpacity: 0.1,
                map: intelMap,
                center: place.geometry.location,
                radius: loadPercentage > 85 ? 800 : 400
            });
        }

        var content = 
            '<div style="font-family:Inter,sans-serif;padding:6px;min-width:180px;">' +
                '<strong style="font-size:13px;color:#1e293b;">' + place.name + '</strong><br>' +
                '<div style="margin-top:6px;font-size:12px;font-weight:700;color:' + color + ';">' + statusText + '</div>' +
                '<div style="margin-top:6px;height:6px;background:#e2e8f0;border-radius:3px;overflow:hidden;">' +
                    '<div style="height:100%;background:' + color + ';width:' + loadPercentage + '%; transition: width 1s ease;"></div>' +
                '</div>' +
                '<div style="margin-top:4px;font-size:10px;color:#64748b;">Live Load: ' + loadPercentage + '%</div>' +
            '</div>';

        var infoWindow = new google.maps.InfoWindow({ content: content });

        // Hover interactivity
        marker.addListener("mouseover", function() {
            if (intelActiveInfoWindow) intelActiveInfoWindow.close();
            infoWindow.open(intelMap, marker);
            intelActiveInfoWindow = infoWindow;
        });
        
        // Optional: click also opens it and keeps it open
        marker.addListener("click", function() {
            if (intelActiveInfoWindow) intelActiveInfoWindow.close();
            infoWindow.open(intelMap, marker);
            intelActiveInfoWindow = infoWindow;
        });
    });
}
