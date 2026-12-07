import express, { Express } from 'express';
import { api } from './api';
import { runtime } from './runtime';
import { logger } from './runtime/logger';
const { getNodeEnv, getServerParameters } = require('./envVariables');

const app: Express = express();
const runtimeEnvironment = getNodeEnv();
const serverParameters = getServerParameters();

async function start() {
    await runtime.init();
    api.init(runtime);
    app.use(api.apiApp);

    app.listen(serverParameters.port, () => {
        logger.info(`server started (${runtimeEnvironment}) port: ${serverParameters.port}`);
    });
}

start().catch(err => {
    logger.error(err);
    process.exit(1);
});
