import { Injectable, OnDestroy, signal } from '@angular/core';
import { ClientRole, ProjectorCountPayload, SlidePayload, SocketEvents } from '@slideshow/lib';
import { Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { resolveSocketUrl } from './socket-url';

export const PIN_STORAGE_KEY = 'church-presentation.room-pin';

/** Connection to the slide relay server for either the control screen or a projector. */
@Injectable({ providedIn: 'root' })
export class LiveSocketService implements OnDestroy {
    readonly connected = signal(false);
    readonly projectorCount = signal(0);
    /** Last connection error message, if any. */
    readonly error = signal<string | null>(null);
    /** The server requires a PIN for control clients and the current one is missing or wrong. */
    readonly pinRejected = signal(false);

    private readonly slidesSubject = new Subject<SlidePayload>();
    /** Slides broadcast by the server (also the remembered slide right after connecting). */
    readonly slides$ = this.slidesSubject.asObservable();

    private socket: Socket | null = null;
    private pin = this.readPin();

    readonly url = resolveSocketUrl(environment.websocketUrl, window.location, environment.websocketPort);

    connect(role: ClientRole): void {
        this.disconnect();
        const socket = io(this.url, {
            // A function so that a new PIN is used on the next (re)connect.
            auth: (cb) => cb(role === 'control' ? { role, pin: this.pin } : { role }),
            reconnectionDelayMax: 5000,
        });

        socket.on('connect', () => {
            this.connected.set(true);
            this.error.set(null);
            this.pinRejected.set(false);
        });
        socket.on('disconnect', () => this.connected.set(false));
        socket.on('connect_error', (err: Error & { data?: { code?: string } }) => {
            this.connected.set(false);
            this.error.set(err.message);
            if (err.data?.code === 'INVALID_PIN' || err.message === 'Invalid PIN') this.pinRejected.set(true);
        });
        socket.on(SocketEvents.UPDATE_SLIDE, (payload: SlidePayload) => this.slidesSubject.next(payload));
        socket.on(SocketEvents.PROJECTOR_COUNT, (payload: ProjectorCountPayload) =>
            this.projectorCount.set(Number(payload?.count) || 0));

        this.socket = socket;
    }

    /** Store a PIN and retry the connection with it. */
    setPin(pin: string): void {
        this.pin = pin.trim();
        try {
            localStorage.setItem(PIN_STORAGE_KEY, this.pin);
        } catch {
            // ignore
        }
        if (this.socket && !this.socket.connected) this.socket.connect();
    }

    sendSlide(payload: SlidePayload): void {
        if (this.socket?.connected) this.socket.emit(SocketEvents.SLIDE_CHANGE, payload);
    }

    disconnect(): void {
        this.socket?.removeAllListeners();
        this.socket?.disconnect();
        this.socket = null;
        this.connected.set(false);
    }

    ngOnDestroy(): void {
        this.disconnect();
        this.slidesSubject.complete();
    }

    private readPin(): string {
        try {
            return localStorage.getItem(PIN_STORAGE_KEY) ?? '';
        } catch {
            return '';
        }
    }
}
