// backend/src/chatbot-logic.js
const telematicsAPI = require('./telematics-api');

class ChatbotLogic {
    constructor() {
        this.context = {}; // Store conversation context
    }

    async processMessage(message, conversationId = null) {
        console.log('💬 Processing:', message);
        
        try {
            const lowerMessage = message.toLowerCase().trim();
            
            // Command: Greetings
            if (lowerMessage === 'hi' || lowerMessage === 'hello' || 
                lowerMessage === 'hey' || lowerMessage === 'hi there') {
                return `👋 Hello! I'm your Fleet Assistant.\n\n` +
                       `I can help you with:\n` +
                       `• Vehicle locations and status\n` +
                       `• Fleet statistics\n` +
                       `• Searching for specific vehicles\n\n` +
                       `**Quick commands:**\n` +
                       `• "fleet statistics" - Overview of all vehicles\n` +
                       `• "list vehicles" - Show all vehicles\n` +
                       `• "where is [registration]" - Get location\n\n` +
                       `What would you like to know?`;
            }
            
            // Command: Help
            if (lowerMessage.includes('help') || lowerMessage === '?') {
                return this.getHelpMessage();
            }
            
            // Command: List all vehicles
            if (lowerMessage.includes('list') || 
                lowerMessage.includes('all') && lowerMessage.includes('vehicle') ||
                lowerMessage.includes('show') && lowerMessage.includes('fleet') ||
                lowerMessage.includes('show') && lowerMessage.includes('vehicle') ||
                lowerMessage === 'vehicles' ||
                lowerMessage === 'show all') {
                return await this.handleListVehicles();
            }
            
            // Command: Search vehicles
            if (lowerMessage.includes('search') || lowerMessage.includes('find')) {
                const searchTerm = this.extractSearchTerm(lowerMessage);
                if (searchTerm) {
                    return await this.handleSearchVehicles(searchTerm);
                }
            }
            
            // Try intelligent queries FIRST (specific field queries like "what is elock", "fuel level", etc.)
            const intelligentResponse = await this.handleIntelligentQuery(lowerMessage);
            if (intelligentResponse) {
                return intelligentResponse;
            }
            
            // Command: Vehicle status by ID
            const vehicleId = this.extractVehicleId(lowerMessage);
            if (vehicleId) {
                if (lowerMessage.includes('status') || lowerMessage.includes('info')) {
                    return await this.handleVehicleStatus(vehicleId);
                }
                if (lowerMessage.includes('where') || lowerMessage.includes('location')) {
                    return await this.handleVehicleLocation(vehicleId);
                }
                // Default to showing vehicle info
                return await this.handleVehicleStatus(vehicleId);
            }
            
            // Command: Count vehicles / Statistics
            if (lowerMessage.includes('how many') || 
                lowerMessage.includes('count') ||
                lowerMessage.includes('statistics') ||
                lowerMessage.includes('stats') ||
                (lowerMessage.includes('total') && lowerMessage.includes('vehicle')) ||
                lowerMessage === 'fleet' ||
                lowerMessage === 'fleet statistics' ||
                lowerMessage === 'fleet stats') {
                return await this.handleVehicleCount();
            }
            
            // Command: Clear cache
            if (lowerMessage.includes('refresh') || lowerMessage.includes('clear cache')) {
                telematicsAPI.clearCache();
                return "🔄 Cache cleared! Next request will fetch fresh data.";
            }
            
            // Handle general location/status questions without vehicle ID
            if ((lowerMessage.includes('location') || lowerMessage.includes('where')) && 
                !vehicleId) {
                return `📍 To check a vehicle's location, please specify the vehicle registration.\n\n` +
                       `**Examples:**\n` +
                       `• "where is RJ14GQ8341"\n` +
                       `• "location of DL1MA8648"\n` +
                       `• "where is [vehicle registration]"\n\n` +
                       `💡 Type "list vehicles" to see all available vehicles.`;
            }
            
            if ((lowerMessage.includes('status') || lowerMessage.includes('info') || 
                 lowerMessage.includes('detail')) && !vehicleId) {
                return `🚛 To check a vehicle's status, please specify the vehicle registration.\n\n` +
                       `**Examples:**\n` +
                       `• "status of RJ14GQ8341"\n` +
                       `• "info about DL1MA8648"\n` +
                       `• "details of [vehicle registration]"\n\n` +
                       `💡 Type "list vehicles" to see all available vehicles.`;
            }
            
            // Handle generic "what" questions
            if (lowerMessage.startsWith('what') && lowerMessage.includes('vehicle')) {
                return `🤔 I can tell you about your vehicles! Try:\n\n` +
                       `• "list all vehicles" - See your entire fleet\n` +
                       `• "fleet statistics" - Get counts and stats\n` +
                       `• "where is [registration]" - Get location\n` +
                       `• "status of [registration]" - Get full details\n\n` +
                       `Type "help" to see all commands.`;
            }
            
            // Default response
            return this.getDefaultResponse();
            
        } catch (error) {
            console.error('❌ Error in processMessage:', error);
            return "😓 Sorry, I encountered an error. Please try again.";
        }
    }

    extractVehicleId(message) {
        // Look for vehicle registration patterns (e.g., RJ14GN8845, DL1MA8648)
        // Indian vehicle registration format: 2 letters (state) + 2 digits (district) + optional 1-2 letters + 1-4 digits
        const regPatterns = [
            /\b([A-Z]{2}\d{1,2}[A-Z]{0,3}\d{1,4}[A-Z]*)\b/i,  // Registration numbers
            /(?:truck|vehicle|car|unit)[\s#]*(\w+)/i,  // "truck ABC123"
            /[#](\w+)/,  // "#ABC123"
            /id[:\s]*(\w+)/i,  // "id: ABC123"
            /^(\d+)$/  // Just numbers
        ];
        
        for (const pattern of regPatterns) {
            const match = message.match(pattern);
            if (match) {
                return match[1];
            }
        }
        return null;
    }

    extractSearchTerm(message) {
        // Remove command words and get the rest
        const withoutCommand = message.replace(/search|find|for|vehicles?/gi, '').trim();
        return withoutCommand.length > 2 ? withoutCommand : null;
    }

    async handleListVehicles() {
        const result = await telematicsAPI.getAllVehicles();
        
        if (!result.success) {
            return `❌ Sorry, I couldn't fetch the vehicle list. Error: ${result.error}`;
        }
        
        // Extract vehicles array from API response structure
        let vehicles = this.normalizeVehicleArray(result.data);
        
        if (!vehicles || vehicles.length === 0) {
            return "📭 No vehicles found in your fleet.";
        }
        
        // Format response
        let response = `🚛 **Fleet Summary**\n`;
        response += `📊 Total Vehicles: ${vehicles.length}\n`;
        response += `${result.cached ? '📦 (cached data)' : '🔄 (fresh data)'}\n\n`;
        response += `**Vehicle List:**\n`;
        
        // Show first 10 vehicles
        const showVehicles = vehicles.slice(0, 10);
        showVehicles.forEach((v, index) => {
            const id = v.vId || v.id || v.vehicleId || v.vehReg || v.regNo || 'N/A';
            const reg = v.vehReg || v.regNo || v.registration || id;
            const status = v.status || v.vehicleStatus || 'Unknown';
            const statusEmoji = this.getStatusEmoji(status);
            
            response += `${index + 1}. ${statusEmoji} **${reg}**`;
            if (v.location || v.loc) response += ` - 📍 ${v.location || v.loc}`;
            response += `\n`;
        });
        
        if (vehicles.length > 10) {
            response += `\n... and ${vehicles.length - 10} more vehicles. Use "search <term>" to find specific ones.`;
        }
        
        response += `\n\n💡 Try: "status of [registration]" for details`;
        
        return response;
    }

    // Helper to normalize vehicle array from different API response structures
    normalizeVehicleArray(data) {
        // The API returns: { message, success, totalcount, list: [...] }
        if (data.list && Array.isArray(data.list)) {
            return data.list;
        } 
        // Fallback: check other possible structures
        if (data.data) return this.normalizeVehicleArray(data.data);
        if (data.vehicles) return data.vehicles;
        
        // If already an array
        if (Array.isArray(data)) return data;
        
        // Convert object to array if it has numeric/string keys
        if (typeof data === 'object' && data !== null) {
            return Object.values(data);
        }
        
        return [data]; // Single object
    }

    async handleVehicleStatus(vehicleId) {
        const result = await telematicsAPI.getVehicleById(vehicleId);
        
        if (!result.success) {
            return `❌ Vehicle not found matching "${vehicleId}". ${result.availableVehicles ? 
                `\n\nTry one of these: ${result.availableVehicles.slice(0, 5).join(', ')}` : ''}`;
        }
        
        const v = result.data;
        const reg = v.vehReg || v.regNo || v.registration || vehicleId;
        const gpsLoc = v.gpsDtl?.latLngDtl || v.GPSInfo || {};
        const gpsDtl = v.gpsDtl || {};  // Full gpsDtl object has mode, speed, etc.
        const drivers = v.drivers || {};
        
        let response = `🚛 **${reg}**\n\n`;
        
        // Basic Vehicle Info
        if (v.vId) response += `🆔 ID: **${v.vId}**\n`;
        if (v.vehicleState) response += `📊 State: **${v.vehicleState}**\n`;
        
        // Driver Info
        if (drivers.driverName && drivers.driverName !== 'NA' && drivers.driverName !== '') {
            response += `👤 Driver: **${drivers.driverName}**\n`;
            if (drivers.phoneNumber && drivers.phoneNumber !== 'NA') {
                response += `📞 Phone: ${drivers.phoneNumber}\n`;
            }
        }
        
        response += `\n**📍 Location & Status**\n`;
        
        // GPS Location (ensure full precision)
        if (gpsLoc.lat && gpsLoc.lng) {
            const lat = parseFloat(gpsLoc.lat);
            const lng = parseFloat(gpsLoc.lng);
            response += `📌 Coordinates: ${lat}, ${lng}\n`;
            if (gpsLoc.addr) {
                const shortAddr = gpsLoc.addr.length > 80 ? 
                    gpsLoc.addr.substring(0, 80) + '...' : gpsLoc.addr;
                response += `🏠 Address: ${shortAddr}\n`;
            }
            if (gpsLoc.poi && gpsLoc.poi !== 'Outside Geofence') {
                response += `📍 POI: ${gpsLoc.poi}\n`;
            }
            response += `🗺️ [View Map](https://www.google.com/maps?q=${lat},${lng})\n`;
        }
        
        // Movement & Status (these are in gpsDtl root, not latLngDtl)
        response += `\n**🚦 Movement**\n`;
        if (gpsDtl.mode) response += `⏱️ Mode: **${gpsDtl.mode}** (${gpsDtl.modeTime || 'N/A'})\n`;
        if (gpsDtl.speed !== undefined) response += `⚡ Speed: **${gpsDtl.speed} km/h**\n`;
        if (gpsDtl.ignState) response += `🔑 Ignition: **${gpsDtl.ignState}**\n`;
        if (gpsDtl.acState) response += `❄️ AC: **${gpsDtl.acState}**\n`;
        
        // Fuel & Resources
        if (gpsDtl.fuel !== undefined || v.vehicleFuelCapacity) {
            response += `\n**⛽ Resources**\n`;
            if (gpsDtl.fuel !== undefined) {
                const fuelPercent = v.vehicleFuelCapacity ? 
                    `${((gpsDtl.fuel / v.vehicleFuelCapacity) * 100).toFixed(1)}%` : 
                    `${gpsDtl.fuel} L`;
                response += `⛽ Fuel: **${fuelPercent}** (${gpsDtl.fuel}/${v.vehicleFuelCapacity || '?'} L)\n`;
            }
            if (gpsDtl.lastfuelfilled && gpsDtl.lastfuelfilled > 0) {
                response += `⛽ Last Fill: ${gpsDtl.lastfuelfilled.toFixed(1)} L\n`;
            }
        }
        
        // Journey Distance
        if (v.disInKM !== undefined || gpsDtl.jny_distance) {
            response += `📏 Distance: ${v.disInKM || gpsDtl.jny_distance || 0} km\n`;
        }
        
        // Last Update
        if (gpsLoc.gpstime) {
            response += `\n🕐 Last Updated: **${gpsLoc.gpstime}**`;
        }
        
        return response;
    }

    async handleVehicleLocation(vehicleId) {
        const result = await telematicsAPI.getVehicleById(vehicleId);
        
        if (!result.success) {
            return `❌ Vehicle not found matching "${vehicleId}".`;
        }
        
        const v = result.data;
        const reg = v.vehReg || v.regNo || vehicleId;
        const gpsLoc = v.gpsDtl?.latLngDtl || v.GPSInfo || {};
        const gpsDtl = v.gpsDtl || {};
        
        let response = `📍 **${reg} - Current Location**\n\n`;
        
        if (gpsLoc.lat && gpsLoc.lng) {
            const lat = parseFloat(gpsLoc.lat);
            const lng = parseFloat(gpsLoc.lng);
            response += `📌 Coordinates: **${lat}, ${lng}**\n`;
            
            if (gpsLoc.addr) {
                response += `🏠 Address:\n${gpsLoc.addr}\n\n`;
            }
            
            if (gpsLoc.poi) {
                response += `📍 POI: **${gpsLoc.poi}**\n`;
            }
            
            if (gpsDtl.mode) {
                response += `🚦 Status: **${gpsDtl.mode}** (${gpsDtl.modeTime || 'N/A'})\n`;
            }
            
            if (gpsDtl.speed !== undefined) {
                response += `⚡ Speed: **${gpsDtl.speed} km/h**\n`;
            }
            
            if (gpsDtl.ignState) {
                response += `🔑 Ignition: **${gpsDtl.ignState}**\n`;
            }
            
            response += `\n🗺️ [Open in Google Maps](https://www.google.com/maps?q=${lat},${lng})\n`;
            
            if (gpsLoc.gpstime) {
                response += `🕐 Updated: ${gpsLoc.gpstime}`;
            }
        } else if (v.location || v.loc) {
            response += `📍 ${v.location || v.loc}`;
        } else {
            response += `📍 Location data not available.`;
        }
        
        return response;
    }

    async handleSearchVehicles(term) {
        const result = await telematicsAPI.searchVehicles(term);
        
        if (!result.success) {
            return `❌ Search failed: ${result.error}`;
        }
        
        if (result.count === 0) {
            return `🔍 No vehicles found matching "${term}".`;
        }
        
        let response = `🔍 **Search Results for "${term}"**\n`;
        response += `📊 Found ${result.count} vehicle(s)\n\n`;
        
        result.data.slice(0, 5).forEach((v, i) => {
            const id = v.vId || v.id || v.vehicleId || 'N/A';
            const reg = v.vehReg || v.regNo || v.registration || id;
            const status = v.status || v.vehicleStatus || 'Unknown';
            const statusEmoji = this.getStatusEmoji(status);
            
            response += `${i + 1}. ${statusEmoji} **${reg}**\n`;
            if (v.location || v.loc) response += `   📍 ${v.location || v.loc}\n`;
            if (status !== 'Unknown') response += `   Status: ${status}\n`;
        });
        
        if (result.count > 5) {
            response += `\n... and ${result.count - 5} more matches.`;
        }
        
        return response;
    }

    async handleVehicleCount() {
        const result = await telematicsAPI.getAllVehicles();
        
        if (!result.success) {
            return `❌ Could not fetch vehicle count.`;
        }
        
        const vehicles = this.normalizeVehicleArray(result.data);
        const count = vehicles.length;
        const active = vehicles.filter(v => 
            (v.status || '').toLowerCase().includes('active') ||
            (v.ignition === true)
        ).length;
        
        return `📊 **Fleet Statistics**\n\n` +
               `🚛 Total Vehicles: **${count}**\n` +
               `🟢 Active: **${active}**\n` +
               `🔴 Inactive: **${count - active}**\n` +
               `${result.cached ? '📦 (from cache)' : '🔄 (fresh count)'}\n\n` +
               `💡 Try "list vehicles" to see them all.`;
    }

    getStatusEmoji(status) {
        if (!status) return '❓';
        status = status.toLowerCase();
        if (status.includes('active') || status.includes('running')) return '🟢';
        if (status.includes('inactive') || status.includes('stopped')) return '🔴';
        if (status.includes('maintenance')) return '🟡';
        if (status.includes('idle')) return '⏸️';
        return '❓';
    }

    async handleIntelligentQuery(message) {
        // Detect questions about specific vehicle attributes
        const vehicleId = this.extractVehicleId(message);
        
        if (!vehicleId) return null;
        
        // Get vehicle data
        const result = await telematicsAPI.getVehicleById(vehicleId);
        if (!result.success) return null;
        
        const v = result.data;
        const reg = v.vehReg || vehicleId;
        const gpsDtl = v.gpsDtl || {};
        const gpsLoc = v.gpsDtl?.latLngDtl || {};
        const drivers = v.drivers || {};
        
        // Map of keywords to specific data fields
        const fieldMap = {
            // E-Lock
            'elock': () => {
                const elock = gpsDtl.Elock;
                const elockTime = gpsDtl.ElockDataTime;
                return `🔒 **E-Lock Status - ${reg}**\n\n` +
                       `E-Lock: **${elock || 'N/A'}**\n` +
                       `Last Update: ${elockTime || 'N/A'}`;
            },
            
            // Voltage & Battery
            'voltage': () => {
                const volt = gpsDtl.volt;
                const mainPower = gpsDtl.main_powervoltage;
                const battery = gpsDtl.percentageBttry;
                return `🔋 **Voltage & Battery - ${reg}**\n\n` +
                       `Voltage: **${volt !== null ? volt + 'V' : 'N/A'}**\n` +
                       `Main Power: **${mainPower || 0}V**\n` +
                       `Battery: **${battery || 'N/A'}**`;
            },
            
            'battery': () => {
                const battery = gpsDtl.percentageBttry;
                return `🔋 **Battery - ${reg}**\n\nBattery Level: **${battery || 'N/A'}**`;
            },
            
            // Temperature
            'temperature': () => {
                const temp = gpsDtl.temperature;
                return `🌡️ **Temperature - ${reg}**\n\nTemperature: **${temp !== null ? temp + '°C' : 'N/A'}**`;
            },
            
            // AdBlue
            'adblue': () => {
                const adblue = gpsDtl.adblue;
                const capacity = v.vehicleAdblueCapacity;
                return `💧 **AdBlue - ${reg}**\n\n` +
                       `AdBlue: **${adblue !== null ? adblue + 'L' : 'N/A'}**\n` +
                       `Capacity: **${capacity || 'N/A'} L**`;
            },
            
            // Model
            'model': () => {
                const model = gpsDtl.model;
                return `📱 **Device Model - ${reg}**\n\nModel: **${model || 'N/A'}**`;
            },
            
            // Angle/Direction
            'angle': () => {
                const angle = gpsDtl.angle;
                return `🧭 **Direction - ${reg}**\n\nAngle: **${angle !== undefined ? angle + '°' : 'N/A'}**`;
            },
            
            'direction': () => {
                const angle = gpsDtl.angle;
                let direction = 'N/A';
                if (angle !== undefined) {
                    if (angle >= 337.5 || angle < 22.5) direction = 'North';
                    else if (angle >= 22.5 && angle < 67.5) direction = 'North-East';
                    else if (angle >= 67.5 && angle < 112.5) direction = 'East';
                    else if (angle >= 112.5 && angle < 157.5) direction = 'South-East';
                    else if (angle >= 157.5 && angle < 202.5) direction = 'South';
                    else if (angle >= 202.5 && angle < 247.5) direction = 'South-West';
                    else if (angle >= 247.5 && angle < 292.5) direction = 'West';
                    else if (angle >= 292.5 && angle < 337.5) direction = 'North-West';
                }
                return `🧭 **Direction - ${reg}**\n\n` +
                       `Heading: **${direction}** (${angle}°)`;
            },
            
            // Halting time
            'halting': () => {
                const haltedSince = gpsDtl.hatledSince;
                const haltingHrs = gpsDtl.HaltingInHRS;
                return `⏸️ **Halting Info - ${reg}**\n\n` +
                       `Halted Since: **${haltedSince || 'N/A'}**\n` +
                       `Halting Hours: **${haltingHrs || 'N/A'} hrs**`;
            },
            
            // Installation date
            'installation': () => {
                const installDate = v.dateOfinstallation;
                return `📅 **Installation - ${reg}**\n\nInstalled: **${installDate || 'N/A'}**`;
            },
            
            // Controller
            'controller': () => {
                const controller = gpsDtl.controllernum;
                const mergeId = v.controllermergeId;
                return `🎛️ **Controller - ${reg}**\n\n` +
                       `Controller Number: **${controller || 'N/A'}**\n` +
                       `Merge ID: **${mergeId || 'N/A'}**`;
            },
            
            // GPS Status
            'gps status': () => {
                const gpsStatus = gpsDtl.gpsStatus;
                const cellId = gpsDtl.cellId;
                return `📡 **GPS Status - ${reg}**\n\n` +
                       `GPS Status: **${gpsStatus !== undefined ? (gpsStatus === 1 ? 'Active' : 'Inactive') : 'N/A'}**\n` +
                       `Cell ID: **${cellId || 'N/A'}**`;
            },
            
            // Alert Count
            'alert': () => {
                const alertCount = gpsDtl.alertCount;
                return `🚨 **Alerts - ${reg}**\n\nAlert Count: **${alertCount !== undefined ? alertCount : 'N/A'}**`;
            },
            
            // Yesterday KM
            'yesterday': () => {
                const yesterdayKM = gpsDtl.Yesterday_KM;
                return `📏 **Yesterday Distance - ${reg}**\n\nDistance: **${yesterdayKM !== undefined ? yesterdayKM + ' km' : 'N/A'}**`;
            },
            
            // Mode time
            'mode time': () => {
                const mode = gpsDtl.mode;
                const modeTime = gpsDtl.modeTime;
                const modeFormat = gpsDtl.modeTimeFormat;
                return `⏱️ **Mode Duration - ${reg}**\n\n` +
                       `Current Mode: **${mode || 'N/A'}**\n` +
                       `Duration: **${modeTime || 'N/A'}** (${modeFormat || 'N/A'})`;
            },
            
            // Transporter/Vendor
            'transporter': () => {
                const vendor = v.transporterVendor;
                return `🏢 **Transporter - ${reg}**\n\nVendor: **${vendor || 'N/A'}**`;
            },
            
            // Epoch time
            'epoch': () => {
                const epoch = gpsLoc.epochtime;
                return `🕐 **Epoch Time - ${reg}**\n\nEpoch: **${epoch || 'N/A'}**`;
            }
        };
        
        // Check which field is being asked about
        const lowerMsg = message.toLowerCase();
        
        for (const [keyword, handler] of Object.entries(fieldMap)) {
            if (lowerMsg.includes(keyword)) {
                return handler();
            }
        }
        
        // Existing intelligent queries for fuel, speed, driver, etc.
        if (lowerMsg.includes('fuel') || lowerMsg.includes('petrol') || lowerMsg.includes('diesel')) {
            let response = `⛽ **Fuel Status - ${reg}**\n\n`;
            if (gpsDtl.fuel !== undefined && v.vehicleFuelCapacity) {
                const fuelPercent = ((gpsDtl.fuel / v.vehicleFuelCapacity) * 100).toFixed(1);
                response += `Current Fuel: **${fuelPercent}%** (${gpsDtl.fuel}/${v.vehicleFuelCapacity} L)\n`;
            } else if (gpsDtl.fuel !== undefined) {
                response += `Fuel: **${gpsDtl.fuel} L**\n`;
            } else {
                response += `Fuel data not available\n`;
            }
            
            if (gpsDtl.lastfuelfilled && gpsDtl.lastfuelfilled > 0) {
                response += `Last Fill: ${gpsDtl.lastfuelfilled.toFixed(1)} L`;
            }
            return response;
        }
        
        if (lowerMsg.includes('speed')) {
            return `⚡ **Speed - ${reg}**\n\n` +
                   `Current Speed: **${gpsDtl.speed || 0} km/h**\n` +
                   `Mode: **${gpsDtl.mode || 'Unknown'}**\n` +
                   `Ignition: **${gpsDtl.ignState || 'Unknown'}**`;
        }
        
        if (lowerMsg.includes('driver')) {
            if (drivers.driverName && drivers.driverName !== 'NA' && drivers.driverName !== '') {
                return `👤 **Driver - ${reg}**\n\n` +
                       `Name: **${drivers.driverName}**\n` +
                       `Phone: **${drivers.phoneNumber || 'N/A'}**`;
            } else {
                return `👤 **Driver - ${reg}**\n\nNo driver assigned`;
            }
        }
        
        if (lowerMsg.includes('ac') || lowerMsg.includes('air condition')) {
            return `❄️ **AC Status - ${reg}**\n\nAC: **${gpsDtl.acState || 'Unknown'}**`;
        }
        
        if (lowerMsg.includes('ignition')) {
            return `🔑 **Ignition - ${reg}**\n\nIgnition: **${gpsDtl.ignState || 'Unknown'}**`;
        }
        
        return null; // No intelligent match found
    }

    getHelpMessage() {
        return `🤖 **Telematics Chatbot - I can answer questions about your fleet!**\n\n` +
               `**Vehicle Queries:**\n` +
               `• "list all vehicles" or "show vehicles"\n` +
               `• "status of RJ14GQ8341" - Get vehicle details\n` +
               `• "where is DL1MA8648" - Get vehicle location\n` +
               `• "search RJ14" - Find vehicles by registration\n` +
               `• "fleet statistics" or "how many vehicles"\n\n` +
               `**System:**\n` +
               `• "refresh" - Get fresh data\n` +
               `• "help" - Show this message\n\n` +
               `💡 Just ask naturally - I'll understand!`;
    }

    getDefaultResponse() {
        return `I'm not sure how to help with that. Try asking:\n` +
               `• "fleet statistics"\n` +
               `• "list all vehicles"\n` +
               `• "status of [vehicle registration]"\n` +
               `• "where is [vehicle registration]"\n` +
               `• "search [term]"\n\n` +
               `Type "help" for more examples.`;
    }
}

module.exports = new ChatbotLogic();
