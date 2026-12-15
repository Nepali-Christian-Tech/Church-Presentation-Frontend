import dotenv from 'dotenv';
import { createSlideServer } from './app.js';
import { loadConfig } from './utils/index.js';

dotenv.config({ quiet: true });

const config = loadConfig();
const { server, allowedCidrs } = createSlideServer(config);

server.listen(config.SERVER_PORT, config.SERVER_HOST, () => {
    console.log(`WebSocket server running on http://${config.SERVER_HOST}:${config.SERVER_PORT}`);
    console.log(`Allowed networks: ${allowedCidrs.join(', ')}`);
    console.log(`Control PIN: ${config.ROOM_PIN ? 'required' : 'not set'}`);
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
