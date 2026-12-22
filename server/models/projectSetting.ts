export {};
('use strict');
const { Model } = require('sequelize');
const { DEFAULT_MATCH_TYPE, DEFAULT_SET_COUNT } = require('../constants');

module.exports = (sequelize: any, DataTypes: any) => {
    class ProjectSetting extends Model {
        static associate(models: any) {
            ProjectSetting.belongsTo(models.Project, { foreignKey: 'projectId', onDelete: 'CASCADE' });
        }
    }

    ProjectSetting.init(
        {
            projectId: {
                type: DataTypes.UUID,
                primaryKey: true,
                references: {
                    model: 'Projects',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            tableCount: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            setCount: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: DEFAULT_SET_COUNT,
            },
            matchType: {
                type: DataTypes.STRING,
                allowNull: false,
                defaultValue: DEFAULT_MATCH_TYPE,
            },
            scheduledAt: {
                type: DataTypes.DATE,
                allowNull: true,
            },
        },
        {
            sequelize,
            modelName: 'ProjectSetting',
            createdAt: true,
            updatedAt: true,
        }
    );

    return ProjectSetting;
};
