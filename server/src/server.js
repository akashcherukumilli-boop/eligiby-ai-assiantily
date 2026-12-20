import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { initFirebaseAdmin } from './config/firebase.js';

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  initFirebaseAdmin();

  try {
    await connectDB();
  } catch (err) {
    console.error('[Startup] Failed to connect to MongoDB:', err.message);
    console.error('[Startup] Check MONGODB_URI in server/.env and ensure MongoDB is running.');
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log(`[Server] Eligify AI API running on http://localhost:${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
