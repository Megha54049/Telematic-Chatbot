// backend/src/telematics-api.js
const axios = require('axios');
require('dotenv').config();

class TelematicsAPI {
    constructor() {
        this.baseURL = process.env.TELEMATICS_API_URL;
        this.token = process.env.TELEMATICS_API_TOKEN;
        this.userid = process.env.TELEMATICS_USERID;
        
        // Create axios instance with default config
        this.client = axios.create({
            baseURL: this.baseURL,
            timeout: 15000, // 15 seconds
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });

        // Cache for vehicle data
        this.vehicleCache = null;
        this.cacheTime = null;
        this.cacheDuration = 5 * 60 * 1000; // 5 minutes
    }

    // Get list of all vehicles
    async getAllVehicles() {
        try {
            // Check cache first
            if (this.vehicleCache && this.cacheTime && 
                (Date.now() - this.cacheTime < this.cacheDuration)) {
                console.log('📦 Returning cached vehicle data');
                return {
                    success: true,
                    data: this.vehicleCache,
                    cached: true,
                    timestamp: new Date().toISOString()
                };
            }

            console.log('🔄 Fetching vehicles from API...');
            
            // Build URL with parameters
            const url = `/trackingDashboard/getListVehiclesmob?token=${this.token}&userid=${this.userid}&puserid=1&mode=`;
            
            console.log('📡 Calling:', this.baseURL + url);
            
            const response = await this.client.get(url);
            
            // Update cache
            this.vehicleCache = response.data;
            this.cacheTime = Date.now();
            
            console.log('✅ API Response received');
            
            return {
                success: true,
                data: response.data,
                cached: false,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('❌ Error fetching vehicles:', error.message);
            
            // Return cache if available even if expired
            if (this.vehicleCache) {
                console.log('⚠️ Using expired cache due to API error');
                return {
                    success: true,
                    data: this.vehicleCache,
                    cached: true,
                    expired: true,
                    error: error.message,
                    timestamp: new Date().toISOString()
                };
            }
            
            return {
                success: false,
                error: error.response?.data?.message || error.message,
                statusCode: error.response?.status || 500,
                timestamp: new Date().toISOString()
            };
        }
    }

    // Get vehicle by ID
    async getVehicleById(vehicleId) {
        try {
            const result = await this.getAllVehicles();
            
            if (!result.success) {
                return result;
            }
            
            // Handle API response structure: data.list contains the vehicles array
            let vehicles = result.data;
            
            // The API returns: { message, success, totalcount, list: [...] }
            if (vehicles.list && Array.isArray(vehicles.list)) {
                vehicles = vehicles.list;
            } 
            // Fallback: check other possible structures
            else if (vehicles.data) {
                vehicles = vehicles.data;
            }
            else if (vehicles.vehicles) {
                vehicles = vehicles.vehicles;
            }
            // Ensure we're working with an array
            else if (!Array.isArray(vehicles)) {
                if (typeof vehicles === 'object' && vehicles !== null) {
                    vehicles = Object.values(vehicles);
                } else {
                    vehicles = [vehicles];
                }
            }
            
            // Normalize vehicleId for case-insensitive comparison
            const searchId = String(vehicleId).toLowerCase();
            
            // First try exact match (case-insensitive)
            let vehicle = vehicles.find(v => {
                const checks = [
                    v.vId, v.id, v.vehicleId, v.vehicleid,
                    v.vehReg, v.regNo, v.registration
                ];
                
                return checks.some(field => 
                    field && String(field).toLowerCase() === searchId
                );
            });
            
            // If no exact match, try partial match (search ID is contained in vehicle registration)
            if (!vehicle) {
                vehicle = vehicles.find(v => {
                    const checks = [
                        v.vehReg, v.regNo, v.registration
                    ];
                    
                    return checks.some(field => 
                        field && String(field).toLowerCase().includes(searchId)
                    );
                });
            }
            
            if (vehicle) {
                return {
                    success: true,
                    data: vehicle,
                    timestamp: new Date().toISOString()
                };
            }
            
            return {
                success: false,
                error: `Vehicle ${vehicleId} not found`,
                availableVehicles: vehicles.slice(0, 10).map(v => 
                    v.vehReg || v.regNo || v.id || v.vId
                ).filter(Boolean)
            };
            
        } catch (error) {
            return {
                success: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    // Search vehicles by query
    async searchVehicles(query) {
        try {
            const result = await this.getAllVehicles();
            
            if (!result.success) {
                return result;
            }
            
            // Handle API response structure: data.list contains the vehicles array
            let vehicles = result.data;
            const queryLower = query.toLowerCase();
            
            // The API returns: { message, success, totalcount, list: [...] }
            if (vehicles.list && Array.isArray(vehicles.list)) {
                vehicles = vehicles.list;
            } 
            // Fallback: check other possible structures
            else if (vehicles.data) {
                vehicles = vehicles.data;
            }
            else if (vehicles.vehicles) {
                vehicles = vehicles.vehicles;
            }
            // Ensure we're working with an array
            else if (!Array.isArray(vehicles)) {
                if (typeof vehicles === 'object' && vehicles !== null) {
                    vehicles = Object.values(vehicles);
                } else {
                    vehicles = [vehicles];
                }
            }
            
            // Search in multiple fields
            const matches = vehicles.filter(v => {
                const searchableFields = [
                    v.vId, v.id, v.vehicleId, v.regNo, v.registration, v.vehReg,
                    v.name, v.vehicleName, v.model, v.make,
                    v.status, v.location, v.driver
                ].filter(Boolean).map(f => String(f).toLowerCase());
                
                return searchableFields.some(field => field.includes(queryLower));
            });
            
            return {
                success: true,
                data: matches,
                count: matches.length,
                query: query,
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            return {
                success: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    // Clear cache
    clearCache() {
        this.vehicleCache = null;
        this.cacheTime = null;
        console.log('🗑️ Cache cleared');
    }
}

module.exports = new TelematicsAPI();
