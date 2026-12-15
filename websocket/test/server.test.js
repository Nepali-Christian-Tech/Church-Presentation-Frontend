import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { io as connect } from 'socket.io-client';
import { createSlideServer } from '../app.js';
import { loadConfig, SOCKET_EVENTS } from '../utils/index.js';

const slide = (index) => ({
    kind: 'song', itemTitle: 'Test song', label: 'Verse 1', lines: ['मसीह-मसीहको लागि'],
    romanLines: ['masih-masih-ko laagi'], index, total: 4, showRoman: true,
});

const once = (socket, event) => new Promise((resolve) => socket.once(event, resolve));

describe('slide server', () => {
    let instance;
    let url;
    const clients = [];

    const client = (auth) => {
        const socket = connect(url, { auth, transports: ['websocket'], forceNew: true, reconnection: false });
        clients.push(socket);
        return socket;
    };

    before(async () => {
        const config = loadConfig({ ROOM_PIN: '4321', ALLOWED_CIDRS: '127.0.0.0/8,::1/128' });
        instance = createSlideServer(config);
        await new Promise((resolve) => instance.server.listen(0, '127.0.0.1', resolve));
        url = `http://127.0.0.1:${instance.server.address().port}`;
    });

    after(async () => {
        clients.forEach((socket) => socket.close());
        instance.io.close();
    });

    it('rejects control clients with a wrong PIN', async () => {
        const socket = client({ role: 'control', pin: '0000' });
        const error = await once(socket, 'connect_error');
        assert.match(error.message, /Invalid PIN/);
    });

    it('relays slides from control to projector, counts projectors and replays the last slide', async () => {
        const control = client({ role: 'control', pin: '4321' });
        await once(control, 'connect');

        const countUpdate = once(control, SOCKET_EVENTS.PROJECTOR_COUNT);
        const projector = client({ role: 'projector' });
        await once(projector, 'connect');
        assert.deepEqual(await countUpdate, { count: 1 });

        const received = once(projector, SOCKET_EVENTS.UPDATE_SLIDE);
        control.emit(SOCKET_EVENTS.SLIDE_CHANGE, slide(2));
        assert.deepEqual(await received, slide(2));

        // Invalid payloads are dropped and do not replace the remembered slide.
        control.emit(SOCKET_EVENTS.SLIDE_CHANGE, { kind: 'song' });
        // Projectors cannot change the slide.
        projector.emit(SOCKET_EVENTS.SLIDE_CHANGE, slide(3));

        const late = client({ role: 'projector' });
        assert.deepEqual(await once(late, SOCKET_EVENTS.UPDATE_SLIDE), slide(2));

        const countDrop = once(control, SOCKET_EVENTS.PROJECTOR_COUNT);
        late.close();
        // The late projector joined (count 2) and then left (count 1); wait for the final value.
        let count = (await countDrop).count;
        while (count !== 1) count = (await once(control, SOCKET_EVENTS.PROJECTOR_COUNT)).count;
        assert.equal(count, 1);
    });
});
