'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('Teams', {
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
            name: {
                type: Sequelize.STRING,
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

        await queryInterface.addIndex('Teams', ['projectId', 'name'], { unique: true });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeIndex('Teams', ['projectId', 'name']);
        await queryInterface.dropTable('Teams');
    },
};
