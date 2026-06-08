// Global mock data for routes, stops, buses, and notifications.
// Coordinates are centered around Madurai, Tamil Nadu, India (approx. 9.9252, 78.1198)

const BUS_ROUTES_DATA = [
  {
    id: "route-101",
    number: "17G",
    name: "Periyar Bus Stand - Mattuthavani MGR Stand",
    color: "#3b82f6", // Blue
    distance: "6.8 km",
    duration: "18 mins",
    stops: [
      { id: "s101-1", name: "Periyar Bus Stand", lat: 9.9168, lng: 78.1158 },
      { id: "s101-2", name: "Simmakkal Junction", lat: 9.9238, lng: 78.1198 },
      { id: "s101-3", name: "Goripalayam Junction", lat: 9.9295, lng: 78.1255 },
      { id: "s101-4", name: "Tallakulam Government Museum", lat: 9.9325, lng: 78.1340 },
      { id: "s101-5", name: "K.K. Nagar District Court", lat: 9.9275, lng: 78.1435 },
      { id: "s101-6", name: "Mattuthavani MGR Bus Stand", lat: 9.9392, lng: 78.1512 }
    ],
    path: [
      { lat: 9.9168, lng: 78.1158 },
      { lat: 9.9195, lng: 78.1170 },
      { lat: 9.9238, lng: 78.1198 },
      { lat: 9.9265, lng: 78.1220 },
      { lat: 9.9295, lng: 78.1255 },
      { lat: 9.9310, lng: 78.1285 },
      { lat: 9.9325, lng: 78.1340 },
      { lat: 9.9305, lng: 78.1390 },
      { lat: 9.9275, lng: 78.1435 },
      { lat: 9.9335, lng: 78.1470 },
      { lat: 9.9392, lng: 78.1512 }
    ]
  },
  {
    id: "route-102",
    number: "48C",
    name: "Periyar Bus Stand - Thirunagar",
    color: "#06b6d4", // Cyan
    distance: "8.5 km",
    duration: "22 mins",
    stops: [
      { id: "s102-1", name: "Periyar Bus Stand", lat: 9.9168, lng: 78.1158 },
      { id: "s102-2", name: "Madurai Junction Station", lat: 9.9175, lng: 78.1118 },
      { id: "s102-3", name: "Madura College", lat: 9.9095, lng: 78.1065 },
      { id: "s102-4", name: "Pykara Junction", lat: 9.9030, lng: 78.0975 },
      { id: "s102-5", name: "Pasumalai Main Road", lat: 9.8985, lng: 78.0905 },
      { id: "s102-6", name: "Thirunagar Stop", lat: 9.8760, lng: 78.0735 }
    ],
    path: [
      { lat: 9.9168, lng: 78.1158 },
      { lat: 9.9175, lng: 78.1118 },
      { lat: 9.9140, lng: 78.1090 },
      { lat: 9.9095, lng: 78.1065 },
      { lat: 9.9060, lng: 78.1020 },
      { lat: 9.9030, lng: 78.0975 },
      { lat: 9.9010, lng: 78.0940 },
      { lat: 9.8985, lng: 78.0905 },
      { lat: 9.8920, lng: 78.0850 },
      { lat: 9.8840, lng: 78.0790 },
      { lat: 9.8760, lng: 78.0735 }
    ]
  },
  {
    id: "route-103",
    number: "23P",
    name: "Arappalayam Stand - Anna Nagar (via Teppakulam)",
    color: "#10b981", // Emerald
    distance: "7.5 km",
    duration: "20 mins",
    stops: [
      { id: "s103-1", name: "Arappalayam Bus Stand", lat: 9.9324, lng: 78.1055 },
      { id: "s103-2", name: "Simmakkal Junction", lat: 9.9238, lng: 78.1198 },
      { id: "s103-3", name: "Nelpettai Bridge Road", lat: 9.9205, lng: 78.1245 },
      { id: "s103-4", name: "Munichalai Junction", lat: 9.9180, lng: 78.1320 },
      { id: "s103-5", name: "Mariamman Teppakulam", lat: 9.9135, lng: 78.1455 },
      { id: "s103-6", name: "Anna Nagar Stop", lat: 9.9201, lng: 78.1402 }
    ],
    path: [
      { lat: 9.9324, lng: 78.1055 },
      { lat: 9.9280, lng: 78.1130 },
      { lat: 9.9238, lng: 78.1198 },
      { lat: 9.9205, lng: 78.1245 },
      { lat: 9.9192, lng: 78.1280 },
      { lat: 9.9180, lng: 78.1320 },
      { lat: 9.9160, lng: 78.1385 },
      { lat: 9.9135, lng: 78.1455 },
      { lat: 9.9170, lng: 78.1430 },
      { lat: 9.9201, lng: 78.1402 }
    ]
  },
  {
    id: "route-104",
    number: "12A",
    name: "Periyar Bus Stand - Avaniyapuram",
    color: "#f59e0b", // Amber
    distance: "5.4 km",
    duration: "15 mins",
    stops: [
      { id: "s104-1", name: "Periyar Bus Stand", lat: 9.9168, lng: 78.1158 },
      { id: "s104-2", name: "Madurai Junction Station", lat: 9.9175, lng: 78.1118 },
      { id: "s104-3", name: "Keelavasal Stop", lat: 9.9150, lng: 78.1275 },
      { id: "s104-4", name: "South Gate Junction", lat: 9.9110, lng: 78.1225 },
      { id: "s104-5", name: "Avaniyapuram Bypass Junction", lat: 9.8920, lng: 78.1240 },
      { id: "s104-6", name: "Avaniyapuram Bus Stand", lat: 9.8824, lng: 78.1250 }
    ],
    path: [
      { lat: 9.9168, lng: 78.1158 },
      { lat: 9.9175, lng: 78.1118 },
      { lat: 9.9160, lng: 78.1200 },
      { lat: 9.9150, lng: 78.1275 },
      { lat: 9.9110, lng: 78.1225 },
      { lat: 9.9020, lng: 78.1230 },
      { lat: 9.8920, lng: 78.1240 },
      { lat: 9.8870, lng: 78.1245 },
      { lat: 9.8824, lng: 78.1250 }
    ]
  },
  {
    id: "route-105",
    number: "5M",
    name: "Mattuthavani MGR Stand - Thirupparankundram",
    color: "#ec4899", // Pink
    distance: "14.2 km",
    duration: "35 mins",
    stops: [
      { id: "s105-1", name: "Mattuthavani MGR Bus Stand", lat: 9.9392, lng: 78.1512 },
      { id: "s105-2", name: "Goripalayam Junction", lat: 9.9295, lng: 78.1255 },
      { id: "s105-3", name: "Periyar Bus Stand", lat: 9.9168, lng: 78.1158 },
      { id: "s105-4", name: "Pykara Junction", lat: 9.9030, lng: 78.0975 },
      { id: "s105-5", name: "Pasumalai Main Road", lat: 9.8985, lng: 78.0905 },
      { id: "s105-6", name: "Thirupparankundram Temple Stand", lat: 9.8785, lng: 78.0700 }
    ],
    path: [
      { lat: 9.9392, lng: 78.1512 },
      { lat: 9.9335, lng: 78.1470 },
      { lat: 9.9295, lng: 78.1255 },
      { lat: 9.9238, lng: 78.1198 },
      { lat: 9.9168, lng: 78.1158 },
      { lat: 9.9175, lng: 78.1118 },
      { lat: 9.9095, lng: 78.1065 },
      { lat: 9.9030, lng: 78.0975 },
      { lat: 9.8985, lng: 78.0905 },
      { lat: 9.8890, lng: 78.0820 },
      { lat: 9.8785, lng: 78.0700 }
    ]
  },
  {
    id: "route-106",
    number: "7R",
    name: "Arappalayam Stand - Mandela Nagar (Airport Road)",
    color: "#8b5cf6", // Purple
    distance: "11.5 km",
    duration: "28 mins",
    stops: [
      { id: "s106-1", name: "Arappalayam Bus Stand", lat: 9.9324, lng: 78.1055 },
      { id: "s106-2", name: "Simmakkal Junction", lat: 9.9238, lng: 78.1198 },
      { id: "s106-3", name: "Munichalai Junction", lat: 9.9180, lng: 78.1320 },
      { id: "s106-4", name: "Mariamman Teppakulam", lat: 9.9135, lng: 78.1455 },
      { id: "s106-5", name: "Mandela Nagar Junction", lat: 9.8655, lng: 78.1150 }
    ],
    path: [
      { lat: 9.9324, lng: 78.1055 },
      { lat: 9.9280, lng: 78.1130 },
      { lat: 9.9238, lng: 78.1198 },
      { lat: 9.9205, lng: 78.1245 },
      { lat: 9.9180, lng: 78.1320 },
      { lat: 9.9135, lng: 78.1455 },
      { lat: 9.9010, lng: 78.1390 },
      { lat: 9.8830, lng: 78.1290 },
      { lat: 9.8730, lng: 78.1210 },
      { lat: 9.8655, lng: 78.1150 }
    ]
  }
];

const INITIAL_BUSES = [
  {
    id: "bus-1701",
    routeId: "route-101",
    routeNumber: "17G",
    driverName: "Muthu Karuppan",
    capacity: 65,
    currentLoad: 42,
    status: "Moving",
    delay: 0,
    speed: 30, // km/h
    currentCoordinateIndex: 0,
    direction: 1
  },
  {
    id: "bus-4801",
    routeId: "route-102",
    routeNumber: "48C",
    driverName: "Senthil Kumar",
    capacity: 55,
    currentLoad: 50,
    status: "Delayed",
    delay: 5,
    speed: 15,
    currentCoordinateIndex: 3,
    direction: 1
  },
  {
    id: "bus-2301",
    routeId: "route-103",
    routeNumber: "23P",
    driverName: "Raja Pandian",
    capacity: 70,
    currentLoad: 25,
    status: "Moving",
    delay: 0,
    speed: 35,
    currentCoordinateIndex: 6,
    direction: -1
  },
  {
    id: "bus-1201",
    routeId: "route-104",
    routeNumber: "12A",
    driverName: "Karthik Raja",
    capacity: 60,
    currentLoad: 35,
    status: "Moving",
    delay: 0,
    speed: 28,
    currentCoordinateIndex: 2,
    direction: 1
  },
  {
    id: "bus-0501",
    routeId: "route-105",
    routeNumber: "5M",
    driverName: "Vigneshwaran",
    capacity: 65,
    currentLoad: 58,
    status: "Moving",
    delay: 1,
    speed: 32,
    currentCoordinateIndex: 5,
    direction: 1
  },
  {
    id: "bus-0701",
    routeId: "route-106",
    routeNumber: "7R",
    driverName: "Maruthupandian",
    capacity: 70,
    currentLoad: 18,
    status: "Moving",
    delay: 0,
    speed: 40,
    currentCoordinateIndex: 4,
    direction: -1
  }
];

const FAQ_DATA = [
  {
    question: "How accurate are the TNSTC bus arrival predictions?",
    answer: "Our real-time prediction model utilizes historical trip data, current travel speed, and estimated traffic delays at junctions like Goripalayam and Simmakkal to provide arrival predictions, accurate within 1-2 minutes."
  },
  {
    question: "Does the passenger crowd estimate track TNSTC peak hours?",
    answer: "Yes, occupancy levels (Low, Medium, High) are dynamically simulated to represent peak office and school travel periods in Madurai, with live updates simulated at passenger boarding points."
  },
  {
    question: "How does the Emergency Alert SOS button work?",
    answer: "If a vehicle experiences road blocks, mechanical failure, or emergency, the driver (or administrator in this demo console) can trigger the SOS button. This instantly broadcasts an emergency notification to all passengers tracking the route."
  },
  {
    question: "Can I save custom TNSTC local routes?",
    answer: "Yes, you can click the star icon next to any route (e.g., 17G or 48C) to add it to your pinned dashboard list on the Home page, facilitating quick ETA checks."
  },
  {
    question: "Can this system integrate with actual bus GPS modules?",
    answer: "Absolutely. The architecture is ready to switch from local simulation mode to a live Firebase backend. GPS hardware sending JSON coordinate payloads to Firestore or Realtime Database will immediately reflect live on the map."
  }
];

const MOCK_NOTIFICATIONS = [
  { id: "notif-1", type: "info", title: "Festival Schedule Update", text: "Additional special bus services operational during Chithirai Thiruvizha festival.", time: "5 mins ago" },
  { id: "notif-2", type: "warning", title: "Goripalayam Junction Delay", text: "Heavy traffic near Goripalayam bridge is causing 5-10 minute delays for Bus #17G.", time: "15 mins ago" },
  { id: "notif-3", type: "success", title: "Madurai Operations Online", text: "Welcome to TN SmartBus Tracker. All Periyar, Arappalayam, and Mattuthavani routes active.", time: "1 hour ago" }
];
