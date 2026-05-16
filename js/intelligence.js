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

// Initialize the interactive chart
document.addEventListener('DOMContentLoaded', function() {
    var ctx = document.getElementById('alertsChart');
    if (!ctx) return;
    
    // Anticipated vs Actual ER Load for the week
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'Actual ER Load (%)',
                data: [65, 70, 68, 85, 92, 75, 60],
                borderColor: '#ef4444',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                borderWidth: 3,
                pointBackgroundColor: '#ef4444',
                pointRadius: 4,
                pointHoverRadius: 6,
                fill: true,
                tension: 0.4
            }, {
                label: 'Anticipated Baseline (%)',
                data: [50, 55, 50, 60, 65, 55, 45],
                borderColor: '#10b981',
                borderWidth: 2,
                borderDash: [5, 5],
                pointBackgroundColor: '#10b981',
                pointRadius: 0,
                pointHoverRadius: 4,
                fill: false,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    titleFont: { family: 'Inter', size: 13, weight: 'bold' },
                    bodyFont: { family: 'Inter', size: 12 },
                    padding: 12,
                    cornerRadius: 8,
                    displayColors: true
                },
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        font: { family: 'Inter', size: 12 },
                        usePointStyle: true,
                        boxWidth: 8,
                        color: '#475569'
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    grid: {
                        color: 'rgba(148, 163, 184, 0.15)',
                        drawBorder: false
                    },
                    ticks: {
                        font: { family: 'Inter', size: 11 },
                        color: '#64748b',
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                },
                x: {
                    grid: {
                        display: false,
                        drawBorder: false
                    },
                    ticks: {
                        font: { family: 'Inter', size: 11 },
                        color: '#64748b'
                    }
                }
            }
        }
    });
});

// Fetch live data for AI Insights and Supply Chain
document.addEventListener('DOMContentLoaded', function() {
    fetchLiveIntelligenceData();
});

async function fetchLiveIntelligenceData() {
    // We will use Bangalore's approximate coordinates for AQI
    const lat = 12.9716;
    const lng = 77.5946;
    
    try {
        // 1. Fetch Air Quality Data (Open-Meteo)
        const aqiResponse = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=us_aqi`);
        const aqiData = await aqiResponse.json();
        const currentAqi = aqiData.current.us_aqi;
        
        let aqiStatus = "Good";
        let aqiSurge = 5;
        if (currentAqi > 150) { aqiStatus = "Unhealthy"; aqiSurge = 35; }
        else if (currentAqi > 100) { aqiStatus = "Unhealthy for Sensitive Groups"; aqiSurge = 20; }
        else if (currentAqi > 50) { aqiStatus = "Moderate"; aqiSurge = 10; }

        // Update AI Insight Panel
        const insightContent = document.getElementById('ai-insight-content');
        if (insightContent) {
            insightContent.innerHTML = `
                <h4 style="font-size: 1.125rem; font-weight: 700; color: var(--clr-text-primary); margin-bottom: 0.5rem;">Anticipated Load Surge (${aqiSurge}% Increase)</h4>
                <p style="color: var(--clr-text-secondary); font-size: 0.9375rem; line-height: 1.6;">
                    Live environmental APIs report a current AQI of <strong>${currentAqi} (${aqiStatus})</strong>. 
                    Predictive models indicate a <strong>${aqiSurge}% increase</strong> in emergency room admissions across regional facilities over the next 48 hours due to respiratory patterns and localized air quality drops.
                    <br><br>
                    <em>Action:</em> Pre-routing low-acuity cases to facilities with lower anticipated loads.
                </p>
            `;
        }

        // 2. Fetch Public Health Data (disease.sh for India)
        const covidResponse = await fetch('https://disease.sh/v3/covid-19/countries/India?strict=true');
        const covidData = await covidResponse.json();
        
        const activeCases = covidData.active || 0;
        const todayCases = covidData.todayCases || 0;
        
        // Calculate supply urgency based on active cases (formula for demo purposes using real data)
        let vaccineStatus = "Optimal";
        let vaccineColor = "var(--clr-success)";
        let testKitStatus = "Optimal";
        let testKitColor = "var(--clr-success)";
        
        if (todayCases > 5000) {
            vaccineStatus = "Depleting Quickly";
            vaccineColor = "var(--clr-warning)";
            testKitStatus = "Critical Shortage";
            testKitColor = "var(--clr-emergency)";
        } else if (todayCases > 1000) {
            testKitStatus = "Reorder Suggested";
            testKitColor = "var(--clr-warning)";
        }

        const supplyChainList = document.getElementById('supply-chain-list');
        if (supplyChainList) {
            supplyChainList.innerHTML = `
                <li class="alert-item">
                    <span class="alert-icon">📊</span>
                    <div class="alert-content">
                        <strong>Live Active Cases</strong>
                        <span style="color: var(--clr-primary);">${activeCases.toLocaleString()} (Nationwide)</span>
                    </div>
                </li>
                <li class="alert-item">
                    <span class="alert-icon">💉</span>
                    <div class="alert-content">
                        <strong>Vaccine Inventory</strong>
                        <span style="color: ${vaccineColor};">${vaccineStatus}</span>
                    </div>
                </li>
                <li class="alert-item">
                    <span class="alert-icon">🧪</span>
                    <div class="alert-content">
                        <strong>Test Kits</strong>
                        <span style="color: ${testKitColor};">${testKitStatus}</span>
                    </div>
                </li>
            `;
        }

    } catch (error) {
        console.error("Error fetching live intelligence data:", error);
        const insightContent = document.getElementById('ai-insight-content');
        if (insightContent) {
            insightContent.innerHTML = `<p style="color: var(--clr-emergency);">Error connecting to live health APIs. Please try again later.</p>`;
        }
    }
}
