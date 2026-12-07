'use strict';
export {};
const fs = require('fs');
const path = require('path');
const { Sequelize } = require('sequelize');
const { Umzug, SequelizeStorage } = require('umzug');
const { getNodeEnv } = require('./../envVariables');

const basename = path.basename(__filename);
const extension = path.extname(__filename);
const config = require(__dirname + '/../config/config')['config'][getNodeEnv()];

const sequelize = new Sequelize(config.url, config);

const db: any = {};

module.exports.db = async function () {
    fs.readdirSync(__dirname)
        .filter((file: any) => file.indexOf('.') !== 0 && file !== basename && path.extname(file) === extension)
        .forEach((file: any) => {
            const model = require(path.join(__dirname, file))(sequelize, Sequelize.DataTypes);
            db[model.name] = model;
        });

    Object.keys(db).forEach(name => {
        if (db[name].associate) {
            db[name].associate(db);
        }
    });

    const migrations = new Umzug({
        migrations: {
            glob: [`./../migrations/*${extension}`, { cwd: __dirname }],
            resolve: ({ name, path, context }: { name: string; path: string; context: any }) => {
                const migration = require(path);
                return {
                    name,
                    up: () => migration.up(context, Sequelize),
                    down: () => migration.down(context, Sequelize),
                };
            },
        },
        storage: new SequelizeStorage({
            sequelize,
            modelName: 'migrations_meta',
        }),
        context: sequelize.getQueryInterface(),
        logger: console,
    });

    db.sequelize = sequelize;
    db.Sequelize = Sequelize;

    await migrations.up();

    return db;
};
