'use strict';

export class RuntimeError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

export function badRequest(message: string): never {
    throw new RuntimeError(400, message);
}

export function notFound(message: string): never {
    throw new RuntimeError(404, message);
}

export function toCode(index: number): string {
    return String(index + 1);
}

export function isUuid(value: string) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function teamIncludes(db: any) {
    return [
        { model: db.Team, as: 'team' },
        { model: db.Team, as: 'partnerTeam' },
    ];
}
