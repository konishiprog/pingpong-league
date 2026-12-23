export {};
('use strict');
const { Model } = require('sequelize');

module.exports = (sequelize: any, DataTypes: any) => {
    class Player extends Model {
        static associate(models: any) {
            Player.belongsTo(models.Project, { foreignKey: 'projectId', onDelete: 'CASCADE' });
            Player.belongsTo(models.Team, { foreignKey: 'teamId', as: 'team', onDelete: 'SET NULL' });
            Player.belongsTo(models.Team, { foreignKey: 'partnerTeamId', as: 'partnerTeam', onDelete: 'SET NULL' });
            Player.hasMany(models.Match, { foreignKey: 'player1Id', as: 'matchesAsP1', onDelete: 'CASCADE' });
            Player.hasMany(models.Match, { foreignKey: 'player2Id', as: 'matchesAsP2', onDelete: 'CASCADE' });
            Player.hasMany(models.Rest, { foreignKey: 'playerId', as: 'rests', onDelete: 'CASCADE' });
        }
    }

    Player.init(
        {
            id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
            },
            projectId: {
                type: DataTypes.UUID,
                allowNull: false,
                references: {
                    model: 'Projects',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            code: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            name: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            teamId: {
                type: DataTypes.UUID,
                allowNull: true,
                references: {
                    model: 'Teams',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            partnerName: {
                type: DataTypes.STRING,
                allowNull: true,
            },
            partnerTeamId: {
                type: DataTypes.UUID,
                allowNull: true,
                references: {
                    model: 'Teams',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            sortOrder: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            withdrawn: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
        },
        {
            sequelize,
            modelName: 'Player',
            createdAt: true,
            updatedAt: true,
            indexes: [
                {
                    unique: true,
                    fields: ['projectId', 'code'],
                },
            ],
        }
    );

    return Player;
};
