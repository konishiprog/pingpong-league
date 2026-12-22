'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('ProjectSettings', 'matchType', {
            type: Sequelize.STRING,
            allowNull: false,
            defaultValue: 'single',
        });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeColumn('ProjectSettings', 'matchType');
    },
};
