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

        router.get('/api/projects', async function (req: Request, res: Response) {
            try {
                const projectList = await runtime.project.getAll();
                res.status(200).send(projectList);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.post('/api/projects', async function (req: Request, res: Response) {
            try {
                const newProject = await runtime.project.create(req.body);
                res.status(200).send(newProject);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.get('/api/projects/:projectId', async function (req: Request, res: Response) {
            try {
                const project = await runtime.project.getById(req.params.projectId);
                res.status(200).send(project);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.put('/api/projects/:projectId', async function (req: Request, res: Response) {
            try {
                const updatedProject = await runtime.project.update(req.params.projectId, req.body);
                res.status(200).send(updatedProject);
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        router.delete('/api/projects/:projectId', async function (req: Request, res: Response) {
            try {
                await runtime.project.deleteProject(req.params.projectId);
                res.status(200).send();
            } catch (error) {
                sendError(res, error, runtime.logger);
            }
        });

        return router;
    },
};
