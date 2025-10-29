# Poker Planning Application

A simple and elegant poker planning (estimation) application built with Node.js, Express, and WebSockets. Perfect for agile teams to estimate user stories collaboratively in real-time.

## Features

- 🎯 **Simple & Clean Interface** - Easy to use, no distractions
- 🔄 **Real-time Updates** - WebSocket-based instant synchronization
- 👥 **Multi-user Support** - Multiple participants in the same room
- 🏠 **Room-based Sessions** - Create and share rooms via URL
- 🃏 **Standard Fibonacci Votes** - 1, 2, 3, 5, 8, 13, and ☕ (coffee break)
- 🔒 **Anonymous Voting** - Votes are hidden until reveal
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile
- ⚡ **Cloud Run Optimized** - Keep-alive mechanism prevents disconnections

## Quick Start

### Local Development

1. **Install dependencies:**
```bash
npm install
```

2. **Run the server:**
```bash
npm start
```

3. **Open your browser:**
```
http://localhost:8080
```

## Deployment to Google Cloud Run

### Prerequisites

- [Google Cloud SDK](https://cloud.google.com/sdk/docs/install) installed
- A Google Cloud project with billing enabled
- Docker installed (optional, Cloud Build will handle it)

### Deployment Steps

1. **Authenticate with Google Cloud:**
```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
```

2. **Enable required APIs:**
```bash
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
```

3. **Deploy to Cloud Run:**

```bash
gcloud iam service-accounts create poker-planning
```

```bash
gcloud run deploy poker-planning \
  --source . \
  --platform managed \
  --region europe-west1 \
  --allow-unauthenticated \
  --port 8080
```

The deployment will:
- Build the Docker image using Cloud Build
- Deploy to Cloud Run
- Provide you with a public URL

4. **Access your application:**

After deployment, you'll receive a URL like:
```
https://poker-planning-xxxxx-uc.a.run.app
```

### Manual Docker Build (Alternative)

If you prefer to build the Docker image manually:

1. **Build the image:**
```bash
docker build -t gcr.io/YOUR_PROJECT_ID/poker-planning .
```

2. **Push to Google Container Registry:**
```bash
docker push gcr.io/YOUR_PROJECT_ID/poker-planning
```

3. **Deploy:**
```bash
gcloud run deploy poker-planning \
  --image gcr.io/YOUR_PROJECT_ID/poker-planning \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080
```

### Configuration

Cloud Run automatically sets the `PORT` environment variable. The application is configured to use `process.env.PORT || 8080`.

### Keep-Alive Mechanism

The application includes a smart keep-alive mechanism to prevent Cloud Run from scaling to 0 while users are connected:

- **Automatic activation**: When the first WebSocket client connects
- **Ping interval**: Every 4 minutes (Cloud Run timeout is typically 5 minutes)
- **Automatic deactivation**: When the last client disconnects
- **Resource efficient**: Only runs when needed, no unnecessary costs

This ensures that active planning sessions remain uninterrupted without wasting resources when the app is idle.

### Cost Considerations

Google Cloud Run pricing is based on:
- **Request count** - First 2 million requests per month are free
- **CPU time** - Billed per 100ms of CPU time used
- **Memory** - Billed per GB-second
- **Network** - Egress charges may apply

For low to moderate usage, Cloud Run's free tier should cover most costs.

## How to Use

### Creating a Room

1. Open the application
2. Enter your name
3. Click "Create New Room"
4. Share the room link with your team

### Joining a Room

1. Open the shared room link, or
2. Enter the room ID manually
3. Enter your name
4. Click "Join Room"

### Voting

1. Select your estimate (1, 2, 3, 5, 8, 13, or ☕)
2. Wait for all participants to vote
3. Click "Reveal Votes" to show everyone's estimates
4. Click "Reset Round" to start a new estimation

## Architecture

### Backend (Node.js)

- **Express** - HTTP server and static file serving
- **ws** - WebSocket server for real-time communication
- **Room Management** - In-memory room and participant tracking
- **Keep-Alive System** - Prevents Cloud Run scale-to-zero during active sessions

### Frontend

- **Pure HTML/CSS/JavaScript** - No framework dependencies
- **WebSocket Client** - Real-time connection to backend
- **Responsive Design** - Mobile-first approach

### WebSocket Protocol

The application uses JSON messages over WebSocket:

**Client → Server:**
- `create_room` - Create a new room
- `join_room` - Join an existing room
- `vote` - Submit a vote
- `reveal` - Reveal all votes
- `reset` - Reset the round

**Server → Client:**
- `connected` - Connection established
- `room_created` - Room created with ID
- `joined` - Successfully joined room
- `state` - Current room state update
- `error` - Error message

## Project Structure

```
poker-planning/
├── server.js           # Main server file
├── public/             # Frontend files
│   └── index.html      # Single-page application
├── package.json        # Dependencies and scripts
├── Dockerfile          # Container configuration
├── .dockerignore       # Docker ignore patterns
├── .gitignore          # Git ignore patterns
└── README.md           # This file
```

## Environment Variables

- `PORT` - Server port (default: 8080, automatically set by Cloud Run)

## Limitations

- **In-memory storage** - Rooms are stored in memory and will be lost on restart
- **No persistence** - No database, all data is ephemeral
- **No authentication** - Anyone with the room link can join

## Future Enhancements

Potential improvements:
- [ ] Room persistence with Redis or database
- [ ] Export results to CSV/JSON
- [ ] Custom voting scales
- [ ] Timer for voting rounds
- [ ] User authentication
- [ ] Room password protection
- [ ] Voting history and analytics

## License

MIT License - see LICENSE file for details

## Support

For issues or questions, please open an issue on the repository.
