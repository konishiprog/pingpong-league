'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('Players', {
            id: {
                type: Sequelize.UUID,
                primaryKey: true,
            },
            projectId: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'Projects',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            code: {
                type: Sequelize.STRING,
                allowNull: false,
            },
            name: {
                type: Sequelize.STRING,
                allowNull: false,
            },
            teamId: {
                type: Sequelize.UUID,
                allowNull: true,
                references: {
                    model: 'Teams',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            sortOrder: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            createdAt: {
                type: Sequelize.DATE,
                allowNull: false,
            },
            updatedAt: {
                type: Sequelize.DATE,
                allowNull: false,
            },
        });

        await queryInterface.addIndex('Players', ['projectId', 'code'], { unique: true });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeIndex('Players', ['projectId', 'code']);
        await queryInterface.dropTable('Players');
    },
};
