'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.removeColumn('ProjectSettings', 'matchesPerPlayer');
        await queryInterface.addColumn('ProjectSettings', 'setCount', {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 3,
        });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeColumn('ProjectSettings', 'setCount');
        await queryInterface.addColumn('ProjectSettings', 'matchesPerPlayer', {
            type: Sequelize.INTEGER,
            allowNull: true,
        });
    },
};
