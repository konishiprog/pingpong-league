'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('Matches', {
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
            tableNo: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            player1Id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'Players',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            player2Id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'Players',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            score1: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            score2: {
                type: Sequelize.INTEGER,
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

        await queryInterface.addIndex('Matches', ['roundId', 'tableNo'], { unique: true });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeIndex('Matches', ['roundId', 'tableNo']);
        await queryInterface.dropTable('Matches');
    },
};
