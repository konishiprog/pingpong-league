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

        router.get('/api/projects/:projectId/schedule', async function (req: Request, res: Response) {
            try {
                const roundList = await runtime.schedule.getByProject(req.params.projectId);
                res.status(200).send(roundList);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.post('/api/projects/:projectId/schedule', async function (req: Request, res: Response) {
            try {
                const result = await runtime.schedule.generate(req.params.projectId);
                res.status(200).send(result);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        return router;
    },
};
