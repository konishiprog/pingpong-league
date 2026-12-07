'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('Rounds', {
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
            roundNo: {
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

        await queryInterface.addIndex('Rounds', ['projectId', 'roundNo'], { unique: true });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeIndex('Rounds', ['projectId', 'roundNo']);
        await queryInterface.dropTable('Rounds');
    },
};
