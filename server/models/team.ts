export {};
('use strict');
const { Model } = require('sequelize');

module.exports = (sequelize: any, DataTypes: any) => {
    class Team extends Model {
        static associate(models: any) {
            Team.belongsTo(models.Project, { foreignKey: 'projectId', onDelete: 'CASCADE' });
            Team.hasMany(models.Player, { foreignKey: 'teamId', as: 'players', onDelete: 'SET NULL' });
        }
    }

    Team.init(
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
            name: {
                type: DataTypes.STRING,
                allowNull: false,
            },
        },
        {
            sequelize,
            modelName: 'Team',
            createdAt: true,
            updatedAt: true,
            indexes: [
                {
                    unique: true,
                    fields: ['projectId', 'name'],
                },
            ],
        }
    );

    return Team;
};
