/**
 * Firebase config and database service wrapper.
 * Provides fallback mock services stored in localStorage if no Firebase configuration is provided.
 */

class SmartBusDbService {
  constructor() {
    this.isRealFirebase = false;
    this.firebaseConfig = null;
    this.busCallbacks = [];
    this.notifCallbacks = [];
    
    this.init();
  }

  init() {
    const savedConfig = localStorage.getItem("SMART_BUS_FIREBASE_CONFIG");
    if (savedConfig) {
      try {
        this.firebaseConfig = JSON.parse(savedConfig);
        // We could initialize Firebase here if SDK is loaded, e.g.:
        // firebase.initializeApp(this.firebaseConfig);
        // this.isRealFirebase = true;
        console.log("Firebase config loaded. Real connection can be established.");
      } catch (e) {
        console.error("Invalid Firebase configuration stored. Falling back to local database.", e);
      }
    }

    // Clear cache if Seattle routes are present OR if new Avaniyapuram route is missing
    const existingRoutes = localStorage.getItem("SMART_BUS_ROUTES");
    if (existingRoutes && (existingRoutes.indexOf("Seattle") !== -1 || existingRoutes.indexOf("Avaniyapuram") === -1)) {
      localStorage.removeItem("SMART_BUS_ROUTES");
      localStorage.removeItem("SMART_BUS_BUSES");
      localStorage.removeItem("SMART_BUS_NOTIFS");
    }

    // Initialize mock database in localStorage if empty
    if (!localStorage.getItem("SMART_BUS_BUSES")) {
      localStorage.setItem("SMART_BUS_BUSES", JSON.stringify(INITIAL_BUSES));
    }
    if (!localStorage.getItem("SMART_BUS_ROUTES")) {
      localStorage.setItem("SMART_BUS_ROUTES", JSON.stringify(BUS_ROUTES_DATA));
    }
    if (!localStorage.getItem("SMART_BUS_NOTIFS")) {
      localStorage.setItem("SMART_BUS_NOTIFS", JSON.stringify(MOCK_NOTIFICATIONS));
    }
    if (!localStorage.getItem("SMART_BUS_USERS")) {
      // Pre-seed an admin user (admin@smartbus.com / admin123)
      localStorage.setItem("SMART_BUS_USERS", JSON.stringify([
        { email: "admin@smartbus.com", password: "admin123", role: "admin", name: "Administrator" }
      ]));
    }
  }

  // --- CONFIG ACTIONS ---
  saveCredentials(firebaseKeys, googleMapsKey) {
    if (firebaseKeys) {
      localStorage.setItem("SMART_BUS_FIREBASE_CONFIG", JSON.stringify(firebaseKeys));
    } else {
      localStorage.removeItem("SMART_BUS_FIREBASE_CONFIG");
    }

    if (googleMapsKey) {
      localStorage.setItem("SMART_BUS_GMAPS_KEY", googleMapsKey);
    } else {
      localStorage.removeItem("SMART_BUS_GMAPS_KEY");
    }
    
    this.init();
    // Reload database listeners
    this.triggerBusUpdate();
    this.triggerNotifUpdate();
  }

  getCredentials() {
    return {
      firebaseConfig: this.firebaseConfig,
      googleMapsKey: localStorage.getItem("SMART_BUS_GMAPS_KEY") || ""
    };
  }

  // --- AUTHENTICATION ---
  getCurrentUser() {
    const userStr = localStorage.getItem("SMART_BUS_CURRENT_USER");
    return userStr ? JSON.parse(userStr) : null;
  }

  getUsers() {
    return JSON.parse(localStorage.getItem("SMART_BUS_USERS") || "[]");
  }

  logLoginAttempt(email, status, message) {
    try {
      const logs = JSON.parse(localStorage.getItem("SMART_BUS_LOGIN_LOGS") || "[]");
      logs.push({
        timestamp: new Date().toISOString(),
        email: email || "unknown",
        status: status,
        message: message
      });
      if (logs.length > 200) {
        logs.shift();
      }
      localStorage.setItem("SMART_BUS_LOGIN_LOGS", JSON.stringify(logs));
    } catch (e) {
      console.error("Failed to write login logs:", e);
    }
  }

  login(email, password) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const users = JSON.parse(localStorage.getItem("SMART_BUS_USERS") || "[]");
        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
        
        if (user) {
          localStorage.setItem("SMART_BUS_CURRENT_USER", JSON.stringify(user));
          this.logLoginAttempt(email, "Success", `Logged in as ${user.role}`);
          resolve(user);
        } else {
          this.logLoginAttempt(email, "Failed", "Invalid password or email");
          reject(new Error("Invalid email or password."));
        }
      }, 500); // Simulate network latency
    });
  }

  signup(name, email, password) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const users = JSON.parse(localStorage.getItem("SMART_BUS_USERS") || "[]");
        const exists = users.some(u => u.email.toLowerCase() === email.toLowerCase());
        
        if (exists) {
          this.logLoginAttempt(email, "Failed Signup", "Email already exists");
          reject(new Error("An account with this email already exists."));
          return;
        }

        const newUser = { name, email, password, role: "passenger" };
        users.push(newUser);
        localStorage.setItem("SMART_BUS_USERS", JSON.stringify(users));
        localStorage.setItem("SMART_BUS_CURRENT_USER", JSON.stringify(newUser));
        this.logLoginAttempt(email, "Registered", `User ${name} registered successfully`);
        resolve(newUser);
      }, 500);
    });
  }

  logout() {
    const user = this.getCurrentUser();
    if (user) {
      this.logLoginAttempt(user.email, "Logout", "User logged out");
    }
    localStorage.removeItem("SMART_BUS_CURRENT_USER");
    return Promise.resolve();
  }

  // --- BUSES DATABASE ---
  getBuses() {
    return JSON.parse(localStorage.getItem("SMART_BUS_BUSES") || "[]");
  }

  saveBus(bus) {
    const buses = this.getBuses();
    const index = buses.findIndex(b => b.id === bus.id);
    
    if (index >= 0) {
      buses[index] = { ...buses[index], ...bus };
    } else {
      buses.push(bus);
    }
    
    localStorage.setItem("SMART_BUS_BUSES", JSON.stringify(buses));
    this.triggerBusUpdate();
    return Promise.resolve(bus);
  }

  deleteBus(busId) {
    let buses = this.getBuses();
    buses = buses.filter(b => b.id !== busId);
    localStorage.setItem("SMART_BUS_BUSES", JSON.stringify(buses));
    this.triggerBusUpdate();
    return Promise.resolve();
  }

  onBusesChange(callback) {
    this.busCallbacks.push(callback);
    // Initial trigger
    callback(this.getBuses());
    return () => {
      this.busCallbacks = this.busCallbacks.filter(cb => cb !== callback);
    };
  }

  triggerBusUpdate() {
    const buses = this.getBuses();
    this.busCallbacks.forEach(callback => {
      try {
        callback(buses);
      } catch (e) {
        console.error("Error in bus update listener callback:", e);
      }
    });
  }

  // --- ROUTES DATABASE ---
  getRoutes() {
    return JSON.parse(localStorage.getItem("SMART_BUS_ROUTES") || "[]");
  }

  saveRoute(route) {
    const routes = this.getRoutes();
    const index = routes.findIndex(r => r.id === route.id);
    if (index >= 0) {
      routes[index] = route;
    } else {
      routes.push(route);
    }
    localStorage.setItem("SMART_BUS_ROUTES", JSON.stringify(routes));
    return Promise.resolve(route);
  }

  // --- NOTIFICATIONS DATABASE ---
  getNotifications() {
    return JSON.parse(localStorage.getItem("SMART_BUS_NOTIFS") || "[]");
  }

  addNotification(notification) {
    const notifs = this.getNotifications();
    const newNotif = {
      id: "notif-" + Date.now(),
      time: "Just now",
      ...notification
    };
    notifs.unshift(newNotif); // Add to beginning
    
    // Keep max 20 notifs
    if (notifs.length > 20) notifs.pop();
    
    localStorage.setItem("SMART_BUS_NOTIFS", JSON.stringify(notifs));
    this.triggerNotifUpdate();
    return Promise.resolve(newNotif);
  }

  onNotificationsChange(callback) {
    this.notifCallbacks.push(callback);
    callback(this.getNotifications());
    return () => {
      this.notifCallbacks = this.notifCallbacks.filter(cb => cb !== callback);
    };
  }

  triggerNotifUpdate() {
    const notifs = this.getNotifications();
    this.notifCallbacks.forEach(callback => {
      try {
        callback(notifs);
      } catch (e) {
        console.error("Error in notif update listener callback:", e);
      }
    });
  }
}

// Global instance
const dbService = new SmartBusDbService();
window.dbService = dbService;
