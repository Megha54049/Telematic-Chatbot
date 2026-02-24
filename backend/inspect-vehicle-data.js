// Inspect actual vehicle data structure from API
const telematicsAPI = require('./src/telematics-api');

async function inspectVehicleData() {
    console.log('🔍 Inspecting Vehicle Data Structure\n');
    
    const result = await telematicsAPI.getAllVehicles();
    
    if (!result.success) {
        console.error('❌ Failed to fetch vehicles:', result.error);
        return;
    }
    
    const vehicles = result.data.list || result.data;
    
    console.log(`📊 Total vehicles: ${vehicles.length}\n`);
    console.log('🚛 Sample Vehicle #1 (all fields):\n');
    console.log(JSON.stringify(vehicles[0], null, 2));
    
    console.log('\n\n🚛 Sample Vehicle #2 (all fields):\n');
    console.log(JSON.stringify(vehicles[1], null, 2));
    
    // Get all unique field names across vehicles
    const allFields = new Set();
    vehicles.forEach(v => {
        Object.keys(v).forEach(key => allFields.add(key));
    });
    
    console.log('\n\n📋 All available fields across all vehicles:');
    console.log(Array.from(allFields).sort().join(', '));
}

inspectVehicleData().catch(console.error);
