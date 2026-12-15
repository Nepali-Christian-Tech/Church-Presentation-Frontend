import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { Server } from 'socket.io';
import {
    CLIENT_ROLES,
    CONNECTION_STATUS,
    PAYLOAD_LIMITS,
    SOCKET_EVENTS,
    createSubnetMatcher,
    defaultAllowedCidrs,
    pinMatches,
    validateSlidePayload,
} from './utils/index.js';

const PROJECTOR_ROOM = 'projectors';

const log = (message) => console.log(`[${new Date().toISOString()}] ${message}`);

/** Read the client role from handshake auth (preferred) or query string. */
export function readRole(handshake) {
    const role = handshake?.auth?.role ?? handshake?.query?.role;
    return Object.values(CLIENT_ROLES).includes(role) ? role : CLIENT_ROLES.VIEWER;
}

/**
 * Create the HTTP + Socket.IO server without listening.
 * @param {ReturnType<import('./utils/constant.js').loadConfig>} config
 */
export function createSlideServer(config) {
    const app = express();
    app.disable('x-powered-by');

    const allowedCidrs = config.ALLOWED_CIDRS.length ? config.ALLOWED_CIDRS : defaultAllowedCidrs();
    const isAllowed = createSubnetMatcher(allowedCidrs);

    const state = { lastSlide: null };

    const server = http.createServer(app);
    const io = new Server(server, {
        maxHttpBufferSize: PAYLOAD_LIMITS.MAX_BYTES * 2,
        cors: {
            // No list configured: reflect the request origin. Access is still limited by ALLOWED_CIDRS.
            origin: config.CLIENT_ORIGINS.length ? config.CLIENT_ORIGINS : true,
            methods: config.CORS_METHODS,
        },
    });

    const projectorCount = () => io.sockets.adapter.rooms.get(PROJECTOR_ROOM)?.size ?? 0;
    const broadcastProjectorCount = () => io.emit(SOCKET_EVENTS.PROJECTOR_COUNT, { count: projectorCount() });

    app.get('/health', (_req, res) => {
        res.json({ status: 'ok', projectors: projectorCount(), hasSlide: state.lastSlide !== null });
    });

    if (config.STATIC_DIR) {
        const staticDir = path.resolve(config.STATIC_DIR);
        const indexFile = path.join(staticDir, 'index.html');
        if (fs.existsSync(indexFile)) {
            app.use(express.static(staticDir, { index: 'index.html' }));
            // SPA fallback for client side routes such as /control and /projector.
            app.get(/^\/(?!socket\.io\/).*/, (_req, res) => res.sendFile(indexFile));
            log(`Serving static app from ${staticDir}`);
        } else {
            log(`STATIC_DIR ${staticDir} has no index.html; static hosting disabled`);
        }
    }

    io.use((socket, next) => {
        const clientIP = socket.handshake.address;
        if (!isAllowed(clientIP)) {
            log(`Rejected ${clientIP}: not in allowed networks`);
            const error = new Error('Connection not allowed from this IP');
            error.data = CONNECTION_STATUS.ERROR;
            return next(error);
        }

        const role = readRole(socket.handshake);
        if (role === CLIENT_ROLES.CONTROL && config.ROOM_PIN && !pinMatches(socket.handshake.auth?.pin, config.ROOM_PIN)) {
            log(`Rejected control client ${clientIP}: wrong PIN`);
            const error = new Error('Invalid PIN');
            error.data = { status: 'error', message: 'Invalid PIN', code: 'INVALID_PIN' };
            return next(error);
        }

        socket.data.role = role;
        return next();
    });

    io.on('connection', (socket) => {
        const role = socket.data.role;
        log(`Client connected: ${socket.id} (${role})`);
        socket.emit(SOCKET_EVENTS.CONNECTION_STATUS, CONNECTION_STATUS.SUCCESS);

        if (role === CLIENT_ROLES.PROJECTOR) {
            socket.join(PROJECTOR_ROOM);
            broadcastProjectorCount();
        } else {
            socket.emit(SOCKET_EVENTS.PROJECTOR_COUNT, { count: projectorCount() });
        }

        // A late or reloaded screen immediately shows what is live.
        if (state.lastSlide) {
            socket.emit(SOCKET_EVENTS.UPDATE_SLIDE, state.lastSlide);
        }

        socket.on(SOCKET_EVENTS.SLIDE_CHANGE, (data) => {
            if (role !== CLIENT_ROLES.CONTROL) {
                log(`Ignored slide from non-control client ${socket.id}`);
                return;
            }
            const slide = validateSlidePayload(data);
            if (!slide) {
                log(`Dropped invalid slide payload from ${socket.id}`);
                return;
            }
            state.lastSlide = slide;
            socket.broadcast.emit(SOCKET_EVENTS.UPDATE_SLIDE, slide);
        });

        socket.on('disconnect', () => {
            log(`Client disconnected: ${socket.id} (${role})`);
            if (role === CLIENT_ROLES.PROJECTOR) broadcastProjectorCount();
        });
    });

    return { app, server, io, state, allowedCidrs };
}
