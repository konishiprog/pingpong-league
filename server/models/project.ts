export {};
('use strict');
const { Model } = require('sequelize');

module.exports = (sequelize: any, DataTypes: any) => {
    class Project extends Model {
        static associate(models: any) {
            Project.hasOne(models.ProjectSetting, { foreignKey: 'projectId', as: 'setting', onDelete: 'CASCADE' });
            Project.hasMany(models.Team, { foreignKey: 'projectId', as: 'teams', onDelete: 'CASCADE' });
            Project.hasMany(models.Player, { foreignKey: 'projectId', as: 'players', onDelete: 'CASCADE' });
            Project.hasMany(models.Round, { foreignKey: 'projectId', as: 'rounds', onDelete: 'CASCADE' });
        }
    }

    Project.init(
        {
            id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
            },
            name: {
                type: DataTypes.STRING,
                allowNull: false,
            },
        },
        {
            sequelize,
            modelName: 'Project',
            createdAt: true,
            updatedAt: true,
        }
    );

    return Project;
};
