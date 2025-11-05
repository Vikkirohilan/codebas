// Location Tracker Application
class LocationTracker {
    constructor() {
        this.map = null;
        this.marker = null;
        this.watchId = null;
        this.locationHistory = [];
        this.isTracking = false;
        
        this.init();
    }

    init() {
        // Check if geolocation is supported
        if (!navigator.geolocation) {
            this.showError('Geolocation is not supported by your browser');
            return;
        }

        // Initialize UI elements
        this.initializeElements();
        
        // Check initial permission status
        this.checkPermissionStatus();
        
        // Set up event listeners
        this.setupEventListeners();
        
        // Initialize map
        this.initializeMap();
    }

    initializeElements() {
        this.elements = {
            permissionStatus: document.getElementById('permissionStatus'),
            requestPermissionBtn: document.getElementById('requestPermissionBtn'),
            getCurrentLocationBtn: document.getElementById('getCurrentLocationBtn'),
            startTrackingBtn: document.getElementById('startTrackingBtn'),
            stopTrackingBtn: document.getElementById('stopTrackingBtn'),
            locationInfo: document.getElementById('locationInfo'),
            locationHistory: document.getElementById('locationHistory'),
            clearHistoryBtn: document.getElementById('clearHistoryBtn'),
            exportHistoryBtn: document.getElementById('exportHistoryBtn'),
            errorDisplay: document.getElementById('errorDisplay'),
            errorMessage: document.getElementById('errorMessage')
        };
    }

    setupEventListeners() {
        this.elements.requestPermissionBtn.addEventListener('click', () => this.requestPermission());
        this.elements.getCurrentLocationBtn.addEventListener('click', () => this.getCurrentLocation());
        this.elements.startTrackingBtn.addEventListener('click', () => this.startTracking());
        this.elements.stopTrackingBtn.addEventListener('click', () => this.stopTracking());
        this.elements.clearHistoryBtn.addEventListener('click', () => this.clearHistory());
        this.elements.exportHistoryBtn.addEventListener('click', () => this.exportHistory());
    }

    async checkPermissionStatus() {
        try {
            if (navigator.permissions) {
                const result = await navigator.permissions.query({ name: 'geolocation' });
                this.updatePermissionStatus(result.state);
                
                // Listen for permission changes
                result.addEventListener('change', () => {
                    this.updatePermissionStatus(result.state);
                });
            } else {
                this.updatePermissionStatus('prompt');
            }
        } catch (error) {
            console.error('Error checking permission:', error);
            this.updatePermissionStatus('prompt');
        }
    }

    updatePermissionStatus(state) {
        const statusDot = this.elements.permissionStatus.querySelector('.status-dot');
        const statusText = this.elements.permissionStatus.querySelector('.status-text');
        
        // Remove all status classes
        statusDot.classList.remove('granted', 'denied', 'prompt');
        
        switch (state) {
            case 'granted':
                statusDot.classList.add('granted');
                statusText.textContent = 'Location permission granted';
                this.elements.getCurrentLocationBtn.disabled = false;
                this.elements.startTrackingBtn.disabled = false;
                this.elements.requestPermissionBtn.disabled = true;
                break;
            case 'denied':
                statusDot.classList.add('denied');
                statusText.textContent = 'Location permission denied';
                this.elements.getCurrentLocationBtn.disabled = true;
                this.elements.startTrackingBtn.disabled = true;
                this.elements.requestPermissionBtn.disabled = true;
                this.showError('Location permission denied. Please enable it in your browser settings.');
                break;
            case 'prompt':
            default:
                statusDot.classList.add('prompt');
                statusText.textContent = 'Location permission not requested';
                this.elements.getCurrentLocationBtn.disabled = true;
                this.elements.startTrackingBtn.disabled = true;
                this.elements.requestPermissionBtn.disabled = false;
                break;
        }
    }

    requestPermission() {
        this.hideError();
        navigator.geolocation.getCurrentPosition(
            (position) => {
                this.updatePermissionStatus('granted');
                this.displayLocation(position);
                this.showSuccess('Location permission granted successfully!');
            },
            (error) => {
                this.handleLocationError(error);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    }

    getCurrentLocation() {
        this.hideError();
        this.showLoading();
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                this.displayLocation(position);
                this.addToHistory(position);
                this.hideLoading();
            },
            (error) => {
                this.handleLocationError(error);
                this.hideLoading();
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    }

    startTracking() {
        if (this.isTracking) return;
        
        this.hideError();
        this.isTracking = true;
        this.elements.startTrackingBtn.disabled = true;
        this.elements.stopTrackingBtn.disabled = false;
        this.elements.getCurrentLocationBtn.disabled = true;
        
        this.watchId = navigator.geolocation.watchPosition(
            (position) => {
                this.displayLocation(position);
                this.addToHistory(position);
            },
            (error) => {
                this.handleLocationError(error);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
        
        this.showSuccess('Location tracking started');
    }

    stopTracking() {
        if (!this.isTracking) return;
        
        this.isTracking = false;
        this.elements.startTrackingBtn.disabled = false;
        this.elements.stopTrackingBtn.disabled = true;
        this.elements.getCurrentLocationBtn.disabled = false;
        
        if (this.watchId !== null) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }
        
        this.showSuccess('Location tracking stopped');
    }

    displayLocation(position) {
        const { latitude, longitude, accuracy, altitude, altitudeAccuracy, heading, speed } = position.coords;
        const timestamp = new Date(position.timestamp);
        
        // Update location info
        this.elements.locationInfo.innerHTML = `
            <div class="detail-row">
                <span class="detail-label">Latitude:</span>
                <span class="detail-value">${latitude.toFixed(6)}°</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Longitude:</span>
                <span class="detail-value">${longitude.toFixed(6)}°</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Accuracy:</span>
                <span class="detail-value">${accuracy.toFixed(2)} meters</span>
            </div>
            ${altitude !== null ? `
            <div class="detail-row">
                <span class="detail-label">Altitude:</span>
                <span class="detail-value">${altitude.toFixed(2)} meters</span>
            </div>
            ` : ''}
            ${altitudeAccuracy !== null ? `
            <div class="detail-row">
                <span class="detail-label">Altitude Accuracy:</span>
                <span class="detail-value">${altitudeAccuracy.toFixed(2)} meters</span>
            </div>
            ` : ''}
            ${heading !== null ? `
            <div class="detail-row">
                <span class="detail-label">Heading:</span>
                <span class="detail-value">${heading.toFixed(2)}°</span>
            </div>
            ` : ''}
            ${speed !== null ? `
            <div class="detail-row">
                <span class="detail-label">Speed:</span>
                <span class="detail-value">${speed.toFixed(2)} m/s</span>
            </div>
            ` : ''}
            <div class="detail-row">
                <span class="detail-label">Timestamp:</span>
                <span class="detail-value">${timestamp.toLocaleString()}</span>
            </div>
        `;
        
        // Update map
        this.updateMap(latitude, longitude);
    }

    initializeMap() {
        // Initialize Leaflet map
        this.map = L.map('map').setView([0, 0], 2);
        
        // Add OpenStreetMap tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(this.map);
        
        // Add a custom marker icon
        this.markerIcon = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });
    }

    updateMap(latitude, longitude) {
        // Remove existing marker
        if (this.marker) {
            this.map.removeLayer(this.marker);
        }
        
        // Add new marker
        this.marker = L.marker([latitude, longitude], { icon: this.markerIcon })
            .addTo(this.map)
            .bindPopup(`<b>Your Location</b><br>Lat: ${latitude.toFixed(6)}<br>Lng: ${longitude.toFixed(6)}`)
            .openPopup();
        
        // Center map on location
        this.map.setView([latitude, longitude], 15);
    }

    addToHistory(position) {
        const { latitude, longitude, accuracy } = position.coords;
        const timestamp = new Date(position.timestamp);
        
        const historyItem = {
            latitude,
            longitude,
            accuracy,
            timestamp: timestamp.toISOString()
        };
        
        this.locationHistory.unshift(historyItem);
        
        // Limit history to 50 items
        if (this.locationHistory.length > 50) {
            this.locationHistory.pop();
        }
        
        this.updateHistoryDisplay();
    }

    updateHistoryDisplay() {
        if (this.locationHistory.length === 0) {
            this.elements.locationHistory.innerHTML = '<p class="no-data">No location history yet.</p>';
            return;
        }
        
        const historyHTML = this.locationHistory.map((item, index) => {
            const date = new Date(item.timestamp);
            return `
                <div class="history-item">
                    <div class="history-item-header">
                        <span class="history-time">${date.toLocaleTimeString()}</span>
                        <span class="history-coords">${date.toLocaleDateString()}</span>
                    </div>
                    <div class="history-coords">
                        Lat: ${item.latitude.toFixed(6)}°, Lng: ${item.longitude.toFixed(6)}°
                    </div>
                    <div class="history-accuracy">
                        Accuracy: ${item.accuracy.toFixed(2)} meters
                    </div>
                </div>
            `;
        }).join('');
        
        this.elements.locationHistory.innerHTML = historyHTML;
    }

    clearHistory() {
        if (confirm('Are you sure you want to clear all location history?')) {
            this.locationHistory = [];
            this.updateHistoryDisplay();
            this.showSuccess('Location history cleared');
        }
    }

    exportHistory() {
        if (this.locationHistory.length === 0) {
            this.showError('No location history to export');
            return;
        }
        
        const dataStr = JSON.stringify(this.locationHistory, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `location-history-${new Date().toISOString()}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        this.showSuccess('Location history exported successfully');
    }

    handleLocationError(error) {
        let errorMessage = '';
        
        switch (error.code) {
            case error.PERMISSION_DENIED:
                errorMessage = 'Location permission denied. Please enable location access in your browser settings.';
                this.updatePermissionStatus('denied');
                break;
            case error.POSITION_UNAVAILABLE:
                errorMessage = 'Location information is unavailable. Please check your device settings.';
                break;
            case error.TIMEOUT:
                errorMessage = 'Location request timed out. Please try again.';
                break;
            default:
                errorMessage = 'An unknown error occurred while getting your location.';
                break;
        }
        
        this.showError(errorMessage);
    }

    showError(message) {
        this.elements.errorMessage.textContent = message;
        this.elements.errorDisplay.style.display = 'flex';
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            this.hideError();
        }, 5000);
    }

    hideError() {
        this.elements.errorDisplay.style.display = 'none';
    }

    showSuccess(message) {
        // Create a temporary success message
        const successDiv = document.createElement('div');
        successDiv.className = 'error-card';
        successDiv.style.background = '#d4edda';
        successDiv.style.color = '#155724';
        successDiv.style.borderColor = '#c3e6cb';
        successDiv.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <span>${message}</span>
        `;
        
        this.elements.errorDisplay.parentNode.insertBefore(successDiv, this.elements.errorDisplay);
        
        // Remove after 3 seconds
        setTimeout(() => {
            successDiv.remove();
        }, 3000);
    }

    showLoading() {
        this.elements.locationInfo.innerHTML = '<p class="no-data"><i class="fas fa-spinner fa-spin"></i> Getting location...</p>';
    }

    hideLoading() {
        // Loading will be replaced by actual location data
    }
}

// Initialize the application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new LocationTracker();
});
