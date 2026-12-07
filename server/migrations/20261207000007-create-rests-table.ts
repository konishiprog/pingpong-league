'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('Rests', {
            id: {
                type: Sequelize.UUID,
                primaryKey: true,
            },
            roundId: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'Rounds',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            playerId: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'Players',
                    key: 'id',
                },
                onDelete: 'CASCADE',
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

        await queryInterface.addIndex('Rests', ['roundId']);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeIndex('Rests', ['roundId']);
        await queryInterface.dropTable('Rests');
    },
};
