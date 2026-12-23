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

        router.put('/api/matches/:matchId/score', async function (req: Request, res: Response) {
            try {
                const updatedMatch = await runtime.match.updateScore(req.params.matchId, req.body);
                res.status(200).send(updatedMatch);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.put('/api/matches/:matchId/status', async function (req: Request, res: Response) {
            try {
                const updatedMatch = await runtime.match.updateStatus(req.params.matchId, req.body);
                res.status(200).send(updatedMatch);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.put('/api/matches/:matchId/forfeit', async function (req: Request, res: Response) {
            try {
                const updatedMatch = await runtime.match.saveForfeit(req.params.matchId);
                res.status(200).send(updatedMatch);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        return router;
    },
};
