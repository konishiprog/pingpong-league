import { Response } from 'express';
import { RuntimeError } from '../runtime/utils';
import { MESSAGES } from '../runtime/messages';

export function sendError(res: Response, e: any, logger: any) {
    if (e instanceof RuntimeError) {
        return res.status(e.status).send({ message: e.message });
    }
    logger.error(e);
    res.status(500).send({ message: MESSAGES.serverError });
}
