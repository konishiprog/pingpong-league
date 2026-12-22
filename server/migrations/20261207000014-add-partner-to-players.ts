'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('Players', 'partnerName', {
            type: Sequelize.STRING,
            allowNull: true,
        });
        await queryInterface.addColumn('Players', 'partnerTeamId', {
            type: Sequelize.UUID,
            allowNull: true,
            references: {
                model: 'Teams',
                key: 'id',
            },
            onDelete: 'SET NULL',
        });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeColumn('Players', 'partnerTeamId');
        await queryInterface.removeColumn('Players', 'partnerName');
    },
};
