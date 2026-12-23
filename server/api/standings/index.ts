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

        router.get('/api/projects/:projectId/standings', async function (req: Request, res: Response) {
            try {
                const standingList = await runtime.standings.getByProject(req.params.projectId);
                res.status(200).send(standingList);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        return router;
    },
};
