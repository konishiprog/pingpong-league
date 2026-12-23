export enum RuntimeEnvironments {
    development = 'development',
    local = 'local',
    production = 'production',
    test = 'test',
}

export function getNodeEnv(): RuntimeEnvironments {
    const runtimeEnvSet = new Set<string>(Object.values(RuntimeEnvironments));
    const nodeEnv = process.env.NODE_ENV;

    if (nodeEnv && runtimeEnvSet.has(nodeEnv)) {
        return nodeEnv as RuntimeEnvironments;
    }

    throw new Error(`Unexpected NODE_ENV value: ${nodeEnv}`);
}

export function getDbParameters() {
    return {
        dbUrl: process.env.DATABASE_URL,
        dbSsl: process.env.DB_SSL !== 'false',
    };
}

export function getServerParameters() {
    return {
        port: Number(process.env.PORT ?? 4000),
    };
}
