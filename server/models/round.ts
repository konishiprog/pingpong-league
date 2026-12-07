export {};
('use strict');
const { Model } = require('sequelize');

module.exports = (sequelize: any, DataTypes: any) => {
    class Round extends Model {
        static associate(models: any) {
            Round.belongsTo(models.Project, { foreignKey: 'projectId', onDelete: 'CASCADE' });
            Round.hasMany(models.Match, { foreignKey: 'roundId', as: 'matches', onDelete: 'CASCADE' });
            Round.hasMany(models.Rest, { foreignKey: 'roundId', as: 'rests', onDelete: 'CASCADE' });
        }
    }

    Round.init(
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
            roundNo: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
        },
        {
            sequelize,
            modelName: 'Round',
            createdAt: true,
            updatedAt: true,
            indexes: [
                {
                    unique: true,
                    fields: ['projectId', 'roundNo'],
                },
            ],
        }
    );

    return Round;
};
