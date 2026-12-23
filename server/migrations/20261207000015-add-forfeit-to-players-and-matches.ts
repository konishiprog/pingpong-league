'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('Players', 'withdrawn', {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        });
        await queryInterface.addColumn('Matches', 'forfeit1', {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        });
        await queryInterface.addColumn('Matches', 'forfeit2', {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeColumn('Matches', 'forfeit2');
        await queryInterface.removeColumn('Matches', 'forfeit1');
        await queryInterface.removeColumn('Players', 'withdrawn');
    },
};
