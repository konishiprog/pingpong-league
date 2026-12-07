'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.removeColumn('ProjectSettings', 'playerCount');
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.addColumn('ProjectSettings', 'playerCount', {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0,
        });
    },
};
