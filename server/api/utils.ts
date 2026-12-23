import { Response } from 'express';
import { RuntimeError } from '../runtime/utils';
import { MESSAGES } from '../runtime/messages';

export function sendError(res: Response, error: any, logger: any) {
    if (error instanceof RuntimeError) {
        return res.status(error.status).send({ message: error.message });
    }
    logger.error(error);
    res.status(500).send({ message: MESSAGES.serverError });
}
