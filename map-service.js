/**
 * Universal Map Service.
 * Automatically handles Leaflet or Google Maps based on credentials and library availability.
 */

class SmartBusMapService {
  constructor() {
    this.mapType = "leaflet"; // 'leaflet' or 'google'
    this.map = null;
    this.busMarkers = {}; // busId -> marker object
    this.stopMarkers = [];
    this.routePolylines = {}; // routeId -> polyline object
    this.googleMapsApiKey = "";
  }

  /**
   * Initializes the map in the given element.
   * Checks if Google Maps Key exists and initializes appropriately.
   */
  async initMap(containerId, centerLat = 9.9252, centerLng = 78.1198, zoom = 13) {
    this.googleMapsApiKey = localStorage.getItem("SMART_BUS_GMAPS_KEY") || "";
    
    // Reset state
    this.busMarkers = {};
    this.stopMarkers = [];
    this.routePolylines = {};

    // Clear previous HTML if any
    const container = document.getElementById(containerId);
    if (container) container.innerHTML = "";

    if (this.googleMapsApiKey) {
      try {
        await this.loadGoogleMapsScript();
        this.mapType = "google";
        this.initGoogleMap(containerId, centerLat, centerLng, zoom);
        console.log("Initialized Google Map successfully.");
        return;
      } catch (err) {
        console.warn("Failed to load Google Maps. Falling back to Leaflet.", err);
      }
    }

    // Default Fallback to Leaflet
    this.mapType = "leaflet";
    this.initLeafletMap(containerId, centerLat, centerLng, zoom);
    console.log("Initialized Leaflet Map successfully.");
  }

  // --- LEAFLET MAP IMPLEMENTATION ---
  initLeafletMap(containerId, centerLat, centerLng, zoom) {
    if (typeof L === "undefined") {
      console.error("Leaflet library is not loaded. Cannot initialize map.");
      return;
    }

    this.map = L.map(containerId, {
      zoomControl: false,
      attributionControl: false
    }).setView([centerLat, centerLng], zoom);

    // Zoom controls on top right
    L.control.zoom({ position: "topright" }).addTo(this.map);

    // Add CartoDB Dark Matter tile layer for an extremely premium glassmorphism dark theme
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 19,
      subdomains: "abcd"
    }).addTo(this.map);
  }

  // --- GOOGLE MAPS IMPLEMENTATION ---
  initGoogleMap(containerId, centerLat, centerLng, zoom) {
    if (typeof google === "undefined" || !google.maps) {
      throw new Error("Google Maps script not fully loaded.");
    }

    // Custom dark theme styling for Google Maps
    const darkStyle = [
      { elementType: "geometry", stylers: [{ color: "#0f172a" }] },
      { elementType: "labels.text.stroke", stylers: [{ color: "#0f172a" }] },
      { elementType: "labels.text.fill", stylers: [{ color: "#64748b" }] },
      { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
      { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
      { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#1e293b" }] },
      { featureType: "poi.park", elementType: "labels.text.fill", stylers: [{ color: "#475569" }] },
      { featureType: "road", elementType: "geometry", stylers: [{ color: "#1e293b" }] },
      { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#0f172a" }] },
      { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#64748b" }] },
      { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#334155" }] },
      { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#0f172a" }] },
      { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#cbd5e1" }] },
      { featureType: "transit", elementType: "geometry", stylers: [{ color: "#1e293b" }] },
      { featureType: "transit.station", elementType: "labels.text.fill", stylers: [{ color: "#cbd5e1" }] },
      { featureType: "water", elementType: "geometry", stylers: [{ color: "#020617" }] },
      { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#334155" }] },
      { featureType: "water", elementType: "labels.text.stroke", stylers: [{ color: "#020617" }] }
    ];

    const mapOptions = {
      center: { lat: centerLat, lng: centerLng },
      zoom: zoom,
      styles: darkStyle,
      disableDefaultUI: true,
      zoomControl: true,
      zoomControlOptions: {
        position: google.maps.ControlPosition.RIGHT_TOP
      }
    };

    this.map = new google.maps.Map(document.getElementById(containerId), mapOptions);
  }

  loadGoogleMapsScript() {
    return new Promise((resolve, reject) => {
      if (typeof google !== "undefined" && google.maps) {
        resolve();
        return;
      }
      const existingScript = document.getElementById("google-maps-api-script");
      if (existingScript) {
        existingScript.remove();
      }

      const script = document.createElement("script");
      script.id = "google-maps-api-script";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${this.googleMapsApiKey}&callback=initGoogleMapsCallback`;
      script.async = true;
      script.defer = true;

      window.initGoogleMapsCallback = () => {
        resolve();
      };

      script.onerror = () => reject(new Error("Failed to load Google Maps script."));
      document.head.appendChild(script);
    });
  }

  // --- DRAW ROUTE PATHS ---
  drawRoutePath(routeId, pathCoordinates, color) {
    if (!this.map) return;

    if (this.mapType === "leaflet") {
      // Clear previous line if it exists
      if (this.routePolylines[routeId]) {
        this.map.removeLayer(this.routePolylines[routeId]);
      }

      const latLngs = pathCoordinates.map(pt => [pt.lat, pt.lng]);
      const polyline = L.polyline(latLngs, {
        color: color,
        weight: 5,
        opacity: 0.7,
        lineCap: "round",
        lineJoin: "round"
      }).addTo(this.map);
      
      this.routePolylines[routeId] = polyline;
    } else if (this.mapType === "google") {
      if (this.routePolylines[routeId]) {
        this.routePolylines[routeId].setMap(null);
      }

      const polyline = new google.maps.Polyline({
        path: pathCoordinates,
        geodesic: true,
        strokeColor: color,
        strokeOpacity: 0.8,
        strokeWeight: 5
      });
      polyline.setMap(this.map);
      this.routePolylines[routeId] = polyline;
    }
  }

  clearRoutePaths() {
    Object.keys(this.routePolylines).forEach(routeId => {
      if (this.mapType === "leaflet") {
        this.map.removeLayer(this.routePolylines[routeId]);
      } else if (this.mapType === "google") {
        this.routePolylines[routeId].setMap(null);
      }
    });
    this.routePolylines = {};
  }

  // --- BUS MARKERS ---
  updateBusMarkers(buses, routesData) {
    if (!this.map) return;

    // Build active bus IDs list
    const activeBusIds = buses.map(b => b.id);

    // Remove markers for deleted buses
    Object.keys(this.busMarkers).forEach(busId => {
      if (!activeBusIds.includes(busId)) {
        if (this.mapType === "leaflet") {
          this.map.removeLayer(this.busMarkers[busId]);
        } else if (this.mapType === "google") {
          this.busMarkers[busId].setMap(null);
        }
        delete this.busMarkers[busId];
      }
    });

    // Add or update markers
    buses.forEach(bus => {
      const route = routesData.find(r => r.id === bus.routeId);
      const color = route ? route.color : "#3b82f6";
      const routeNumber = bus.routeNumber;
      
      // Determine position
      let coordinate;
      if (route && route.path && route.path[bus.currentCoordinateIndex]) {
        coordinate = route.path[bus.currentCoordinateIndex];
      } else {
        // Fallback or admin added bus coordinates
        coordinate = bus.customCoordinate || { lat: 9.9252, lng: 78.1198 };
      }

      const tooltipContent = `
        <div class="map-tooltip">
          <div class="tooltip-header" style="border-bottom: 2px solid ${color}">
            <strong>Bus #${bus.routeNumber}</strong>
            <span class="status-pill status-${bus.status.toLowerCase()}">${bus.status}</span>
          </div>
          <div class="tooltip-body">
            <div>Driver: ${bus.driverName}</div>
            <div>Occupancy: ${bus.currentLoad}/${bus.capacity} (${Math.round((bus.currentLoad/bus.capacity)*100)}%)</div>
            <div>Speed: ${bus.speed} km/h</div>
            ${bus.delay > 0 ? `<div class="delay-text">Delay: ${bus.delay} mins</div>` : ''}
          </div>
        </div>
      `;

      if (this.mapType === "leaflet") {
        const markerHtml = `
          <div class="custom-bus-marker" style="background-color: ${color};">
            <div class="marker-pulse" style="border-color: ${color};"></div>
            <span class="marker-number">${routeNumber}</span>
          </div>
        `;
        const busIcon = L.divIcon({
          html: markerHtml,
          className: "leaflet-bus-icon-wrapper",
          iconSize: [40, 40],
          iconAnchor: [20, 20]
        });

        if (this.busMarkers[bus.id]) {
          // Update position
          this.busMarkers[bus.id].setLatLng([coordinate.lat, coordinate.lng]);
          this.busMarkers[bus.id].getPopup().setContent(tooltipContent);
        } else {
          // Create marker
          const marker = L.marker([coordinate.lat, coordinate.lng], { icon: busIcon })
            .addTo(this.map)
            .bindPopup(tooltipContent, { closeButton: false, offset: [0, -10] });
          this.busMarkers[bus.id] = marker;
        }
      } else if (this.mapType === "google") {
        // Create custom element for Google Map if possible, otherwise use standard marker
        if (this.busMarkers[bus.id]) {
          this.busMarkers[bus.id].setPosition({ lat: coordinate.lat, lng: coordinate.lng });
          // Update info window content
          this.busMarkers[bus.id].infoWindow.setContent(tooltipContent);
        } else {
          // Add marker
          const marker = new google.maps.Marker({
            position: { lat: coordinate.lat, lng: coordinate.lng },
            map: this.map,
            title: `Bus ${routeNumber}`,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 14,
              fillColor: color,
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2
            }
          });

          const infoWindow = new google.maps.InfoWindow({
            content: tooltipContent
          });

          marker.addListener("click", () => {
            infoWindow.open(this.map, marker);
          });

          marker.infoWindow = infoWindow;
          this.busMarkers[bus.id] = marker;
        }
      }
    });
  }

  // --- STOP MARKERS ---
  addStopMarkers(stops, color) {
    this.clearStopMarkers();
    if (!this.map) return;

    stops.forEach(stop => {
      if (this.mapType === "leaflet") {
        const stopHtml = `
          <div class="custom-stop-marker" style="border-color: ${color};">
            <div class="stop-dot" style="background-color: ${color};"></div>
          </div>
        `;
        const stopIcon = L.divIcon({
          html: stopHtml,
          className: "leaflet-stop-icon-wrapper",
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        });

        const marker = L.marker([stop.lat, stop.lng], { icon: stopIcon })
          .addTo(this.map)
          .bindPopup(`<strong>Stop: ${stop.name}</strong>`, { closeButton: false, offset: [0, -5] });
        
        this.stopMarkers.push(marker);
      } else if (this.mapType === "google") {
        const marker = new google.maps.Marker({
          position: { lat: stop.lat, lng: stop.lng },
          map: this.map,
          title: stop.name,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 6,
            fillColor: "#0f172a",
            fillOpacity: 0.9,
            strokeColor: color,
            strokeWeight: 2
          }
        });

        const infoWindow = new google.maps.InfoWindow({
          content: `<strong>Stop: ${stop.name}</strong>`
        });

        marker.addListener("click", () => {
          infoWindow.open(this.map, marker);
        });

        this.stopMarkers.push(marker);
      }
    });
  }

  clearStopMarkers() {
    this.stopMarkers.forEach(marker => {
      if (this.mapType === "leaflet") {
        this.map.removeLayer(marker);
      } else if (this.mapType === "google") {
        marker.setMap(null);
      }
    });
    this.stopMarkers = [];
  }

  // --- CAMERA CONTROLS ---
  focusOnBus(busId, zoom = 14) {
    const marker = this.busMarkers[busId];
    if (!marker) return;

    if (this.mapType === "leaflet") {
      const latLng = marker.getLatLng();
      this.map.setView(latLng, zoom, { animate: true });
      marker.openPopup();
    } else if (this.mapType === "google") {
      const pos = marker.getPosition();
      this.map.setCenter(pos);
      this.map.setZoom(zoom);
      marker.infoWindow.open(this.map, marker);
    }
  }

  focusOnRoute(routeId) {
    const polyline = this.routePolylines[routeId];
    if (!polyline) return;

    if (this.mapType === "leaflet") {
      const bounds = polyline.getBounds();
      this.map.fitBounds(bounds, { padding: [50, 50] });
    } else if (this.mapType === "google") {
      const bounds = new google.maps.LatLngBounds();
      polyline.getPath().forEach(path => {
        bounds.extend(path);
      });
      this.map.fitBounds(bounds);
    }
  }
}

// Global instance
const mapService = new SmartBusMapService();
window.mapService = mapService;
