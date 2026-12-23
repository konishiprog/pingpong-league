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

        router.put('/api/projects/:projectId/setting', async function (req: Request, res: Response) {
            try {
                await runtime.setting.save(req.params.projectId, req.body);
                res.status(200).send();
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        return router;
    },
};
