import request from 'supertest';
import { server } from './index';

describe('GET /ping', () => {
    it('returns status ok', async () => {
        const response = await request(server).get('/ping');

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toEqual({ message: 'pong' });
    });
});
