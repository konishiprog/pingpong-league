'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('ProjectSettings', {
            projectId: {
                type: Sequelize.UUID,
                primaryKey: true,
                references: {
                    model: 'Projects',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            tableCount: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            playerCount: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            matchesPerPlayer: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            scheduledAt: {
                type: Sequelize.DATE,
                allowNull: true,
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
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable('ProjectSettings');
    },
};
