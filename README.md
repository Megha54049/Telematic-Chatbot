# Telematic Chatbot

A chatbot application for querying vehicle telematics data using natural language processing.

## Features

- 🚗 Vehicle data queries through natural language
- 💬 Interactive chatbot interface
- 🔍 Intelligent query parsing and matching
- 📊 Integration with Supabase for data storage
- 🔌 Real-time vehicle telematics API

## Project Structure

```
Telematic chatbot/
├── backend/
│   ├── src/
│   │   ├── index.js           # Main server entry point
│   │   ├── chatbot-logic.js   # Chatbot intelligence
│   │   ├── telematics-api.js  # API for vehicle data
│   │   └── supabase.js        # Database connection
│   ├── test-*.js              # Test files
│   └── package.json           # Dependencies
└── frontend/
    ├── index.html             # Main UI
    ├── app.js                 # Frontend logic
    └── style.css              # Styling
```

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Megha54049/Telematic-Chatbot.git
   cd Telematic-Chatbot
   ```

2. Install backend dependencies:
   ```bash
   cd backend
   npm install
   ```

3. Set up environment variables:
   - Create a `.env` file in the backend directory
   - Add your Supabase credentials

4. Start the backend server:
   ```bash
   npm start
   ```

5. Open the frontend:
   - Open `frontend/index.html` in your browser

## Technologies Used

- **Backend**: Node.js, Express
- **Database**: Supabase
- **Frontend**: HTML, CSS, JavaScript
- **API Integration**: Vehicle Telematics API

## Usage

Ask questions about vehicles in natural language:
- "Show me vehicle details for TN01AB1234"
- "What is the status of all vehicles?"
- "Check elock data for vehicle TN02CD5678"

## Latest Updates

- Initial commit: Telematic chatbot with backend and frontend (Feb 24, 2026)

## License

Private Repository

## Author

Megha (MeghaFalcon)
