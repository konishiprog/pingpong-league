export {};
('use strict');
const { Model } = require('sequelize');
const { MATCH_STATUS, MATCH_STATUSES } = require('../constants');

module.exports = (sequelize: any, DataTypes: any) => {
    class Match extends Model {
        static associate(models: any) {
            Match.belongsTo(models.Round, { foreignKey: 'roundId', as: 'round', onDelete: 'CASCADE' });
            Match.belongsTo(models.Player, { foreignKey: 'player1Id', as: 'player1', onDelete: 'CASCADE' });
            Match.belongsTo(models.Player, { foreignKey: 'player2Id', as: 'player2', onDelete: 'CASCADE' });
        }
    }

    Match.init(
        {
            id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
            },
            roundId: {
                type: DataTypes.UUID,
                allowNull: false,
                references: {
                    model: 'Rounds',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            tableNo: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            player1Id: {
                type: DataTypes.UUID,
                allowNull: false,
                references: {
                    model: 'Players',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            player2Id: {
                type: DataTypes.UUID,
                allowNull: false,
                references: {
                    model: 'Players',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            score1: {
                type: DataTypes.INTEGER,
                allowNull: true,
            },
            score2: {
                type: DataTypes.INTEGER,
                allowNull: true,
            },
            setCount: {
                type: DataTypes.INTEGER,
                allowNull: true,
            },
            forfeit1: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            forfeit2: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            status: {
                type: DataTypes.STRING,
                allowNull: false,
                defaultValue: MATCH_STATUS.before,
                validate: { isIn: [MATCH_STATUSES] },
            },
        },
        {
            sequelize,
            modelName: 'Match',
            createdAt: true,
            updatedAt: true,
            indexes: [
                {
                    unique: true,
                    fields: ['roundId', 'tableNo'],
                },
            ],
        }
    );

    return Match;
};
