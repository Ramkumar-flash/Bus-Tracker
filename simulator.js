/**
 * Real-Time Bus Tracker GPS Simulation Engine.
 * Advances buses along paths, simulates passenger counts, speed, delays, and updates database.
 */

class SmartBusSimulator {
  constructor() {
    this.intervalId = null;
    this.speedMultiplier = 1; // 1x, 2x, 5x, 10x speed multiplier
    this.isPaused = false;
    this.baseInterval = 2000; // Update coordinates every 2 seconds
    this.routes = [];
  }

  start() {
    this.routes = dbService.getRoutes();
    this.stop(); // Stop any existing simulation
    
    this.runSimulationStep();
  }

  stop() {
    if (this.intervalId) {
      clearTimeout(this.intervalId);
      this.intervalId = null;
    }
  }

  setSpeed(multiplier) {
    this.speedMultiplier = parseFloat(multiplier);
    console.log(`Simulation speed set to ${this.speedMultiplier}x`);
  }

  pause() {
    this.isPaused = true;
    console.log("Simulation paused.");
  }

  resume() {
    this.isPaused = false;
    console.log("Simulation resumed.");
    this.runSimulationStep();
  }

  runSimulationStep() {
    if (this.intervalId) clearTimeout(this.intervalId);

    if (!this.isPaused) {
      this.tick();
    }

    const nextInterval = this.baseInterval / this.speedMultiplier;
    this.intervalId = setTimeout(() => this.runSimulationStep(), nextInterval);
  }

  tick() {
    const buses = dbService.getBuses();
    
    buses.forEach(bus => {
      // Don't move if bus is scheduled (not active yet) or in full stop emergency
      if (bus.status === "Scheduled" || bus.status === "Emergency") return;

      const route = this.routes.find(r => r.id === bus.routeId);
      if (!route || !route.path) return;

      const pathLength = route.path.length;
      let nextIndex = bus.currentCoordinateIndex + bus.direction;

      // Handle path boundary and reverse direction (round trip loop)
      if (nextIndex >= pathLength) {
        bus.direction = -1;
        nextIndex = pathLength - 2;
      } else if (nextIndex < 0) {
        bus.direction = 1;
        nextIndex = 1;
      }

      bus.currentCoordinateIndex = nextIndex;

      // Check if bus is currently at a stop
      const currentCoord = route.path[nextIndex];
      const matchingStop = route.stops.find(stop => {
        // Simple radius match (close coordinates)
        const latDiff = Math.abs(stop.lat - currentCoord.lat);
        const lngDiff = Math.abs(stop.lng - currentCoord.lng);
        return latDiff < 0.005 && lngDiff < 0.005;
      });

      // Simulation details at stops
      if (matchingStop) {
        // Bus is at a stop - simulate passengers getting on/off
        const change = Math.floor(Math.random() * 11) - 5; // -5 to +5 passengers
        bus.currentLoad = Math.max(2, Math.min(bus.capacity, bus.currentLoad + change));
        bus.speed = 0; // Stopped
        
        // Brief status change
        if (Math.random() > 0.8) {
          bus.status = "Delayed";
          bus.delay = (bus.delay || 0) + Math.floor(Math.random() * 3) + 1;
        } else {
          bus.status = "Moving";
        }
      } else {
        // Moving - simulate normal speed variations
        bus.status = bus.delay > 0 ? "Delayed" : "Moving";
        
        // Base speeds depending on delay
        const baseSpeed = bus.status === "Delayed" ? 18 : 32;
        // Random speed fluctuations (-5 to +5 km/h)
        bus.speed = Math.max(10, Math.floor(baseSpeed + (Math.random() * 10 - 5)));
        
        // Slowly reduce delay as bus runs
        if (bus.delay > 0 && Math.random() > 0.8) {
          bus.delay = Math.max(0, bus.delay - 1);
        }
      }

      // Update bus database
      dbService.saveBus(bus);
    });
  }

  // SOS Emergency Trigger
  triggerEmergency(busId) {
    const buses = dbService.getBuses();
    const bus = buses.find(b => b.id === busId);
    if (!bus) return;

    bus.status = "Emergency";
    bus.speed = 0;
    dbService.saveBus(bus);

    // Broadcast critical alert
    dbService.addNotification({
      type: "error",
      title: `SOS: Emergency Alert on Bus #${bus.routeNumber}`,
      text: `Emergency alarm triggered for Bus #${bus.routeNumber} driven by ${bus.driverName}. Dispatch and emergency response notified.`
    });

    console.log(`SOS Emergency triggered on bus ${busId}`);
  }

  // Reset emergency state
  resolveEmergency(busId) {
    const buses = dbService.getBuses();
    const bus = buses.find(b => b.id === busId);
    if (!bus) return;

    bus.status = "Moving";
    bus.speed = 25;
    dbService.saveBus(bus);

    dbService.addNotification({
      type: "success",
      title: `SOS Resolved: Bus #${bus.routeNumber}`,
      text: `Emergency resolved for Bus #${bus.routeNumber}. Operations resuming normal schedule.`
    });
  }

  /**
   * Smart Arrival Prediction Algorithm (AI-based ETA)
   * Calculates time required to reach a specific stop along the route.
   */
  predictETA(bus, targetStopId) {
    const route = this.routes.find(r => r.id === bus.routeId);
    if (!route || !route.path) return "-- mins";

    const targetStop = route.stops.find(s => s.id === targetStopId);
    if (!targetStop) return "-- mins";

    // Find stop coordinate index in route path
    // We map stop coordinates to closest route path index
    let stopPathIndex = -1;
    let minDistance = Infinity;

    route.path.forEach((pt, index) => {
      const dist = Math.pow(pt.lat - targetStop.lat, 2) + Math.pow(pt.lng - targetStop.lng, 2);
      if (dist < minDistance) {
        minDistance = dist;
        stopPathIndex = index;
      }
    });

    if (stopPathIndex === -1) return "-- mins";

    const currentIdx = bus.currentCoordinateIndex;
    
    // Check if the bus has already passed the stop in its current direction
    let isPassed = false;
    if (bus.direction === 1 && currentIdx > stopPathIndex) isPassed = true;
    if (bus.direction === -1 && currentIdx < stopPathIndex) isPassed = true;

    // Calculate total points between bus and stop
    let pathPointsRemaining = 0;
    if (!isPassed) {
      pathPointsRemaining = Math.abs(stopPathIndex - currentIdx);
    } else {
      // If passed, bus must go to the end and loop back
      if (bus.direction === 1) {
        pathPointsRemaining = (route.path.length - 1 - currentIdx) + (route.path.length - 1 - stopPathIndex);
      } else {
        pathPointsRemaining = currentIdx + stopPathIndex;
      }
    }

    // Convert points to estimated time:
    // Assume average 1.5 minutes per path node, adjusted for traffic, delay, and speed
    const baseMinutesPerNode = 1.2;
    let etaMinutes = pathPointsRemaining * baseMinutesPerNode;

    // Add traffic delays
    if (bus.status === "Delayed") {
      etaMinutes += bus.delay;
    }

    // Factor in current speed
    if (bus.speed > 0) {
      const speedFactor = 30 / bus.speed; // normal base speed 30 km/h
      etaMinutes *= speedFactor;
    } else {
      // Stopped at a stop, add waiting time buffer
      etaMinutes += 0.5;
    }

    etaMinutes = Math.round(etaMinutes);
    if (etaMinutes <= 0) return "Arriving";
    return `${etaMinutes} min${etaMinutes > 1 ? 's' : ''}`;
  }
}

// Global instance
const simulator = new SmartBusSimulator();
window.simulator = simulator;
