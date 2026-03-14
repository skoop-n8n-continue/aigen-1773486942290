// App Data
const stores = [
    { id: "s1", name: "MegaMart", cat: "anchor", class: "store-anchor", x: 50, y: 50, w: 200, h: 350, doorX: 250, doorY: 400, icon: "fa-shopping-cart" },
    { id: "s2", name: "Fashion Hub", cat: "clothing", class: "store-rect", x: 250, y: 50, w: 250, h: 100, doorX: 500, doorY: 100, icon: "fa-tshirt" },
    { id: "s3", name: "Sneaker City", cat: "clothing", class: "store-rect", x: 250, y: 150, w: 250, h: 250, doorX: 500, doorY: 275, icon: "fa-shoe-prints" },
    { id: "s4", name: "Tech Gadgets", cat: "electronics", class: "store-rect", x: 500, y: 50, w: 250, h: 100, doorX: 500, doorY: 100, icon: "fa-laptop" },
    { id: "s5", name: "Books & More", cat: "services", class: "store-rect", x: 500, y: 150, w: 250, h: 250, doorX: 500, doorY: 275, icon: "fa-book" },
    { id: "s6", name: "Food Court", cat: "dining", class: "store-food", x: 750, y: 50, w: 200, h: 350, doorX: 750, doorY: 400, icon: "fa-hamburger" },

    { id: "s7", name: "Department Store", cat: "anchor", class: "store-anchor", x: 50, y: 400, w: 200, h: 350, doorX: 250, doorY: 400, icon: "fa-tags" },
    { id: "s8", name: "Sporting Goods", cat: "clothing", class: "store-rect", x: 250, y: 400, w: 250, h: 150, doorX: 500, doorY: 475, icon: "fa-football-ball" },
    { id: "s9", name: "Jewelry Store", cat: "services", class: "store-rect", x: 250, y: 550, w: 250, h: 200, doorX: 500, doorY: 650, icon: "fa-gem" },
    { id: "s10", name: "Restrooms", cat: "restroom", class: "store-service", x: 500, y: 400, w: 250, h: 100, doorX: 500, doorY: 450, icon: "fa-restroom" },
    { id: "s11", name: "Coffee Shop", cat: "dining", class: "store-rect", x: 500, y: 500, w: 250, h: 250, doorX: 500, doorY: 625, icon: "fa-coffee" },
    { id: "s12", name: "Cinema", cat: "anchor", class: "store-anchor", x: 750, y: 400, w: 200, h: 350, doorX: 750, doorY: 400, icon: "fa-film" },
];

const corridors = [
    { x: 250, y: 350, w: 500, h: 100 }, // Horizontal main
    { x: 450, y: 50, w: 100, h: 700 }, // Vertical main
];

// Graph nodes for pathfinding
// Skeleton center lines: y=400 (horizontal), x=500 (vertical)
// Intersection at (500, 400)
// Entrance at (500, 780)

const ENTRANCE = { x: 500, y: 780 };
const INTERSECTION = { x: 500, y: 400 };

// State
let currentZoom = 1;
let translateX = 0;
let translateY = 0;
let isDragging = false;
let startX, startY;
let activeStoreId = null;
let idleTimeout;
const IDLE_TIME = 60000; // 1 minute of inactivity resets the kiosk

// DOM Elements
const mapContainer = document.getElementById('map-container');
const directoryList = document.getElementById('directory-list');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');
const categoryBtns = document.querySelectorAll('.cat-btn');
const pathInfo = document.getElementById('path-info');
const screensaver = document.getElementById('screensaver');

// Initialize
function init() {
    renderMap();
    renderDirectory(stores);
    setupEventListeners();
    resetIdleTimer();
    updateClock();
    setInterval(updateClock, 1000);
}

// Map Rendering
function renderMap() {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 1000 800");
    svg.setAttribute("id", "map-svg");

    // Add corridors
    corridors.forEach(c => {
        const rect = document.createElementNS(svgNS, "rect");
        rect.setAttribute("x", c.x);
        rect.setAttribute("y", c.y);
        rect.setAttribute("width", c.w);
        rect.setAttribute("height", c.h);
        rect.setAttribute("class", "store-corridor");
        svg.appendChild(rect);
    });

    // Add path group
    const pathGroup = document.createElementNS(svgNS, "g");
    pathGroup.setAttribute("id", "route-group");
    svg.appendChild(pathGroup);

    // Add stores
    stores.forEach(s => {
        const group = document.createElementNS(svgNS, "g");
        group.setAttribute("class", "store-group");
        group.setAttribute("data-id", s.id);

        // Slightly shrink store rect to show grid lines
        const inset = 2;
        const rect = document.createElementNS(svgNS, "rect");
        rect.setAttribute("x", s.x + inset);
        rect.setAttribute("y", s.y + inset);
        rect.setAttribute("width", s.w - inset * 2);
        rect.setAttribute("height", s.h - inset * 2);
        rect.setAttribute("class", `store-rect ${s.class}`);
        rect.setAttribute("id", `rect-${s.id}`);
        rect.addEventListener("click", () => selectStore(s.id));

        const text = document.createElementNS(svgNS, "text");
        text.setAttribute("x", s.x + s.w / 2);
        text.setAttribute("y", s.y + s.h / 2);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("dominant-baseline", "middle");
        text.setAttribute("class", "store-text");
        text.textContent = s.name;

        group.appendChild(rect);
        group.appendChild(text);
        svg.appendChild(group);
    });

    // Add "You Are Here"
    const yahGroup = document.createElementNS(svgNS, "g");
    yahGroup.setAttribute("transform", `translate(${ENTRANCE.x}, ${ENTRANCE.y})`);

    const yahCircle = document.createElementNS(svgNS, "circle");
    yahCircle.setAttribute("r", 15);
    yahCircle.setAttribute("class", "you-are-here-marker");

    const yahText = document.createElementNS(svgNS, "text");
    yahText.setAttribute("y", 30);
    yahText.setAttribute("text-anchor", "middle");
    yahText.setAttribute("fill", "var(--you-are-here)");
    yahText.setAttribute("font-weight", "bold");
    yahText.setAttribute("font-size", "14px");
    yahText.textContent = "You Are Here";

    yahGroup.appendChild(yahCircle);
    yahGroup.appendChild(yahText);
    svg.appendChild(yahGroup);

    mapContainer.innerHTML = '';
    mapContainer.appendChild(svg);
}

// Directory Rendering
function renderDirectory(list) {
    directoryList.innerHTML = '';

    if (list.length === 0) {
        directoryList.innerHTML = '<div class="no-results">No locations found.</div>';
        return;
    }

    list.forEach(s => {
        const item = document.createElement('div');
        item.className = `dir-item ${activeStoreId === s.id ? 'active' : ''}`;
        item.setAttribute('data-id', s.id);

        item.innerHTML = `
            <div class="dir-item-icon">
                <i class="fas ${s.icon}"></i>
            </div>
            <div class="dir-item-info">
                <div class="dir-item-name">${s.name}</div>
                <div class="dir-item-cat">${s.cat}</div>
            </div>
            <div class="dir-item-action">
                <i class="fas fa-route"></i>
            </div>
        `;

        item.addEventListener('click', () => selectStore(s.id));
        directoryList.appendChild(item);
    });
}

// Interaction Logic
function selectStore(id) {
    resetIdleTimer();
    activeStoreId = id;

    // Update map highlighting
    document.querySelectorAll('.store-rect').forEach(el => el.classList.remove('store-highlight'));
    const rect = document.getElementById(`rect-${id}`);
    if (rect) rect.classList.add('store-highlight');

    // Update directory highlighting
    renderDirectory(getFilteredStores());

    // Draw route
    const store = stores.find(s => s.id === id);
    if (store) drawRoute(store);
}

function getFilteredStores() {
    const query = searchInput.value.toLowerCase();
    const activeCatBtn = document.querySelector('.cat-btn.active');
    const cat = activeCatBtn ? activeCatBtn.getAttribute('data-cat') : 'all';

    return stores.filter(s => {
        const matchesQuery = s.name.toLowerCase().includes(query);
        const matchesCat = cat === 'all' || s.cat === cat;
        return matchesQuery && matchesCat;
    });
}

// Pathfinding & Routing
function drawRoute(store) {
    const svgNS = "http://www.w3.org/2000/svg";
    const routeGroup = document.getElementById('route-group');
    routeGroup.innerHTML = ''; // Clear existing

    // Generate path points
    const pts = [ENTRANCE];
    const dx = store.doorX;
    const dy = store.doorY;

    // All doors are either on x=500 or y=400
    if (dx === INTERSECTION.x) {
        // Door is on vertical corridor
        pts.push({ x: INTERSECTION.x, y: dy });
    } else if (dy === INTERSECTION.y) {
        // Door is on horizontal corridor
        pts.push(INTERSECTION);
        pts.push({ x: dx, y: INTERSECTION.y });
    }

    // Final point inside the store
    pts.push({ x: store.x + store.w/2, y: store.y + store.h/2 });

    // Add path line
    const path = document.createElementNS(svgNS, "polyline");
    const pointsStr = pts.map(p => `${p.x},${p.y}`).join(" ");
    path.setAttribute("points", pointsStr);
    path.setAttribute("class", "route-path");

    routeGroup.appendChild(path);

    // Calculate distance (simple Manhattan distance works well here)
    let dist = 0;
    for(let i=0; i<pts.length-1; i++) {
        dist += Math.abs(pts[i].x - pts[i+1].x) + Math.abs(pts[i].y - pts[i+1].y);
    }

    // 1 pixel = ~0.5 feet roughly for this layout
    const distanceFeet = Math.round(dist * 0.5);
    const timeMins = Math.max(1, Math.round(distanceFeet / 150)); // ~150 ft per min walking

    // Show info
    document.getElementById('dest-name').textContent = store.name;
    document.getElementById('dest-time').textContent = timeMins;
    document.getElementById('dest-dist').textContent = distanceFeet;
    pathInfo.classList.remove('hidden');

    // Center map on destination
    centerMapOn(store.x + store.w/2, store.y + store.h/2);
}

function clearRoute() {
    activeStoreId = null;
    document.getElementById('route-group').innerHTML = '';
    document.querySelectorAll('.store-rect').forEach(el => el.classList.remove('store-highlight'));
    pathInfo.classList.add('hidden');
    renderDirectory(getFilteredStores());
    resetMapView();
}

// Map Controls
let vbX = 0, vbY = 0, vbW = 1000, vbH = 800;

function updateMapTransform() {
    const svg = document.getElementById('map-svg');
    if(svg) {
        // calculate new width and height based on zoom
        const newW = 1000 / currentZoom;
        const newH = 800 / currentZoom;

        // update viewBox
        svg.setAttribute('viewBox', `${vbX} ${vbY} ${newW} ${newH}`);
    }
}

function centerMapOn(x, y) {
    const svg = document.getElementById('map-svg');
    if (!svg) return;

    currentZoom = 2; // zoom in more for path

    const newW = 1000 / currentZoom;
    const newH = 800 / currentZoom;

    // Set viewBox x and y to center around (x,y)
    vbX = x - (newW / 2);
    vbY = y - (newH / 2);

    // Optional bounds checking could go here

    updateMapTransform();
}

function resetMapView() {
    currentZoom = 1;
    vbX = 0;
    vbY = 0;
    updateMapTransform();
}

function changeZoom(delta) {
    const oldZoom = currentZoom;
    currentZoom = Math.max(0.5, Math.min(3, currentZoom + delta));

    if (oldZoom === currentZoom) return;

    // Calculate the center of the current view
    const oldW = 1000 / oldZoom;
    const oldH = 800 / oldZoom;
    const centerX = vbX + oldW / 2;
    const centerY = vbY + oldH / 2;

    // Calculate new dimensions
    const newW = 1000 / currentZoom;
    const newH = 800 / currentZoom;

    // Adjust vbX and vbY to keep the center the same
    vbX = centerX - newW / 2;
    vbY = centerY - newH / 2;

    updateMapTransform();
}

// Setup all event listeners
function setupEventListeners() {
    // Search
    searchInput.addEventListener('input', (e) => {
        resetIdleTimer();
        clearSearchBtn.classList.toggle('hidden', e.target.value === '');
        renderDirectory(getFilteredStores());
    });

    clearSearchBtn.addEventListener('click', () => {
        resetIdleTimer();
        searchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        renderDirectory(getFilteredStores());
    });

    // Categories
    categoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            resetIdleTimer();
            categoryBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderDirectory(getFilteredStores());
        });
    });

    // Route Actions
    document.getElementById('clear-route').addEventListener('click', () => {
        resetIdleTimer();
        clearRoute();
    });

    // Map Zoom Controls
    document.getElementById('zoom-in').addEventListener('click', () => {
        resetIdleTimer();
        changeZoom(0.5);
    });

    document.getElementById('zoom-out').addEventListener('click', () => {
        resetIdleTimer();
        changeZoom(-0.5);
    });

    document.getElementById('reset-view').addEventListener('click', () => {
        resetIdleTimer();
        resetMapView();
    });

    // Map Panning
    mapContainer.addEventListener('mousedown', startDrag);
    mapContainer.addEventListener('touchstart', startDrag, {passive: false});
    window.addEventListener('mousemove', drag);
    window.addEventListener('touchmove', drag, {passive: false});
    window.addEventListener('mouseup', endDrag);
    window.addEventListener('touchend', endDrag);

    // Screensaver dismiss
    screensaver.addEventListener('click', () => {
        screensaver.classList.add('hidden');
        resetIdleTimer();
        clearRoute();
        resetMapView();
        searchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        categoryBtns.forEach(b => b.classList.remove('active'));
        categoryBtns[0].classList.add('active'); // All
        renderDirectory(stores);
    });

    // Catch-all interaction for idle timer
    document.body.addEventListener('click', resetIdleTimer);
    document.body.addEventListener('touchstart', resetIdleTimer, {passive: true});
}

// Drag functionality
function startDrag(e) {
    if (e.target.closest('.map-controls') || e.target.closest('#path-info')) return;

    isDragging = true;
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);

    startX = clientX;
    startY = clientY;
}

function drag(e) {
    if (!isDragging) return;
    e.preventDefault();

    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);

    const dx = clientX - startX;
    const dy = clientY - startY;

    const rect = mapContainer.getBoundingClientRect();
    const mapW = 1000 / currentZoom;
    const mapH = 800 / currentZoom;

    // The SVG uses preserveAspectRatio="xMidYMid meet", so it scales uniformly.
    // The true scale factor from screen pixels to viewBox units is the larger ratio.
    const scale = Math.max(mapW / rect.width, mapH / rect.height);

    vbX -= dx * scale;
    vbY -= dy * scale;

    startX = clientX;
    startY = clientY;

    updateMapTransform();
}

function endDrag() {
    isDragging = false;
}

// Global UI Updates
function updateClock() {
    const now = new Date();
    let hours = now.getHours();
    let minutes = now.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    minutes = minutes < 10 ? '0' + minutes : minutes;
    document.getElementById('clock').textContent = `${hours}:${minutes} ${ampm}`;
}

// Idle Timer Logic
function resetIdleTimer() {
    clearTimeout(idleTimeout);
    screensaver.classList.add('hidden');
    idleTimeout = setTimeout(() => {
        screensaver.classList.remove('hidden');
    }, IDLE_TIME);
}

// Start app
document.addEventListener('DOMContentLoaded', init);