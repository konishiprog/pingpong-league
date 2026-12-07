export {};
('use strict');
const { Model } = require('sequelize');

module.exports = (sequelize: any, DataTypes: any) => {
    class Rest extends Model {
        static associate(models: any) {
            Rest.belongsTo(models.Round, { foreignKey: 'roundId', as: 'round', onDelete: 'CASCADE' });
            Rest.belongsTo(models.Player, { foreignKey: 'playerId', as: 'player', onDelete: 'CASCADE' });
        }
    }

    Rest.init(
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
            playerId: {
                type: DataTypes.UUID,
                allowNull: false,
                references: {
                    model: 'Players',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
        },
        {
            sequelize,
            modelName: 'Rest',
            createdAt: true,
            updatedAt: true,
            indexes: [
                {
                    fields: ['roundId'],
                },
            ],
        }
    );

    return Rest;
};
