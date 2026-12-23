export {};
const { getDbParameters } = require('./../envVariables');

const dbParameters: { dbUrl: string; dbSsl: boolean } = getDbParameters();

const dialectOptions = dbParameters.dbSsl ? { ssl: { require: true, rejectUnauthorized: true } } : {};

const pool = {
    max: 10,
    min: 0,
    acquire: 60000,
    idle: 10000,
};

export const config = {
    local: {
        url: dbParameters.dbUrl,
        dialect: 'postgres',
        dialectOptions,
        pool,
        logging: false,
    },
    development: {
        url: dbParameters.dbUrl,
        dialect: 'postgres',
        dialectOptions,
        pool,
        logging: false,
    },
    production: {
        url: dbParameters.dbUrl,
        dialect: 'postgres',
        dialectOptions,
        pool,
        logging: false,
    },
    test: {
        url: dbParameters.dbUrl,
        dialect: 'postgres',
        dialectOptions,
        pool,
        logging: false,
    },
};
