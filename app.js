/**
 * Core Application Logic, Event Listeners, Routing, and UI State Management.
 */

class SmartBusApp {
  constructor() {
    this.currentView = "dashboard";
    this.selectedRouteId = null;
    this.selectedBusId = null;
    this.busFilter = "all";
    this.favorites = [];
    this.activeEtaInterval = null;

    // DOM Elements
    this.views = {};
    this.navLinks = [];
    
    document.addEventListener("DOMContentLoaded", () => this.init());
  }

  init() {
    this.cacheDomElements();
    this.loadFavorites();
    this.setupTheme();
    this.setupNavigation();
    this.setupAuth();
    this.setupDashboard();
    this.setupTrackingView();
    this.setupRoutesView();
    this.setupAdminView();
    this.setupHelpView();
    this.setupNotifications();

    // Start Live Clock
    this.startClock();

    // Initialize Map and Simulator
    this.initializeMapAndSimulator();

    // Initialize UI icons (Lucide)
    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  cacheDomElements() {
    this.views = {
      dashboard: document.getElementById("view-dashboard"),
      tracking: document.getElementById("view-tracking"),
      routes: document.getElementById("view-routes"),
      auth: document.getElementById("view-auth"),
      admin: document.getElementById("view-admin"),
      help: document.getElementById("view-help")
    };

    this.navLinks = document.querySelectorAll(".nav-link");
    this.sidebar = document.getElementById("sidebar");
    this.sidebarToggleBtn = document.getElementById("sidebar-toggle-btn");
    this.mobileMenuToggle = document.getElementById("mobile-menu-toggle");
  }

  setupTheme() {
    const savedTheme = localStorage.getItem("SMART_BUS_THEME") || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);
    this.updateThemeUI(savedTheme);

    const themeToggleBtn = document.getElementById("theme-toggle");
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener("click", () => {
        const currentTheme = document.documentElement.getAttribute("data-theme");
        const newTheme = currentTheme === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", newTheme);
        localStorage.setItem("SMART_BUS_THEME", newTheme);
        this.updateThemeUI(newTheme);
      });
    }
  }

  updateThemeUI(theme) {
    const themeLabel = document.querySelector(".toggle-label");
    if (themeLabel) {
      themeLabel.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
    }
  }

  // --- NAVIGATION & ROUTING ---
  setupNavigation() {
    // Sidebar Navigation Click Links
    this.navLinks.forEach(link => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const target = link.getAttribute("data-target");
        this.switchView(target);
        
        // Auto-close sidebar on mobile
        if (window.innerWidth <= 1024) {
          this.sidebar.classList.remove("mobile-open");
        }
      });
    });

    // Profile Dropdown Links View Navigation
    document.querySelectorAll(".profile-link").forEach(link => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const target = link.getAttribute("data-target");
        this.switchView(target);
        document.getElementById("profile-menu").classList.add("hidden");
      });
    });

    // Sidebar Collapsible
    if (this.sidebarToggleBtn) {
      this.sidebarToggleBtn.addEventListener("click", () => {
        const layout = document.querySelector(".app-layout");
        layout.classList.toggle("sidebar-collapsed");
      });
    }

    // Mobile Hamburger Menu
    if (this.mobileMenuToggle) {
      this.mobileMenuToggle.addEventListener("click", () => {
        this.sidebar.classList.toggle("mobile-open");
      });
    }

    // Close dropdowns if click outside
    document.addEventListener("click", (e) => {
      // Profile menu
      const profileBtn = document.getElementById("profile-pill-btn");
      const profileMenu = document.getElementById("profile-menu");
      if (profileBtn && profileMenu && !profileBtn.contains(e.target) && !profileMenu.contains(e.target)) {
        profileMenu.classList.add("hidden");
      }

      // Notif menu
      const notifBtn = document.getElementById("notif-bell-btn");
      const notifDropdown = document.getElementById("notif-dropdown");
      if (notifBtn && notifDropdown && !notifBtn.contains(e.target) && !notifDropdown.contains(e.target)) {
        notifDropdown.classList.add("hidden");
      }
    });

    // Top Header Buttons dropdown toggles
    const profileBtn = document.getElementById("profile-pill-btn");
    if (profileBtn) {
      profileBtn.addEventListener("click", () => {
        document.getElementById("profile-menu").classList.toggle("hidden");
      });
    }

    const notifBtn = document.getElementById("notif-bell-btn");
    if (notifBtn) {
      notifBtn.addEventListener("click", () => {
        document.getElementById("notif-dropdown").classList.toggle("hidden");
        // Hide badge when checking notifications
        document.getElementById("notif-count").classList.add("hidden");
      });
    }
  }

  switchView(viewName) {
    if (!this.views[viewName]) return;

    // Toggle active classes
    Object.keys(this.views).forEach(key => {
      this.views[key].classList.remove("active");
    });
    this.views[viewName].classList.add("active");

    this.navLinks.forEach(link => {
      link.classList.remove("active");
      if (link.getAttribute("data-target") === viewName) {
        link.classList.add("active");
      }
    });

    this.currentView = viewName;

    // Leaflet map resizing helper (mandatory to prevent gray grid loading bugs in Leaflet when inside hidden tabs)
    if (viewName === "tracking" && window.mapService) {
      setTimeout(() => {
        if (window.mapService.map && window.mapService.mapType === "leaflet") {
          window.mapService.map.invalidateSize();
          this.fitAllRoutesOnMap();
        }
      }, 350);
    }
    
    // Refresh admin tables
    if (viewName === "admin") {
      this.renderAdminBusTable();
    }
  }

  startClock() {
    const updateClock = () => {
      const clockEl = document.getElementById("live-time");
      if (clockEl) {
        const now = new Date();
        clockEl.textContent = now.toLocaleTimeString();
      }
    };
    updateClock();
    setInterval(updateClock, 1000);
  }

  // --- INITIALIZATION ---
  initializeMapAndSimulator() {
    // Start Simulation Engine
    simulator.start();

    // Load Live Map
    setTimeout(async () => {
      await mapService.initMap("live-map");
      this.subscribeToBuses();
      this.fitAllRoutesOnMap();
    }, 500);
  }

  fitAllRoutesOnMap() {
    if (!mapService.map) return;
    
    // Draw all routes paths on map
    const routes = dbService.getRoutes();
    routes.forEach(route => {
      mapService.drawRoutePath(route.id, route.path, route.color);
    });

    // Zoom fit center coordinates
    if (routes.length > 0 && routes[0].path && routes[0].path.length > 0) {
      const firstStop = routes[0].path[0];
      if (mapService.mapType === "leaflet") {
        mapService.map.setView([firstStop.lat, firstStop.lng], 13);
      } else if (mapService.mapType === "google") {
        mapService.map.setCenter({ lat: firstStop.lat, lng: firstStop.lng });
        mapService.map.setZoom(13);
      }
    }
  }

  subscribeToBuses() {
    // Listen for database changes (updated by simulator)
    dbService.onBusesChange(buses => {
      const routes = dbService.getRoutes();
      
      // Update markers on the map
      mapService.updateBusMarkers(buses, routes);

      // Refresh corresponding UI components
      this.updateSystemStatistics(buses);
      this.renderCrowdOccupancy(buses, routes);

      if (this.currentView === "tracking") {
        this.renderTrackingBusesList(buses);
      }

      if (this.currentView === "routes" && this.selectedRouteId) {
        this.renderStopsTimeline(this.selectedRouteId);
      }

      if (this.currentView === "admin") {
        this.renderAdminBusTable();
      }
      
      this.updateQuickEtaPredictorOutput(buses);
    });
  }

  // --- SYSTEM STATS & NOTIFICATIONS ---
  updateSystemStatistics(buses) {
    // Total Passengers
    const totalPassengers = buses.reduce((acc, b) => acc + b.currentLoad, 0);
    const passengersEl = document.getElementById("stat-passengers");
    if (passengersEl) passengersEl.textContent = totalPassengers;

    // Active count (moving or delayed)
    const activeCount = buses.filter(b => b.status === "Moving" || b.status === "Delayed" || b.status === "Emergency").length;
    const activeEl = document.getElementById("stat-active-buses");
    if (activeEl) activeEl.textContent = activeCount;

    // Alerts count (Emergency or delays over 5 mins)
    const alertCount = buses.filter(b => b.status === "Emergency" || b.delay > 3).length;
    const alertsEl = document.getElementById("stat-alerts");
    if (alertsEl) alertsEl.textContent = alertCount;

    // On-Time rate
    const delayedCount = buses.filter(b => b.status === "Delayed").length;
    const rate = activeCount > 0 ? Math.round(((activeCount - delayedCount) / activeCount) * 100) : 100;
    const rateEl = document.getElementById("stat-ontime-rate");
    if (rateEl) rateEl.textContent = `${rate}%`;
  }

  setupNotifications() {
    dbService.onNotificationsChange(notifs => {
      const listContainer = document.getElementById("notification-list-container");
      const badge = document.getElementById("notif-count");
      
      if (!listContainer) return;

      if (notifs.length === 0) {
        listContainer.innerHTML = '<div class="notif-empty-state">No new alerts</div>';
        if (badge) badge.classList.add("hidden");
        return;
      }

      // Update badge
      if (badge) {
        badge.textContent = notifs.length > 99 ? "99+" : notifs.length;
        badge.classList.remove("hidden");
      }

      listContainer.innerHTML = "";
      notifs.forEach(n => {
        const item = document.createElement("div");
        item.className = `notif-item notif-${n.type || 'info'}`;
        item.innerHTML = `
          <div class="notif-item-title">
            <span>${n.title}</span>
            <span class="notif-item-time">${n.time}</span>
          </div>
          <div>${n.text}</div>
        `;
        listContainer.appendChild(item);
      });
    });

    const clearBtn = document.getElementById("clear-notifs-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        localStorage.setItem("SMART_BUS_NOTIFS", JSON.stringify([]));
        dbService.triggerNotifUpdate();
      });
    }
  }

  // --- HOME / DASHBOARD VIEW ---
  setupDashboard() {
    const routes = dbService.getRoutes();
    
    // Quick ETA selector population
    const routeSelect = document.getElementById("eta-select-route");
    const stopSelect = document.getElementById("eta-select-stop");

    if (routeSelect) {
      routeSelect.innerHTML = '<option value="">Choose a route...</option>';
      routes.forEach(r => {
        routeSelect.innerHTML += `<option value="${r.id}">Route ${r.number} (${r.name})</option>`;
      });

      routeSelect.addEventListener("change", (e) => {
        const routeId = e.target.value;
        if (!routeId) {
          stopSelect.innerHTML = '<option value="">Select route first...</option>';
          stopSelect.disabled = true;
          document.getElementById("quick-eta-output").classList.add("hidden");
          return;
        }

        const selectedRoute = routes.find(r => r.id === routeId);
        stopSelect.innerHTML = '<option value="">Choose a stop...</option>';
        selectedRoute.stops.forEach(s => {
          stopSelect.innerHTML += `<option value="${s.id}">${s.name}</option>`;
        });
        stopSelect.disabled = false;
        
        // Hide ETA box until stop selected
        document.getElementById("quick-eta-output").classList.add("hidden");
      });
    }

    if (stopSelect) {
      stopSelect.addEventListener("change", () => {
        this.updateQuickEtaPredictorOutput(dbService.getBuses());
      });
    }
  }

  updateQuickEtaPredictorOutput(buses) {
    const routeSelect = document.getElementById("eta-select-route");
    const stopSelect = document.getElementById("eta-select-stop");
    const outputCard = document.getElementById("quick-eta-output");

    if (!routeSelect || !stopSelect || !outputCard) return;

    const routeId = routeSelect.value;
    const stopId = stopSelect.value;

    if (!routeId || !stopId) {
      outputCard.classList.add("hidden");
      return;
    }

    // Find the bus assigned to this route
    const routeBuses = buses.filter(b => b.routeId === routeId);
    if (routeBuses.length === 0) {
      outputCard.classList.remove("hidden");
      document.getElementById("quick-eta-minutes").textContent = "-- mins";
      document.getElementById("quick-eta-bus").textContent = "No active buses on this route.";
      return;
    }

    // Get closest bus or first active
    const activeBus = routeBuses.find(b => b.status !== "Scheduled") || routeBuses[0];
    
    // AI Predict ETA
    const etaText = simulator.predictETA(activeBus, stopId);

    outputCard.classList.remove("hidden");
    document.getElementById("quick-eta-minutes").textContent = etaText;
    document.getElementById("quick-eta-bus").textContent = `Bus #${activeBus.routeNumber} (${activeBus.driverName}) • Speed: ${activeBus.speed} km/h`;
  }

  renderCrowdOccupancy(buses, routes) {
    const listEl = document.getElementById("dash-crowd-levels");
    if (!listEl) return;

    listEl.innerHTML = "";
    buses.forEach(bus => {
      const route = routes.find(r => r.id === bus.routeId);
      const routeNumber = bus.routeNumber;
      const loadPercent = Math.round((bus.currentLoad / bus.capacity) * 100);

      // Determine progress bar style
      let barClass = "progress-success";
      if (loadPercent > 80) {
        barClass = "progress-danger";
      } else if (loadPercent > 50) {
        barClass = "progress-warning";
      }

      const row = document.createElement("div");
      row.className = "crowd-row";
      row.innerHTML = `
        <div class="crowd-info">
          <span class="crowd-route-label" style="color: ${route ? route.color : 'white'}">Route ${routeNumber} (Bus #${bus.id.split('-')[1]})</span>
          <span class="crowd-load-text">${bus.currentLoad}/${bus.capacity} seats occupied (${loadPercent}%)</span>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill ${barClass}" style="width: ${loadPercent}%"></div>
        </div>
      `;
      listEl.appendChild(row);
    });
  }

  // --- FAVORITE ROUTES STORAGE ---
  loadFavorites() {
    const favsStr = localStorage.getItem("SMART_BUS_FAVORITES");
    this.favorites = favsStr ? JSON.parse(favsStr) : [];
    this.renderFavoritesDashboard();
  }

  toggleFavorite(routeId) {
    const index = this.favorites.indexOf(routeId);
    if (index >= 0) {
      this.favorites.splice(index, 1);
      dbService.addNotification({
        type: "info",
        title: "Favorites Update",
        text: `Route removed from your pinned dashboard list.`
      });
    } else {
      this.favorites.push(routeId);
      dbService.addNotification({
        type: "success",
        title: "Favorites Update",
        text: `Route saved! Check your home dashboard for quick predictions.`
      });
    }
    localStorage.setItem("SMART_BUS_FAVORITES", JSON.stringify(this.favorites));
    this.renderFavoritesDashboard();
    
    // Re-render route cards and active timelines to show correct star states
    const routes = dbService.getRoutes();
    this.renderRoutesGrid(routes);
    if (this.selectedRouteId) {
      this.renderStopsTimeline(this.selectedRouteId);
    }
  }

  renderFavoritesDashboard() {
    const container = document.getElementById("fav-routes-container");
    if (!container) return;

    if (this.favorites.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>No favorite routes saved yet. Click the star icon next to any route to pin it here.</p>
        </div>
      `;
      return;
    }

    const routes = dbService.getRoutes();
    const buses = dbService.getBuses();
    
    container.innerHTML = "";
    this.favorites.forEach(routeId => {
      const route = routes.find(r => r.id === routeId);
      if (!route) return;

      const routeBuses = buses.filter(b => b.routeId === routeId);
      const activeBus = routeBuses.find(b => b.status !== "Scheduled") || routeBuses[0];
      
      let etaVal = "--";
      if (activeBus && route.stops && route.stops.length > 0) {
        // Predict ETA to destination (last stop)
        const destStop = route.stops[route.stops.length - 1];
        etaVal = simulator.predictETA(activeBus, destStop.id);
      }

      const card = document.createElement("div");
      card.className = "fav-card";
      card.innerHTML = `
        <div class="fav-route-badge" style="background-color: ${route.color}">${route.number}</div>
        <div class="fav-route-info">
          <div class="fav-route-name">${route.name}</div>
          <div class="fav-route-meta">${route.distance} • ${route.stops.length} stops</div>
        </div>
        <div class="fav-eta-badge">${etaVal}</div>
      `;
      
      card.addEventListener("click", () => {
        this.selectedRouteId = route.id;
        this.switchView("routes");
        this.renderStopsTimeline(route.id);
      });

      container.appendChild(card);
    });
  }

  // --- LIVE TRACKING VIEW ---
  setupTrackingView() {
    // Search input
    const searchInput = document.getElementById("bus-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        const query = e.target.value.toLowerCase();
        this.filterTrackingBuses(query);
      });
    }

    // Filter pill buttons
    const filterPills = document.querySelectorAll(".filter-pill");
    filterPills.forEach(pill => {
      pill.addEventListener("click", () => {
        filterPills.forEach(p => p.classList.remove("active"));
        pill.classList.add("active");
        
        this.busFilter = pill.getAttribute("data-filter");
        this.renderTrackingBusesList(dbService.getBuses());
      });
    });

    // Reset map boundaries
    const resetMapBtn = document.getElementById("reset-map-view-btn");
    if (resetMapBtn) {
      resetMapBtn.addEventListener("click", () => {
        this.fitAllRoutesOnMap();
      });
    }

    // Panic Emergency SOS button trigger
    const SOSBtn = document.getElementById("panic-button");
    if (SOSBtn) {
      SOSBtn.addEventListener("click", () => {
        if (!this.selectedBusId) {
          alert("Please select a bus from the active list to trigger a driver alert simulation.");
          return;
        }
        
        const buses = dbService.getBuses();
        const bus = buses.find(b => b.id === this.selectedBusId);
        
        if (bus.status === "Emergency") {
          // Resolve emergency
          simulator.resolveEmergency(this.selectedBusId);
          SOSBtn.classList.remove("btn-outline");
          SOSBtn.classList.add("btn-danger");
          SOSBtn.querySelector("span").textContent = "Trigger Driver SOS";
        } else {
          // Trigger Emergency
          simulator.triggerEmergency(this.selectedBusId);
          SOSBtn.classList.remove("btn-danger");
          SOSBtn.classList.add("btn-outline");
          SOSBtn.querySelector("span").textContent = "Clear Emergency Alert";
        }
      });
    }
  }

  filterTrackingBuses(query) {
    const listCards = document.querySelectorAll(".bus-list-card");
    listCards.forEach(card => {
      const routeNum = card.getAttribute("data-route").toLowerCase();
      const driver = card.getAttribute("data-driver").toLowerCase();
      const status = card.getAttribute("data-status").toLowerCase();

      const matches = routeNum.includes(query) || driver.includes(query) || status.includes(query);
      if (matches) {
        card.classList.remove("hidden");
      } else {
        card.classList.add("hidden");
      }
    });
  }

  renderTrackingBusesList(buses) {
    const listEl = document.getElementById("tracking-buses-list");
    if (!listEl) return;

    let filteredBuses = buses;
    if (this.busFilter !== "all") {
      filteredBuses = buses.filter(b => b.status.toLowerCase() === this.busFilter);
    }

    const routes = dbService.getRoutes();

    if (filteredBuses.length === 0) {
      listEl.innerHTML = '<div class="empty-state"><p>No active buses found matching filter.</p></div>';
      return;
    }

    // Save scroll position
    const scrollTop = listEl.scrollTop;

    listEl.innerHTML = "";
    filteredBuses.forEach(bus => {
      const route = routes.find(r => r.id === bus.routeId);
      const isSelected = bus.id === this.selectedBusId;

      const card = document.createElement("div");
      card.className = `bus-list-card ${isSelected ? 'selected' : ''}`;
      card.setAttribute("data-route", bus.routeNumber);
      card.setAttribute("data-driver", bus.driverName);
      card.setAttribute("data-status", bus.status);
      card.innerHTML = `
        <div class="bus-card-top">
          <div class="bus-card-route">
            <div class="bus-card-badge" style="background-color: ${route ? route.color : '#3b82f6'}">${bus.routeNumber}</div>
            <span class="bus-card-route-name">${route ? route.name.split(' - ')[1] : 'Unknown'}</span>
          </div>
          <span class="status-pill status-${bus.status.toLowerCase()}">${bus.status}</span>
        </div>
        <div class="bus-card-body">
          <div class="bus-card-body-item"><i data-lucide="user"></i><span>${bus.driverName}</span></div>
          <div class="bus-card-body-item"><i data-lucide="users"></i><span>Occ: ${bus.currentLoad}/${bus.capacity}</span></div>
          <div class="bus-card-body-item"><i data-lucide="activity"></i><span>${bus.speed} km/h</span></div>
          <div class="bus-card-body-item"><i data-lucide="clock"></i><span>Delay: ${bus.delay}m</span></div>
        </div>
      `;

      card.addEventListener("click", () => {
        // Toggle selected state
        document.querySelectorAll(".bus-list-card").forEach(c => c.classList.remove("selected"));
        card.classList.add("selected");
        this.selectedBusId = bus.id;

        // Focus map
        mapService.focusOnBus(bus.id, 14);

        // Update emergency button styling based on bus state
        const SOSBtn = document.getElementById("panic-button");
        if (SOSBtn) {
          if (bus.status === "Emergency") {
            SOSBtn.classList.remove("btn-danger");
            SOSBtn.classList.add("btn-outline");
            SOSBtn.querySelector("span").textContent = "Clear Emergency Alert";
          } else {
            SOSBtn.classList.remove("btn-outline");
            SOSBtn.classList.add("btn-danger");
            SOSBtn.querySelector("span").textContent = "Trigger Driver SOS";
          }
        }
      });

      listEl.appendChild(card);
    });

    // Reapply icons
    if (typeof lucide !== "undefined") {
      lucide.createIcons({ attrs: { class: 'lucide-sub-icon' } });
    }

    // Restore scroll position
    listEl.scrollTop = scrollTop;
  }

  // --- BUS ROUTES VIEW ---
  setupRoutesView() {
    const routes = dbService.getRoutes();
    this.renderRoutesGrid(routes);

    // Timeline favorite button trigger
    const favBtn = document.getElementById("timeline-fav-toggle");
    if (favBtn) {
      favBtn.addEventListener("click", () => {
        if (this.selectedRouteId) {
          this.toggleFavorite(this.selectedRouteId);
        }
      });
    }
  }

  renderRoutesGrid(routes) {
    const grid = document.getElementById("routes-cards-grid");
    if (!grid) return;

    grid.innerHTML = "";
    routes.forEach(route => {
      const isFav = this.favorites.includes(route.id);
      const isActive = route.id === this.selectedRouteId;

      const card = document.createElement("div");
      card.className = `route-card glassmorphism ${isActive ? 'active-card' : ''}`;
      card.innerHTML = `
        <div class="route-card-header">
          <div class="route-badge" style="background-color: ${route.color}">${route.number}</div>
          <button class="favorite-star-btn ${isFav ? 'active-star' : ''}" data-route-fav="${route.id}">
            <i data-lucide="star"></i>
          </button>
        </div>
        <h4 class="route-card-title">${route.name}</h4>
        <div class="route-card-footer">
          <div class="route-card-footer-item"><i data-lucide="map-pin"></i><span>${route.stops.length} Stops</span></div>
          <div class="route-card-footer-item"><i data-lucide="activity"></i><span>${route.distance}</span></div>
          <div class="route-card-footer-item"><i data-lucide="clock"></i><span>${route.duration}</span></div>
        </div>
      `;

      // Handle card select
      card.addEventListener("click", (e) => {
        // Prevent trigger route timelines if clicking the favorite star button directly
        if (e.target.closest(".favorite-star-btn")) return;
        
        document.querySelectorAll(".route-card").forEach(c => c.classList.remove("active-card"));
        card.classList.add("active-card");

        this.selectedRouteId = route.id;
        this.renderStopsTimeline(route.id);
        
        // Render stops path highlight on tracking map too
        mapService.clearStopMarkers();
        mapService.addStopMarkers(route.stops, route.color);
        mapService.focusOnRoute(route.id);
      });

      // Pinned star toggle listener
      const star = card.querySelector(".favorite-star-btn");
      star.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleFavorite(route.id);
      });

      grid.appendChild(card);
    });

    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  renderStopsTimeline(routeId) {
    const routes = dbService.getRoutes();
    const route = routes.find(r => r.id === routeId);
    if (!route) return;

    const placeholder = document.getElementById("timeline-placeholder");
    const content = document.getElementById("timeline-actual-content");
    
    if (placeholder) placeholder.classList.add("hidden");
    if (content) content.classList.remove("hidden");

    // Header updates
    const routeNumBadge = document.getElementById("timeline-route-num");
    routeNumBadge.style.backgroundColor = route.color;
    routeNumBadge.textContent = route.number;

    document.getElementById("timeline-route-name").textContent = route.name;
    document.getElementById("timeline-route-details").textContent = `${route.distance} • ${route.stops.length} stops • ${route.duration}`;

    // Star icon state
    const starBtn = document.getElementById("timeline-fav-toggle");
    if (starBtn) {
      if (this.favorites.includes(routeId)) {
        starBtn.classList.add("active-star");
      } else {
        starBtn.classList.remove("active-star");
      }
    }

    // Find active bus for route
    const buses = dbService.getBuses();
    const routeBuses = buses.filter(b => b.routeId === routeId);
    const activeBus = routeBuses.find(b => b.status !== "Scheduled") || routeBuses[0];

    // Traffic awareness display
    const trafficValEl = document.getElementById("timeline-traffic-status");
    const activeBusValEl = document.getElementById("timeline-active-bus-val");

    if (activeBus) {
      activeBusValEl.textContent = `Bus #${activeBus.id.split('-')[1]} (${activeBus.driverName})`;
      if (activeBus.status === "Delayed") {
        trafficValEl.textContent = `Delayed (+${activeBus.delay}m)`;
        trafficValEl.className = "status-indicator-value text-danger";
      } else {
        trafficValEl.textContent = "Normal Flow";
        trafficValEl.className = "status-indicator-value text-success";
      }
    } else {
      activeBusValEl.textContent = "Offline / Scheduled";
      trafficValEl.textContent = "--";
      trafficValEl.className = "status-indicator-value text-muted";
    }

    // Render stop timeline items
    const listEl = document.getElementById("stops-timeline-list");
    listEl.innerHTML = "";

    route.stops.forEach((stop, index) => {
      let isPassed = false;
      let isActive = false;

      if (activeBus) {
        const busCoordIndex = activeBus.currentCoordinateIndex;
        
        // Find nearest path index for stop
        let stopPathIndex = -1;
        let minDistance = Infinity;
        route.path.forEach((pt, idx) => {
          const dist = Math.pow(pt.lat - stop.lat, 2) + Math.pow(pt.lng - stop.lng, 2);
          if (dist < minDistance) {
            minDistance = dist;
            stopPathIndex = idx;
          }
        });

        // Determine if bus already passed the stop coordinate
        if (activeBus.direction === 1 && busCoordIndex > stopPathIndex) {
          isPassed = true;
        } else if (activeBus.direction === -1 && busCoordIndex < stopPathIndex) {
          isPassed = true;
        }

        // Active indicator (if nearest index matches current bus coordinates within 1 index radius)
        if (Math.abs(busCoordIndex - stopPathIndex) <= 1) {
          isActive = true;
        }
      }

      let etaMinutesText = "-- mins";
      if (activeBus) {
        etaMinutesText = isPassed ? "Passed" : simulator.predictETA(activeBus, stop.id);
      }

      const item = document.createElement("div");
      item.className = `timeline-stop-item ${isPassed ? 'stop-passed' : ''} ${isActive ? 'stop-active' : ''}`;
      
      // Circle timeline color dot styling based on route
      item.innerHTML = `
        <div class="timeline-dot" style="border-color: ${isActive ? route.color : 'var(--color-border)'}; background-color: ${isActive ? route.color : 'var(--color-bg-base)'}"></div>
        <div class="timeline-stop-info">
          <span class="stop-title-text">${stop.name}</span>
          <span class="stop-eta-prediction" style="color: ${isActive ? 'white' : (isPassed ? 'var(--color-text-muted)' : route.color)}; background-color: ${isActive ? route.color : 'var(--glass-bg-accent)'}">
            ${etaMinutesText}
          </span>
        </div>
      `;
      listEl.appendChild(item);
    });
  }

  // --- AUTHENTICATION (LOGIN & REGISTER) ---
  setupAuth() {
    const tabLoginBtn = document.getElementById("tab-login-btn");
    const tabSignupBtn = document.getElementById("tab-signup-btn");
    const loginForm = document.getElementById("login-form");
    const signupForm = document.getElementById("signup-form");

    // Tab switching
    if (tabLoginBtn && tabSignupBtn) {
      tabLoginBtn.addEventListener("click", () => {
        tabLoginBtn.classList.add("active");
        tabSignupBtn.classList.remove("active");
        loginForm.classList.remove("hidden");
        signupForm.classList.add("hidden");
      });

      tabSignupBtn.addEventListener("click", () => {
        tabSignupBtn.classList.add("active");
        tabLoginBtn.classList.remove("active");
        signupForm.classList.remove("hidden");
        loginForm.classList.add("hidden");
      });
    }



    // Submit login form
    if (loginForm) {
      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("login-email").value;
        const password = document.getElementById("login-password").value;
        const alertEl = document.getElementById("login-alert");

        alertEl.classList.add("hidden");

        try {
          const user = await dbService.login(email, password);
          this.onUserLoginSuccess(user);
        } catch (err) {
          alertEl.textContent = err.message;
          alertEl.classList.remove("hidden");
        }
      });
    }

    // Submit signup form
    if (signupForm) {
      signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("signup-name").value;
        const email = document.getElementById("signup-email").value;
        const password = document.getElementById("signup-password").value;
        const alertEl = document.getElementById("signup-alert");

        alertEl.classList.add("hidden");

        if (password.length < 6) {
          alertEl.textContent = "Password must be at least 6 characters long.";
          alertEl.classList.remove("hidden");
          return;
        }

        try {
          const user = await dbService.signup(name, email, password);
          this.onUserLoginSuccess(user);
        } catch (err) {
          alertEl.textContent = err.message;
          alertEl.classList.remove("hidden");
        }
      });
    }

    // Logout
    const logoutBtn = document.getElementById("menu-logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", (e) => {
        e.preventDefault();
        dbService.logout().then(() => {
          this.onUserLogoutSuccess();
        });
      });
    }

    // Check existing login state
    const currentUser = dbService.getCurrentUser();
    if (currentUser) {
      this.onUserLoginSuccess(currentUser, false); // don't transition views automatically on load
    }
  }

  onUserLoginSuccess(user, autoNavigate = true) {
    // UI avatar, headers updates
    const initials = user.name ? user.name.split(" ").map(w=>w[0]).join("").toUpperCase() : "U";
    document.getElementById("user-avatar-initials").textContent = initials;
    document.getElementById("header-avatar-initials").textContent = initials;
    document.getElementById("sidebar-username").textContent = user.name || user.email;
    document.getElementById("sidebar-userrole").textContent = user.role === "admin" ? "Fleet Manager" : "Passenger";
    
    document.getElementById("menu-user-name").textContent = user.name || "App User";
    document.getElementById("menu-user-email").textContent = user.email;

    // Show/hide links
    document.getElementById("nav-auth-link").classList.add("hidden");
    
    if (user.role === "admin") {
      document.getElementById("nav-admin-link").classList.remove("hidden");
    }

    dbService.addNotification({
      type: "success",
      title: "Login Successful",
      text: `Welcome back, ${user.name || 'User'}!`
    });

    if (autoNavigate) {
      this.switchView("dashboard");
    }
  }

  onUserLogoutSuccess() {
    document.getElementById("user-avatar-initials").textContent = "P";
    document.getElementById("header-avatar-initials").textContent = "G";
    document.getElementById("sidebar-username").textContent = "Passenger Mode";
    document.getElementById("sidebar-userrole").textContent = "Demo View";
    document.getElementById("menu-user-name").textContent = "Guest User";
    document.getElementById("menu-user-email").textContent = "guest@smartbus.com";

    // Navigation links visibility reset
    document.getElementById("nav-auth-link").classList.remove("hidden");
    document.getElementById("nav-admin-link").classList.add("hidden");
    
    // Hide profile menu
    document.getElementById("profile-menu").classList.add("hidden");

    dbService.addNotification({
      type: "info",
      title: "Logout Successful",
      text: `You have successfully signed out.`
    });

    this.switchView("dashboard");
  }

  // --- ADMIN COMMAND PANEL ---
  setupAdminView() {
    // Speed multiplier dropdown
    const speedSelect = document.getElementById("sim-speed-select");
    if (speedSelect) {
      speedSelect.addEventListener("change", (e) => {
        simulator.setSpeed(e.target.value);
      });
    }

    // Play Pause Button
    const playPauseBtn = document.getElementById("sim-toggle-play-btn");
    const indicatorDot = document.getElementById("sim-indicator-dot");
    const indicatorText = document.getElementById("sim-status-text");

    if (playPauseBtn) {
      playPauseBtn.addEventListener("click", () => {
        if (simulator.isPaused) {
          simulator.resume();
          indicatorDot.className = "pulse-dot green";
          indicatorText.textContent = "Simulator Running";
          document.getElementById("sim-play-icon").setAttribute("data-lucide", "pause");
          document.getElementById("sim-play-text").textContent = "Pause";
        } else {
          simulator.pause();
          indicatorDot.className = "pulse-dot red";
          indicatorText.textContent = "Simulator Paused";
          document.getElementById("sim-play-icon").setAttribute("data-lucide", "play");
          document.getElementById("sim-play-text").textContent = "Resume";
        }
        if (typeof lucide !== "undefined") {
          lucide.createIcons();
        }
      });
    }

    // Trigger SOS button randomly from admin
    const simSOSBtn = document.getElementById("sim-trigger-sos-btn");
    if (simSOSBtn) {
      simSOSBtn.addEventListener("click", () => {
        const buses = dbService.getBuses();
        const nonEmergency = buses.filter(b => b.status !== "Emergency");
        if (nonEmergency.length === 0) {
          alert("All active buses are already in emergency state.");
          return;
        }
        // pick random
        const randBus = nonEmergency[Math.floor(Math.random() * nonEmergency.length)];
        simulator.triggerEmergency(randBus.id);
      });
    }

    // Add modal triggers
    const addBusBtn = document.getElementById("admin-add-bus-btn");
    const closeModalBtn = document.getElementById("close-modal-btn");
    const cancelModalBtn = document.getElementById("cancel-modal-btn");
    const modal = document.getElementById("bus-modal");
    const crudForm = document.getElementById("bus-crud-form");

    if (addBusBtn) {
      addBusBtn.addEventListener("click", () => {
        // Populate route selector in Modal
        const routeSelectEl = document.getElementById("modal-bus-route");
        const routes = dbService.getRoutes();
        routeSelectEl.innerHTML = "";
        routes.forEach(r => {
          routeSelectEl.innerHTML += `<option value="${r.id}">Route ${r.number} - ${r.name}</option>`;
        });

        // Clear values for Add mode
        document.getElementById("modal-bus-id").value = "";
        document.getElementById("modal-bus-driver").value = "";
        document.getElementById("modal-bus-capacity").value = "50";
        document.getElementById("modal-bus-load").value = "10";
        document.getElementById("modal-bus-status").value = "Moving";
        document.getElementById("modal-bus-delay").value = "0";
        document.getElementById("modal-title-text").textContent = "Add New Simulated Bus";

        modal.classList.add("active");
      });
    }

    const hideModal = () => modal.classList.remove("active");
    if (closeModalBtn) closeModalBtn.addEventListener("click", hideModal);
    if (cancelModalBtn) cancelModalBtn.addEventListener("click", hideModal);

    // Modal submit CRUD operation
    if (crudForm) {
      crudForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const busId = document.getElementById("modal-bus-id").value || `bus-${Date.now()}`;
        const routeId = document.getElementById("modal-bus-route").value;
        const driverName = document.getElementById("modal-bus-driver").value;
        const capacity = parseInt(document.getElementById("modal-bus-capacity").value);
        const currentLoad = parseInt(document.getElementById("modal-bus-load").value);
        const status = document.getElementById("modal-bus-status").value;
        const delay = parseInt(document.getElementById("modal-bus-delay").value || 0);

        const route = dbService.getRoutes().find(r => r.id === routeId);

        const newBus = {
          id: busId,
          routeId: routeId,
          routeNumber: route ? route.number : "??",
          driverName: driverName,
          capacity: capacity,
          currentLoad: currentLoad,
          status: status,
          delay: delay,
          speed: status === "Moving" ? 25 : 0,
          currentCoordinateIndex: 0,
          direction: 1
        };

        dbService.saveBus(newBus).then(() => {
          hideModal();
          this.renderAdminBusTable();
          dbService.addNotification({
            type: "success",
            title: "Fleet Manager Update",
            text: `Bus details saved for fleet index: ${newBus.id.toUpperCase()}`
          });
        });
      });
    }

    // Credentials Integration Form
    const credForm = document.getElementById("credentials-form");
    if (credForm) {
      // Pre-fill existing credentials
      const creds = dbService.getCredentials();
      document.getElementById("gmaps-api-key").value = creds.googleMapsKey;
      if (creds.firebaseConfig) {
        document.getElementById("firebase-config-json").value = JSON.stringify(creds.firebaseConfig, null, 2);
      }

      credForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const gmapsKey = document.getElementById("gmaps-api-key").value.trim();
        const fbJson = document.getElementById("firebase-config-json").value.trim();
        
        let fbConfig = null;
        if (fbJson) {
          try {
            fbConfig = JSON.parse(fbJson);
          } catch (err) {
            alert("Error parsing Firebase credentials JSON. Please make sure it is a valid JSON object.");
            return;
          }
        }

        dbService.saveCredentials(fbConfig, gmapsKey);
        alert("Credentials saved successfully! Reloading map...");
        
        // Re-initialize map with new credentials
        mapService.initMap("live-map").then(() => {
          this.fitAllRoutesOnMap();
          
          const label = document.getElementById("map-mode-label");
          if (label) {
            label.textContent = gmapsKey ? "Google Maps Live API" : "Leaflet Tracker Grid";
          }
        });
      });
    }

    // Export User Accounts & Login Log Event Listeners
    const exportUsersBtn = document.getElementById("admin-export-users-btn");
    if (exportUsersBtn) {
      exportUsersBtn.addEventListener("click", () => {
        const users = dbService.getUsers();
        this.exportToCSV("registered_users.csv", ["Name", "Email", "Role"], users.map(u => [u.name || "N/A", u.email, u.role]));
      });
    }

    const exportLogsBtn = document.getElementById("admin-export-logs-btn");
    if (exportLogsBtn) {
      exportLogsBtn.addEventListener("click", () => {
        const logs = JSON.parse(localStorage.getItem("SMART_BUS_LOGIN_LOGS") || "[]");
        this.exportToCSV("login_audit_logs.csv", ["Timestamp", "Email", "Status", "Details"], logs.map(l => [l.timestamp, l.email, l.status, l.message]));
      });
    }
  }

  exportToCSV(filename, headers, rows) {
    const escapeCSV = (val) => {
      if (val === null || val === undefined) return '';
      let stringVal = String(val);
      if (stringVal.includes(',') || stringVal.includes('"') || stringVal.includes('\n') || stringVal.includes('\r')) {
        stringVal = '"' + stringVal.replace(/"/g, '""') + '"';
      }
      return stringVal;
    };

    const csvContent = "\uFEFF" + [ // Add UTF-8 BOM for Excel compatibility
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  renderAdminBusTable() {
    const tableBody = document.getElementById("admin-bus-table-body");
    if (!tableBody) return;

    const buses = dbService.getBuses();
    const routes = dbService.getRoutes();
    
    tableBody.innerHTML = "";
    buses.forEach(bus => {
      const route = routes.find(r => r.id === bus.routeId);
      const row = document.createElement("tr");
      row.innerHTML = `
        <td><strong>${bus.id.toUpperCase()}</strong></td>
        <td><span class="route-badge" style="background-color: ${route ? route.color : '#334155'}; padding: 0.2rem 0.5rem; font-size: 0.75rem">${bus.routeNumber}</span></td>
        <td>${bus.driverName}</td>
        <td>${bus.currentLoad}/${bus.capacity}</td>
        <td>${bus.speed} km/h</td>
        <td><span class="status-pill status-${bus.status.toLowerCase()}">${bus.status}</span></td>
        <td>
          <div class="admin-action-row">
            <button class="btn btn-xs btn-outline edit-btn" data-bus-id="${bus.id}"><i data-lucide="edit-2"></i></button>
            <button class="btn btn-xs btn-outline btn-rose delete-btn" data-bus-id="${bus.id}"><i data-lucide="trash-2"></i></button>
          </div>
        </td>
      `;

      // Edit click callback
      row.querySelector(".edit-btn").addEventListener("click", () => {
        this.openEditModal(bus);
      });

      // Delete click callback
      row.querySelector(".delete-btn").addEventListener("click", () => {
        if (confirm(`Are you sure you want to remove Bus ${bus.id} driven by ${bus.driverName} from the fleet inventory?`)) {
          dbService.deleteBus(bus.id).then(() => {
            this.renderAdminBusTable();
            dbService.addNotification({
              type: "warning",
              title: "Fleet Manager Update",
              text: `Bus #${bus.routeNumber} removed from active database.`
            });
          });
        }
      });

      tableBody.appendChild(row);
    });

    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  openEditModal(bus) {
    const modal = document.getElementById("bus-modal");
    const routeSelectEl = document.getElementById("modal-bus-route");
    const routes = dbService.getRoutes();
    
    // Populate select
    routeSelectEl.innerHTML = "";
    routes.forEach(r => {
      routeSelectEl.innerHTML += `<option value="${r.id}">Route ${r.number} - ${r.name}</option>`;
    });

    // Populate data values
    document.getElementById("modal-bus-id").value = bus.id;
    document.getElementById("modal-bus-route").value = bus.routeId;
    document.getElementById("modal-bus-driver").value = bus.driverName;
    document.getElementById("modal-bus-capacity").value = bus.capacity;
    document.getElementById("modal-bus-load").value = bus.currentLoad;
    document.getElementById("modal-bus-status").value = bus.status;
    document.getElementById("modal-bus-delay").value = bus.delay || 0;
    document.getElementById("modal-title-text").textContent = `Edit Bus ${bus.id.toUpperCase()}`;

    modal.classList.add("active");
  }

  // --- HELP & SETTINGS VIEW ---
  setupHelpView() {
    // FAQ Accordion inject
    const faqContainer = document.getElementById("faq-container");
    if (faqContainer) {
      faqContainer.innerHTML = "";
      FAQ_DATA.forEach((faq, index) => {
        const item = document.createElement("div");
        item.className = `faq-item ${index === 0 ? 'active' : ''}`; // Open first by default
        item.innerHTML = `
          <div class="faq-trigger">
            <span>${faq.question}</span>
            <i data-lucide="chevron-down"></i>
          </div>
          <div class="faq-content">
            <p>${faq.answer}</p>
          </div>
        `;

        // Accordion click trigger
        item.querySelector(".faq-trigger").addEventListener("click", () => {
          const isActive = item.classList.contains("active");
          // Collapse other active FAQs
          document.querySelectorAll(".faq-item").forEach(el => el.classList.remove("active"));
          
          if (!isActive) {
            item.classList.add("active");
          }
        });

        faqContainer.appendChild(item);
      });
    }

    // Feedback Contact Form Submit
    const contactForm = document.getElementById("contact-form");
    if (contactForm) {
      contactForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("contact-name").value;
        const email = document.getElementById("contact-email").value;
        const alertEl = document.getElementById("contact-alert");

        // Simple validation check
        if (!name || !email) return;

        // Visual success state
        alertEl.innerHTML = `<strong>Feedback Received!</strong> Thank you ${name}. Our transit dispatch team has been logged of your issue. ticket #${Math.floor(Math.random() * 90000 + 10000)}`;
        alertEl.className = "alert-box border-success mt-3";
        alertEl.classList.remove("hidden");

        // Clear values
        document.getElementById("contact-name").value = "";
        document.getElementById("contact-email").value = "";
        document.getElementById("contact-message").value = "";

        setTimeout(() => {
          alertEl.classList.add("hidden");
        }, 5000);
      });
    }
  }
}

// Global Launcher App Instance
const smartBusApp = new SmartBusApp();
window.smartBusApp = smartBusApp;
