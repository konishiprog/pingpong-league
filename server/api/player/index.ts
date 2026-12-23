export {};
import express, { Request, Response, Router } from 'express';
import { sendError } from '../utils';
let runtime: any;

module.exports = {
    init: function (_runtime: any) {
        runtime = _runtime;
    },
    app: function () {
        const router: Router = express.Router();

        router.get('/api/projects/:projectId/players', async function (req: Request, res: Response) {
            try {
                const playerList = await runtime.player.getByProject(req.params.projectId);
                res.status(200).send(playerList);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.post('/api/projects/:projectId/players', async function (req: Request, res: Response) {
            try {
                const newPlayer = await runtime.player.create(req.params.projectId, req.body);
                res.status(200).send(newPlayer);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.put('/api/projects/:projectId/players', async function (req: Request, res: Response) {
            try {
                await runtime.player.saveAll(req.params.projectId, req.body);
                res.status(200).send();
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.put('/api/players/:playerId', async function (req: Request, res: Response) {
            try {
                const updatedPlayer = await runtime.player.update(req.params.playerId, req.body);
                res.status(200).send(updatedPlayer);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.put('/api/players/:playerId/withdrawn', async function (req: Request, res: Response) {
            try {
                const updatedPlayer = await runtime.player.updateWithdrawn(req.params.playerId, req.body);
                res.status(200).send(updatedPlayer);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.delete('/api/players/:playerId', async function (req: Request, res: Response) {
            try {
                await runtime.player.deletePlayer(req.params.playerId);
                res.status(200).send();
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        return router;
    },
};
